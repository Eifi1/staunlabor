import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { ChirpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ChirpComputed, ChirpModel, ChirpTrick } from "./chirp-sections";
import { useChirpSound } from "./chirp-sound";
import { SceneView, timeText, ToneChart } from "./chirp-views";
import { CHECKS } from "./checks/chirp";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCE,
  endHz,
  figures,
  hzBefore,
  LOWEST_HZ,
  MASS,
  PAIRS,
  PROTON_AM,
  timeToZeroS,
  type ChirpFigures,
  type Setup,
} from "./simulate/chirp";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.chirp.play.status",
  widest: {
    circling: { hz: "00.0", turns: "00.0", time: "00.0" },
    rough: { hz: "00.0", time: "0.000" },
  },
};

type PairName = keyof typeof PAIRS;
/** How much higher than it is the wave is played: as it is, or two octaves. */
type Higher = 1 | 4;

const PAIR_NAMES = Object.keys(PAIRS) as readonly PairName[];
/** A run begins where the reader stands, unless the end is further off than this, drawn, s: a
 *  light pair at 20 Hz would circle for hours. */
const LONGEST_RUN_S = 40;
/** The overview: how long the end is held before the pair begins anew, s. */
const PREVIEW_REST_S = 1.2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isPair = (name: unknown): name is PairName => PAIR_NAMES.includes(name as PairName);
/** Decimals for three figures of a value, at most six. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(Number(v.toPrecision(3))) || 1)), 0, 6);

/** The measured pair these are the masses and the distance of, if any. */
function nameOf(s: Setup): PairName | "own" {
  const same = ([m1, m2, far]: readonly [number, number, number]) =>
    m1 === s.mass_1_sun && m2 === s.mass_2_sun && far === s.distance_mly;
  return PAIR_NAMES.find((name) => same(PAIRS[name])) ?? "own";
}

/** A pair with its masses and distance set, at the tone its run begins with. */
function begun(change: Omit<Setup, "hz">): Setup {
  const start = { ...change, hz: LOWEST_HZ };
  return { ...start, hz: figures(start).run_hz };
}

function measured(name: PairName): Setup {
  const [mass_1_sun, mass_2_sun, distance_mly] = PAIRS[name];
  return begun({ mass_1_sun, mass_2_sun, distance_mly });
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  const [m1, m2] = [n("mass_1_sun"), n("mass_2_sun")];
  const hz = clamp(n("hz"), LOWEST_HZ, endHz(m1, m2));
  return { mass_1_sun: m1, mass_2_sun: m2, distance_mly: n("distance_mly"), hz };
}

/** The pair `dt` drawn seconds later, at the touch at the latest. */
function later(setup: Setup, shown: ChirpFigures, dt: number): Setup {
  const left = shown.left_s - dt / shown.slow;
  if (left <= 0) return { ...setup, hz: shown.end_hz };
  const rest = timeToZeroS(shown.chirp_mass_sun, shown.end_hz);
  return { ...setup, hz: clamp(hzBefore(shown.chirp_mass_sun, rest + left), LOWEST_HZ, shown.end_hz) };
}

/**
 * The tone of two black holes (`experiments.chirp`): the pair from above, the wave that
 * arrives and what it does to LIGO's arms, the tone over time, and the wave as a sound,
 * from the browser port (`simulate/chirp.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function ChirpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chirp as ChirpRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="chirp"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chirp.at.pair")}</p>
          <p>{t("experiments.chirp.at.measured")}</p>
          <p>{t("experiments.chirp.at.page")}</p>
        </>
      }
      whatHappens={<ChirpModel />}
      computed={<ChirpComputed />}
      sweetSpot={<ChirpTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChirpPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** GW150914 from 35 Hz to its end, again and again, for the overview. */
export function ChirpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chirp as ChirpRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(start);
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  useFrameLoop(running, (dt) => {
    if (shown.left_s > 0) return setSetup(later(setup, shown, dt));
    setRested(rested + dt < PREVIEW_REST_S ? rested + dt : 0);
    if (rested + dt >= PREVIEW_REST_S) setSetup(start);
  });
  return <SceneView setup={setup} shown={shown} />;
}

/** What the pair does now: it circles, it is past the last stable orbit, or it has touched. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: ChirpFigures,
  locale: string,
) {
  const s = (key: string, o: Record<string, string>) => t(`experiments.chirp.play.status.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 3);
  const said = { hz: n(setup.hz), km: formatNumber(shown.separation_km, 0, locale) };
  if (shown.left_s <= 0) return s("touch", { ...said, turns: n(setup.hz / 2) });
  const time = timeText(shown.left_s, locale);
  if (shown.rough) return s("rough", { ...said, time });
  return s("circling", { ...said, time, turns: n(setup.hz / 2), waves: n(shown.waves_left) });
}

/** The pair, the sound and how high it is played, above the views. */
function ChirpChoices({
  setup,
  onSetup,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  sound: {
    on: boolean;
    onSound: (on: boolean) => void;
    available: boolean;
    higher: Higher;
    onHigher: (h: Higher) => void;
  };
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chirp.play.${key}`);
  const name = nameOf(setup);
  return (
    <>
      <Select
        label={p("pair")}
        value={name}
        onChange={(e) => isPair(e.target.value) && onSetup(measured(e.target.value))}
      >
        {PAIR_NAMES.map((one) => (
          <option key={one} value={one}>
            {t(`experiments.chirp.pairs.${one}`)}
          </option>
        ))}
        {name === "own" && <option value="own">{t("experiments.chirp.pairs.own")}</option>}
      </Select>
      <SoundSwitch checked={sound.on} onChange={sound.onSound} available={sound.available} hint={p("sound_hint")} />
      <ToggleGroup
        label={p("higher")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(sound.higher)}
        onChange={(v: string) => sound.onHigher(v === "4" ? 4 : 1)}
        options={[
          { value: "1", label: p("higher_as_is") },
          { value: "4", label: p("higher_four") },
        ]}
      />
    </>
  );
}

/** The moment, told by the tone, the two masses and the distance. */
function ChirpSliders({
  setup,
  onSetup,
  onHz,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  onHz: (hz: number) => void;
  shown: ChirpFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chirp.play.${key}`);
  const mass = (key: "mass_1_sun" | "mass_2_sun") => (
    <SliderField
      label={p(key)}
      unit={p("suns")}
      readoutClassName="w-44"
      value={setup[key]}
      min={MASS[0]}
      max={MASS[1]}
      step={0.1}
      digits={digitsFor(setup[key])}
      log
      marks={[3]}
      hint={p("mass_hint")}
      onChange={(v) => onSetup(begun({ ...setup, [key]: clamp(v, ...MASS) }))}
    />
  );
  return (
    <>
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.hz}
        min={LOWEST_HZ}
        max={shown.end_hz}
        step={1}
        digits={digitsFor(setup.hz)}
        log
        marks={shown.last_stable_hz < shown.end_hz ? [shown.last_stable_hz] : undefined}
        hint={p("tone_hint")}
        onChange={(v) => onHz(clamp(v, LOWEST_HZ, shown.end_hz))}
      />
      {mass("mass_1_sun")}
      {mass("mass_2_sun")}
      <SliderField
        label={p("distance")}
        unit={p("mly")}
        readoutClassName="w-44"
        value={setup.distance_mly}
        min={DISTANCE[0]}
        max={DISTANCE[1]}
        step={10}
        digits={0}
        log
        marks={[130, 1337]}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ ...setup, distance_mly: clamp(v, ...DISTANCE) })}
      />
    </>
  );
}

function ChirpTiles({ shown }: { shown: ChirpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.chirp.play.${key}`, o);
  const tile = (key: string, value: number, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: digitsFor(value),
    unit,
    note,
  });
  const parts = formatSig(PROTON_AM / shown.change_am, locale, 2);
  return (
    <Figures
      tiles={[
        tile("chirp", shown.chirp_mass_sun, p("suns")),
        tile("apart", shown.separation_km, "km"),
        tile("speed", 100 * shown.speed_share, "%"),
        tile("change", shown.change_am, "am", p("change_note", { parts })),
        tile("radiated", shown.radiated_sun, p("suns")),
        tile("contact", shown.contact_km, "km"),
        tile("last", shown.last_stable_hz, "Hz", shown.last_stable_hz > shown.end_hz ? p("last_note") : undefined),
        tile("end", shown.end_hz, "Hz"),
      ]}
    />
  );
}

function ChirpPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [soundOn, setSoundOn] = useState(false);
  const [higher, setHigher] = useState<Higher>(1);
  const sound = useChirpSound(soundOn);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = later(setup, shown, dt);
    if (next.hz >= shown.end_hz) setRunning(false);
    onSetup(next);
  });

  /** Run from where the reader stands; anew from the end, or from too far before it. A reader who
   *  asked for reduced motion sees the end at once. */
  const run = (go: boolean) => {
    if (!go) return setRunning(false);
    if (!startsRunning()) return onSetup({ ...setup, hz: shown.left_s > 0 ? shown.end_hz : shown.run_hz });
    if (shown.left_s <= 0 || shown.left_s * shown.slow > LONGEST_RUN_S) onSetup({ ...setup, hz: shown.run_hz });
    setRunning(true);
  };
  const change = (next: Setup) => {
    setRunning(false);
    onSetup(next);
  };

  // A check case's "Set it up": its pair, at its moment.
  useCheckSetting("chirp", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.chirp.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={run}
            started={setup.hz > shown.run_hz && shown.left_s > 0}
          />
          <RestartButton onClick={() => change({ ...setup, hz: shown.run_hz })} />
          <Button size="sm" variant="secondary" disabled={!soundOn} onClick={() => sound.play(setup, higher)}>
            {p("listen")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ChirpChoices
            setup={setup}
            onSetup={change}
            sound={{
              on: soundOn,
              onSound: setSoundOn,
              available: sound.available,
              higher,
              onHigher: setHigher,
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slow: formatSig(shown.slow, locale, 2) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ToneChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chirp.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{statusOf(t, setup, shown, locale)}</StatusLine>
          <ChirpSliders setup={setup} onSetup={change} onHz={(hz) => change({ ...setup, hz })} shown={shown} />
          <ChirpTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
