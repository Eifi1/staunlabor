import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpinnerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spinner";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEARING,
  DISTANCE_MM,
  SEA_KPA,
  START_RPM,
  THIN_KPA,
  TURN_S,
  WEIGHT_G,
  figures,
  speed,
  type Setup,
  type SpinnerFigures,
} from "./simulate/spinner";
import { SpinnerComputed, SpinnerModel, SpinnerTrick } from "./spinner-sections";
import { useSpinTime } from "./spinner-time";
import { SceneView, SpeedChart } from "./spinner-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Air = "sea" | "thin" | "none";
const AIRS: Record<Air, number> = { sea: SEA_KPA, thin: THIN_KPA, none: 0 };
const SPEEDS = [1, 10] as const;
/** The spinner is drawn so many times slower than it turns, and time goes so many times slower while the hand turns. */
const DRAWN = 12;
const SLOW = 4;
/** The preview: the hand turns over in the first span of its loop and back in the second, s. */
const PREVIEW = { over: [2, 5], back: [8, 11], loop: 12 } as const;

/** What moves: the seconds since the flick, the angle drawn, which side is up, and the hand's turn from 0 to 1.
 *  `held` keeps the turn half-way, for a reader who asked for reduced motion. */
interface Motion {
  clock: number;
  spin: number;
  side: 0 | 1;
  turn: number | null;
  held: boolean;
}

const STILL: Motion = { clock: 0, spin: 0, side: 0, turn: null, held: false };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The motion after `dt` seconds of the reader's time. */
function advance(m: Motion, dt: number, setup: Setup, stop: number, running: boolean, pace: number): Motion {
  const turning = m.turn !== null && !m.held;
  const clock = running ? Math.min(stop, m.clock + dt * (turning ? 1 / SLOW : pace)) : m.clock;
  const drawn = running ? (speed(setup, clock) * dt) / DRAWN / (turning ? SLOW : 1) : 0;
  const next = { ...m, clock, spin: (m.spin + drawn) % (2 * Math.PI) };
  if (!turning || m.turn === null) return next;
  const turn = m.turn + dt / SLOW / setup.turn_s;
  return turn < 1 ? { ...next, turn } : { ...next, turn: null, side: m.side === 0 ? 1 : 0 };
}

/** The angle the hand has turned and which way it is turning. */
function handOf(m: Motion): { phi: number; way: 1 | -1 | 0 } {
  if (m.turn === null) return { phi: m.side * Math.PI, way: 0 };
  return m.side === 0 ? { phi: m.turn * Math.PI, way: 1 } : { phi: (1 - m.turn) * Math.PI, way: -1 };
}

/** The preview's hand at a moment of its loop. */
function previewHand(clock: number): { phi: number; way: 1 | -1 | 0 } {
  const at = clock % PREVIEW.loop;
  const share = ([from, to]: readonly [number, number]) => Math.min(1, Math.max(0, (at - from) / (to - from)));
  const [over, back] = [share(PREVIEW.over), share(PREVIEW.back)];
  const way = over > 0 && over < 1 ? 1 : back > 0 && back < 1 ? -1 : 0;
  return { phi: (over - back) * Math.PI, way };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    weight_g: n("weight_g"),
    distance_mm: n("distance_mm"),
    start_rpm: n("start_rpm"),
    air_kpa: n("air_kpa"),
    bearing: n("bearing"),
    turn_s: n("turn_s"),
  };
}

/**
 * The spinner in the hand (`experiments.spinner`): flicked, it runs down before the reader's eyes, braked by its
 * bearing and the air; turned over, it pushes the fingers along the arm. From the browser port
 * (`simulate/spinner.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinnerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinner as SpinnerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spinner"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spinner.at.spinner")}</p>
          <p>{t("experiments.spinner.at.page")}</p>
        </>
      }
      whatHappens={<SpinnerModel />}
      computed={<SpinnerComputed />}
      sweetSpot={<SpinnerTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinnerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The spinner at its start's speed, turned over and back again and again, for the overview. */
export function SpinnerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinner as SpinnerRequest | undefined;
  return start ? <PreviewPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ setup, preview = false, paused = false }: { setup: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock(clock + dt));
  const radS = speed(setup, 0);
  return (
    <SceneView
      setup={setup}
      radS={radS}
      spin={(radS * clock) / DRAWN}
      grams={figures(setup).torque_g}
      {...previewHand(clock)}
    />
  );
}

/** The spinner and the hand, in the column beside the views. */
function SpinnerSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spinner.play.${key}`);
  const slider = (
    key: "start_rpm" | "weight_g" | "distance_mm" | "bearing" | "turn_s",
    bounds: readonly [number, number],
    unit: string,
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={setup[key]}
      min={bounds[0]}
      max={bounds[1]}
      step={step}
      digits={digits}
      readoutClassName="w-44"
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(v, bounds) })}
    />
  );
  return (
    <>
      {slider("start_rpm", START_RPM, t("experiments.spinner.units.rpm"), 10, 0)}
      {slider("weight_g", WEIGHT_G, "g", 1, 0)}
      {slider("distance_mm", DISTANCE_MM, "mm", 1, 0)}
      {slider("bearing", BEARING, "×", 0.05, 2)}
      {slider("turn_s", TURN_S, "s", 0.05, 2)}
    </>
  );
}

function SpinnerTiles({ shown }: { shown: SpinnerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spinner.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "stop", label: p("stop"), value: shown.stop_s, digits: 0, unit: "s" },
        { key: "turns", label: p("turns"), value: shown.turns, digits: shown.turns < 10 ? 1 : 0 },
        { key: "energy", label: p("energy"), value: shown.energy_j, digits: shown.energy_j < 0.1 ? 4 : 2, unit: "J" },
        { key: "inertia", label: p("inertia"), value: shown.inertia_kg_m2 * 1e7, digits: 0, unit: "g cm²" },
        { key: "bearing", label: p("bearing_share"), value: 100 * shown.bearing_share, digits: 0, unit: "%" },
        { key: "air", label: p("air_share"), value: 100 * shown.air_share, digits: 0, unit: "%" },
        { key: "ratio", label: p("ratio"), value: shown.air_to_bearing, digits: shown.air_to_bearing < 0.1 ? 2 : 1 },
        { key: "torque", label: p("torque"), value: 1000 * shown.torque_n_m, digits: 1, unit: "mN m" },
      ]}
    />
  );
}

/** What the reader is told: the hand's push while it turns, else how the run stands. */
function useStatus(): (shown: SpinnerFigures, radS: number, clock: number, grams: number, turning: boolean) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useSpinTime();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.spinner.play.status.${key}`, o);
  return (shown, radS, clock, grams, turning) => {
    const stands = clock >= shown.stop_s;
    if (turning) return stands ? s("no_push") : s("push", { g: formatNumber(grams, grams < 10 ? 1 : 0, locale) });
    if (stands) {
      return s("stands", {
        time: time(shown.stop_s),
        turns: formatNumber(shown.turns, shown.turns < 10 ? 1 : 0, locale),
      });
    }
    const rpm = formatNumber((radS * 60) / (2 * Math.PI), 0, locale);
    return s("runs", { time: time(clock), rpm, left: time(shown.stop_s - clock) });
  };
}

/** How dense the air is and how fast time goes, above the views. */
function SpinnerChoices({
  setup,
  onChange,
  pace,
  onPace,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  pace: 1 | 10;
  onPace: (next: 1 | 10) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spinner.play.${key}`);
  const air = (Object.keys(AIRS) as Air[]).find((key) => AIRS[key] === setup.air_kpa) ?? "sea";
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={air}
        onChange={(v: Air) => onChange({ air_kpa: AIRS[v] })}
        options={(Object.keys(AIRS) as Air[]).map((value) => ({ value, label: p(`air_${value}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={pace} onChange={onPace} />
    </div>
  );
}

function SpinnerPlay({ start }: { start: SpinnerRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [motion, setMotion] = useState<Motion>(STILL);
  const [pace, setPace] = useState<1 | 10>(1);
  const shown = figures(setup);
  const stop = shown.stop_s;
  const clock = Math.min(motion.clock, stop);
  const done = clock >= stop;
  const turning = motion.turn !== null;

  useFrameLoop((running && !done) || (turning && !motion.held), (dt) => {
    setMotion((m) => advance(m, dt, setup, stop, running, pace));
  });

  /** A change to the spinner flicks it anew, the hand as it is. */
  const change = (next: Setup) => {
    setSetup(next);
    setMotion((m) => ({ ...m, clock: 0 }));
  };

  // A check case's "Set it up": the spinner as asked for, held at its start.
  useCheckSetting("spinner", (setting) => {
    setSetup(setupFrom(setup, setting));
    setMotion(STILL);
    setRunning(false);
    return true;
  });

  /** Turns the hand over; for a reader who asked for reduced motion half-way, and with the next press the rest. */
  const turnOver = () => {
    if (motion.held) setMotion({ ...motion, turn: null, held: false, side: motion.side === 0 ? 1 : 0 });
    else if (startsRunning()) setMotion({ ...motion, turn: 0 });
    else setMotion({ ...motion, turn: 0.5, held: true });
  };
  /** Run at the end of a run flicks it anew. */
  const run = (on: boolean) => {
    if (on && done) setMotion({ ...motion, clock: 0 });
    setRunning(on);
  };

  const p = (key: string) => t(`experiments.spinner.play.${key}`);
  const radS = speed(setup, clock);
  const grams = (shown.torque_g * radS) / speed(setup, 0);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={run} />
          <RestartButton onClick={() => setMotion({ ...motion, clock: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={turning && !motion.held} onClick={turnOver}>
            {p("turn_over")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpinnerChoices
            setup={setup}
            onChange={(next) => change({ ...setup, ...next })}
            pace={pace}
            onPace={setPace}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} radS={radS} spin={motion.spin} grams={grams} {...handOf(motion)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart setup={setup} stop={stop} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spinner.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(shown, radS, clock, grams, turning)}
          </p>
          <SpinnerSliders setup={setup} onChange={(next) => change({ ...setup, ...next })} />
          <SpinnerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
