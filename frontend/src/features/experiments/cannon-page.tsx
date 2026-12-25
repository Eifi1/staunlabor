import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown } from "lucide-react";
import { Button, SectionLabel, Switch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BallStackRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  CannonBuild,
  CannonComputed,
  CannonModel,
  CannonTrick,
  ContactTable,
  ForceChart,
  firstContacts,
} from "./cannon-sections";
import { CannonView } from "./cannon-view";
import { CHECKS } from "./checks/cannon";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { start, type BallStack, type Drop, type Launch } from "./simulate/cannon";
import { begin, compute, heightsAt, inImpact, over, reached, struck, tick, type Playing } from "./cannon-playing";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { STAGE } from "./stage";
import { useCannonFigures, useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** Between the auto mode's drops, seconds. */
const AUTO_GAP_S = 1.2;
/** Slow motion slows the impact this much: its 30 ms then take 3 s. */
const SLOW = 0.01;
/** How long before the impact the slow motion starts, seconds. */
const SLOW_LEAD_S = 0.01;

/**
 * The ball cannon (`experiments.cannon`): three
 * elastomer balls threaded on a wire (the reader stacks one to five),
 * dropped stacked, and the small one on top shot up far higher than it fell.
 * The drop is the engine's, run in the browser a slice a frame from the
 * moment the reader lets go (`cannon-playing.ts`, `simulate/cannon.ts`, held
 * by `simulate.test.ts`): every ball by Newton's second law, every contact a
 * Hertz spring with damping, so the page can show the forces the balls press
 * on each other with. How high the stack cut to one ball, two and on sends
 * the top one, and what the textbook would say, is the server's.
 */
export function CannonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<BallStackRequest | null>(null);
  const stack = build ?? defaults.data?.cannon ?? null;
  const figures = useCannonFigures(stack);
  // A check case's "Set it up": every setting is the build's, the balls
  // spelt out one by one (`diameter_0_m` the bottom one); the reader drops.
  useCheckSetting("cannon", (setting) => {
    if (!stack) return false;
    const count = settingNumber(setting, "count", stack.balls.length);
    const balls = Array.from({ length: count }, (_, i) => ({
      diameter_m: settingNumber(setting, `diameter_${i}_m`, stack.balls[i]?.diameter_m ?? 0.05),
      density_kg_m3: stack.balls[i]?.density_kg_m3 ?? 1100,
    }));
    setBuild({
      ...stack,
      balls,
      drop_m: settingNumber(setting, "drop_m", stack.drop_m),
      gap_m: settingNumber(setting, "gap_m", stack.gap_m),
      floor_restitution: settingNumber(setting, "floor_restitution", stack.floor_restitution),
      ball_restitution: settingNumber(setting, "ball_restitution", stack.ball_restitution),
      youngs_mpa: settingNumber(setting, "youngs_mpa", stack.youngs_mpa),
    });
    return true;
  });

  return (
    <ExhibitFrame
      exhibit="cannon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cannon.at.balls")}</p>
          <p>{t("experiments.cannon.at.drop")}</p>
        </>
      }
      whatHappens={<CannonModel />}
      computed={<CannonComputed />}
      sweetSpot={<CannonTrick figures={figures.data ?? null} stack={stack} />}
    >
      {defaults.isPending || !stack ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CannonPlay stack={stack} onDropHeight={(h) => setBuild({ ...stack, drop_m: h })} />
          <CannonBuild stack={stack} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The stack cut to its bottom `k` balls. */
const cut = (stack: BallStackRequest, k: number): BallStack => ({ ...stack, balls: stack.balls.slice(0, k) });

/** The exhibit's auto mode alone, for the overview's previews
 *  (`preview-mode.tsx`): one ball, two, three, dropped over and over. */
export function CannonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const stack = defaults.data?.cannon;
  return stack ? <CannonPlay stack={stack} preview paused={paused} /> : <PreviewPending />;
}

/** What the latest drop has told the reader so far: told once each, as the drop gets there. */
interface Told {
  launch: boolean;
  struck: boolean;
}

function CannonPlay({
  stack,
  onDropHeight = () => {},
  preview = false,
  paused = false,
}: {
  stack: BallStackRequest;
  onDropHeight?: (heightM: number) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [slow, setSlow] = useState(false);
  const [auto, setAuto] = useState(preview);
  /** The latest drop's stack, its launch's apex once known (the column's
   *  scale), its launch once the top ball is there, its forces once struck. */
  const [last, setLast] = useState<BallStack | null>(null);
  const [scaleApex, setScaleApex] = useState<number | null>(null);
  const [up, setUp] = useState<Launch | null>(null);
  const [impact, setImpact] = useState<{ stack: BallStack; drop: Drop } | null>(null);
  /** In slow motion, the close-up comes down to the stack while it squashes:
   *  ten millimetres are a few pixels at the height the drop starts from. */
  const [zoomed, setZoomed] = useState(false);
  const playing = useRef<Playing | null>(null);
  const told = useRef<Told>({ launch: false, struck: false });
  const autoState = useRef({ next: 0, at: 0 });
  /** What the drawing shows: the balls of the drop being played (the auto mode
   *  drops one, two, three of them and on), and where each is. */
  const [frame, setFrame] = useState<{ balls: BallStack["balls"]; y: number[] }>(() => ({
    balls: stack.balls,
    y: start(stack),
  }));
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement | null>(null);
  const grab = useRef<{ offset: number } | null>(null);

  // Idle, the stack sits where it will be let go from.
  const shownHeight = dragHeight ?? stack.drop_m;
  useEffect(() => {
    if (!playing.current) setFrame({ balls: stack.balls, y: start({ ...stack, drop_m: shownHeight }) });
  }, [stack, shownHeight]);

  const letGo = (what: BallStack) => {
    // Nothing is computed here: the frames compute the drop ahead of their clock.
    playing.current = begin(what);
    told.current = { launch: false, struck: false };
    setLast(what);
    setUp(null);
    setImpact(null);
    // A drop is the reader asking to see it: paused (reduced motion), it starts the clock.
    setRunning(true);
  };

  /** What the drop has reached by now, told once: the launch's apex for the
   *  column, the forces once struck, the launch once the top ball is there. */
  const tell = (p: Playing) => {
    if (p.up && !told.current.launch) {
      told.current.launch = true;
      setScaleApex(p.up.apex_m);
    }
    if (struck(p) && !told.current.struck) {
      told.current.struck = true;
      setImpact({ stack: p.stack, drop: p.dropping.result() });
    }
    if (reached(p)) setUp(p.up);
  };

  useFrameLoop(running, (dt, ms) => {
    // The auto mode's next drop is timed on the frames' clock, in seconds.
    const now = ms / 1000;
    const p = playing.current;
    if (p) {
      compute(p);
      const slowed = slow && inImpact(p, SLOW_LEAD_S);
      tick(p, dt * (slowed ? SLOW : 1));
      setZoomed(slowed);
      setFrame({ balls: p.stack.balls, y: heightsAt(p) });
      tell(p);
      if (over(p)) {
        playing.current = null;
        setZoomed(false);
        // The forces of the whole drop: a contact still closed at the impact's end has closed since.
        setImpact({ stack: p.stack, drop: p.dropping.result() });
        setUp(p.up);
        autoState.current.at = now + AUTO_GAP_S;
        if (!auto) setFrame({ balls: stack.balls, y: start(stack) });
      }
    } else if (auto && now >= autoState.current.at) {
      // One ball, two, three and on — the same height, so the climb is what changes.
      const k = (autoState.current.next % stack.balls.length) + 1;
      autoState.current.next += 1;
      letGo(cut(stack, k));
    }
  });

  /** The pointer's height in the close-up, metres (the drawing's y points down). */
  const pointerY = (event: ReactPointerEvent<SVGSVGElement>): number | null => {
    const p = svg.current ? svgPoint(svg.current, event.clientX, event.clientY) : null;
    return p ? -p[1] : null;
  };
  const clampDrop = (h: number) => Math.min(3, Math.max(0.05, h));
  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const y = pointerY(event);
    if (y === null) return;
    setAuto(false);
    playing.current = null;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    grab.current = { offset: y - stack.drop_m };
    setDragHeight(stack.drop_m);
  };
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!grab.current) return;
    const y = pointerY(event);
    if (y !== null) setDragHeight(clampDrop(y - grab.current.offset));
  };
  const onPointerUp = () => {
    if (!grab.current) return;
    grab.current = null;
    const height = dragHeight ?? stack.drop_m;
    setDragHeight(null);
    onDropHeight(height);
    letGo({ ...stack, drop_m: height });
  };

  const stackTop = shownHeight + stack.balls.reduce((sum, b) => sum + b.diameter_m + stack.gap_m, 0);
  const climbTop = Math.max(stackTop, scaleApex ?? 2) * 1.15;
  const apex = up?.apex_m ?? null;
  if (preview) {
    return (
      <CannonView
        balls={frame.balls}
        y={frame.y}
        closeTopM={Math.max(0.6, stackTop + 0.25)}
        climbTopM={climbTop}
        apexM={apex}
      />
    );
  }
  return (
    <WidgetCard
      title={t("experiments.cannon.play.title")}
      hint={t(auto ? "experiments.cannon.play.hint_auto" : "experiments.cannon.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onRunningChange={setRunning}
            onClick={() => {
              playing.current = null;
              setLast(null);
              setScaleApex(null);
              setUp(null);
              setImpact(null);
              setFrame({ balls: stack.balls, y: start(stack) });
            }}
          />
        </>
      }
    >
      <div className={`view-group grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_18rem] ${STAGE.withSide}`}>
        <CannonView
          balls={frame.balls}
          y={frame.y}
          closeTopM={
            zoomed ? frame.balls.reduce((sum, b) => sum + b.diameter_m, 0) * 1.2 : Math.max(0.6, stackTop + 0.25)
          }
          climbTopM={climbTop}
          apexM={apex}
          svgRef={svg}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        />
        <div className="space-y-4">
          <SliderField
            label={t("experiments.cannon.play.height")}
            unit="cm"
            value={shownHeight * 100}
            min={5}
            max={300}
            step={5}
            digits={0}
            onChange={(v) => onDropHeight(v / 100)}
          />
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              setAuto(false);
              letGo(stack);
            }}
          >
            <ArrowDown className="size-4" aria-hidden />
            {t("experiments.cannon.play.drop")}
          </Button>
          <p className="text-caption text-muted">{t("experiments.cannon.play.drag")}</p>
          <Switch
            label={t("experiments.cannon.play.slow")}
            description={t("experiments.cannon.play.slow_hint")}
            checked={slow}
            onCheckedChange={setSlow}
          />
          <Switch
            label={t("experiments.cannon.play.auto")}
            description={t("experiments.cannon.play.auto_hint")}
            checked={auto}
            onCheckedChange={(on) => {
              setAuto(on);
              if (on) setRunning(true);
              autoState.current = { next: 0, at: 0 };
            }}
          />
          <LaunchFigures up={up} last={last} />
        </div>
      </div>
      {impact && <ImpactForces stack={impact.stack} played={impact.drop} />}
    </WidgetCard>
  );
}

/** The latest drop's launch beside the drawing, once the top ball is at its
 *  apex: speed, height, times the drop; and which drop it was. */
function LaunchFigures({ up, last }: { up: Launch | null; last: BallStack | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <>
      <Figures
        tiles={[
          {
            key: "launch",
            label: t("experiments.cannon.play.launch"),
            value: up?.launch_m_s ?? null,
            digits: 2,
            unit: "m/s",
          },
          {
            key: "apex",
            label: t("experiments.cannon.play.apex"),
            value: up?.apex_m ?? null,
            digits: 2,
            unit: "m",
          },
          {
            key: "times",
            label: t("experiments.cannon.play.times"),
            value: up?.times_drop ?? null,
            digits: 1,
            unit: "×",
          },
        ]}
      />
      {last && (
        <p className="text-caption text-muted">
          {t("experiments.cannon.play.of", { count: last.balls.length, height: n(last.drop_m, 2) })}
        </p>
      )}
    </>
  );
}

/** The forces in the first contacts of the latest drop, once it struck. */
function ImpactForces({ stack, played }: { stack: BallStack; played: Drop }) {
  const { t } = useTranslation();
  return (
    <div className="mt-4 space-y-3">
      <SectionLabel as="h4">{t("experiments.cannon.forces.title")}</SectionLabel>
      <ContactTable stack={stack} contacts={firstContacts(played.contacts)} />
      <ForceChart stack={stack} impact={played.impact} />
    </div>
  );
}
