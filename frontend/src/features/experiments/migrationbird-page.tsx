import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MigrationbirdRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/migrationbird";
import { ExhibitFrame } from "./exhibit-frame";
import { MigrationbirdComputed, MigrationbirdModel, MigrationbirdTrick } from "./migrationbird-sections";
import { GlobeView, MapView } from "./migrationbird-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bestCourse,
  COMPASSES,
  figures,
  JOURNEYS,
  MOST_WIND_KM,
  route,
  STEP_KM,
  type Compass,
  type FlightFigures,
  type Journey,
  type Route,
  type Setup,
} from "./simulate/migrationbird";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Nights that pass in a second. */
const PACE = 8;
/** The preview flies by these compasses in turn, each for so many seconds, its bird staying a while where it lands;
 *  it opens on the way, so that a still one shows a bend. */
const PREVIEW = { compasses: ["home_clock", "stars"] as const, seconds: 7, opens: 2.5 };
const JOURNEY_KEYS = Object.keys(JOURNEYS) as Journey[];

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The journey and, on it, the course its own shortest way starts on: the old one would lead nowhere. */
function onJourney(now: Setup, journey: Journey): Partial<Setup> {
  const first = figures({ ...now, journey }).shortest_course_deg;
  return { journey, course_deg: Math.round(10 * first) / 10 };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    journey: JOURNEY_KEYS.find((j) => j === setting.journey) ?? now.journey,
    compass: COMPASSES.find((c) => c === setting.compass) ?? now.compass,
    course_deg: settingNumber(setting, "course_deg", now.course_deg),
    wind_km: settingNumber(setting, "wind_km", now.wind_km),
  };
}

/**
 * The bird that keeps its home clock (`experiments.migrationbird`): a wheatear's flight to Africa by one of three
 * compasses, from the browser port (`simulate/migrationbird.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function MigrationbirdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.migrationbird as MigrationbirdRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="migrationbird"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.migrationbird.at.bird")}</p>
          <p>{t("experiments.migrationbird.at.page")}</p>
        </>
      }
      whatHappens={<MigrationbirdModel />}
      computed={<MigrationbirdComputed />}
      sweetSpot={<MigrationbirdTrick setup={start} />}
    >
      {start ? (
        <MigrationbirdPlay start={start} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

/** The same first course flown by the clock of home and by the stars, in turn, for the overview. */
export function MigrationbirdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.migrationbird as MigrationbirdRequest | undefined;
  return start ? <MigrationbirdRound start={start} paused={paused} /> : <PreviewPending />;
}

function MigrationbirdRound({ start, paused = false }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.opens);
  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % (PREVIEW.seconds * PREVIEW.compasses.length)));
  const compass = PREVIEW.compasses[Math.floor(clock / PREVIEW.seconds) % PREVIEW.compasses.length];
  const setup = useMemo(() => ({ ...start, compass }), [start, compass]);
  const way = useMemo(() => route(setup), [setup]);
  return <GlobeView setup={setup} way={way} night={Math.min(way.nights, (clock % PREVIEW.seconds) * PACE)} />;
}

/** How the flight ends, or, on the way, which night it is and what course the bird is on. */
function statusOf(
  t: (key: string, values?: Record<string, string>) => string,
  way: Route,
  shown: FlightFigures,
  night: number | null,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.migrationbird.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  if (night !== null) {
    const evening = Math.min(way.courses.length - 1, Math.floor(night));
    return s("flying", { night: n(evening + 1), course: n(way.courses[evening]) });
  }
  const nights = n(shown.nights);
  if (shown.end === "lost") return s("lost", { nights });
  if (shown.end === "pole" || shown.beside_km === null) return s("pole", { nights });
  const beside = n(Math.abs(shown.beside_km));
  const flown = n(shown.flown_km);
  if (Math.abs(shown.beside_km) <= STEP_KM) {
    return s("there", { nights, flown, beside, shortest: n(shown.shortest_km) });
  }
  return s(shown.beside_km > 0 ? "east" : "west", { nights, flown, beside });
}

/** The journey and the compass, above the view. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.migrationbird.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("compass")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.compass}
        onChange={(compass: Compass) => onSetup({ compass })}
        options={COMPASSES.map((value) => ({ value, label: p(`compasses.${value}`) }))}
      />
      <ToggleGroup
        label={p("journey")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.journey}
        onChange={(journey: Journey) => onSetup(onJourney(setup, journey))}
        options={JOURNEY_KEYS.map((value) => ({ value, label: p(`journeys.${value}`) }))}
      />
    </>
  );
}

/** The first evening's course and the wind. */
function FlightSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.migrationbird.play.${key}`);
  return (
    <>
      <SliderField
        label={p("course")}
        unit="°"
        value={setup.course_deg}
        min={0}
        max={360}
        step={0.1}
        digits={1}
        marks={[90, 180, 270]}
        hint={p("course_hint")}
        onChange={(v) => onSetup({ course_deg: clamp(v, 0, 360) })}
      />
      <SliderField
        label={p("wind")}
        unit={p("wind_unit")}
        value={setup.wind_km}
        min={-MOST_WIND_KM}
        max={MOST_WIND_KM}
        step={5}
        digits={0}
        marks={[0]}
        hint={p("wind_hint")}
        readoutClassName="w-48"
        onChange={(v) => onSetup({ wind_km: clamp(v, -MOST_WIND_KM, MOST_WIND_KM) })}
      />
    </>
  );
}

function FlightTiles({ shown }: { shown: FlightFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.migrationbird.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "flown", label: p("flown"), value: shown.flown_km, digits: 0, unit: "km" },
        { key: "shortest", label: p("shortest"), value: shown.shortest_km, digits: 0, unit: "km" },
        { key: "beside", label: p("beside"), value: shown.beside_km, digits: 0, unit: "km" },
        { key: "first", label: p("first"), value: shown.shortest_course_deg, digits: 1, unit: "°" },
        { key: "turned", label: p("turned"), value: shown.turned_deg, digits: 0, unit: "°" },
        { key: "nights", label: p("nights"), value: shown.nights, digits: 0 },
      ]}
    />
  );
}

function MigrationbirdPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>(start);
  /** How many nights the bird has flown while it is under way; `null` shows the whole flight. */
  const [night, setNight] = useState<number | null>(null);
  const { running, setRunning } = useRunning({ initially: false });
  const way = useMemo(() => route(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = (night ?? 0) + dt * PACE;
    if (next < way.nights) return setNight(next);
    setNight(null);
    setRunning(false);
  });

  /** Anything the reader sets shows its whole flight at once: the way follows the hand. */
  const change = (part: Partial<Setup>) => {
    setRunning(false);
    setNight(null);
    setSetup((now) => ({ ...now, ...part }));
  };
  const run = (next: boolean) => {
    if (next && night === null) setNight(0);
    setRunning(next);
  };

  // A check case's "Set it up": its flight, whole.
  useCheckSetting("migrationbird", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.migrationbird.play.${key}`);
  const by = night ?? way.nights;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={night !== null} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ course_deg: bestCourse(setup.journey, setup.compass) })}
          >
            {p("aim")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GlobeView setup={setup} way={way} night={by} />
            <figcaption className="text-center text-caption text-muted">{p("globe_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <MapView setup={setup} way={way} night={by} />
            <figcaption className="text-center text-caption text-muted">{p("map_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, way, shown, night, locale)}
          </p>
          <FlightSliders setup={setup} onSetup={change} />
          <FlightTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
