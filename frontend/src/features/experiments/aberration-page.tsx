import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AberrationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AberrationComputed, AberrationModel, AberrationTrick } from "./aberration-sections";
import { FourStarsView, RainView, SkyView } from "./aberration-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/aberration";
import { ExhibitFrame } from "./exhibit-frame";
import { dateText } from "./parallax-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EARTH_KM_S,
  figures,
  LEAST_RAIN_M_S,
  MOST_RAIN_M_S,
  MOST_SPEED_KM_S,
  MOST_WALK_M_S,
  star,
  STAR_NAMES,
  type AberrationFigures,
  type Setup,
  type StarName,
} from "./simulate/aberration";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The star's name, or `own` once it was moved, and the engine's setup; the clock holds the day. */
interface Chosen {
  star: StarName | "own";
  setup: Setup;
}

/** A year in the drawing, in seconds, and in days. */
const YEAR_S = 12;
const YEAR_DAYS = 365.25;
/** From this angle on a star's ellipse is called a circle, below that one a line, degrees. */
const ROUND = 85;
const FLAT = 1;
/** Below this share of the full shift the earth runs straight at the star, or away from it. */
const STRAIGHT = 0.02;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isStar = (name: unknown): name is StarName => STAR_NAMES.includes(name as StarName);

const chosenOf = (start: AberrationRequest): Chosen => {
  const { star: name, ...rest } = start;
  return { star: name, setup: { ...star(name), ...rest } };
};

/** The setup a check case asks for: one of the stars, the day and the earth's speed. */
function chosenFrom({ star: now, setup }: Chosen, setting: CheckSetting): Chosen {
  const name = isStar(setting.star) ? setting.star : now === "own" ? "eltanin" : now;
  const { lon_deg, lat_deg, parallax_mas } = star(name);
  return {
    star: name,
    setup: {
      ...setup,
      lon_deg,
      lat_deg,
      parallax_mas,
      day: settingNumber(setting, "day", setup.day),
      speed_km_s: settingNumber(setting, "speed_km_s", setup.speed_km_s),
    },
  };
}

/**
 * The rain that comes from ahead (`experiments.aberration`): the earth's year
 * through the starlight, a star's small ellipse in the telescope, four stars
 * nodding together, and a walker's umbrella in the rain, from the browser port
 * (`simulate/aberration.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function AberrationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.aberration as AberrationRequest | undefined;
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const shown = chosen ?? (request ? chosenOf(request) : null);
  return (
    <ExhibitFrame
      exhibit="aberration"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.aberration.at.rain")}</p>
          <p>{t("experiments.aberration.at.star")}</p>
          <p>{t("experiments.aberration.at.page")}</p>
        </>
      }
      whatHappens={<AberrationModel />}
      computed={<AberrationComputed />}
      sweetSpot={<AberrationTrick />}
    >
      {defaults.isPending || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AberrationPlay chosen={shown} onChosen={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** Bradley's star through the year, again and again, for the overview. */
export function AberrationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.aberration as AberrationRequest | undefined;
  if (!request) return <PreviewPending />;
  return <AberrationPlay chosen={chosenOf(request)} preview paused={paused} />;
}

/** What the reader is told: where the star is seen that day, unless the year runs
 *  too fast to read it, and what it draws in a year. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: AberrationFigures,
  running: boolean,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.aberration.play.status.${key}`, o);
  const n = (v: number) => formatNumber(v, 1, locale);
  if (setup.speed_km_s === 0) return s("still");
  const [width, height] = [n(shown.width_arcsec), n(shown.height_arcsec)];
  const angle = Math.abs(setup.lat_deg);
  const year =
    angle < FLAT || shown.south_day === null
      ? s("line", { width })
      : s(angle >= ROUND ? "circle" : "ellipse", { width, height, south: dateText(shown.south_day, locale) });
  if (running) return year;
  const date = dateText(setup.day, locale);
  const straight = shown.shift_arcsec < STRAIGHT * shown.kappa_arcsec;
  return `${straight ? s("straight", { date }) : s("ahead", { date, shift: n(shown.shift_arcsec) })} ${year}`;
}

/** The star, and what the telescope shows beside it. */
function AberrationChoices({
  chosen,
  onChosen,
  parallax,
  onParallax,
}: {
  chosen: Chosen;
  onChosen: (next: Chosen) => void;
  parallax: boolean;
  onParallax: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aberration.play.${key}`);
  const pick = (name: StarName) => {
    const { lon_deg, lat_deg, parallax_mas } = star(name);
    onChosen({ star: name, setup: { ...chosen.setup, lon_deg, lat_deg, parallax_mas } });
  };
  return (
    <>
      <Select
        label={p("star")}
        value={chosen.star}
        onChange={(e) => {
          if (isStar(e.target.value)) pick(e.target.value);
        }}
      >
        {STAR_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.aberration.stars.${name}`)}
          </option>
        ))}
        {chosen.star === "own" && <option value="own">{t("experiments.aberration.stars.own")}</option>}
      </Select>
      <ToggleGroup
        label={p("scope")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={parallax ? "both" : "alone"}
        onChange={(v: string) => onParallax(v === "both")}
        options={[
          { value: "alone", label: p("scope_alone") },
          { value: "both", label: p("scope_both") },
        ]}
      />
    </>
  );
}

/** The day, the star's angle, the earth's speed; the walker's and the rain's. */
function AberrationSliders({
  chosen,
  onChosen,
  onDay,
}: {
  chosen: Chosen;
  onChosen: (next: Chosen) => void;
  onDay: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.aberration.play.${key}`, o);
  const { setup } = chosen;
  const change = (by: Partial<Setup>) => onChosen({ ...chosen, setup: { ...setup, ...by } });
  return (
    <>
      <SliderField
        label={p("day", { date: dateText(setup.day, locale) })}
        unit=""
        value={clamp(Math.round(setup.day), 1, 365)}
        min={1}
        max={365}
        step={1}
        digits={0}
        hint={p("day_hint")}
        onChange={(v) => onDay(clamp(v, 1, 365))}
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={setup.lat_deg}
        min={-90}
        max={90}
        step={1}
        digits={1}
        marks={[0]}
        hint={p("latitude_hint")}
        onChange={(v) => onChosen({ star: "own", setup: { ...setup, lat_deg: clamp(v, -90, 90) } })}
      />
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={setup.speed_km_s}
        min={0}
        max={MOST_SPEED_KM_S}
        step={0.1}
        digits={1}
        marks={[EARTH_KM_S]}
        hint={p("speed_hint")}
        onChange={(v) => change({ speed_km_s: clamp(v, 0, MOST_SPEED_KM_S) })}
      />
      <SliderField
        label={p("walk")}
        unit="m/s"
        value={setup.walk_m_s}
        min={0}
        max={MOST_WALK_M_S}
        step={0.1}
        digits={1}
        hint={p("walk_hint")}
        onChange={(v) => change({ walk_m_s: clamp(v, 0, MOST_WALK_M_S) })}
      />
      <SliderField
        label={p("rain")}
        unit="m/s"
        value={setup.rain_m_s}
        min={LEAST_RAIN_M_S}
        max={MOST_RAIN_M_S}
        step={0.1}
        digits={1}
        hint={p("rain_hint")}
        onChange={(v) => change({ rain_m_s: clamp(v, LEAST_RAIN_M_S, MOST_RAIN_M_S) })}
      />
    </>
  );
}

function AberrationFigureTiles({ shown }: { shown: AberrationFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.aberration.play.${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("kappa", shown.kappa_arcsec, 2, "″"),
        tile("height", shown.height_arcsec, 1, "″"),
        tile("ratio", shown.ratio, 0, "×"),
        tile("light", shown.light_min, 2, "min"),
        tile("parallax", shown.parallax_arcsec, 3, "″"),
        tile("factor", shown.factor, 0, "×"),
        tile("tilt", shown.tilt_deg, 0, "°"),
        tile("like_rain", shown.like_rain_km_s, 1, "km/s"),
      ]}
    />
  );
}

function AberrationPlay({
  chosen,
  onChosen,
  preview = false,
  paused = false,
}: { chosen: Chosen; onChosen?: (next: Chosen) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  /** The day the page opened with, and the day it is. */
  const [first] = useState(chosen.setup.day);
  const [day, setDay] = useState(first);
  const [parallax, setParallax] = useState(false);

  useFrameLoop(running, (dt) => setDay((now) => (now + (dt * YEAR_DAYS) / YEAR_S) % YEAR_DAYS));

  // A check case's "Set it up": its star on its day, the year standing still.
  useCheckSetting("aberration", (setting) => {
    if (preview || !onChosen) return false;
    const next = chosenFrom(chosen, setting);
    onChosen(next);
    setDay(next.setup.day);
    setRunning(false);
    return true;
  });

  const setup = { ...chosen.setup, day };
  const name = t(`experiments.aberration.stars.${chosen.star}`);
  const scene = <SkyView setup={setup} name={name} day={day} parallax={parallax} />;
  if (preview || !onChosen) return scene;

  const shown = figures(setup);
  const p = (key: string) => t(`experiments.aberration.play.${key}`);
  const byHand = (next: number) => {
    setRunning(false);
    setDay(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={day !== first} />
          <RestartButton onClick={() => setDay(first)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <AberrationChoices chosen={chosen} onChosen={onChosen} parallax={parallax} onParallax={setParallax} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1">
              <FourStarsView speed={setup.speed_km_s} day={day} />
              <figcaption className="text-center text-caption text-muted">{p("caption_four")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <RainView setup={setup} tilt={shown.tilt_deg} />
              <figcaption className="text-center text-caption text-muted">{p("caption_rain")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <AberrationSliders chosen={{ ...chosen, setup }} onChosen={onChosen} onDay={byHand} />
          <p className="text-sm font-medium text-primary" role="status" aria-live={running ? "off" : "polite"}>
            {statusOf(t, setup, shown, running, locale)}
          </p>
          <AberrationFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
