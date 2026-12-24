import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GovernorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/governor";
import { ExhibitFrame } from "./exhibit-frame";
import { GovernorComputed, GovernorModel, GovernorTrick } from "./governor-sections";
import { FunnelChart, SceneView, SpeedChart, TRACE_S, type Moment } from "./governor-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { atRest, figures, rpm, step, type GovernorFigures, type Setup, type State } from "./simulate/governor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the load and the lever in per cent, the brake, 1/s, the flywheel, s. */
const LOAD = { lowest: 10, highest: 90, step: 20 } as const;
const GAIN = { lowest: 2, highest: 20 } as const;
const BRAKE = { lowest: 0, highest: 6 } as const;
const WHEEL = { lowest: 2, highest: 20 } as const;
/** The preview's load goes to and fro between these every so many seconds, on a livelier lever. */
const PREVIEW = { light: 0.2, heavy: 0.75, every: 5, gain: 4.5 } as const;
/** The curve keeps a point every so many seconds. */
const TRACE_STEP_S = 0.05;
/** What every change gives the arms, rad/s: at rest to the last digit even an eager governor would stand still. */
const NUDGE = 0.02;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The live run: where it stands, its time in seconds and its last half minute. */
interface Run {
  y: State;
  seconds: number;
  trace: readonly Moment[];
}

/** A run begun at `y`, its curve level for the half minute before. */
const begun = (y: State): Run => ({
  y,
  seconds: 0,
  trace: [
    [-TRACE_S, rpm(y[2])],
    [0, rpm(y[2])],
  ],
});

/** The arms given a nudge. */
const nudged = ([phi, turning, ...rest]: State): State => [phi, turning + NUDGE, ...rest];

/** `seconds` on, a point of the curve every `TRACE_STEP_S`. */
function onward(s: Setup, from: Run, seconds: number): Run {
  let { y } = from;
  const trace = [...from.trace];
  const pieces = Math.max(1, Math.round(seconds / TRACE_STEP_S));
  for (let i = 1; i <= pieces; i++) {
    y = step(s, y, seconds / pieces);
    // The newest point moves along until it is a whole step from the one before it.
    const { length } = trace;
    if (length > 2 && trace[length - 1][0] - trace[length - 2][0] < TRACE_STEP_S) trace.pop();
    trace.push([from.seconds + (i * seconds) / pieces, rpm(y[2])]);
  }
  const now = from.seconds + seconds;
  // One point from before the window stays, so the curve reaches its edge.
  const first = trace.findIndex(([at]) => at > now - TRACE_S);
  return { y, seconds: now, trace: trace.slice(Math.max(0, first - 1)) };
}

/** The setup a check case asks for, over the reader's; the runaway leaves the flap where it says. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    load: settingNumber(setting, "load", current.load),
    gain: settingNumber(setting, "gain", current.gain),
    friction: settingNumber(setting, "friction", current.friction),
    spin_up_s: settingNumber(setting, "spin_up_s", current.spin_up_s),
    regulated: setting.governor !== "off",
  };
}

/**
 * The balls that throttle the steam (`experiments.governor`): a steam engine whose load the reader
 * changes, two whirling balls that work its steam flap, and a lever that makes them gentle or eager,
 * from the browser port (`simulate/governor.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function GovernorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.governor as GovernorRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="governor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.governor.at.engine")}</p>
          <p>{t("experiments.governor.at.balls")}</p>
          <p>{t("experiments.governor.at.you")}</p>
        </>
      }
      whatHappens={<GovernorModel />}
      computed={<GovernorComputed />}
      sweetSpot={<GovernorTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GovernorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The balls rising and sinking as the load comes and goes, for the overview. */
export function GovernorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.governor as GovernorRequest | undefined;
  return start ? (
    <GovernorPlay setup={{ ...start, gain: PREVIEW.gain, load: PREVIEW.light }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: where the engine settles, that it hunts, or that nothing holds it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: GovernorFigures,
  valve: number,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.governor.play.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (!setup.regulated) {
    const values = { valve: n(100 * valve), load: n(100 * setup.load) };
    if (Math.abs(valve - setup.load) < 0.005) return s("free_even");
    return s(valve > setup.load ? "free_up" : "free_down", values);
  }
  return s(shown.settles ? "calm" : "hunts", { load: n(100 * setup.load), rpm: n(shown.speed_rpm, 1) });
}

/** The load, the lever, the brake on the arms and the flywheel. */
function GovernorSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.governor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="%"
        value={setup.load * 100}
        min={LOAD.lowest}
        max={LOAD.highest}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ load: clamp(v, LOAD.lowest, LOAD.highest) / 100 })}
      />
      <SliderField
        label={p("gain")}
        unit="%"
        value={setup.gain}
        min={GAIN.lowest}
        max={GAIN.highest}
        step={0.1}
        digits={1}
        marks={[3, 12]}
        hint={p("gain_hint")}
        disabled={!setup.regulated}
        onChange={(v) => onSetup({ gain: clamp(v, GAIN.lowest, GAIN.highest) })}
      />
      <SliderField
        label={p("brake")}
        unit="1/s"
        value={setup.friction}
        min={BRAKE.lowest}
        max={BRAKE.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("brake_hint")}
        onChange={(v) => onSetup({ friction: clamp(v, BRAKE.lowest, BRAKE.highest) })}
      />
      <SliderField
        label={p("wheel")}
        unit="s"
        value={setup.spin_up_s}
        min={WHEEL.lowest}
        max={WHEEL.highest}
        step={0.1}
        digits={1}
        marks={[4]}
        hint={p("wheel_hint")}
        onChange={(v) => onSetup({ spin_up_s: clamp(v, WHEEL.lowest, WHEEL.highest) })}
      />
    </>
  );
}

/** What is seen, the numbers of this moment and those of the setting. */
function GovernorReadout({ setup, shown, now }: { setup: Setup; shown: GovernorFigures; now: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.governor.play.${key}`, o);
  const [phi, , omega, valve] = now;
  const tied = setup.regulated;
  const edge = shown.gain_edge;
  const never = edge !== null && edge >= GAIN.highest;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, valve, locale)}
      </p>
      <Figures
        tiles={[
          { key: "now", label: p("now"), value: rpm(omega), digits: 1, unit: "1/min" },
          { key: "angle", label: p("angle"), value: (phi * 180) / Math.PI, digits: 0, unit: "°" },
          { key: "light", label: p("light"), value: tied ? shown.light_rpm : null, digits: 1, unit: "1/min" },
          { key: "heavy", label: p("heavy"), value: tied ? shown.heavy_rpm : null, digits: 1, unit: "1/min" },
          {
            key: "edge",
            label: p("edge"),
            value: tied && !never ? edge : null,
            digits: 1,
            unit: "%",
            note: tied && never ? p("edge_never") : tied && edge === null ? p("edge_always") : undefined,
          },
          {
            key: "fade",
            label: p("fade"),
            value: tied ? shown.fade_s : null,
            digits: 1,
            unit: "s",
            note: tied ? p(shown.settles ? "fade_note" : "fade_never") : undefined,
          },
        ]}
      />
    </>
  );
}

function GovernorPlay({
  setup: asked,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>(() => begun(atRest(asked)));
  const heavy = preview && Math.floor(run.seconds / PREVIEW.every) % 2 === 1;
  const setup = useMemo(() => (heavy ? { ...asked, load: PREVIEW.heavy } : asked), [asked, heavy]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setRun(onward(setup, run, dt)));

  /** Another load, lever, brake or flywheel: a running engine takes it up as it goes, one that is
   *  paused is shown half a minute later. */
  const change = (next: Partial<Setup>) => {
    const wanted = { ...asked, ...next };
    const from = { ...run, y: nudged(run.y) };
    setRun(running ? from : onward(wanted, from, TRACE_S));
    onSetup?.(wanted);
  };

  // A check case's "Set it up": settled at its load, or the governor off and the flap where the case says.
  useCheckSetting("governor", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(asked, setting);
    const [phi, turning, omega, valve, turned] = atRest(next);
    const from = begun(nudged([phi, turning, omega, settingNumber(setting, "valve", valve), turned]));
    setRun(running ? from : onward(next, from, TRACE_S));
    onSetup(next);
    return true;
  });

  const scene = <SceneView setup={setup} now={run.y} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.governor.play.${key}`);
  const percent = Math.round(setup.load * 100);
  const loadBy = (more: number) => change({ load: clamp(percent + more, LOAD.lowest, LOAD.highest) / 100 });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={percent >= LOAD.highest} onClick={() => loadBy(LOAD.step)}>
            {p("more")}
          </Button>
          <Button variant="secondary" size="sm" disabled={percent <= LOAD.lowest} onClick={() => loadBy(-LOAD.step)}>
            {p("less")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRun(begun(nudged(atRest(setup))))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("governor")}
            labelPlacement="above"
            size="sm"
            value={setup.regulated ? "on" : "off"}
            onChange={(v: string) => change({ regulated: v === "on" })}
            options={[
              { value: "on", label: p("governor_on") },
              { value: "off", label: p("governor_off") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart trace={run.trace} target={setup.regulated ? shown.speed_rpm : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.governor.chart.trace_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FunnelChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.governor.chart.funnel_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GovernorSliders setup={setup} onSetup={change} />
          <GovernorReadout setup={setup} shown={shown} now={run.y} />
        </div>
      </div>
    </WidgetCard>
  );
}
