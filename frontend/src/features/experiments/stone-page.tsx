import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stone";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PUSH_S, figures, type Stone, type StoneFigures } from "./simulate/stone";
import { SIDE } from "./stage";
import { StoneComputed, StoneModel, StoneTrick } from "./stone-sections";
import { AT_REST, SceneView, SpeedChart, motionOf, rpm, segmentEnd, type Motion, type Segment } from "./stone-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the mass in tonnes, the foot's radius in m, the pocket in %, the flow in L/min, the push in N. */
const MASS_T = { lowest: 1, highest: 20 } as const;
const RADIUS = { lowest: 0.25, highest: 1 } as const;
const POCKET_PCT = { lowest: 10, highest: 90 } as const;
const FLOW = { lowest: 1, highest: 100 } as const;
const FORCE = { lowest: 10, highest: 500 } as const;
/** How fast the twin's clock runs: real time, ten times and a minute a second. */
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, times real time: the page's stone pushed from rest, in a loop. */
const PREVIEW_RATE = 20;
const PREVIEW_LOOP_S = 240;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The stone a check case asks for, over the reader's; and whether its pump runs. */
function setupFrom(current: Stone, setting: CheckSetting): { stone: Stone; pump: boolean } {
  const n = (key: keyof Stone) => settingNumber(setting, key, current[key]);
  const flow = n("flow_l_min");
  const stone = { mass_kg: n("mass_kg"), radius_m: n("radius_m"), pocket: n("pocket"), force_n: n("force_n") };
  return { stone: { ...stone, flow_l_min: flow > 0 ? flow : current.flow_l_min }, pump: flow > 0 };
}

/**
 * The stone on a film of water (`experiments.stone`): a granite column on a
 * hydrostatic bearing, a hand's push and the long run after it, the pump off
 * and stone on stone. From the browser port (`simulate/stone.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stone as StoneRequest | undefined) ?? null;
  const [chosen, setStone] = useState<Stone | null>(null);
  const stone = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stone.at.column")}</p>
          <p>{t("experiments.stone.at.push")}</p>
          <p>{t("experiments.stone.at.dry")}</p>
        </>
      }
      whatHappens={<StoneModel />}
      computed={<StoneComputed />}
      sweetSpot={<StoneTrick stone={start} />}
    >
      {defaults.isPending || !stone ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StonePlay stone={stone} onStone={setStone} />
      )}
    </ExhibitFrame>
  );
}

/** The page's stone pushed and running on, again and again, for the overview. */
export function StonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stone as StoneRequest | undefined;
  return start ? <StonePlay stone={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the stone sitting, floating, pushed or running on. */
function statusOf(s: Say, stone: Stone, motion: Motion, shown: StoneFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const turning = n(rpm(motion.omega), 2);
  if (!shown.floats) {
    if (motion.omega > 0) return s("braking");
    return s("dry", { force: n(stone.force_n, 0), dry: n(shown.dry_push_n / 1000, 1) });
  }
  if (motion.pushing) return s("pushing", { force: n(stone.force_n, 0), rpm: turning });
  if (motion.omega === 0) {
    return s("floating", { film: n((shown.film_m ?? 0) * 1000, 3), bar: n(shown.carry_pa / 1e5, 2) });
  }
  return s("running", { rpm: turning, tenth: n((shown.tenth_s ?? 0) / 60, 0) });
}

/** The sliders, the status and the figures, in the column beside the views. */
function StoneControls({
  stone,
  onStone,
  motion,
  shown,
}: {
  stone: Stone;
  onStone: (next: Stone) => void;
  motion: Motion;
  shown: StoneFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.stone.play.${key}`);
  const slider = (key: string, unit: string, value: number, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    value,
    min: range.lowest,
    max: range.highest,
  });
  return (
    <>
      <SliderField
        {...slider("mass", "t", stone.mass_kg / 1000, MASS_T)}
        step={0.5}
        digits={1}
        marks={[8]}
        onChange={(v) => onStone({ ...stone, mass_kg: clamp(v, MASS_T.lowest, MASS_T.highest) * 1000 })}
      />
      <SliderField
        {...slider("radius", "m", stone.radius_m, RADIUS)}
        step={0.05}
        digits={2}
        marks={[0.5]}
        onChange={(v) => onStone({ ...stone, radius_m: clamp(v, RADIUS.lowest, RADIUS.highest) })}
      />
      <SliderField
        {...slider("pocket", "%", stone.pocket * 100, POCKET_PCT)}
        step={1}
        digits={0}
        marks={[53]}
        onChange={(v) => onStone({ ...stone, pocket: clamp(v, POCKET_PCT.lowest, POCKET_PCT.highest) / 100 })}
      />
      <SliderField
        {...slider("flow", "L/min", stone.flow_l_min, FLOW)}
        step={1}
        digits={0}
        marks={[20]}
        onChange={(v) => onStone({ ...stone, flow_l_min: clamp(v, FLOW.lowest, FLOW.highest) })}
      />
      <SliderField
        {...slider("force", "N", stone.force_n, FORCE)}
        step={10}
        digits={0}
        marks={[100]}
        onChange={(v) => onStone({ ...stone, force_n: clamp(v, FORCE.lowest, FORCE.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.stone.play.status.${key}`, o), stone, motion, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "film", label: p("film_tile"), value: shown.film_m && shown.film_m * 1000, digits: 3, unit: "mm" },
          { key: "carry", label: p("carry_tile"), value: shown.carry_pa / 1e5, digits: 2, unit: "bar" },
          { key: "lift", label: p("lift_tile"), value: shown.lift_pa / 1e5, digits: 2, unit: "bar" },
          { key: "pump", label: p("pump_tile"), value: shown.pump_w, digits: 1, unit: "W" },
          { key: "pushed", label: p("pushed_tile"), value: rpm(shown.pushed_rad_s), digits: 2, unit: p("rpm_unit") },
          { key: "tau", label: p("tau_tile"), value: shown.tau_s && shown.tau_s / 60, digits: 1, unit: "min" },
          { key: "turns", label: p("turns_tile"), value: shown.turns, digits: 1 },
          { key: "dry", label: p("dry_tile"), value: shown.dry_push_n / 1000, digits: 1, unit: "kN" },
        ]}
      />
    </>
  );
}

function StonePlay({
  stone,
  onStone,
  preview = false,
  paused = false,
}: { stone: Stone; onStone?: (next: Stone) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(60);
  const [pump, setPump] = useState(true);
  const [seg, setSeg] = useState<Segment>(preview ? { ...AT_REST, push: PUSH_S } : AT_REST);
  const acting = { ...stone, flow_l_min: pump ? stone.flow_l_min : 0 };
  const shown = figures(acting);
  const motion = motionOf(acting, seg, clock);
  const pushedYet = seg.push > 0 || seg.omega0 > 0;
  const end = segmentEnd(seg, shown);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_RATE) % PREVIEW_LOOP_S);
      return;
    }
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** A new segment from where the stone is now, the push's rest kept. */
  const anchor = (push: number): Segment => ({
    t0: clock,
    omega0: motion.omega,
    angle0: motion.angle,
    push: Math.max(push, seg.push - (clock - seg.t0)),
  });
  const restart = () => {
    setSeg(AT_REST);
    setClock(0);
    setPump(true);
  };

  // A check case's "Set it up": its stone and pump, at rest, then pushed.
  useCheckSetting("stone", (setting) => {
    if (preview || !onStone) return false;
    const next = setupFrom(stone, setting);
    onStone(next.stone);
    setPump(next.pump);
    setClock(0);
    setSeg({ ...AT_REST, push: PUSH_S });
    setRunning(true);
    return true;
  });

  const scene = <SceneView stone={acting} shown={shown} motion={motion} />;
  if (preview || !onStone) return scene;

  const p = (key: string) => t(`experiments.stone.play.${key}`);
  const push = () => {
    setSeg(anchor(PUSH_S));
    setRunning(true);
  };
  const switchPump = () => {
    setSeg(anchor(0));
    setPump(!pump);
  };
  const change = (next: Stone) => {
    setSeg(anchor(0));
    onStone(next);
  };
  /** At rest, the run is a push; at the end of its course, a new one. */
  const run = (on: boolean) => {
    if (on && (!pushedYet || clock >= end)) setSeg(anchor(PUSH_S));
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={push}>
            {p("push")}
          </Button>
          <Button variant="secondary" size="sm" onClick={switchPump}>
            {pump ? p("pump_off") : p("pump_on")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.stone.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SpeedChart
              stone={acting}
              seg={pushedYet ? seg : { ...seg, t0: clock, push: PUSH_S }}
              clock={clock}
              shown={shown}
              planned={!pushedYet}
            />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StoneControls stone={stone} onStone={change} motion={motion} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
