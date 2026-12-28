import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StairsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stairs";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { arrivalsS, figures, pitchHz, type Stairs, type StairsFigures } from "./simulate/stairs";
import { StairsComputed, StairsModel, StairsTrick } from "./stairs-sections";
import { useClapEcho } from "./stairs-sound";
import { EchoChart, SceneView } from "./stairs-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.05 | 1;
const SPEEDS: readonly Speed[] = [0.05, 1];
/** The sliders' ends: steps; tread and riser in cm; the distance and the ear's height in m. Within
 *  them the foot is always the nearest step (`x·T ≥ y·H`: 3 m · 20 cm against 2 m · 30 cm). */
const STEPS = { lowest: 2, highest: 120 } as const;
const TREAD_CM = { lowest: 20, highest: 60 } as const;
const RISER_CM = { lowest: 10, highest: 30 } as const;
const DISTANCE_M = { lowest: 3, highest: 50 } as const;
const EAR_M = { lowest: 0.5, highest: 2 } as const;
/** How long the clock runs on past the last echo, as a share of its time. */
const AFTER = 0.06;
/** The preview: a clap every `loop` seconds of the overview's clock, at a twentieth of real time. */
const PREVIEW = { loop: 6, speed: 0.05 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The foot the nearest step, as the engine asks: where rounding left the clapper a hair too close
 *  (the sliders' corner, 3 m · 20 cm against 2 m · 30 cm), a hair further off. */
function fitted(s: Stairs): Stairs {
  if (s.distance_m * s.tread_m >= s.ear_m * s.riser_m) return s;
  return { ...s, distance_m: (s.ear_m * s.riser_m) / s.tread_m + 1e-9 };
}

/** The stairs a check case asks for, over the reader's. */
function setupFrom(current: Stairs, setting: CheckSetting): Stairs {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    tread_m: n("tread_m", current.tread_m),
    riser_m: n("riser_m", current.riser_m),
    steps: Math.round(n("steps", current.steps)),
    distance_m: n("distance_m", current.distance_m),
    ear_m: n("ear_m", current.ear_m),
  };
}

/** The echo now: none yet, the clap on its way, a step answering, or all of them back. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Stairs,
  arrivals: readonly number[],
  shown: StairsFigures,
  clock: number | null,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const ms = (s: number) => n(1000 * s, 1);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stairs.play.status.${key}`, values);
  const steps = String(setup.steps);
  if (clock === null) return s("ready", { first: ms(shown.first_s), last: ms(shown.last_s), steps });
  if (clock < arrivals[0]) return s("out");
  if (clock >= shown.last_s) {
    return s("done", { steps, from: n(shown.first_hz, 0), to: n(shown.last_hz, 0), span: ms(shown.span_s) });
  }
  const back = arrivals.filter((a) => a <= clock).length;
  if (back === 1) return s("foot", { t: ms(arrivals[0]) });
  const k = back - 1;
  return s("step", {
    k: String(back),
    t: ms(arrivals[k]),
    gap: n(1000 * (arrivals[k] - arrivals[k - 1]), 2),
    hz: n(pitchHz(setup, k - 1), 0),
  });
}

/** A step's answer with the widest numbers of this clap, so that the line breaks stay from the first echo on. */
function widestOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: StairsFigures,
  k: number,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const hz = n(Math.max(shown.first_hz, shown.last_hz), 0);
  return t("experiments.stairs.play.status.step", {
    k: String(k),
    t: n(1000 * shown.last_s, 1),
    gap: n(1000 * shown.mean_gap_s, 2),
    hz,
  });
}

/**
 * The echo that chirps (`experiments.stairs`): a clap in front of a staircase
 * and every step's echo, from the browser port (`simulate/stairs.ts`, held to
 * the engine by `simulate.test.ts`); its sound, muted until switched on. No
 * route: the start comes with the defaults.
 */
export function StairsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stairs as StairsRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Stairs | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stairs"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stairs.at.clap")}</p>
          <p>{t("experiments.stairs.at.steps")}</p>
          <p>{t("experiments.stairs.at.pyramid")}</p>
        </>
      }
      whatHappens={<StairsModel />}
      computed={<StairsComputed />}
      sweetSpot={<StairsTrick stairs={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StairsPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A clap and its echoes, again and again, in slow motion, for the overview. */
export function StairsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stairs as StairsRequest | undefined;
  return start ? <StairsPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The stairs and the clapper's place, what is heard and the figures, in the column beside the views. */
function StairsControls({
  setup,
  onSetup,
  status,
  shown,
}: {
  setup: Stairs;
  onSetup: (next: Stairs) => void;
  status: string;
  shown: StairsFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.stairs.play.${key}`);
  const slider = (key: keyof Stairs, unit: string, range: { lowest: number; highest: number }, by: number) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key] * by,
    onChange: (v: number) => onSetup({ ...setup, [key]: clamp(v, range.lowest, range.highest) / by }),
  });
  return (
    <>
      <SliderField
        {...slider("steps", "", STEPS, 1)}
        step={1}
        digits={0}
        marks={[92]}
        onChange={(v) => onSetup({ ...setup, steps: Math.round(clamp(v, STEPS.lowest, STEPS.highest)) })}
      />
      <SliderField {...slider("tread_m", "cm", TREAD_CM, 100)} step={0.1} digits={1} marks={[26.2, 45.9]} />
      <SliderField {...slider("riser_m", "cm", RISER_CM, 100)} step={0.1} digits={1} marks={[26.4]} />
      <SliderField {...slider("distance_m", "m", DISTANCE_M, 1)} step={0.1} digits={1} marks={[10]} />
      <SliderField {...slider("ear_m", "m", EAR_M, 1)} step={0.01} digits={2} marks={[1.8]} />
      {/* Three lines kept free: the sentences on the way are shorter, and the figures below would jump. */}
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[widestOf(t, shown, setup.steps, locale)]}
      >
        {status}
      </StatusLine>
      <Figures
        tiles={[
          { key: "first", label: p("first"), value: 1000 * shown.first_s, digits: 1, unit: "ms" },
          { key: "span", label: p("span"), value: 1000 * shown.span_s, digits: 1, unit: "ms" },
          { key: "from", label: p("from"), value: shown.first_hz, digits: 0, unit: "Hz" },
          { key: "to", label: p("to"), value: shown.last_hz, digits: 0, unit: "Hz" },
          { key: "gap", label: p("gap"), value: 1000 * shown.mean_gap_s, digits: 2, unit: "ms" },
          { key: "level", label: p("level"), value: shown.level_hz, digits: 1, unit: "Hz" },
          { key: "slope", label: p("slope"), value: shown.slope_hz, digits: 1, unit: "Hz" },
        ]}
      />
    </>
  );
}

function StairsPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Stairs; onSetup?: (next: Stairs) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const [soundOn, setSound] = useState(false);
  const sound = useClapEcho(soundOn && !preview);
  const arrivals = arrivalsS(setup);
  const shown = figures(setup);
  const end = shown.last_s * (1 + AFTER);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (PREVIEW.loop * PREVIEW.speed));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** A clap: the clock from naught, the sound if it is on; for a reader who asked for reduced motion, every echo back at once. */
  const clap = () => {
    if (startsRunning()) {
      sound.play(arrivals, speed);
      setClock(0);
      setRunning(true);
    } else {
      sound.play(arrivals);
      setClock(end);
    }
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) clap();
    else {
      if (next) sound.play(arrivals, speed, clock ?? 0);
      else sound.stop();
      setRunning(next);
    }
  };
  /** Another speed on the way: the sound goes on with the picture. */
  const changeSpeed = (next: Speed) => {
    setSpeed(next);
    if (running) sound.play(arrivals, next, clock ?? 0);
  };
  /** Any change to the stairs: nothing clapped yet. */
  const change = (next: Stairs) => {
    sound.stop();
    setRunning(false);
    setClock(null);
    onSetup?.(fitted(next));
  };

  // A check case's "Set it up": its stairs and the clapper's place.
  useCheckSetting("stairs", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView stairs={setup} arrivals={arrivals} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.stairs.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={clap}>
            {p("clap")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={changeSpeed} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EchoChart stairs={setup} arrivals={arrivals} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stairs.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StairsControls
            setup={setup}
            onSetup={change}
            status={statusOf(t, setup, arrivals, shown, clock, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
