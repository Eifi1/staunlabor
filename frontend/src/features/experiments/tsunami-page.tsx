import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { TsunamiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tsunami";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  crossing,
  depthAt,
  figures,
  OCEAN_KM,
  SMALL,
  speed,
  type Crossing,
  type Tsunami,
  type TsunamiFigures,
} from "./simulate/tsunami";
import { SIDE } from "./stage";
import { TsunamiComputed, TsunamiModel, TsunamiTrick } from "./tsunami-sections";
import { crestCell, kmh, LevelView, SeaView } from "./tsunami-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole run in the drawing, in seconds; the preview's, which stands still a while at its end. */
const RUN_S = 16;
const PREVIEW_LOOP = 1.12;
/** The sliders' ends: the depths in m, the rise in km, the crest in m, the period in minutes. */
const SEA = { lowest: 2000, highest: 6000 } as const;
const COAST = { lowest: 10, highest: 200 } as const;
const RISE = { lowest: 0, highest: 400 } as const;
const HEIGHT = { lowest: 0.1, highest: 2 } as const;
const PERIOD = { lowest: 10, highest: 60 } as const;
/** From this share of the crest on, the status tells of the part that ran back. */
const TOLD_BACK = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Decimals for three figures of a value, at most four. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(v) || 1)), 0, 4);

/** The wave a check case asks for; what it does not name stays as it is. */
function trialFrom(current: Tsunami, setting: CheckSetting): Tsunami {
  const n = (key: Exclude<keyof Tsunami, "trough_first">) => settingNumber(setting, key, current[key]);
  return {
    sea_m: n("sea_m"),
    coast_m: n("coast_m"),
    rise_km: n("rise_km"),
    height_m: n("height_m"),
    period_min: n("period_min"),
    trough_first: false,
  };
}

/**
 * The wave nobody notices at sea (`experiments.tsunami`): one tsunami wave from
 * the deep sea up the rising floor to the coast, the ship it lifts and the coast
 * it reaches, from the browser port (`simulate/tsunami.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TsunamiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tsunami as TsunamiRequest | undefined;
  const [chosen, setTrial] = useState<Tsunami | null>(null);
  const trial = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tsunami"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tsunami.at.sea")}</p>
          <p>{t("experiments.tsunami.at.coast")}</p>
          <p>{t("experiments.tsunami.at.page")}</p>
        </>
      }
      whatHappens={<TsunamiModel />}
      computed={<TsunamiComputed />}
      sweetSpot={<TsunamiTrick trial={start ?? null} />}
    >
      {defaults.isPending || !trial ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TsunamiPlay trial={trial} onTrial={setTrial} />
      )}
    </ExhibitFrame>
  );
}

/** The wave's way from the deep sea to the coast, again and again, for the overview. */
export function TsunamiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tsunami as TsunamiRequest | undefined;
  if (!start) return <PreviewPending />;
  return <TsunamiPlay trial={start} preview paused={paused} />;
}

/** What the reader is told as the wave runs: at sea, on the rise, off the coast, and at the end what it brought. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  trial: Tsunami,
  run: Crossing,
  shown: TsunamiFigures,
  step: number,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.tsunami.play.status.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 2);
  const crest = crestCell(trial, run, step);
  if (step === 0) return s("start", { depth: formatNumber(trial.sea_m, 0, locale) });
  if (step === run.levels.length - 1) {
    const told = [
      s("done", {
        crest: n(shown.crest_m),
        times: n(shown.crest_m / trial.height_m),
        water: formatNumber(Number(shown.water_m3.toPrecision(2)), 0, locale),
      }),
    ];
    if (shown.back_m >= TOLD_BACK * trial.height_m) told.push(s("back", { back: n(shown.back_m) }));
    if (shown.share > SMALL) told.push(s("steep", { share: formatNumber(100 * shown.share, 0, locale) }));
    return told.join(" ");
  }
  const km = run.x_km[clamp(crest, 0, run.x_km.length - 1)];
  if (km <= OCEAN_KM) return s("sea", { kmh: kmh(shown.sea_speed, locale), lift: n(1000 * shown.lift) });
  const depth = depthAt(trial, km);
  if (km < OCEAN_KM + trial.rise_km)
    return s("rise", { depth: formatSig(depth, locale, 2), kmh: kmh(speed(depth), locale) });
  return s("strip", {
    kmh: kmh(shown.coast_speed, locale),
    length: n(shown.coast_length_km),
    before: formatSig(shown.sea_length_km, locale, 3),
  });
}

/** What the wave is like out at sea, and the floor it comes over. */
function TsunamiSliders({
  trial,
  onTrial,
  minutes,
  most,
  onMinutes,
}: {
  trial: Tsunami;
  onTrial: (next: Tsunami) => void;
  minutes: number;
  /** How many minutes the whole run lasts. */
  most: number;
  onMinutes: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tsunami.play.${key}`);
  const field = (
    key: Exclude<keyof Tsunami, "trough_first">,
    unit: string,
    ends: { lowest: number; highest: number },
    step: number,
    digits: number,
    log = false,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={trial[key]}
      min={ends.lowest}
      max={ends.highest}
      step={step}
      digits={digits}
      log={log}
      hint={p(`${key}_hint`)}
      onChange={(v) => onTrial({ ...trial, [key]: clamp(v, ends.lowest, ends.highest) })}
    />
  );
  return (
    <>
      <SliderField
        label={p("minutes")}
        unit="min"
        value={minutes}
        min={0}
        max={most}
        step={1}
        digits={0}
        hint={p("minutes_hint")}
        onChange={(v) => onMinutes(clamp(v, 0, most))}
      />
      {field("coast_m", "m", COAST, 1, 0, true)}
      {field("rise_km", "km", RISE, 10, 0)}
      {field("height_m", "m", HEIGHT, 0.1, 1)}
      {field("period_min", "min", PERIOD, 1, 0)}
      {field("sea_m", "m", SEA, 100, 0)}
    </>
  );
}

function TsunamiFigureTiles({ shown }: { shown: TsunamiFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, unit: string, digits = digitsFor(value)) => ({
    key,
    label: t(`experiments.tsunami.play.${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("sea_speed", 3.6 * shown.sea_speed, "km/h", 0),
        tile("coast_speed", 3.6 * shown.coast_speed, "km/h", 0),
        tile("sea_length", shown.sea_length_km, "km"),
        tile("coast_length", shown.coast_length_km, "km"),
        tile("crest", shown.crest_m, "m"),
        tile("green", shown.green_m, "m"),
        tile("back", shown.back_m, "m"),
        tile("current", shown.coast_current, "m/s"),
        tile("water", shown.water_m3, "m³", 0),
        tile("warning", shown.coast_min - shown.ship_min, "min", 0),
        tile("hilo", shown.hilo_h, "h", 1),
      ]}
    />
  );
}

function TsunamiPlay({
  trial,
  onTrial,
  preview = false,
  paused = false,
}: { trial: Tsunami; onTrial?: (next: Tsunami) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  /** The share of the run that is done; the preview's clock runs on past the end and starts again. */
  const [clock, setClock] = useState(0);
  const run = useMemo(() => crossing(trial), [trial]);
  const last = run.levels.length - 1;
  const step = Math.round(Math.min(1, clock) * last);

  useFrameLoop(running, (dt) => {
    const next = clock + dt / RUN_S;
    if (preview) {
      setClock(next % PREVIEW_LOOP);
      return;
    }
    setClock(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its sea and its wave, run to the end.
  useCheckSetting("tsunami", (setting) => {
    if (preview || !onTrial) return false;
    onTrial(trialFrom(trial, setting));
    setClock(1);
    setRunning(false);
    return true;
  });

  const scene = <SeaView trial={trial} run={run} step={step} />;
  if (preview || !onTrial) return scene;

  const shown = figures(trial, run);
  const p = (key: string) => t(`experiments.tsunami.play.${key}`);
  /** Run from the start again where the wave has passed. */
  const go = (on: boolean) => {
    if (on && clock >= 1) setClock(0);
    setRunning(on);
  };
  // Whole minutes, so that the slider's end is the run's: its last third of a minute stays out of reach otherwise.
  const most = Math.floor((last * run.step_s) / 60);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("first")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={trial.trough_first ? "trough" : "crest"}
            onChange={(v: string) => onTrial({ ...trial, trough_first: v === "trough" })}
            options={[
              { value: "crest", label: p("first_crest") },
              { value: "trough", label: p("first_trough") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelView trial={trial} run={run} step={step} />
            <figcaption className="text-center text-caption text-muted">{p("caption_level")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, trial, run, shown, step, locale)}
          </p>
          <TsunamiSliders
            trial={trial}
            onTrial={onTrial}
            minutes={Math.min(1, clock) * most}
            most={most}
            onMinutes={(minutes) => {
              setRunning(false);
              setClock(minutes / most);
            }}
          />
          <TsunamiFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
