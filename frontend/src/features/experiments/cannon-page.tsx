import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown } from "lucide-react";
import { Button, SectionLabel, Switch, svgPoint, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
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
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import {
  CONTACT_STEP_S,
  IMPACT_EVERY,
  IMPACT_WINDOW_S,
  MAX_S,
  SAMPLES_PER_S,
  drop,
  launch,
  start,
  type BallStack,
  type Drop,
  type Launch,
} from "./simulate/cannon";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { STAGE } from "./stage";
import { useCannonFigures, useExperimentsDefaults } from "./use-experiments";
import { G } from "./simulate/constants";

/** Between the auto mode's drops, seconds. */
const AUTO_GAP_S = 1.2;
/** Slow motion slows the impact this much: its 30 ms then take 3 s. */
const SLOW = 0.01;
/** How long before the impact the slow motion starts, seconds. */
const SLOW_LEAD_S = 0.01;

/**
 * The ball cannon (`experiments.cannon`): three
 * elastomer balls threaded on a wire, dropped stacked, and the small one on
 * top shot up far higher than it fell. The drop is the engine's, run in the
 * browser when the reader lets go (`simulate/cannon.ts`, held by
 * `simulate.test.ts`): every ball by Newton's second law, every contact a
 * Hertz spring with damping, so the page can show the forces the balls press
 * on each other with. How high one, two and three balls send the top one, and
 * what the textbook would say, is the server's.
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

/** When the stack first touches the floor, if it has. */
const impactAt = (d: Drop) => d.contacts.find((c) => c.contact === 0)?.start_s ?? null;

/** Each ball's height `age` seconds into a drop: from the impact's fine record
 *  while it lasts, so the squash shows, and between two samples otherwise. */
function heightsAt(d: Drop, age: number): number[] {
  const first = impactAt(d);
  const fine = CONTACT_STEP_S * IMPACT_EVERY;
  if (first !== null && age >= first && age <= first + IMPACT_WINDOW_S && d.impact.t_ms.length > 1) {
    const at = Math.min((age - first) / fine, d.impact.t_ms.length - 1);
    const i = Math.floor(at);
    const f = at - i;
    return d.impact.y_m.map((column) => (i + 1 < column.length ? column[i] * (1 - f) + column[i + 1] * f : column[i]));
  }
  const at = Math.min(age * SAMPLES_PER_S, d.t.length - 1);
  const i = Math.floor(at);
  const f = at - i;
  return d.y_m.map((column) => (i + 1 < column.length ? column[i] * (1 - f) + column[i + 1] * f : column[i]));
}

interface Playing {
  stack: BallStack;
  drop: Drop;
  age: number;
  until: number;
  impact: number | null;
  /** When the top ball is highest: what the drop did is told from then on,
   *  not before the ball has done it. */
  apexAt: number;
}

/** The exhibit's auto mode alone, for the overview's previews
 *  (`preview-mode.tsx`): one ball, two, three, dropped over and over. */
export function CannonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const stack = defaults.data?.cannon;
  return stack ? <CannonPlay stack={stack} preview paused={paused} /> : <PreviewPending />;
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
  const [last, setLast] = useState<{ stack: BallStack; drop: Drop; launch: Launch } | null>(null);
  const [reached, setReached] = useState(false);
  const [struck, setStruck] = useState(false);
  /** In slow motion, the close-up comes down to the stack while it squashes:
   *  ten millimetres are a few pixels at the height the drop starts from. */
  const [zoomed, setZoomed] = useState(false);
  const playing = useRef<Playing | null>(null);
  const autoState = useRef({ next: 0, at: 0 });
  /** What the drawing shows: the balls of the drop being played (the auto mode
   *  drops one, two and three of them), and where each is. */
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
    // The launch first, which is cheap: it says how long the drop is worth
    // watching — the fall, the top ball's climb and its fall back, and a
    // second more; the small bounces after that go on for seconds.
    const up = launch(what);
    const climb = Math.max(up.apex_m - up.launch_height_m, 0);
    const watch = Math.sqrt((2 * what.drop_m) / G) + 2 * Math.sqrt((2 * climb) / G) + 1;
    const d = drop(what, Math.min(watch, MAX_S));
    const ys = d.y_m[what.balls.length - 1];
    playing.current = {
      stack: what,
      drop: d,
      age: 0,
      until: d.t[d.t.length - 1],
      impact: impactAt(d),
      apexAt: d.t[ys.indexOf(Math.max(...ys))],
    };
    setLast({ stack: what, drop: d, launch: up });
    setReached(false);
    setStruck(false);
    // A drop is the reader asking to see it: paused (reduced motion), it starts the clock.
    setRunning(true);
  };

  useFrameLoop(running, (dt, ms) => {
    // The auto mode's next drop is timed on the frames' clock, in seconds.
    const now = ms / 1000;
    const p = playing.current;
    if (p) {
      const inImpact = p.impact !== null && p.age >= p.impact - SLOW_LEAD_S && p.age <= p.impact + IMPACT_WINDOW_S;
      p.age += dt * (slow && inImpact ? SLOW : 1);
      setZoomed(slow && inImpact);
      setFrame({ balls: p.stack.balls, y: heightsAt(p.drop, p.age) });
      if (p.impact !== null && p.age > p.impact + IMPACT_WINDOW_S) setStruck(true);
      if (p.age >= p.apexAt) setReached(true);
      if (p.age >= p.until) {
        playing.current = null;
        setZoomed(false);
        setStruck(true);
        setReached(true);
        autoState.current.at = now + AUTO_GAP_S;
        if (!auto) setFrame({ balls: stack.balls, y: start(stack) });
      }
    } else if (auto && now >= autoState.current.at) {
      // One ball, two, three — the same height, so the climb is what changes.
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
  const up = last && reached ? last.launch : null;
  const impact = last && struck ? last : null;
  const climbTop = Math.max(stackTop, last?.launch.apex_m ?? 2) * 1.15;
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
              setReached(false);
              setStruck(false);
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
function LaunchFigures({ up, last }: { up: Launch | null; last: { stack: BallStack } | null }) {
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
          {t("experiments.cannon.play.of", { count: last.stack.balls.length, height: n(last.stack.drop_m, 2) })}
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
