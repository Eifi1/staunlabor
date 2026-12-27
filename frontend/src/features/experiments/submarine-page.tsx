import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SubmarineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/submarine";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BALLAST_KG,
  BOTTOM_M,
  END_S,
  excessKg,
  figures,
  LAYER_KG_M3,
  OFFSET_M,
  SQUEEZE_KG_M,
  start as startOf,
  step,
  STEP_S,
  TOP_M,
  type Setup,
  type State,
  type SubmarineFigures,
} from "./simulate/submarine";
import { SIDE } from "./stage";
import { SubmarineComputed, SubmarineModel, SubmarineTrick } from "./submarine-sections";
import { BalanceChart, SeaView } from "./submarine-views";
import { useExperimentsDefaults } from "./use-experiments";

/** A minute in the sea passes in a second. */
const LAPSE = 60;
/** At most this many steps to a frame, should the browser have slept. */
const STEPS_A_FRAME = 40;
/** The preview's boat starts a little further off, so that the card shows it sinking. */
const PREVIEW_OFFSET_M = 3;

/** The three boats the buttons set: the page's own, one that does not give, one above denser water. */
const BOATS = ["steel", "rigid", "layered"] as const;

/** A run: how many steps were taken, the time asked for that is not yet a whole step, and the boat. */
interface Run {
  steps: number;
  rest_s: number;
  state: State;
}

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

const freshRun = (setup: Setup): Run => ({ steps: 0, rest_s: 0, state: startOf(setup) });

const isOver = ({ steps, state }: Run) =>
  state.depth_m <= TOP_M || state.depth_m >= BOTTOM_M || steps * STEP_S >= END_S;

/** The run a frame of `dt` seconds later, the tank on its way to `target_kg`; it stops at 10 and at 90 m. */
function advanced(setup: Setup, run: Run, target_kg: number, dt: number): Run {
  let { steps, state } = run;
  let rest = run.rest_s + dt * LAPSE;
  let left = STEPS_A_FRAME;
  while (rest >= STEP_S && left > 0 && !isOver({ steps, rest_s: rest, state })) {
    state = step(setup, state, target_kg);
    steps += 1;
    left -= 1;
    rest -= STEP_S;
  }
  return {
    steps,
    rest_s: Math.min(rest, STEP_S),
    state: { ...state, depth_m: clamp(state.depth_m, [TOP_M, BOTTOM_M]) },
  };
}

/** The boat a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    squeeze_kg_m: n("squeeze_kg_m"),
    layer_kg_m3: n("layer_kg_m3"),
    offset_m: n("offset_m"),
    ballast_kg: n("ballast_kg"),
  };
}

/**
 * Hovering between up and down (`experiments.submarine`): a submarine with its engines stopped, its hull giving with depth, and the
 * reader at the pump, from the browser port (`simulate/submarine.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function SubmarinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.submarine as SubmarineRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="submarine"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.submarine.at.boat")}</p>
          <p>{t("experiments.submarine.at.you")}</p>
        </>
      }
      whatHappens={<SubmarineModel />}
      computed={<SubmarineComputed />}
      sweetSpot={<SubmarineTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SubmarinePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The boat sinking away from its line, again and again, for the overview. */
export function SubmarinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.submarine as SubmarineRequest | undefined;
  return start ? (
    <SubmarinePlay start={{ ...start, offset_m: PREVIEW_OFFSET_M }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how the boat lies before it is let go, how it moves and what it is off by, or how the run ended. */
function useStatus(setup: Setup, run: Run): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.submarine.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { depth_m, speed_m_s, ballast_kg } = run.state;
  const minutes = n((run.steps * STEP_S) / 60, 1);
  if (depth_m <= TOP_M) return s("top", { minutes, depth: n(TOP_M, 0) });
  if (depth_m >= BOTTOM_M) return s("bottom", { minutes, depth: n(BOTTOM_M, 0) });
  if (isOver(run)) return s("over", { depth: n(depth_m, 1) });
  const off = excessKg(setup, depth_m, ballast_kg);
  const side = Math.abs(off) < 0.5 ? "even" : off > 0 ? "heavy" : "light";
  const weight = s(side, { kg: n(Math.abs(off), 0) });
  const depth = n(depth_m, 1);
  if (run.steps === 0) return `${s("ready", { depth })} ${weight}`;
  const speed = 100 * Math.abs(speed_m_s);
  const way = speed < 0.05 ? "still" : speed_m_s > 0 ? "sinks" : "rises";
  return `${s(way, { depth, speed: n(speed, 1) })} ${weight}`;
}

function SubmarineSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.submarine.play.${key}`);
  return (
    <>
      <SliderField
        label={p("offset")}
        unit="m"
        value={setup.offset_m}
        min={OFFSET_M[0]}
        max={OFFSET_M[1]}
        step={0.1}
        digits={1}
        hint={p("offset_hint")}
        onChange={(v) => onSetup({ ...setup, offset_m: clamp(v, OFFSET_M) })}
      />
      <SliderField
        label={p("squeeze")}
        unit="kg/m"
        value={setup.squeeze_kg_m}
        min={SQUEEZE_KG_M[0]}
        max={SQUEEZE_KG_M[1]}
        step={0.1}
        digits={1}
        marks={[28.9, 38.7, 107.3]}
        hint={p("squeeze_hint")}
        onChange={(v) => onSetup({ ...setup, squeeze_kg_m: clamp(v, SQUEEZE_KG_M) })}
      />
      <SliderField
        label={p("layer")}
        unit="kg/m³"
        value={setup.layer_kg_m3}
        min={LAYER_KG_M3[0]}
        max={LAYER_KG_M3[1]}
        step={0.05}
        digits={2}
        hint={p("layer_hint")}
        onChange={(v) => onSetup({ ...setup, layer_kg_m3: clamp(v, LAYER_KG_M3) })}
      />
    </>
  );
}

function SubmarineTiles({ shown }: { shown: SubmarineFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.submarine.play.${key}`);
  const slope = Math.round(10 * shown.slope_kg_m) / 10;
  const slopeNote = slope > 0 ? "slope_heavier" : slope < 0 ? "slope_lighter" : "slope_even";
  const pace: Tile =
    shown.swing_s === null
      ? { key: "doubling", label: p("doubling_tile"), value: shown.doubling_s, digits: 0, unit: "s" }
      : { key: "swing", label: p("swing_tile"), value: shown.swing_s / 60, digits: 1, unit: "min" };
  const ends = shown.reach_m === null ? "reach_never" : shown.reach_m === TOP_M ? "reach_top" : "reach_bottom";
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        // Adding naught turns a rounded −0 into 0.
        { key: "slope", label: p("slope_tile"), value: slope + 0, digits: 1, unit: "kg/m", note: p(slopeNote) },
        { ...pace, note: p("pace_note") },
        {
          key: "reach",
          label: p("reach_tile"),
          value: shown.reach_s === null ? null : shown.reach_s / 60,
          digits: 1,
          unit: "min",
          note: p(ends),
        },
        { key: "arrival", label: p("arrival_tile"), value: shown.reach_cm_s, digits: 1, unit: "cm/s" },
        { key: "deep", label: p("deep_tile"), value: shown.deep_kg, digits: 0, unit: "kg", note: p("deep_note") },
        { key: "pump", label: p("pump_tile"), value: shown.pump_min, digits: 1, unit: "min", note: p("pump_note") },
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed_kg_m3,
          digits: 2,
          unit: "kg/m³",
          note: p("needed_note"),
        },
        {
          key: "settled",
          label: p("settled_tile"),
          value: shown.settled_cm_s,
          digits: 1,
          unit: "cm/s",
          note: p("settled_note"),
        },
      ]}
    />
  );
}

function SubmarinePlay({ start, preview = false, paused = false }: { start: SubmarineRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [target, setTarget] = useState<number>(start.ballast_kg);
  const [run, setRun] = useState<Run>(() => freshRun(start));
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, run);
  const over = isOver(run);
  const begun = run.steps > 0;

  useFrameLoop(running, (dt) => {
    if (preview && over) {
      setRun(freshRun(setup));
      return;
    }
    const next = advanced(setup, run, target, dt);
    setRun(next);
    if (!preview && isOver(next)) setRunning(false);
  });

  /** The boat back where it was let go, with the tank as it was then. */
  const back = () => {
    setTarget(setup.ballast_kg);
    setRun(freshRun(setup));
  };
  const go = (on: boolean) => {
    if (on && over) back();
    setRunning(on);
  };
  /** Another boat or another start: it lies ready again. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
    setTarget(next.ballast_kg);
    setRun(freshRun(next));
  };
  /** Before the start the tank is set at once; afterwards the pump needs its time. */
  const fill = (kg: number) => {
    if (begun) setTarget(kg);
    else change({ ...setup, ballast_kg: kg });
  };

  useCheckSetting("submarine", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SeaView setup={setup} state={run.state} at_s={run.steps * STEP_S} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.submarine.${key}`);
  const boats: Record<(typeof BOATS)[number], Setup> = {
    steel: { ...start },
    rigid: { ...start, squeeze_kg_m: 0 },
    layered: { ...start, layer_kg_m3: 1 },
  };
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={begun && !over} onRunningChange={go} />
          <RestartButton onClick={back} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {BOATS.map((boat) => (
            <Button key={boat} variant="secondary" size="sm" onClick={() => change(boats[boat])}>
              {p(`play.boats.${boat}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BalanceChart curves={[{ key: "now", setup, ballast_kg: run.state.ballast_kg, hue: 1 }]} now={run.state} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("play.ballast")}
            unit="kg"
            value={target}
            min={BALLAST_KG[0]}
            max={BALLAST_KG[1]}
            step={10}
            digits={0}
            hint={p("play.ballast_hint")}
            onChange={(v) => fill(clamp(v, BALLAST_KG))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SubmarineSliders setup={setup} onSetup={change} />
          <SubmarineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
