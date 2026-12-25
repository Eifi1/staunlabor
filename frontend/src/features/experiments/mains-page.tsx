import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MainsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mains";
import { ExhibitFrame } from "./exhibit-frame";
import { MainsComputed, MainsModel, MainsTrick } from "./mains-sections";
import { FrequencyChart, SceneView, SharesChart } from "./mains-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, run, STEP_S, type GridFigures, type Moment, type Setup } from "./simulate/mains";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: what drops out, the load and the reserve in GW, the starting time and the reserve's in s. */
const MISSING = { lowest: 0, highest: 6 } as const;
const LOAD = { lowest: 150, highest: 450 } as const;
const START = { lowest: 3, highest: 15 } as const;
const RESERVE = { lowest: 0, highest: 6 } as const;
const RAMP = { lowest: 2, highest: 30 } as const;

/** What is shown after the loss, s, how many times as fast as real, and how many steps lie between two points
 *  of the curves: either takes a quarter of a minute to watch. */
const WINDOWS = {
  minute: { seconds: 60, speed: 4, every: 4 },
  quarter: { seconds: 900, speed: 60, every: 40 },
} as const;
type Window = keyof typeof WINDOWS;

/** The preview starts these seconds after the loss, and begins again after so many of the grid's. */
const PREVIEW = { from: 4, loop: 72 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    missing_gw: settingNumber(setting, "missing_gw", current.missing_gw),
    load_gw: settingNumber(setting, "load_gw", current.load_gw),
    start_s: settingNumber(setting, "start_s", current.start_s),
    reserve_gw: settingNumber(setting, "reserve_gw", current.reserve_gw),
    ramp_s: settingNumber(setting, "ramp_s", current.ramp_s),
    secondary: setting.secondary !== "off",
  };
}

/** The moment `t` seconds after the loss, between the two points of the run beside it. */
function momentAt(moments: readonly Moment[], every: number, t: number): Moment {
  const last = moments[moments.length - 1];
  if (t >= last.t) return last;
  const i = Math.min(moments.length - 2, Math.floor(t / (every * STEP_S)));
  const [a, b] = [moments[i], moments[i + 1]];
  const share = clamp((t - a.t) / (b.t - a.t), 0, 1);
  const mix = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  return {
    t,
    deviation_hz: mix("deviation_hz"),
    wheels_gw: mix("wheels_gw"),
    loads_gw: mix("loads_gw"),
    primary_gw: mix("primary_gw"),
    secondary_gw: mix("secondary_gw"),
    cycles: mix("cycles"),
  };
}

/**
 * Fifty times a second (`experiments.mains`): a continent's grid loses a power station, and its wheels, its
 * loads and its reserves make up for it one after the other, from the browser port (`simulate/mains.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MainsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mains as MainsRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="mains"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mains.at.wheels")}</p>
          <p>{t("experiments.mains.at.balance")}</p>
          <p>{t("experiments.mains.at.you")}</p>
        </>
      }
      whatHappens={<MainsModel />}
      computed={<MainsComputed />}
      sweetSpot={<MainsTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MainsPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The first minute after the loss, again and again, for the overview. */
export function MainsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mains as MainsRequest | undefined;
  return start ? <MainsPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told of the whole quarter hour: how low it falls, who stops it and where it ends. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: GridFigures,
  locale: string,
) {
  const hz = (v: number) => formatNumber(v, 3, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.mains.play.status.${key}`, values);
  if (setup.missing_gw === 0) return s("none");
  if (shown.shed_s !== null) return s("shed", { s: formatNumber(shown.shed_s, 0, locale) });
  const low = hz(shown.lowest_hz);
  const steady = shown.steady_hz;
  const alone = setup.reserve_gw === 0;
  if (!setup.secondary && steady !== null) return s(alone ? "loads" : "stays", { low, steady: hz(steady) });
  // Higher than where the first reserve would have left it: the second one turned it round.
  if (steady === null || alone || shown.lowest_hz > steady + 5e-4) return s("late", { low });
  return s("back", { low, steady: hz(steady) });
}

/** What drops out, the load, the turning masses and the reserve. */
function MainsSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mains.play.${key}`);
  return (
    <>
      <SliderField
        label={p("missing")}
        unit="GW"
        value={setup.missing_gw}
        min={MISSING.lowest}
        max={MISSING.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("missing_hint")}
        onChange={(v) => onSetup({ missing_gw: clamp(v, MISSING.lowest, MISSING.highest) })}
      />
      <SliderField
        label={p("start")}
        unit="s"
        value={setup.start_s}
        min={START.lowest}
        max={START.highest}
        step={0.1}
        digits={1}
        marks={[5, 10]}
        hint={p("start_hint")}
        onChange={(v) => onSetup({ start_s: clamp(v, START.lowest, START.highest) })}
      />
      <SliderField
        label={p("reserve")}
        unit="GW"
        value={setup.reserve_gw}
        min={RESERVE.lowest}
        max={RESERVE.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("reserve_hint")}
        onChange={(v) => onSetup({ reserve_gw: clamp(v, RESERVE.lowest, RESERVE.highest) })}
      />
      <SliderField
        label={p("ramp")}
        unit="s"
        value={setup.ramp_s}
        min={RAMP.lowest}
        max={RAMP.highest}
        step={1}
        digits={0}
        marks={[5, 30]}
        hint={p("ramp_hint")}
        onChange={(v) => onSetup({ ramp_s: clamp(v, RAMP.lowest, RAMP.highest) })}
      />
      <SliderField
        label={p("load")}
        unit="GW"
        value={setup.load_gw}
        min={LOAD.lowest}
        max={LOAD.highest}
        step={1}
        digits={0}
        marks={[150, 300]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ load_gw: clamp(v, LOAD.lowest, LOAD.highest) })}
      />
    </>
  );
}

/** What happens over the quarter hour, in words and in numbers. */
function MainsReadout({ setup, shown }: { setup: Setup; shown: GridFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mains.play.${key}`, o);
  // A frequency that only creeps down to where it stays has no lowest moment worth a time.
  const dips = shown.steady_hz === null || Math.abs(shown.lowest_hz - shown.steady_hz) > 5e-4;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "rate", label: p("rate"), value: 1000 * shown.rate_hz_s, digits: 0, unit: "mHz/s" },
          {
            key: "lowest",
            label: p("lowest"),
            value: shown.lowest_hz,
            digits: 2,
            unit: "Hz",
            note: dips ? p("lowest_note", { s: formatNumber(shown.lowest_s, 0, locale) }) : undefined,
          },
          {
            key: "steady",
            label: p("steady"),
            value: shown.steady_hz,
            digits: 2,
            unit: "Hz",
            note: shown.steady_hz === null ? p("steady_none") : undefined,
          },
          {
            key: "clock",
            label: p("clock"),
            value: shown.clock_s,
            digits: 1,
            unit: "s",
            note: shown.shed_s === null ? p("clock_note") : p("clock_shed"),
          },
          { key: "store", label: p("store"), value: setup.start_s / 2, digits: 1, unit: "s", note: p("store_note") },
          { key: "lamp", label: p("lamp"), value: 1e9 * shown.lamp_hz, digits: 1, unit: "nHz", note: p("lamp_note") },
        ]}
      />
    </>
  );
}

/** Whether the second reserve works, and how much of the time after the loss is shown. */
function MainsChoices({
  secondary,
  onSecondary,
  window,
  onWindow,
}: {
  secondary: boolean;
  onSecondary: (on: boolean) => void;
  window: Window;
  onWindow: (next: Window) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mains.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("window")}
        labelPlacement="above"
        size="sm"
        value={window}
        onChange={onWindow}
        options={[
          { value: "minute", label: p("window_minute") },
          { value: "quarter", label: p("window_quarter") },
        ]}
      />
      <ToggleGroup
        label={p("second")}
        labelPlacement="above"
        size="sm"
        value={secondary ? "on" : "off"}
        onChange={(v: string) => onSecondary(v === "on")}
        options={[
          { value: "on", label: p("second_on") },
          { value: "off", label: p("second_off") },
        ]}
      />
    </div>
  );
}

function MainsPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [window, setWindow] = useState<Window>("minute");
  // Seconds after the loss; for a reader who asked for reduced motion the run stands at its end.
  const [clock, setClock] = useState(() => (preview ? PREVIEW.from : startsRunning() ? 0 : Infinity));
  const { seconds, speed, every } = WINDOWS[window];
  const moments = useMemo(() => run(setup, seconds, every), [setup, seconds, every]);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = moments[moments.length - 1].t;
  const now = momentAt(moments, every, Math.min(clock, end));

  useFrameLoop(running, (dt) => {
    const next = clock + dt * speed;
    if (preview) {
      setClock(next % PREVIEW.loop);
    } else if (next < end) {
      setClock(next);
    } else {
      setClock(Infinity);
      setRunning(false);
    }
  });

  /** From the loss on again; for a reader who asked for reduced motion straight to the end. */
  const begin = () => {
    setClock(startsRunning() ? 0 : Infinity);
    setRunning(startsRunning());
  };
  const change = (next: Partial<Setup>) => {
    begin();
    onSetup?.({ ...setup, ...next });
  };

  // A check case's "Set it up": its grid, from the loss on.
  useCheckSetting("mains", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} moments={moments} now={now} strobe={window === "minute"} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.mains.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={setup.missing_gw >= MISSING.highest}
            onClick={() => change({ missing_gw: clamp(setup.missing_gw + 1, MISSING.lowest, MISSING.highest) })}
          >
            {p("more")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // At its end the run starts over.
              if (on && clock >= end) setClock(0);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MainsChoices
            secondary={setup.secondary}
            onSecondary={(secondary) => change({ secondary })}
            window={window}
            onWindow={(next) => {
              setWindow(next);
              begin();
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(window === "minute" ? "caption" : "caption_quarter")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FrequencyChart moments={moments} now={now} steady={shown.steady_hz} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mains.chart.frequency_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SharesChart moments={moments} now={now} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mains.chart.shares_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MainsSliders setup={setup} onSetup={change} />
          <MainsReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
