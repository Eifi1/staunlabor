import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ParallaxRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/parallax";
import { ExhibitFrame } from "./exhibit-frame";
import { ParallaxComputed, ParallaxModel, ParallaxTrick } from "./parallax-sections";
import { dateText, figureText, ReachView, SkyView } from "./parallax-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  atDistance,
  figures,
  INSTRUMENTS,
  LEAST_ERROR_MAS,
  MOST_ERROR_MAS,
  star,
  STAR_NAMES,
  type Instrument,
  type ParallaxFigures,
  type StarName,
  type Trial,
} from "./simulate/parallax";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the star's name, or `own` once it was moved, the
 *  trial, and whether the eyepiece shows the star's own motion. */
interface Setup {
  star: StarName | "own";
  trial: Trial;
  own: boolean;
}

/** A year in the drawing, in seconds; the preview's, which stands still a while at its end. */
const YEAR_S = 12;
const PREVIEW_LOOP = 1.15;
/** The sliders' ends: the star's distance in light-years (nearer than Proxima
 *  there is none), its angle off the earth's plane, the first photograph's day. */
const DISTANCE = { lowest: 4, highest: 100_000 } as const;
const LATITUDE = { lowest: -90, highest: 90 } as const;
const DAY = { lowest: 1, highest: 365 } as const;
/** Below this share of the full shift the status says the days are badly chosen. */
const NEARLY_ALL = 0.995;
/** Below this share it says that the star does not move at all. */
const NOTHING = 0.02;

const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as readonly Instrument[];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isStar = (name: unknown): name is StarName => STAR_NAMES.includes(name as StarName);
/** Decimals for three figures of a value, at most six. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(v) || 1)), 0, 6);

const setupOf = (start: ParallaxRequest): Setup => ({
  star: start.star,
  trial: star(start.star, start.error_mas),
  own: true,
});

/** The setup a check case asks for: one of the stars with the case's angle, day and error. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const name = isStar(setting.star) ? setting.star : "cygni";
  const trial = star(name, settingNumber(setting, "error_mas", current.trial.error_mas));
  return {
    ...current,
    star: name,
    trial: {
      ...trial,
      parallax_mas: settingNumber(setting, "parallax_mas", trial.parallax_mas),
      first_day: settingNumber(setting, "first_day", trial.first_day),
    },
  };
}

/**
 * How far is a star (`experiments.parallax`): the earth's year round the sun, a
 * near star shifting against the far ones, three photographs half a year apart,
 * and the distance that follows with an eye, Bessel's heliometer, Hipparcos or
 * Gaia, from the browser port (`simulate/parallax.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ParallaxPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.parallax as ParallaxRequest | undefined;
  const start = request ? setupOf(request) : null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="parallax"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.parallax.at.thumb")}</p>
          <p>{t("experiments.parallax.at.star")}</p>
          <p>{t("experiments.parallax.at.page")}</p>
        </>
      }
      whatHappens={<ParallaxModel />}
      computed={<ParallaxComputed />}
      sweetSpot={<ParallaxTrick trial={start?.trial ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ParallaxPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** 61 Cygni's year, its own motion taken off, again and again, for the overview. */
export function ParallaxPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.parallax as ParallaxRequest | undefined;
  if (!request) return <PreviewPending />;
  return <ParallaxPlay setup={{ ...setupOf(request), own: false }} preview paused={paused} />;
}

/** What the reader is told as the year runs: the photograph just taken, and after
 *  the third what the three together say. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  trial: Trial,
  shown: ParallaxFigures,
  years: number,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.parallax.play.status.${key}`, o);
  const n = (v: number | null) => figureText(v ?? 0, locale);
  const second = (mas: number | null) => n((mas ?? 0) / 1000);
  const date = (day: number) => dateText(day, locale);
  if (years < 0.5) return s("first", { date: date(trial.first_day), next: date(trial.first_day + 182.5) });
  if (years < 1) return s("second", { jump: second(shown.jump_mas) });
  const best = date(shown.best_day);
  if (shown.low_ly === null || shown.share < NOTHING) return s("nothing", { best });
  const swing = { swing: second(shown.swing_mas), read: second(shown.read_mas), error: second(shown.error_mas) };
  const told =
    shown.high_ly === null
      ? s("lost", { ...swing, low: n(shown.low_ly) })
      : s("found", { ...swing, ly: n(shown.distance_ly), low: n(shown.low_ly), high: n(shown.high_ly) });
  if (shown.share >= NEARLY_ALL) return told;
  return `${told} ${s("badly", { share: formatNumber(100 * shown.share, 0, locale), best })}`;
}

/** The star, the instrument and what the eyepiece shows, above the views. */
function ParallaxChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.parallax.play.${key}`);
  const { trial } = setup;
  const instrument = INSTRUMENT_NAMES.find((name) => INSTRUMENTS[name] === trial.error_mas) ?? null;
  return (
    <>
      <Select
        label={p("star")}
        value={setup.star}
        onChange={(e) =>
          isStar(e.target.value) &&
          onSetup({ ...setup, star: e.target.value, trial: star(e.target.value, trial.error_mas) })
        }
      >
        {STAR_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.parallax.stars.${name}`)}
          </option>
        ))}
        {setup.star === "own" && <option value="own">{t("experiments.parallax.stars.own")}</option>}
      </Select>
      <ToggleGroup
        allowEmpty
        label={p("instrument")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={instrument}
        onChange={(v: Instrument | null) => v && onSetup({ ...setup, trial: { ...trial, error_mas: INSTRUMENTS[v] } })}
        options={INSTRUMENT_NAMES.map((name) => ({
          value: name,
          label: t(`experiments.parallax.instruments.${name}`),
        }))}
      />
      <ToggleGroup
        label={p("eyepiece")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.own ? "seen" : "still"}
        onChange={(v: string) => onSetup({ ...setup, own: v === "seen" })}
        options={[
          { value: "seen", label: p("eyepiece_seen") },
          { value: "still", label: p("eyepiece_still") },
        ]}
      />
    </>
  );
}

/** The year's hand, the first day, the star's place and the instrument's error. */
function ParallaxSliders({
  setup,
  onSetup,
  shown,
  years,
  onYears,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ParallaxFigures;
  years: number;
  onYears: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.parallax.play.${key}`, o);
  const { trial } = setup;
  const best = Math.round(shown.best_day);
  return (
    <>
      <SliderField
        label={p("months")}
        unit=""
        value={12 * years}
        min={0}
        max={12}
        step={0.1}
        digits={1}
        marks={[6, 12]}
        hint={p("months_hint")}
        onChange={(v) => onYears(clamp(v / 12, 0, 1))}
      />
      <SliderField
        label={p("day", { date: dateText(trial.first_day, locale) })}
        unit=""
        value={trial.first_day}
        min={DAY.lowest}
        max={DAY.highest}
        step={1}
        digits={0}
        marks={[best, best + 183]}
        hint={p("day_hint")}
        onChange={(v) => onSetup({ ...setup, trial: { ...trial, first_day: clamp(v, DAY.lowest, DAY.highest) } })}
      />
      <SliderField
        label={p("distance")}
        unit={p("ly")}
        value={shown.distance_ly}
        min={DISTANCE.lowest}
        max={DISTANCE.highest}
        step={1}
        digits={digitsFor(shown.distance_ly)}
        log
        hint={p("distance_hint")}
        onChange={(v) =>
          onSetup({ ...setup, star: "own", trial: atDistance(trial, clamp(v, DISTANCE.lowest, DISTANCE.highest)) })
        }
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={trial.lat_deg}
        min={LATITUDE.lowest}
        max={LATITUDE.highest}
        step={1}
        digits={1}
        marks={[0]}
        hint={p("latitude_hint")}
        onChange={(v) =>
          onSetup({
            ...setup,
            star: "own",
            trial: { ...trial, lat_deg: clamp(v, LATITUDE.lowest, LATITUDE.highest) },
          })
        }
      />
      <SliderField
        label={p("error")}
        unit="″"
        value={trial.error_mas / 1000}
        min={LEAST_ERROR_MAS / 1000}
        max={MOST_ERROR_MAS / 1000}
        step={0.001}
        digits={digitsFor(trial.error_mas / 1000)}
        log
        marks={INSTRUMENT_NAMES.map((name) => INSTRUMENTS[name] / 1000)}
        hint={p("error_hint")}
        onChange={(v) =>
          onSetup({ ...setup, trial: { ...trial, error_mas: clamp(1000 * v, LEAST_ERROR_MAS, MOST_ERROR_MAS) } })
        }
      />
    </>
  );
}

function ParallaxFigureTiles({ shown }: { shown: ParallaxFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.parallax.play.${key}`);
  const tile = (key: string, value: number | null, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: value === null ? 0 : digitsFor(value),
    unit,
    note,
  });
  const inSeconds = (mas: number | null) => (mas === null ? null : mas / 1000);
  return (
    <Figures
      tiles={[
        tile("jump", inSeconds(shown.jump_mas), "″"),
        tile("drift", inSeconds(shown.drift_mas), "″"),
        tile("swing", inSeconds(shown.swing_mas), "″"),
        tile("read", inSeconds(shown.read_mas), "″"),
        tile("ly", shown.distance_ly, p("ly")),
        tile("low", shown.low_ly, p("ly")),
        tile("high", shown.high_ly, p("ly"), shown.high_ly === null ? p("no_most") : undefined),
        tile("reach", shown.reach_ly, p("ly")),
        tile("across", shown.across_km_s, "km/s"),
        tile("coin", shown.coin_m / 1000, "km"),
      ]}
    />
  );
}

function ParallaxPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  /** Years since the first photograph; the preview's clock runs on past the third and starts again. */
  const [clock, setClock] = useState(0);
  const years = Math.min(1, clock);

  useFrameLoop(running, (dt) => {
    const next = clock + dt / YEAR_S;
    if (preview) {
      setClock(next % PREVIEW_LOOP);
      return;
    }
    setClock(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its star with all three photographs taken.
  useCheckSetting("parallax", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setClock(1);
    setRunning(false);
    return true;
  });

  const { trial } = setup;
  const name = t(`experiments.parallax.stars.${setup.star}`);
  const scene = <SkyView trial={trial} name={name} years={years} own={setup.own} />;
  if (preview || !onSetup) return scene;

  const shown = figures(trial);
  const p = (key: string) => t(`experiments.parallax.play.${key}`);
  /** Run from the first photograph again where the year is over. */
  const go = (on: boolean) => {
    if (on && years >= 1) setClock(0);
    setRunning(on);
  };
  const byHand = (next: number) => {
    setRunning(false);
    setClock(next);
  };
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
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ParallaxChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReachView name={name} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_reach")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ParallaxSliders setup={setup} onSetup={onSetup} shown={shown} years={years} onYears={byHand} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, trial, shown, years, locale)}
          </p>
          <ParallaxFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
