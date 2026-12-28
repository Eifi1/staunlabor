import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Slider, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeasonsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seasons";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeasonsComputed, SeasonsModel, SeasonsTrick } from "./seasons-sections";
import { DECEMBER_DAY, JUNE_DAY, NEAREST_DAY, SkyView, YearChart, dateText, hoursMinutes } from "./seasons-views";
import {
  MOST_TILT_DEG,
  TILT_DEG,
  WINTERTHUR_DEG,
  YEAR_DAYS,
  figures,
  year,
  type Place,
  type SeasonsFigures,
} from "./simulate/seasons";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The places a press sets, by their latitude (Wikipedia's coordinates): Winterthur
 *  47°29′56″ N, Tromsø 69°40′33″ N, Quito 0°13′12″ S, Sydney 33°52′04″ S. */
const PLACES = {
  winterthur: WINTERTHUR_DEG,
  tromso: 69 + 40 / 60 + 33 / 3600,
  quito: -(13 / 60 + 12 / 3600),
  sydney: -(33 + 52 / 60 + 4 / 3600),
} as const;
type PlaceName = keyof typeof PLACES;
const PLACE_NAMES = Object.keys(PLACES) as PlaceName[];
/** The days a press sets: the earth nearest the sun, and the two solstices. */
const DAYS = [NEAREST_DAY, JUNE_DAY, DECEMBER_DAY] as const;
/** How many days pass in a second while the year runs, on the page and in the preview. */
const DAYS_PER_S = 30;
const PREVIEW_DAYS_PER_S = 60;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The day after `day` plus `days`, round the year. */
const roll = (day: number, days: number) => ((day - 1 + days) % YEAR_DAYS) + 1;

function placeOf(start: SeasonsRequest): Place {
  return { latitude_deg: start.latitude_deg, day: start.day, tilt_deg: start.tilt_deg };
}

/** The place a check case asks for, over the reader's. */
function placeFrom(current: Place, setting: CheckSetting): Place {
  return {
    latitude_deg: settingNumber(setting, "latitude_deg", current.latitude_deg),
    day: settingNumber(setting, "day", current.day),
    tilt_deg: settingNumber(setting, "tilt_deg", current.tilt_deg),
  };
}

/**
 * Why winter is cold (`experiments.seasons`): the sun's path over a place on a
 * day of 2026, the year's days and light there, and the tilt that makes them
 * change, from the browser port (`simulate/seasons.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SeasonsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.seasons as SeasonsRequest | undefined) ?? null;
  const [chosen, setPlace] = useState<Place | null>(null);
  const place = chosen ?? (start ? placeOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="seasons"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seasons.at.sky")}</p>
          <p>{t("experiments.seasons.at.near")}</p>
          <p>{t("experiments.seasons.at.page")}</p>
        </>
      }
      whatHappens={<SeasonsModel />}
      computed={<SeasonsComputed />}
      sweetSpot={<SeasonsTrick place={start ? placeOf(start) : null} />}
    >
      {defaults.isPending || !place || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeasonsPlay place={place} onPlace={setPlace} startDay={start.day} />
      )}
    </ExhibitFrame>
  );
}

/** The sun's path over Winterthur through the year, two months a second, for the overview. */
export function SeasonsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seasons as SeasonsRequest | undefined;
  return start ? (
    <SeasonsPlay place={placeOf(start)} startDay={start.day} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: the sun at noon and the day's length and light, then the distance. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: SeasonsFigures,
  date: string,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.seasons.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const kwh = n(shown.insolation_kwh_m2, 2);
  const noon = n(shown.noon_altitude_deg, 1);
  const sky =
    shown.polar === "night"
      ? s("polar_night", { date, below: n(-shown.noon_altitude_deg, 1) })
      : shown.polar === "day"
        ? s("polar_day", { date, noon, midnight: n(shown.midnight_altitude_deg, 1), kwh })
        : s("day", { date, noon, length: hoursMinutes(shown.day_h, locale), kwh });
  const nearer = shown.light_share >= 1;
  const share = n(100 * Math.abs(shown.light_share - 1), 1);
  return `${sky} ${s(nearer ? "nearer" : "farther", { km: n(shown.distance_km / 1e6, 1), share })}`;
}

/** The places and the days a press sets, above the views. */
function SeasonsChoices({ place, onPlace }: { place: Place; onPlace: (next: Place) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.seasons.play.${key}`);
  const at = PLACE_NAMES.find((name) => Math.abs(PLACES[name] - place.latitude_deg) < 1e-9) ?? null;
  const day = DAYS.find((d) => d === place.day) ?? null;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        allowEmpty
        label={p("places")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={at}
        onChange={(v: PlaceName | null) => v && onPlace({ ...place, latitude_deg: PLACES[v] })}
        options={PLACE_NAMES.map((name) => ({ value: name, label: p(`place_${name}`) }))}
      />
      <ToggleGroup
        allowEmpty
        label={p("days")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={day === null ? null : String(day)}
        onChange={(v: string | null) => v && onPlace({ ...place, day: Number(v) })}
        options={DAYS.map((d) => ({ value: String(d), label: dateText(d, locale, "short") }))}
      />
    </div>
  );
}

/** The date, the latitude and the tilt, the status and the figures, in the column beside the views. */
function SeasonsControls({
  place,
  onPlace,
  shown,
}: {
  place: Place;
  onPlace: (next: Place) => void;
  shown: SeasonsFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.seasons.play.${key}`, o);
  const date = (day: number) => dateText(day, locale);
  const polar = shown.polar === "none" ? undefined : p(`polar_${shown.polar}`);
  return (
    <>
      <Slider
        label={p("date")}
        readout={<span className="text-sm tabular-nums text-primary">{date(place.day)}</span>}
        value={place.day}
        min={1}
        max={YEAR_DAYS}
        step={1}
        formatValue={date}
        onChange={(v) => onPlace({ ...place, day: Math.round(clamp(v, 1, YEAR_DAYS)) })}
        className="space-y-1"
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={place.latitude_deg}
        min={-90}
        max={90}
        step={0.1}
        digits={1}
        marks={[0, WINTERTHUR_DEG, 90 - TILT_DEG]}
        hint={p("latitude_hint")}
        onChange={(v) => onPlace({ ...place, latitude_deg: clamp(v, -90, 90) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={place.tilt_deg}
        min={0}
        max={MOST_TILT_DEG}
        step={0.01}
        digits={2}
        marks={[0, TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onPlace({ ...place, tilt_deg: clamp(v, 0, MOST_TILT_DEG) })}
      />
      {/* Each month is a sentence of its own: room from its 1st for a day of two digits. */}
      <StatusLine widest={[statusOf(t, shown, date(place.day + 9), locale)]}>
        {statusOf(t, shown, date(place.day), locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "noon", label: p("noon_tile"), value: shown.noon_altitude_deg, digits: 1, unit: "°" },
          {
            key: "day",
            label: p("day_tile"),
            value: shown.day_h,
            digits: 2,
            unit: "h",
            note: polar ?? hoursMinutes(shown.day_h, locale),
          },
          { key: "kwh", label: p("kwh_tile"), value: shown.insolation_kwh_m2, digits: 2, unit: "kWh/m²" },
          { key: "mean", label: p("mean_tile"), value: shown.insolation_w_m2, digits: 0, unit: "W/m²" },
          { key: "noon_light", label: p("noon_light_tile"), value: shown.noon_w_m2, digits: 0, unit: "W/m²" },
          { key: "spread", label: p("spread_tile"), value: shown.spread_m2, digits: 2, unit: "m²" },
          {
            key: "distance",
            label: p("distance_tile"),
            value: shown.distance_km / 1e6,
            digits: 1,
            unit: p("million_km"),
          },
          { key: "share", label: p("share_tile"), value: 100 * (shown.light_share - 1), digits: 1, unit: "%" },
          { key: "declination", label: p("declination_tile"), value: shown.declination_deg, digits: 2, unit: "°" },
        ]}
      />
    </>
  );
}

function SeasonsPlay({
  place,
  onPlace,
  startDay,
  preview = false,
  paused = false,
}: { place: Place; onPlace?: (next: Place) => void; startDay: number } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The year's day as it runs, with its fraction; the place's own day while it stands.
  const [clock, setClock] = useState<number | null>(null);
  const day = clock === null ? place.day : Math.floor(clock);
  const days = useMemo(() => year(place.latitude_deg, place.tilt_deg), [place.latitude_deg, place.tilt_deg]);

  useFrameLoop(running, (dt) => {
    const next = roll(clock ?? place.day, dt * (preview ? PREVIEW_DAYS_PER_S : DAYS_PER_S));
    setClock(next);
    if (!preview) onPlace?.({ ...place, day: Math.floor(next) });
  });

  /** A change by hand: the year stops where it was, the reader's day stands. */
  const change = (next: Place) => {
    setClock(null);
    setRunning(false);
    onPlace?.(next);
  };

  // A check case's "Set it up": its latitude, day and tilt.
  useCheckSetting("seasons", (setting) => {
    if (preview || !onPlace) return false;
    change(placeFrom(place, setting));
    return true;
  });

  const sky = <SkyView latitude={place.latitude_deg} day={day} tilt={place.tilt_deg} />;
  if (preview || !onPlace) return sky;
  // The figures after the preview's return: the overview's sky needs none of them.
  const shown = figures({ ...place, day });

  const p = (key: string) => t(`experiments.seasons.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              setRunning(next);
              if (!next) setClock(null);
            }}
          />
          <RestartButton onClick={() => change({ ...place, day: startDay })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SeasonsChoices place={place} onPlace={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {sky}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <YearChart days={days} day={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seasons.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SeasonsControls place={place} onPlace={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
