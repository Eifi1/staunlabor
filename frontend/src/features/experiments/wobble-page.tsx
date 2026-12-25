import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { WobbleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wobble";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  chance,
  ERROR,
  FALSE_ALARM,
  figures,
  fit,
  gapNights,
  INSTRUMENTS,
  JUPITER_EARTHS,
  LEAST_NIGHTS,
  leastMass,
  MASS,
  MOST_E,
  MOST_NIGHTS,
  PERIOD,
  readings,
  search,
  SHORTEST_GAPS,
  SPAN_GAPS,
  world,
  WORLD_NAMES,
  type Instrument,
  type Pair,
  type Wave,
  type WobbleFigures,
  type WorldName,
} from "./simulate/wobble";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WobbleComputed, WobbleModel, WobbleTrick } from "./wobble-sections";
import { WobbleScene } from "./wobble-views";

/** Everything the reader sets but the nights: the planet's name, or `own` once it was
 *  changed, and the trial year the nights are folded on, days. */
interface Setup {
  world: WorldName | "own";
  pair: Pair;
  trial: number;
}

/** So many readings a second as the page runs. */
const NIGHTS_PER_S = 2;
/** The first trial year, in gaps between two readings: no planet's own. */
const START_GAPS = 3;
/** A wave passes through the readings if they lie no further off it, in their own errors. */
const WITHIN = 1.5;
/** The overview's nights, from and to, over and over. */
const PREVIEW = { from: 24, to: 48 } as const;

const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as readonly Instrument[];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isWorld = (name: unknown): name is WorldName => WORLD_NAMES.includes(name as WorldName);
/** Decimals for three figures of a value, at most six. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(Number(v.toPrecision(3))) || 1)), 0, 6);

const setupOf = (name: WorldName, errorMS: number): Setup => {
  const pair = world(name, errorMS);
  return { world: name, pair, trial: START_GAPS * gapNights(pair) };
};

/** The setup a check case asks for, its nights folded on the planet's own year: one of
 *  the page's planets, or one of the case's own. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const errorMS = settingNumber(setting, "error_m_s", current.pair.error_m_s);
  if (isWorld(setting.world)) {
    const pair = world(setting.world, errorMS);
    return { world: setting.world, pair, trial: pair.period_days };
  }
  const pair: Pair = {
    star_mass: settingNumber(setting, "star_mass", current.pair.star_mass),
    mass: settingNumber(setting, "mass", current.pair.mass),
    period_days: settingNumber(setting, "period_days", current.pair.period_days),
    eccentricity: 0,
    omega_deg: 0,
    incline_deg: settingNumber(setting, "incline_deg", current.pair.incline_deg),
    error_m_s: errorMS,
  };
  return { world: "own", pair, trial: pair.period_days };
}

/** How many readings are taken `days` after the first. */
const nightsAt = (days: number, gap: number) => Math.min(MOST_NIGHTS, Math.floor(days / gap + 1e-9) + 1);

/**
 * The star that trembles (`experiments.wobble`): star and planet round their common
 * centre, the star's light and speed, a reading every night, and all nights folded on a
 * trial year until they fall into line, from the browser port (`simulate/wobble.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WobblePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.wobble as WobbleRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (request ? setupOf(request.world, request.error_m_s) : null);
  return (
    <ExhibitFrame
      exhibit="wobble"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wobble.at.dance")}</p>
          <p>{t("experiments.wobble.at.star")}</p>
          <p>{t("experiments.wobble.at.page")}</p>
        </>
      }
      whatHappens={<WobbleModel />}
      computed={<WobbleComputed />}
      sweetSpot={<WobbleTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WobblePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** 51 Pegasi's nights folded on its planet's year, night after night, for the overview. */
export function WobblePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.wobble as WobbleRequest | undefined;
  if (!request) return <PreviewPending />;
  const start = setupOf(request.world, request.error_m_s);
  return <WobblePlay setup={{ ...start, trial: start.pair.period_days }} preview paused={paused} />;
}

/** What the nights say on this trial year. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  pair: Pair,
  wave: Wave,
  nights: number,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wobble.play.status.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 3);
  const [count, period] = [formatNumber(nights, 0, locale), n(wave.period_days)];
  if (nights < LEAST_NIGHTS) return s("few", { n: count });
  const lasted = (nights - 1) * gapNights(pair);
  if (wave.period_days > lasted) return s("short", { n: count, days: formatNumber(lasted, 0, locale), period });
  const byNoise = chance(wave.strength, nights);
  if (byNoise > FALSE_ALARM) return s("none", { period, chance: formatSig(100 * byNoise, locale, 2) });
  if (wave.spread > WITHIN) return s("partly", { period, spread: formatSig(wave.spread, locale, 2) });
  const mass = leastMass(pair.star_mass, wave.height, wave.period_days);
  return s("found", { period, speed: n(wave.height), mass: n(mass), earths: n(mass * JUPITER_EARTHS) });
}

/** The planet and the instrument, above the views. */
function WobbleChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wobble.play.${key}`);
  const { pair } = setup;
  const instrument = INSTRUMENT_NAMES.find((name) => INSTRUMENTS[name] === pair.error_m_s) ?? null;
  return (
    <>
      <Select
        label={p("world")}
        value={setup.world}
        onChange={(e) => isWorld(e.target.value) && onSetup(setupOf(e.target.value, pair.error_m_s))}
      >
        {WORLD_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.wobble.worlds.${name}`)}
          </option>
        ))}
        {setup.world === "own" && <option value="own">{t("experiments.wobble.worlds.own")}</option>}
      </Select>
      <ToggleGroup
        allowEmpty
        label={p("instrument")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={instrument}
        onChange={(v: Instrument | null) => v && onSetup({ ...setup, pair: { ...pair, error_m_s: INSTRUMENTS[v] } })}
        options={INSTRUMENT_NAMES.map((name) => ({
          value: name,
          label: t(`experiments.wobble.instruments.${name}`),
        }))}
      />
    </>
  );
}

/** The trial year and the nights: what the reader looks for the planet with. */
function NightSliders({
  setup,
  onSetup,
  shown,
  nights,
  onNights,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: WobbleFigures;
  nights: number;
  onNights: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wobble.play.${key}`);
  const [shortest, longest] = [SHORTEST_GAPS * shown.gap, SPAN_GAPS * shown.gap];
  return (
    <>
      <SliderField
        label={p("trial")}
        unit={p("days")}
        value={setup.trial}
        min={shortest}
        max={longest}
        step={shown.gap / 100}
        // The track's finest step throughout: a year typed while a long one stands keeps its decimals (4.23, not 4.2).
        digits={digitsFor(shortest)}
        log
        hint={p("trial_hint")}
        onChange={(v) => onSetup({ ...setup, trial: clamp(v, shortest, longest) })}
      />
      <SliderField
        label={p("nights")}
        unit=""
        value={nights}
        min={1}
        max={MOST_NIGHTS}
        step={1}
        digits={0}
        log
        marks={shown.needed === null ? undefined : [shown.needed]}
        hint={p("nights_hint")}
        onChange={(v) => onNights(Math.round(clamp(v, 1, MOST_NIGHTS)))}
      />
    </>
  );
}

/** The planet's mass and year, how its path is drawn and tilted, and the readings' error. */
function PlanetSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wobble.play.${key}`);
  const { pair } = setup;
  const own = (change: Partial<Pair>) => onSetup({ ...setup, world: "own", pair: { ...pair, ...change } });
  return (
    <>
      <SliderField
        label={p("mass")}
        unit={p("jupiters")}
        readoutClassName="w-44"
        value={pair.mass}
        min={MASS[0]}
        max={MASS[1]}
        step={0.001}
        digits={digitsFor(pair.mass)}
        log
        marks={[1 / JUPITER_EARTHS, 1]}
        hint={p("mass_hint")}
        onChange={(v) => own({ mass: clamp(v, ...MASS) })}
      />
      <SliderField
        label={p("period")}
        unit={p("days")}
        value={pair.period_days}
        min={PERIOD[0]}
        max={PERIOD[1]}
        step={0.01}
        digits={digitsFor(pair.period_days)}
        log
        marks={[365.256]}
        hint={p("period_hint")}
        onChange={(v) => own({ period_days: clamp(v, ...PERIOD) })}
      />
      <SliderField
        label={p("incline")}
        unit="°"
        value={pair.incline_deg}
        min={0}
        max={90}
        step={0.1}
        digits={1}
        hint={p("incline_hint")}
        onChange={(v) => own({ incline_deg: clamp(v, 0, 90) })}
      />
      <SliderField
        label={p("eccentricity")}
        unit=""
        value={pair.eccentricity}
        min={0}
        max={MOST_E}
        step={0.01}
        digits={2}
        hint={p("eccentricity_hint")}
        onChange={(v) => own({ eccentricity: clamp(v, 0, MOST_E) })}
      />
      <SliderField
        label={p("error")}
        unit="m/s"
        value={pair.error_m_s}
        min={ERROR[0]}
        max={ERROR[1]}
        step={0.01}
        digits={digitsFor(pair.error_m_s)}
        log
        marks={INSTRUMENT_NAMES.map((name) => INSTRUMENTS[name])}
        hint={p("error_hint")}
        onChange={(v) => onSetup({ ...setup, pair: { ...pair, error_m_s: clamp(v, ...ERROR) } })}
      />
    </>
  );
}

function WobbleTiles({ shown }: { shown: WobbleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wobble.play.${key}`);
  const tile = (key: string, value: number | null, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: value === null ? 0 : digitsFor(value),
    unit,
    note,
  });
  const none = shown.needed === null ? p("too_many") : undefined;
  return (
    <Figures
      tiles={[
        tile("speed", shown.speed_m_s, "m/s"),
        tile("shift", shown.shift_pm, "pm"),
        tile("least", shown.least_mass, p("jupiters")),
        tile("path", shown.star_path_km, "km"),
        tile("distance", shown.distance_au, "au"),
        tile("planet", shown.planet_km_s, "km/s"),
        { ...tile("needed", shown.needed, "", none), digits: 0 },
        tile("wait", shown.wait_years, p("years"), none),
      ]}
    />
  );
}

function WobblePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  /** Days since the first night. */
  const [days, setDays] = useState(preview ? PREVIEW.from : 0);
  const { pair, trial } = setup;
  const gap = gapNights(pair);
  const nights = nightsAt(days, gap);

  useFrameLoop(running, (dt) => {
    const next = days + dt * NIGHTS_PER_S * gap;
    const last = (preview ? PREVIEW.to : MOST_NIGHTS - 1) * gap;
    if (next < last) setDays(next);
    else if (preview) setDays(PREVIEW.from);
    else {
      setDays(last);
      setRunning(false);
    }
  });

  // A check case's "Set it up": its planet and nights, folded on the planet's own year.
  useCheckSetting("wobble", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    setDays((Math.round(settingNumber(setting, "nights", 30)) - 1) * gapNights(next.pair));
    setRunning(false);
    return true;
  });

  const read = useMemo(() => readings(pair, nights), [pair, nights]);
  const wave = useMemo(() => fit(read, trial, pair.error_m_s), [read, trial, pair.error_m_s]);
  const shown = useMemo(() => figures(pair), [pair]);
  const name = t(`experiments.wobble.worlds.${setup.world}`);
  const scene = <WobbleScene pair={pair} name={name} days={days} read={read} wave={wave} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.wobble.play.${key}`);
  /** Another planet begins its own nights; a slider keeps their number, spread as the new
   *  year asks, and the trial year within the slider's new ends. */
  const choose = (next: Setup) => {
    const spread = gapNights(next.pair);
    if (next.world !== setup.world && next.world !== "own") setDays(0);
    else if (spread !== gap) setDays((nights - 1) * spread);
    onSetup({ ...next, trial: clamp(next.trial, SHORTEST_GAPS * spread, SPAN_GAPS * spread) });
  };
  const byHand = (count: number) => {
    setRunning(false);
    setDays((count - 1) * gap);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={days > 0} />
          <RestartButton onClick={() => setDays(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Search}
            label={p("search")}
            disabled={nights < LEAST_NIGHTS}
            onClick={() => onSetup({ ...setup, trial: search(read, gap, pair.error_m_s).period_days })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <WobbleChoices setup={setup} onSetup={choose} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NightSliders setup={setup} onSetup={choose} shown={shown} nights={nights} onNights={byHand} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, pair, wave, nights, locale)}
          </p>
          <PlanetSliders setup={setup} onSetup={choose} />
          <WobbleTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
