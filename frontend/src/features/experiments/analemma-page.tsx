import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AnalemmaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AnalemmaComputed, AnalemmaModel, AnalemmaTrick } from "./analemma-sections";
import { dateText, SkyView, YearChart, yearPath, type Orbit } from "./analemma-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/analemma";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ECCENTRICITIES,
  ECCENTRICITY,
  LAST_DAY,
  MARS_ECCENTRICITY,
  MARS_PERIHELION_DEG,
  MARS_TILT_DEG,
  moment,
  noonLongerS,
  PERIHELION_DEG,
  TILT_DEG,
  TILTS_DEG,
  yearFigures,
  type Moment,
  type YearFigures,
} from "./simulate/analemma";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days a second: the year in some fifteen seconds. */
const DAYS_A_SECOND = 24;
/** The preview starts in August, when the upper half is drawn, and rests this long on the whole eight, s. */
const PREVIEW_DAY = 225;
const REST_S = 3;
/** Under half a minute the sundial counts as right. */
const RIGHT_MIN = 0.5;

const EARTH: Orbit = { eccentricity: ECCENTRICITY, tilt_deg: TILT_DEG, perihelion_deg: PERIHELION_DEG };
const WORLDS: [string, Orbit][] = [
  ["earth", EARTH],
  ["tilt_only", { ...EARTH, eccentricity: 0 }],
  ["ellipse_only", { ...EARTH, tilt_deg: 0 }],
  ["mars", { eccentricity: MARS_ECCENTRICITY, tilt_deg: MARS_TILT_DEG, perihelion_deg: MARS_PERIHELION_DEG }],
];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The figure eight of the noon sun (`experiments.analemma`): a photo a week at noon by an even clock,
 * from the browser port (`simulate/analemma.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function AnalemmaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.analemma as AnalemmaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="analemma"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.analemma.at.camera")}</p>
          <p>{t("experiments.analemma.at.first")}</p>
          <p>{t("experiments.analemma.at.page")}</p>
        </>
      }
      whatHappens={<AnalemmaModel />}
      computed={<AnalemmaComputed />}
      sweetSpot={<AnalemmaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AnalemmaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The eight closing from August on, again and again, for the overview. */
export function AnalemmaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.analemma as AnalemmaRequest | undefined;
  return start ? <AnalemmaPlay start={{ ...start, day: PREVIEW_DAY }} preview paused={paused} /> : <PreviewPending />;
}

/** What the sundial shows at noon by the clock, to the minute. */
function sundialTime(aheadMin: number): string {
  const minutes = 720 + Math.round(aheadMin);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Today's photo in words, and what the year's photos make. */
function Status({ day, now, year }: { day: number; now: Moment; year: YearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const size = (v: number) => formatNumber(Math.abs(v), 1, locale);
  const today = Math.abs(now.ahead_min) < RIGHT_MIN ? "right" : now.ahead_min > 0 ? "ahead" : "behind";
  const crossing = year.crossing_deg ?? 0;
  const shape = year.shape === "eight" ? (crossing < 0 ? "eight_below" : "eight_above") : year.shape;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.analemma.play.status.${key}`, values);
  const says = (date: number, ahead: number) => {
    const values = { date: dateText(date, locale), min: size(ahead), deg: size(now.right_deg) };
    return `${s(today, { ...values, time: sundialTime(now.ahead_min) })} ${s(shape, { deg: size(crossing) })}`;
  };
  // Each month is a sentence of its own: room from its 1st for a day and for minutes of two digits.
  return <StatusLine widest={[says(day + 9, 10)]}>{says(day, now.ahead_min)}</StatusLine>;
}

function Sliders({
  orbit,
  day,
  onOrbit,
  onDay,
  onHold,
}: {
  orbit: Orbit;
  day: number;
  onOrbit: (next: Partial<Orbit>) => void;
  onDay: (day: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.analemma.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("day")}
          unit={p("day_unit")}
          value={day}
          min={0}
          max={LAST_DAY}
          step={1}
          digits={0}
          marks={[42, 132, 206, 306]}
          hint={p("day_hint")}
          onChange={(v) => {
            onHold();
            onDay(clamp(v, [0, LAST_DAY]));
          }}
        />
      </div>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={orbit.tilt_deg}
        min={TILTS_DEG[0]}
        max={TILTS_DEG[1]}
        step={0.1}
        digits={1}
        marks={[TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onOrbit({ tilt_deg: clamp(v, TILTS_DEG) })}
      />
      <SliderField
        label={p("eccentricity")}
        unit=""
        value={orbit.eccentricity}
        min={ECCENTRICITIES[0]}
        max={ECCENTRICITIES[1]}
        step={0.001}
        digits={3}
        marks={[ECCENTRICITY, MARS_ECCENTRICITY]}
        hint={p("eccentricity_hint")}
        onChange={(v) => onOrbit({ eccentricity: clamp(v, ECCENTRICITIES) })}
      />
      <SliderField
        label={p("perihelion")}
        unit="°"
        value={orbit.perihelion_deg}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("perihelion_hint")}
        onChange={(v) => onOrbit({ perihelion_deg: clamp(v, [0, 360]) })}
      />
    </>
  );
}

function Tiles({ longer, now, year }: { longer: number; now: Moment; year: YearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.analemma.play.${key}`, o);
  // Rounding leaves 1e-13 where nothing moves, which would print as "−0.0".
  const tidy = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);
  // Without an ellipse both extremes come twice a year, equally great.
  const around = (value: number, day: number) =>
    tidy(value) === 0 || year.shape === "even" ? undefined : p("around", { date: dateText(Math.max(0, day), locale) });
  return (
    <Figures
      tiles={[
        { key: "ahead", label: p("sundial_now"), value: tidy(now.ahead_min), digits: 1, unit: "min" },
        { key: "declination", label: p("height_now"), value: tidy(now.declination_deg), digits: 1, unit: "°" },
        {
          key: "most",
          label: p("most_ahead"),
          value: tidy(year.ahead_min),
          digits: 1,
          unit: "min",
          note: around(year.ahead_min, year.ahead_day),
        },
        {
          key: "least",
          label: p("most_behind"),
          value: tidy(year.behind_min),
          digits: 1,
          unit: "min",
          note: around(year.behind_min, year.behind_day),
        },
        { key: "width", label: p("width"), value: tidy(year.width_deg), digits: 1, unit: "°" },
        { key: "longer", label: p("longer"), value: tidy(longer), digits: 1, unit: "s", note: p("longer_note") },
      ]}
    />
  );
}

function AnalemmaPlay({ start, preview = false, paused = false }: { start: AnalemmaRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [orbit, setOrbit] = useState<Orbit>({
    eccentricity: start.eccentricity,
    tilt_deg: start.tilt_deg,
    perihelion_deg: start.perihelion_deg,
  });
  // Past the last day only in the preview, while it rests.
  const [clock, setClock] = useState(start.day);
  const day = Math.min(LAST_DAY, clock);
  const path = useMemo(() => yearPath(orbit), [orbit]);
  const year = useMemo(() => yearFigures({ ...orbit, day: 0 }), [orbit]);
  const now = moment({ ...orbit, day });

  useFrameLoop(running, (dt) => {
    const next = clock + dt * DAYS_A_SECOND;
    if (preview) setClock(next > LAST_DAY + REST_S * DAYS_A_SECOND ? 0 : next);
    else if (next < LAST_DAY) setClock(next);
    else {
      setClock(LAST_DAY);
      setRunning(false);
    }
  });
  /** Run on the last day starts the year again. */
  const run = (on: boolean) => {
    if (on && clock >= LAST_DAY) setClock(0);
    setRunning(on);
  };
  const wholeYear = () => {
    setClock(LAST_DAY);
    setRunning(false);
  };

  // A check case's "Set it up": its orbit, its axis and its day.
  useCheckSetting("analemma", (setting) => {
    if (preview) return false;
    setRunning(false);
    setOrbit({
      eccentricity: settingNumber(setting, "eccentricity", orbit.eccentricity),
      tilt_deg: settingNumber(setting, "tilt_deg", orbit.tilt_deg),
      perihelion_deg: settingNumber(setting, "perihelion_deg", orbit.perihelion_deg),
    });
    setClock(settingNumber(setting, "day", LAST_DAY));
    return true;
  });

  const scene = <SkyView orbit={orbit} path={path} day={day} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.analemma.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={wholeYear}>
            {p("play.whole_year")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {WORLDS.map(([key, world]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setOrbit(world)}>
              {p(`play.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <YearChart orbit={orbit} path={path} day={day} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status day={day} now={now} year={year} />
          <Sliders
            orbit={orbit}
            day={day}
            onOrbit={(next) => setOrbit({ ...orbit, ...next })}
            onDay={setClock}
            onHold={() => setRunning(false)}
          />
          <Tiles longer={noonLongerS({ ...orbit, day })} now={now} year={year} />
        </div>
      </div>
    </WidgetCard>
  );
}
