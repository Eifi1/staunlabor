import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { TransitRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/transit";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  dimming,
  figures,
  INSTRUMENTS,
  LEAST_NOISE,
  LEAST_PERIOD,
  LEAST_RADIUS,
  LEAST_SEEN,
  MOST_NOISE,
  MOST_PERIOD,
  MOST_RADIUS,
  MOST_TRANSITS,
  THRESHOLD,
  windowH,
  world,
  WORLD_NAMES,
  type Instrument,
  type TransitFigures,
  type Trial,
  type WorldName,
} from "./simulate/transit";
import { SIDE } from "./stage";
import { TransitComputed, TransitModel, TransitTrick } from "./transit-sections";
import { percentText, TransitView, WobbleView } from "./transit-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the planet's name, or `own` once it was changed. */
interface Setup {
  world: WorldName | "own";
  trial: Trial;
}

/** Where the play stands: how far through the window, 0 to 1, and how many whole
 *  transits are already laid on top of one another. */
interface Clock {
  share: number;
  transits: number;
}
const START: Clock = { share: 0, transits: 0 };

/** One transit in the drawing, in seconds. */
const TRANSIT_S = 8;
/** The tilt slider's ends, degrees; left of the least stands 0, seen edge on. */
const TILT = { lowest: 0.01, highest: 90 } as const;

const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as readonly Instrument[];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isWorld = (name: unknown): name is WorldName => WORLD_NAMES.includes(name as WorldName);
/** Decimals for three figures of a value, at most six. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(Number(v.toPrecision(3))) || 1)), 0, 6);

const setupOf = (start: TransitRequest): Setup => ({ world: start.world, trial: world(start.world, start.noise_ppm) });

/** The setup a check case asks for: one of the planets with the case's year and noise. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const name = isWorld(setting.world) ? setting.world : "osiris";
  const trial = world(name, settingNumber(setting, "noise_ppm", current.trial.noise_ppm));
  return { world: name, trial: { ...trial, period_days: settingNumber(setting, "period_days", trial.period_days) } };
}

/**
 * The shadow of another world (`experiments.transit`): a planet crosses its star's
 * disc, the star's light dips under it, transits are laid on top of one another
 * until the noise has shrunk, and the star wobbles, from the browser port
 * (`simulate/transit.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function TransitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.transit as TransitRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (request ? setupOf(request) : null);
  return (
    <ExhibitFrame
      exhibit="transit"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.transit.at.lamp")}</p>
          <p>{t("experiments.transit.at.star")}</p>
          <p>{t("experiments.transit.at.page")}</p>
        </>
      }
      whatHappens={<TransitModel />}
      computed={<TransitComputed />}
      sweetSpot={<TransitTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TransitPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** HD 209458 b's first transit, again and again, for the overview. */
export function TransitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.transit as TransitRequest | undefined;
  if (!request) return <PreviewPending />;
  return <TransitPlay setup={setupOf(request)} preview paused={paused} />;
}

/** What the reader is told: where the planet stands and what is missing now, and once
 *  a transit is measured, whether the dip stands out of the noise. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  trial: Trial,
  shown: TransitFigures,
  hours: number,
  transits: number,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.transit.play.status.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 3);
  if (shown.needed === null || shown.wait_years === null) {
    return s("never", { radii: n(shown.miss), speed: n(shown.star_speed_m_s) });
  }
  const missing = dimming(trial, hours);
  const now = missing > 0 ? s("before", { missing: percentText(missing, locale) }) : s(hours < 0 ? "coming" : "past");
  if (transits === 0) return now;
  const [count, signal] = [formatNumber(transits, 0, locale), n(shown.signal)];
  if (shown.signal >= THRESHOLD && transits >= LEAST_SEEN) return `${now} ${s("found", { n: count, signal })}`;
  const needed = { needed: formatNumber(shown.needed, 0, locale), years: n(shown.wait_years) };
  return `${now} ${s(shown.signal >= THRESHOLD ? "few" : "lost", { n: count, signal, ...needed })}`;
}

/** The planet and the instrument, above the views. */
function TransitChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transit.play.${key}`);
  const { trial } = setup;
  const instrument = INSTRUMENT_NAMES.find((name) => INSTRUMENTS[name] === trial.noise_ppm) ?? null;
  return (
    <>
      <Select
        label={p("world")}
        value={setup.world}
        onChange={(e) =>
          isWorld(e.target.value) && onSetup({ world: e.target.value, trial: world(e.target.value, trial.noise_ppm) })
        }
      >
        {WORLD_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.transit.worlds.${name}`)}
          </option>
        ))}
        {setup.world === "own" && <option value="own">{t("experiments.transit.worlds.own")}</option>}
      </Select>
      <ToggleGroup
        allowEmpty
        label={p("instrument")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={instrument}
        onChange={(v: Instrument | null) => v && onSetup({ ...setup, trial: { ...trial, noise_ppm: INSTRUMENTS[v] } })}
        options={INSTRUMENT_NAMES.map((name) => ({
          value: name,
          label: t(`experiments.transit.instruments.${name}`),
        }))}
      />
    </>
  );
}

/** The hour, how many transits are laid on top of one another, the planet's size,
 *  its year, how its path lies, and the instrument's noise. */
function TransitSliders({
  setup,
  onSetup,
  shown,
  clock,
  onClock,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: TransitFigures;
  clock: Clock;
  onClock: (next: Clock) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transit.play.${key}`);
  const { trial } = setup;
  const half = windowH(trial);
  const own = (change: Partial<Trial>) => onSetup({ world: "own", trial: { ...trial, ...change } });
  return (
    <>
      <SliderField
        label={p("hours")}
        unit="h"
        value={(2 * clock.share - 1) * half}
        min={-half}
        max={half}
        step={half / 100}
        digits={digitsFor(half)}
        marks={[0]}
        hint={p("hours_hint")}
        onChange={(v) => onClock({ ...clock, share: clamp((v / half + 1) / 2, 0, 1) })}
      />
      <SliderField
        label={p("transits")}
        unit=""
        value={clock.transits}
        min={1}
        max={MOST_TRANSITS}
        step={1}
        digits={0}
        log
        zeroStop
        marks={shown.needed !== null && shown.needed <= MOST_TRANSITS ? [shown.needed] : undefined}
        hint={p("transits_hint")}
        onChange={(v) => onClock({ ...clock, transits: Math.round(clamp(v, 0, MOST_TRANSITS)) })}
      />
      <SliderField
        label={p("radius")}
        unit={p("earth_radii")}
        readoutClassName="w-44"
        value={trial.radius}
        min={LEAST_RADIUS}
        max={MOST_RADIUS}
        step={0.1}
        digits={digitsFor(trial.radius)}
        log
        marks={[1, world("jupiter", 1).radius]}
        hint={p("radius_hint")}
        onChange={(v) => own({ radius: clamp(v, LEAST_RADIUS, MOST_RADIUS) })}
      />
      <SliderField
        label={p("period")}
        unit={p("days")}
        value={trial.period_days}
        min={LEAST_PERIOD}
        max={MOST_PERIOD}
        step={1}
        digits={digitsFor(trial.period_days)}
        log
        marks={[365.256]}
        hint={p("period_hint")}
        onChange={(v) => own({ period_days: clamp(v, LEAST_PERIOD, MOST_PERIOD) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={trial.tilt_deg}
        min={TILT.lowest}
        max={TILT.highest}
        step={0.01}
        digits={2}
        log
        zeroStop
        marks={[shown.most_tilt_deg]}
        hint={p("tilt_hint")}
        onChange={(v) => own({ tilt_deg: clamp(v, 0, TILT.highest) })}
      />
      <SliderField
        label={p("noise")}
        unit={p("ppm")}
        value={trial.noise_ppm}
        min={LEAST_NOISE}
        max={MOST_NOISE}
        step={1}
        digits={digitsFor(trial.noise_ppm)}
        log
        marks={INSTRUMENT_NAMES.map((name) => INSTRUMENTS[name])}
        hint={p("noise_hint")}
        onChange={(v) => onSetup({ ...setup, trial: { ...trial, noise_ppm: clamp(v, LEAST_NOISE, MOST_NOISE) } })}
      />
    </>
  );
}

function TransitFigureTiles({ shown }: { shown: TransitFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transit.play.${key}`);
  const tile = (key: string, value: number | null, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: value === null ? 0 : digitsFor(value),
    unit,
    note,
  });
  const none = shown.needed === null ? p("no_transit") : undefined;
  return (
    <Figures
      tiles={[
        tile("depth", 100 * shown.depth, "%"),
        tile("duration", shown.duration_h, "h"),
        tile("signal", shown.signal, ""),
        { ...tile("needed", shown.needed, "", none), digits: 0 },
        tile("wait", shown.wait_years, p("years"), none),
        tile("miss", shown.miss, p("star_radii")),
        tile("distance", shown.distance_au, "au"),
        tile("chance", 100 * shown.chance, "%"),
        tile("speed", shown.star_speed_m_s, "m/s"),
        tile("density", shown.density, "g/cm³"),
      ]}
    />
  );
}

function TransitPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState<Clock>(START);
  const { trial } = setup;

  /** A transit over, the next begins, laid on top of those before; the preview's starts anew. */
  useFrameLoop(running, (dt) => {
    const share = clock.share + dt / TRANSIT_S;
    if (share < 1) setClock({ ...clock, share });
    else setClock({ share: 0, transits: preview ? 0 : Math.min(MOST_TRANSITS, clock.transits + 1) });
  });

  // A check case's "Set it up": its planet in the middle of its star, the case's transits taken.
  useCheckSetting("transit", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setClock({ share: 0.5, transits: Math.round(settingNumber(setting, "transits", 1)) });
    setRunning(false);
    return true;
  });

  const hours = (2 * clock.share - 1) * windowH(trial);
  const shown = useMemo(() => figures(trial, clock.transits), [trial, clock.transits]);
  const name = t(`experiments.transit.worlds.${setup.world}`);
  const scene = <TransitView trial={trial} name={name} hours={hours} transits={clock.transits} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.transit.play.${key}`);
  const byHand = (next: Clock) => {
    setRunning(false);
    setClock(next);
  };
  /** Another planet begins its own measurement; a slider keeps the transits taken. */
  const choose = (next: Setup) => {
    if (next.world !== setup.world && next.world !== "own") setClock(START);
    onSetup(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={clock.share > 0 || clock.transits > 0}
          />
          <RestartButton onClick={() => setClock(START)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <TransitChoices setup={setup} onSetup={choose} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WobbleView trial={trial} crosses={shown.needed !== null} />
            <figcaption className="text-center text-caption text-muted">{p("caption_wobble")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TransitSliders setup={setup} onSetup={choose} shown={shown} clock={clock} onClock={byHand} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, trial, shown, hours, clock.transits, locale)}
          </p>
          <TransitFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
