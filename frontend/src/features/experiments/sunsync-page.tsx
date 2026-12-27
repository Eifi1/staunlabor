import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SunsyncRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sunsync";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEIGHT_KM,
  HOUR,
  hourAfter,
  ORBITS,
  passHours,
  TILT_DEG,
  YEAR_DAYS,
  type Orbit,
  type OrbitFigures,
} from "./simulate/sunsync";
import { SIDE } from "./stage";
import { SunsyncComputed, SunsyncModel, SunsyncTrick } from "./sunsync-sections";
import { clockText, LapChart, SceneView } from "./sunsync-views";
import { useExperimentsDefaults } from "./use-experiments";

type Known = keyof typeof ORBITS;
const KNOWN = Object.keys(ORBITS) as Known[];

/** The clock: so many days pass in a second, a year in 24 s. */
const DAYS_A_SECOND = 15;
/** The time counts as kept where a year moves it by no more than this, minutes; as kept exactly below the other. */
const KEPT_MIN = 30;
const EXACT_MIN = 0.5;
/** A hand that goes once round the dial within so many days is told by that, a slower one by its year. */
const ROUND_DAYS = 400;
/** The place the page starts with, and how far its slider goes, degrees. */
const START_LATITUDE = 47;
const LATITUDES = [-80, 80] as const;
/** The preview starts in its seventh month, so that the months gone by are seen. */
const PREVIEW_FROM = 210;

/** What is naught as it is shown stands without a minus: -6e-17 would read "−0.00". */
const orNaught = (v: number, digits: number) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v);

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.sunsync.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Always at half past ten (`experiments.sunsync`): a satellite whose height, tilt and time the reader sets, and how the
 * Earth's bulge turns its orbit through a year, from the browser port (`simulate/sunsync.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SunsyncPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunsync as SunsyncRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sunsync"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sunsync.at.globe")}</p>
          <p>{t("experiments.sunsync.at.satellite")}</p>
        </>
      }
      whatHappens={<SunsyncModel />}
      computed={<SunsyncComputed />}
      sweetSpot={<SunsyncTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SunsyncPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The orbit that keeps to the Sun, year after year, for the overview. */
export function SunsyncPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunsync as SunsyncRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Orbit } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(PREVIEW_FROM);
  useFrameLoop(running, (dt) => setDay((was) => (was + dt * DAYS_A_SECOND) % YEAR_DAYS));
  const kept = { ...start, tilt_deg: figures(start).sync_tilt_deg ?? start.tilt_deg };
  return <SceneView orbit={kept} day={day} />;
}

/** What the reader is told: whether the time stays, or how it moves. */
function useStatus(orbit: Orbit, shown: OrbitFigures): string {
  const { p, n } = useWords();
  // An orbit in the equator crosses it nowhere: there is no time to keep.
  if (!passHours(orbit.tilt_deg, 0)) return p("status.flat");
  const year = Math.abs(shown.slip_h_year);
  if (year * 60 < EXACT_MIN) return p("status.exact");
  if (year * 60 <= KEPT_MIN) return p("status.kept", { min: n(year * 60, 0) });
  const day = Math.abs(shown.slip_min_day);
  const way = shown.slip_min_day < 0 ? "early" : "late";
  const round = 1440 / day;
  const moves =
    round <= ROUND_DAYS
      ? p(`status.${way}_round`, { min: n(day, 1), days: n(round, 0) })
      : p(`status.${way}`, { min: n(day, 1), hours: n(year, 1) });
  return shown.sync_tilt_deg === null ? `${moves} ${p("status.none")}` : moves;
}

/** The two passes over the chosen latitude, in words. */
function PlaceLine({ orbit, day, latitude }: { orbit: Orbit; day: number; latitude: number }) {
  const { p, n } = useWords();
  const passes = passHours(orbit.tilt_deg, latitude);
  const side = latitude === 0 ? "lat_0" : latitude > 0 ? "lat_n" : "lat_s";
  const place = p(side, { n: n(Math.abs(latitude), 0) });
  if (!passes) return <p className="text-sm">{p("place_none", { place })}</p>;
  const [south, north] = passes.map((ahead) => clockText(hourAfter(orbit, day) + ahead));
  return <p className="text-sm">{p("place_line", { place, south, north })}</p>;
}

/** The tilt, the height, the time at the start, the day of the year and the place. */
function SunsyncSliders({
  orbit,
  onOrbit,
  day,
  onDay,
  latitude,
  onLatitude,
}: {
  orbit: Orbit;
  onOrbit: (change: Partial<Orbit>) => void;
  day: number;
  onDay: (day: number) => void;
  latitude: number;
  onLatitude: (latitude: number) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={orbit.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={0.1}
        digits={2}
        hint={p("tilt_hint")}
        onChange={(v) => onOrbit({ tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("height")}
        unit="km"
        value={orbit.height_km}
        min={HEIGHT_KM[0]}
        max={HEIGHT_KM[1]}
        step={1}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => onOrbit({ height_km: clamp(v, HEIGHT_KM) })}
      />
      <SliderField
        label={p("hour")}
        unit="h"
        value={orbit.hour}
        min={HOUR[0]}
        max={HOUR[1]}
        step={0.25}
        digits={2}
        hint={p("hour_hint")}
        onChange={(v) => onOrbit({ hour: clamp(v, HOUR) })}
      />
      <SliderField
        label={p("day")}
        unit="d"
        value={day}
        min={0}
        max={365}
        step={1}
        digits={0}
        onChange={(v) => onDay(clamp(v, [0, YEAR_DAYS]))}
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={latitude}
        min={LATITUDES[0]}
        max={LATITUDES[1]}
        step={1}
        digits={0}
        hint={p("latitude_hint")}
        onChange={(v) => onLatitude(clamp(v, LATITUDES))}
      />
    </>
  );
}

function SunsyncTiles({ shown }: { shown: OrbitFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "node", label: p("node_tile"), value: orNaught(shown.node_deg_day, 2), digits: 2, unit: "°/d" },
        { key: "slip", label: p("slip_tile"), value: orNaught(shown.slip_min_day, 2), digits: 2, unit: "min" },
        { key: "year", label: p("year_tile"), value: orNaught(shown.slip_h_year, 1), digits: 1, unit: "h" },
        {
          key: "sync",
          label: p("sync_tile"),
          value: shown.sync_tilt_deg,
          digits: 2,
          unit: shown.sync_tilt_deg === null ? undefined : "°",
        },
        { key: "lap", label: p("lap_tile"), value: shown.lap_min, digits: 1, unit: "min" },
        { key: "laps", label: p("laps_tile"), value: shown.laps_day, digits: 1 },
      ]}
    />
  );
}

/** Which orbit, and the button that tilts this one so that it keeps the time. */
function SunsyncChoices({
  orbit,
  sync,
  onOrbit,
}: {
  orbit: Orbit;
  sync: number | null;
  onOrbit: (change: Partial<Orbit>) => void;
}) {
  const { p } = useWords();
  const known = KNOWN.find(
    (key) => ORBITS[key].height_km === orbit.height_km && ORBITS[key].tilt_deg === orbit.tilt_deg,
  );
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("orbit")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={known ?? ""}
        onChange={(v: string) => {
          const chosen = KNOWN.find((key) => key === v);
          if (chosen) onOrbit(ORBITS[chosen]);
        }}
        options={KNOWN.map((key) => ({ value: key, label: p(`orbits.${key}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={sync === null}
        onClick={() => sync !== null && onOrbit({ tilt_deg: sync })}
      >
        {p("fit")}
      </Button>
    </div>
  );
}

function SunsyncPlay({ start }: { start: Orbit }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [orbit, setOrbit] = useState<Orbit>(start);
  const [day, setDay] = useState(0);
  const [latitude, setLatitude] = useState(START_LATITUDE);
  const shown = figures(orbit);
  const status = useStatus(orbit, shown);
  // The clock stops by itself after a year; the next run starts from the first day.
  const over = day >= YEAR_DAYS;
  const running = wanted && !over;

  useFrameLoop(running, (dt) => setDay((was) => Math.min(YEAR_DAYS, was + dt * DAYS_A_SECOND)));

  const change = (part: Partial<Orbit>) => setOrbit((was) => ({ ...was, ...part }));
  // A check case's "Set it up": its height, tilt and time, and its place where it has one.
  useCheckSetting("sunsync", (setting) => {
    setOrbit({
      height_km: settingNumber(setting, "height_km", orbit.height_km),
      tilt_deg: settingNumber(setting, "tilt_deg", orbit.tilt_deg),
      hour: settingNumber(setting, "hour", orbit.hour),
    });
    setLatitude(settingNumber(setting, "latitude_deg", latitude));
    setDay(0);
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setDay(0);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={day > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SunsyncChoices orbit={orbit} sync={shown.sync_tilt_deg} onOrbit={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView orbit={orbit} day={day} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LapChart orbit={orbit} day={day} latitude={latitude} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sunsync.chart.lap_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SunsyncSliders
            orbit={orbit}
            onOrbit={change}
            day={day}
            onDay={(next) => {
              setRunning(false);
              setDay(next);
            }}
            latitude={latitude}
            onLatitude={setLatitude}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PlaceLine orbit={orbit} day={day} latitude={latitude} />
          <SunsyncTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
