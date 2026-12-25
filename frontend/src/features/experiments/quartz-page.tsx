import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuartzRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quartz";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { QuartzComputed, QuartzModel, QuartzTrick } from "./quartz-sections";
import { RateChart, SceneView } from "./quartz-views";
import { figures, STAGES, trimmedLengthM, TURNOVER_C, type QuartzFigures, type Watch } from "./simulate/quartz";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends; every thickness between them can be trimmed within the lengths. */
const TEMPERATURE_C = { lowest: -10, highest: 60 } as const;
const LENGTH_MM = { lowest: 2.5, highest: 4.5 } as const;
const THICKNESS_MM = { lowest: 0.25, highest: 0.5 } as const;
const HALVINGS = { lowest: 13, highest: 17 } as const;
/** How many times slower than life the watch is shown: at the last, a swing takes a second. */
const SLOWER = [1, 1024, 32768] as const;
type Slower = (typeof SLOWER)[number];
/** The watch's age as the preview begins, s: its hand and the true one well round the face. */
const PREVIEW_FROM_S = 8.2;
/** A gain below this many seconds in thirty days counts as right on the status line. */
const RIGHT_MONTH_S = 0.5;
/** Beyond this share of a second a step the line speaks of the steps, not of the day. */
const COARSE = 0.01;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The watch a check case asks for, over the reader's. */
function watchFrom(watch: Watch, setting: CheckSetting): Watch {
  const n = (key: keyof Watch) => settingNumber(setting, key, watch[key]);
  return {
    length_m: n("length_m"),
    thickness_m: n("thickness_m"),
    temperature_c: n("temperature_c"),
    stages: Math.round(n("stages")),
  };
}

/**
 * The tuning fork in the watch (`experiments.quartz`): a fork of quartz swings 32,768
 * times a second, fifteen switches halve the beat, and the hand steps once a second, from
 * the browser port (`simulate/quartz.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function QuartzPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.quartz as QuartzRequest | undefined) ?? null;
  const [chosen, setWatch] = useState<Watch | null>(null);
  const watch = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="quartz"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quartz.at.watch")}</p>
          <p>{t("experiments.quartz.at.push")}</p>
          <p>{t("experiments.quartz.at.look")}</p>
        </>
      }
      whatHappens={<QuartzModel />}
      computed={<QuartzComputed />}
      sweetSpot={<QuartzTrick />}
    >
      {defaults.isPending || !watch ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuartzPlay watch={watch} onWatch={setWatch} />
      )}
    </ExhibitFrame>
  );
}

/** The page's watch running in real time, for the overview. */
export function QuartzPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quartz as QuartzRequest | undefined;
  return start ? <QuartzLoop watch={start} paused={paused} /> : <PreviewPending />;
}

function QuartzLoop({ watch, paused }: { watch: Watch; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [timeS, setTimeS] = useState(PREVIEW_FROM_S);
  useFrameLoop(running, (dt) => setTimeS((s) => s + dt));
  // Drawn as running even when held, so the fast lamps stand half lit on a still card too.
  return <SceneView watch={watch} timeS={timeS} slow={1} running />;
}

type Say = (key: string, values?: Record<string, string>) => string;

/** What the reader is told: how the watch goes, by the step, the day or the month. */
function statusOf(say: Say, watch: Watch, shown: QuartzFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(Math.abs(v), digits, locale);
  const way = shown.gain_day_s > 0 ? "gains" : "loses";
  if (Math.abs(shown.steps_hz - 1) > COARSE) {
    return say(shown.steps_hz > 1 ? "fast" : "slow", { steps: n(shown.steps_hz, 3) });
  }
  if (Math.abs(shown.gain_month_s) < RIGHT_MONTH_S) {
    return say("right", { n: String(watch.stages), hz: n(shown.hz, 0) });
  }
  if (Math.abs(shown.gain_day_s) >= 10) return say(`${way}_day`, { s: n(shown.gain_day_s, 0) });
  return say(`${way}_month`, { s: n(shown.gain_month_s, 1) });
}

/** The four sliders. */
function QuartzSliders({ watch, onWatch }: { watch: Watch; onWatch: (next: Watch) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quartz.play.${key}`);
  const set = (next: Partial<Watch>) => onWatch({ ...watch, ...next });
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={watch.temperature_c}
        min={TEMPERATURE_C.lowest}
        max={TEMPERATURE_C.highest}
        step={1}
        digits={0}
        marks={[TURNOVER_C]}
        hint={p("temperature_hint")}
        onChange={(v) => set({ temperature_c: clamp(v, TEMPERATURE_C) })}
      />
      <SliderField
        label={p("length")}
        unit="mm"
        value={watch.length_m * 1000}
        min={LENGTH_MM.lowest}
        max={LENGTH_MM.highest}
        step={0.001}
        digits={3}
        hint={p("length_hint")}
        onChange={(v) => set({ length_m: clamp(v, LENGTH_MM) / 1000 })}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={watch.thickness_m * 1000}
        min={THICKNESS_MM.lowest}
        max={THICKNESS_MM.highest}
        step={0.001}
        digits={3}
        hint={p("thickness_hint")}
        onChange={(v) => set({ thickness_m: clamp(v, THICKNESS_MM) / 1000 })}
      />
      <SliderField
        label={p("stages")}
        unit=""
        value={watch.stages}
        min={HALVINGS.lowest}
        max={HALVINGS.highest}
        step={1}
        digits={0}
        marks={[STAGES]}
        hint={p("stages_hint")}
        onChange={(v) => set({ stages: Math.round(clamp(v, HALVINGS)) })}
      />
    </>
  );
}

/** The status line and the figures. */
function QuartzReadout({ watch, shown }: { watch: Watch; shown: QuartzFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.quartz.play.${key}`, values);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, values) => p(`status.${key}`, values), watch, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "hz", label: p("hz_tile"), value: shown.hz, digits: 1, unit: "Hz" },
          { key: "steps", label: p("steps_tile"), value: shown.steps_hz, digits: 3, unit: "Hz" },
          { key: "day", label: p("day_tile"), value: shown.gain_day_s, digits: 2, unit: "s", note: p("gain_note") },
          { key: "month", label: p("month_tile"), value: shown.gain_month_s, digits: 1, unit: "s" },
          { key: "shift", label: p("shift_tile"), value: shown.shift_ppm, digits: 2, unit: "ppm", note: p("ppm_note") },
          { key: "trimmed", label: p("trimmed_tile"), value: shown.trimmed_m * 1000, digits: 3, unit: "mm" },
          { key: "nm", label: p("nm_tile"), value: shown.ppm_m * 1e9, digits: 2, unit: "nm" },
        ]}
      />
    </>
  );
}

function QuartzPlay({ watch, onWatch }: { watch: Watch; onWatch: (next: Watch) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [slower, setSlower] = useState<Slower>(1);
  const [timeS, setTimeS] = useState(0);
  const shown = figures(watch);
  const p = (key: string) => t(`experiments.quartz.play.${key}`);

  useFrameLoop(running, (dt) => setTimeS((s) => s + dt / slower));

  /** Any change sets both hands back to the top, so that they part from there. */
  const change = (next: Watch) => {
    setTimeS(0);
    onWatch(next);
  };

  // A check case's "Set it up": its fork, temperature and halvings, in real time.
  useCheckSetting("quartz", (setting) => {
    change(watchFrom(watch, setting));
    setSlower(1);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTimeS(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SLOWER} value={slower} onChange={setSlower} labelOf={(v) => p(`speeds.${v}`)} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...watch, length_m: trimmedLengthM(watch.thickness_m), stages: STAGES })}
          >
            {p("trim")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView watch={watch} timeS={timeS} slow={slower} running={running} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart temperatureC={watch.temperature_c} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.quartz.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QuartzSliders watch={watch} onWatch={change} />
          <QuartzReadout watch={watch} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
