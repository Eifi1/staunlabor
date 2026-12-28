import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RiverwaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/riverwave";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RiverwaveComputed, RiverwaveModel, RiverwaveTrick } from "./riverwave-sections";
import { REACH_M, SceneView, SpeedChart } from "./riverwave-views";
import {
  drift,
  figures,
  FIRST_M,
  FLOW_M2_S,
  LAST_M,
  LEVEL_M,
  moment,
  RAMP_M,
  water,
  type Moment,
  type Setup,
  type WaveFigures,
} from "./simulate/riverwave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's clock runs at half the river's pace; a frame that came late moves the water by no more than this, s. */
const PACE = 0.5;
const LONGEST_FRAME_S = 0.1;
/** Two speeds nearer than this, m/s, are the same to the eye; and how near its place the wave then stands, m. */
const SAME_M_S = 0.01;
const NEAR_M = 0.05;
/** For a reader who asked for reduced motion: how long the wave is given at once to find its place, s. */
const SETTLES_S = 600;
/** The flecks of foam at the start, evenly along the river. */
const FLECKS: readonly number[] = Array.from({ length: 15 }, (_, i) => REACH_M.from + 0.7 * i);

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

type State = "drowned" | "swept" | "stands" | "creeps" | "climbs" | "falls";

/** What the wave is doing at `front`: over the sill, off the ramp, at rest, or on its way up or down the river. */
function stateOf(front: number, at: Moment, shown: WaveFigures): State {
  const gain = at.wave_m_s - at.water_m_s;
  if (front <= FIRST_M && gain >= 0) return "drowned";
  if (front >= LAST_M && gain < 0) return "swept";
  if (Math.abs(gain) < SAME_M_S) {
    return shown.stands_m !== null && Math.abs(front - shown.stands_m) < NEAR_M ? "stands" : "creeps";
  }
  return gain > 0 ? "climbs" : "falls";
}

/**
 * The standing wave in the river (`experiments.riverwave`): a wave that runs upstream as fast as the water comes down a ramp, from the browser
 * port (`simulate/riverwave.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RiverwavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.riverwave as RiverwaveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="riverwave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.riverwave.at.river")}</p>
          <p>{t("experiments.riverwave.at.page")}</p>
        </>
      }
      whatHappens={<RiverwaveModel />}
      computed={<RiverwaveComputed />}
      sweetSpot={<RiverwaveTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RiverwavePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wave running up the ramp to its place and the river streaming on through it, for the overview. */
export function RiverwavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.riverwave as RiverwaveRequest | undefined;
  return start ? <RiverwavePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The lowest and highest level at which the wave stands, rounded inwards, so that a level named here holds it. */
const levelsOf = (shown: WaveFigures) => ({
  lowest: Math.ceil(100 * shown.lowest_m) / 100,
  highest: Math.floor(100 * shown.highest_m) / 100,
});

/** What is happening now, and the sentence of the wave on its way up with the numbers it has below the ramp, its widest. */
function useStatus(setup: Setup, state: State, at: Moment, shown: WaveFigures) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 2, locale);
  const say = (key: State, values: Record<string, string>) => t(`experiments.riverwave.play.status.${key}`, values);
  const speeds = ({ wave_m_s, water_m_s }: Moment) => ({ wave: n(wave_m_s), water: n(water_m_s) });
  const { lowest, highest } = levelsOf(shown);
  const values = { ...speeds(at), lowest: n(lowest), highest: n(highest) };
  return { status: say(state, values), widest: [say("climbs", speeds(moment(setup, LAST_M)))] };
}

/** The river's flow, its level below the ramp and the ramp's fall. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.riverwave.play.${key}`);
  return (
    <>
      <SliderField
        label={p("level")}
        unit="m"
        value={setup.level_m}
        min={LEVEL_M[0]}
        max={LEVEL_M[1]}
        step={0.01}
        digits={2}
        marks={[1.5]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_m: clamp(v, LEVEL_M) })}
      />
      <SliderField
        label={p("flow")}
        unit="m²/s"
        value={setup.flow_m2_s}
        min={FLOW_M2_S[0]}
        max={FLOW_M2_S[1]}
        step={0.05}
        digits={2}
        marks={[2]}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_m2_s: clamp(v, FLOW_M2_S) })}
      />
      <SliderField
        label={p("ramp")}
        unit="m"
        value={setup.ramp_m}
        min={RAMP_M[0]}
        max={RAMP_M[1]}
        step={0.05}
        digits={2}
        marks={[0.8]}
        hint={p("ramp_hint")}
        onChange={(v) => onChange({ ramp_m: clamp(v, RAMP_M) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: WaveFigures }) {
  const { t } = useTranslation();
  const { lowest, highest } = levelsOf(shown);
  const tile = (key: string, value: number | null, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.riverwave.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("lowest", lowest, 2, "m"),
        tile("highest", highest, 2, "m"),
        tile("step", shown.step_m, 2, "m"),
        tile("froude", shown.froude, 2),
        tile("power", shown.power_kw_m, 1, "kW/m"),
      ]}
    />
  );
}

function RiverwavePlay({ start, preview = false, paused = false }: { start: RiverwaveRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>({
    flow_m2_s: start.flow_m2_s,
    level_m: start.level_m,
    ramp_m: start.ramp_m,
  });
  const [front, setFront] = useState(start.front_m);
  const [flecks, setFlecks] = useState(FLECKS);
  const shown = figures(setup);
  const at = moment(setup, front);
  const state = stateOf(front, at, shown);
  const { status, widest } = useStatus(setup, state, at, shown);

  useFrameLoop(running, (frame) => {
    const dt = PACE * Math.min(LONGEST_FRAME_S, frame);
    setFront(drift(setup, front, dt));
    setFlecks(
      flecks.map((x) => {
        const next = x + dt * water(setup, front, x).speed_m_s;
        return next > REACH_M.to ? REACH_M.from : next;
      }),
    );
  });

  /** Starts or stops. For a reader who asked for reduced motion the wave goes straight to where it ends up. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setFront((x) => drift(setup, x, SETTLES_S));
      return;
    }
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its river with the wave at its place, at rest.
  useCheckSetting("riverwave", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup({
      flow_m2_s: settingNumber(setting, "flow_m2_s", setup.flow_m2_s),
      level_m: settingNumber(setting, "level_m", setup.level_m),
      ramp_m: settingNumber(setting, "ramp_m", setup.ramp_m),
    });
    setFront(settingNumber(setting, "front_m", start.front_m));
    return true;
  });

  const gone = state === "drowned" || state === "swept";
  const scene = <SceneView setup={setup} front={front} at={at} flecks={flecks} gone={gone} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.riverwave.play.${key}`);
  const middle = Math.round(50 * (shown.lowest_m + shown.highest_m)) / 100;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={front !== start.front_m} onRunningChange={go} />
          <RestartButton onClick={() => setFront(start.front_m)} onRunningChange={go} />
          <Button variant="secondary" size="sm" onClick={() => change({ level_m: middle })}>
            {p("bring_back")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SpeedChart setup={setup} shown={shown} front={front} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
