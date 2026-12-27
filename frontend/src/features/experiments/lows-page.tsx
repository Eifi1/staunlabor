import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LowsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lows";
import { ExhibitFrame } from "./exhibit-frame";
import { LowsComputed, LowsModel, LowsTrick } from "./lows-sections";
import { ForcesView, MapView, RINGS } from "./lows-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FARTHEST_START_KM,
  figures,
  LEAST_HPA,
  MOST_DRAG_H,
  MOST_HPA,
  NEAREST_START_KM,
  path,
  SPAN_S,
  stateAt,
  type LowsFigures,
  type Path,
  type Weather,
} from "./simulate/lows";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.lows.play.status",
  widest: {
    moving: { h: "00", v: "00" },
  },
};

/** Our latitude, which a button sets, and its mirror image in the south. */
const HERE_DEG = 47.5;
/** The film: four hours go by in a second, three days in eighteen. */
const HOURS_A_SECOND = 4;
const SPAN_H = SPAN_S / 3600;
/** The preview's loop: the three days, then from the start again. */
const PREVIEW_H = 78;
/** Over land the wind crosses the isobars at 30° on average; at our latitude this drag does it, %/h. */
const LAND_PERCENT = 22;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The wind that goes round (`experiments.lows`): air let go from rest round a
 * low, on a weather chart, the reader's own parcel with what pushes at it; the
 * low's depth, the latitude, the drag of the ground and the parcel's start to
 * set. From the browser port (`simulate/lows.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LowsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lows as LowsRequest | undefined) ?? null;
  const [chosen, setWeather] = useState<Weather | null>(null);
  const weather = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="lows"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lows.at.chart")}</p>
          <p>{t("experiments.lows.at.try")}</p>
        </>
      }
      whatHappens={<LowsModel />}
      computed={<LowsComputed />}
      sweetSpot={<LowsTrick weather={weather} />}
    >
      {defaults.isPending || !weather ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LowsPlay weather={weather} onWeather={setWeather} />
      )}
    </ExhibitFrame>
  );
}

/** The parcels circling the page's low, again and again, for the overview. */
export function LowsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lows as LowsRequest | undefined;
  return start ? <LowsPlay weather={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which way the parcel goes just now: round the low, towards it, or out again. */
function turning(way: Path, seconds: number): "left" | "right" | "in" | "out" {
  const [x, y, u, v] = stateAt(way, seconds);
  const r = Math.hypot(x, y);
  const [across, outward] = [(x * v - y * u) / r, (x * u + y * v) / r];
  if (Math.abs(across) > Math.abs(outward)) return across > 0 ? "left" : "right";
  return outward > 0 ? "out" : "in";
}

/** What the reader is told: waiting, on its way, in the middle, or three days gone by. */
function statusOf(say: Say, weather: Weather, f: LowsFigures, way: Path, hours: number, locale: string): string {
  const [x, y, u, v] = stateAt(way, hours * 3600);
  const whole = (value: number) => formatNumber(value, 0, locale);
  const now = { v: whole(3.6 * Math.hypot(u, v)), r: whole(Math.hypot(x, y) / 1000) };
  if (hours <= 0) return say("ready", { r: whole(weather.start_km) });
  if (f.arrived_h !== null && hours >= f.arrived_h) {
    return say("arrived", { h: formatNumber(f.arrived_h, 1, locale), v: now.v });
  }
  if (hours >= SPAN_H) return say("ended", { r: now.r, near: whole(f.nearest_km) });
  return `${say("moving", { h: whole(hours), ...now })} ${say(turning(way, hours * 3600))}`;
}

/** The figures as tiles; the two balanced winds are left blank where there is none. */
function tilesOf(p: (key: string) => string, f: LowsFigures): Tile[] {
  const kmh = (key: string, ms: number | null): Tile => ({
    key,
    label: p(`${key}_tile`),
    value: ms === null ? null : 3.6 * ms,
    digits: 0,
    unit: "km/h",
  });
  return [
    { key: "slope", label: p("slope_tile"), value: f.slope_hpa_100km, digits: 1, unit: "hPa/100 km" },
    kmh("straight", f.geostrophic_ms),
    kmh("round", f.gradient_ms),
    { key: "crossing", label: p("crossing_tile"), value: f.crossing_deg, digits: 0, unit: "°" },
    kmh("fastest", f.fastest_ms),
    { key: "nearest", label: p("nearest_tile"), value: f.nearest_km, digits: 0, unit: "km" },
    { key: "arrived", label: p("arrived_tile"), value: f.arrived_h, digits: 1, unit: "h" },
    { key: "swing", label: p("swing_tile"), value: f.swing_h, digits: 1, unit: "h" },
  ];
}

/** Where on the earth, how deep the low, how much drag, where the parcel starts; what is seen and the figures. */
function LowsControls({
  weather,
  onWeather,
  f,
  status,
}: {
  weather: Weather;
  onWeather: (next: Weather) => void;
  f: LowsFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lows.play.${key}`);
  return (
    <>
      <SliderField
        label={p("latitude")}
        unit="°"
        value={weather.latitude_deg}
        min={-90}
        max={90}
        step={2.5}
        digits={1}
        marks={[-HERE_DEG, 0, HERE_DEG]}
        hint={p("latitude_hint")}
        onChange={(v) => onWeather({ ...weather, latitude_deg: clamp(v, -90, 90) })}
      />
      <SliderField
        label={p("drag")}
        unit="%/h"
        value={100 * weather.drag_per_h}
        min={0}
        max={100 * MOST_DRAG_H}
        step={1}
        digits={0}
        marks={[LAND_PERCENT]}
        hint={p("drag_hint")}
        onChange={(v) => onWeather({ ...weather, drag_per_h: clamp(v / 100, 0, MOST_DRAG_H) })}
      />
      <SliderField
        label={p("depth")}
        unit="hPa"
        value={weather.low_hpa}
        min={LEAST_HPA}
        max={MOST_HPA}
        step={1}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onWeather({ ...weather, low_hpa: clamp(v, LEAST_HPA, MOST_HPA) })}
      />
      <SliderField
        label={p("start")}
        unit="km"
        value={weather.start_km}
        min={NEAREST_START_KM}
        max={FARTHEST_START_KM}
        step={50}
        digits={0}
        hint={p("start_hint")}
        onChange={(v) => onWeather({ ...weather, start_km: clamp(v, NEAREST_START_KM, FARTHEST_START_KM) })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

function LowsPlay({
  weather,
  onWeather,
  preview = false,
  paused = false,
}: { weather: Weather; onWeather?: (next: Weather) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  // Where round the low the reader's parcel starts, degrees from east against the clock.
  const [bearing, setBearing] = useState(180);
  const own = useMemo(() => path(weather), [weather]);
  const ways = useMemo(() => RINGS.map(({ km }) => path({ ...weather, start_km: km })), [weather]);
  const f = useMemo(() => figures(weather, own), [weather, own]);
  const hours = Math.min(clock, SPAN_H);

  useFrameLoop(running, (dt) => {
    const next = clock + dt * HOURS_A_SECOND;
    if (preview) {
      setClock(next % PREVIEW_H);
      return;
    }
    setClock(Math.min(next, SPAN_H));
    if (next >= SPAN_H) setRunning(false);
  });

  /** Another weather: every parcel back where it starts, and with `go` let go at once. */
  const set = (next: Weather, go = false) => {
    onWeather?.(next);
    setClock(0);
    if (go) setRunning(true);
  };
  // A check case's "Set it up": its low, its latitude, its drag and its parcel, let go.
  useCheckSetting("lows", (setting) => {
    if (preview || !onWeather) return false;
    const n = (key: keyof Weather) => settingNumber(setting, key, weather[key]);
    set(
      {
        low_hpa: n("low_hpa"),
        latitude_deg: n("latitude_deg"),
        drag_per_h: n("drag_per_h"),
        start_km: n("start_km"),
      },
      true,
    );
    return true;
  });

  const p = (key: string) => t(`experiments.lows.play.${key}`);
  const map = (
    <MapView
      weather={weather}
      ways={ways}
      own={own}
      bearing={bearing}
      seconds={hours * 3600}
      clock={t("experiments.lows.scene.clock", { h: formatNumber(Math.floor(hours), 0, locale) })}
      onPlace={
        preview || !onWeather
          ? undefined
          : (km, where) => {
              setBearing(where);
              set({ ...weather, start_km: km }, true);
            }
      }
    />
  );
  if (preview || !onWeather) return map;

  /** On from where it stopped, or from the start once the three days are over. */
  const go = (on: boolean) => {
    if (on && clock >= SPAN_H) setClock(0);
    setRunning(on);
  };
  const say: Say = (key, o) => t(`experiments.lows.play.status.${key}`, o);
  const here = formatNumber(HERE_DEG, 1, locale);
  const places = [
    { key: "north", deg: HERE_DEG },
    { key: "equator", deg: 0 },
    { key: "south", deg: -HERE_DEG },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0 && clock < SPAN_H} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {places.map(({ key, deg }) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              onClick={() => set({ ...weather, latitude_deg: deg }, true)}
            >
              {t(`experiments.lows.play.${key}`, { deg: here })}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {map}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForcesView
              weather={weather}
              own={own}
              bearing={bearing}
              seconds={hours * 3600}
              fastest_ms={f.fastest_ms}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lows.forces.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LowsControls
            weather={weather}
            onWeather={(next) => set(next)}
            f={f}
            status={statusOf(say, weather, f, own, hours, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
