import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BatComputed, BatModel, BatTrick } from "./bat-sections";
import { useBatSound, type PlayTone } from "./bat-sound";
import { HuntView, RateChart } from "./bat-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bat";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  chase as chaseOf,
  figures,
  lastCall,
  LEAST_DB,
  LEAST_KHZ,
  LEAST_MM,
  LEAST_SPEED,
  MOST_DB,
  MOST_HZ,
  MOST_KHZ,
  MOST_M,
  MOST_MM,
  MOST_SPEED,
  THRESHOLD_DB,
  type Chase,
  type EchoFigures,
  type Hunt,
} from "./simulate/bat";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slower than life: the first to see the sound, the second to hear the whole hunt. */
const SLOW = [50, 10] as const;
type Slow = (typeof SLOW)[number];
/** The nearest start: a bat already at the insect has nothing left to show. */
const NEAREST_M = 0.5;
/** The preview's pace, where it starts and how long it rests on the catch, s on the screen. */
const PREVIEW = { slow: 40, from_m: 3, rest: 1.5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Seeing with the ears (`experiments.bat`): a bat flies at an insect in the dark, slowed
 * until one can watch its calls go out and their echoes come back. From the browser port
 * (`simulate/bat.ts`, held to the engine by `simulate.test.ts`); its sound, muted until
 * switched on. No route: the start comes with the defaults.
 */
export function BatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bat as BatRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bat.at.home")}</p>
          <p>{t("experiments.bat.at.code")}</p>
          <p>{t("experiments.bat.at.play")}</p>
        </>
      }
      whatHappens={<BatModel />}
      computed={<BatComputed />}
      sweetSpot={<BatTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BatPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hunt over and over, for the overview. */
export function BatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bat as BatRequest | undefined;
  if (!start) return <PreviewPending />;
  return <BatPlay start={{ ...start, distance_m: PREVIEW.from_m }} preview paused={paused} />;
}

type Words = (key: string, o?: Record<string, string>) => string;

/** What the last call told the bat, or how the hunt ended. */
function statusOf(p: Words, locale: string, chase: Chase, clock: number, metres: number, shown: EchoFigures) {
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (clock >= chase.end_s) {
    if (!chase.caught) return p("status.missed");
    return p("status.caught", { calls: n(chase.calls.length, 0), time: n(chase.end_s, 2) });
  }
  const distance = n(metres, 2);
  if (!shown.heard) return p("status.quiet", { distance, range: n(shown.range_m, 1) });
  const rate = n(shown.rate_hz, 0);
  if (shown.rate_hz >= MOST_HZ - 1e-6) return p("status.buzz", { distance, rate });
  return p("status.close", { distance, delay: n(shown.delay_ms, 1), rate });
}

function HuntSliders({ hunt, onHunt }: { hunt: Hunt; onHunt: (next: Hunt) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Words = (key, o) => t(`experiments.bat.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="m"
        value={hunt.distance_m}
        min={NEAREST_M}
        max={MOST_M}
        step={0.05}
        digits={2}
        onChange={(v) => onHunt({ ...hunt, distance_m: clamp(v, NEAREST_M, MOST_M) })}
      />
      <SliderField
        label={p("pitch")}
        unit="kHz"
        value={hunt.pitch_khz}
        min={LEAST_KHZ}
        max={MOST_KHZ}
        step={1}
        digits={1}
        hint={p("pitch_hint", { wave: formatNumber(figures(hunt).wave_mm, 1, locale) })}
        onChange={(v) => onHunt({ ...hunt, pitch_khz: clamp(v, LEAST_KHZ, MOST_KHZ) })}
      />
      <SliderField
        label={p("prey")}
        unit="mm"
        value={hunt.prey_mm}
        min={LEAST_MM}
        max={MOST_MM}
        step={1}
        digits={0}
        hint={p("prey_hint")}
        onChange={(v) => onHunt({ ...hunt, prey_mm: clamp(v, LEAST_MM, MOST_MM) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={hunt.level_db}
        min={LEAST_DB}
        max={MOST_DB}
        step={1}
        digits={1}
        hint={p("level_hint")}
        onChange={(v) => onHunt({ ...hunt, level_db: clamp(v, LEAST_DB, MOST_DB) })}
      />
      <SliderField
        label={p("approach")}
        unit="m/s"
        value={hunt.speed_ms}
        min={LEAST_SPEED}
        max={MOST_SPEED}
        step={0.5}
        digits={1}
        hint={p("approach_hint")}
        onChange={(v) => onHunt({ ...hunt, speed_ms: clamp(v, LEAST_SPEED, MOST_SPEED) })}
      />
    </>
  );
}

/** What the last call and its echo come to. */
function EchoTiles({ shown }: { shown: EchoFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.bat.play.${key}_tile`, { least: THRESHOLD_DB }),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("delay", shown.delay_ms, 1, "ms"),
        tile("echo", shown.echo_db, 0, "dB"),
        tile("range", shown.range_m, 1, "m"),
        tile("rate", shown.rate_hz, 0),
        tile("clear", shown.clear_m, 1, "m"),
        tile("shift", shown.shift_khz, 2, "kHz"),
      ]}
    />
  );
}

/** The calls and echoes between two moments of the hunt, each as its tone, slowed as the picture. */
function sound(play: PlayTone, hunt: Hunt, chase: Chase, shown: EchoFigures, slow: number, from: number, to: number) {
  for (const call of chase.calls) {
    const heardAt = call.at_s + call.delay_s;
    const seconds = call.length_s * slow;
    if (call.at_s >= from && call.at_s < to) play((1000 * hunt.pitch_khz) / slow, seconds, false);
    if (call.heard && heardAt >= from && heardAt < to) {
      play((1000 * (hunt.pitch_khz + shown.shift_khz)) / slow, seconds, true);
    }
  }
}

function BatPlay({ start, preview = false, paused = false }: { start: BatRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [hunt, setHunt] = useState<Hunt>(start);
  /** Seconds of the hunt itself, not of the screen. */
  const [clock, setClock] = useState(0);
  const [slow, setSlow] = useState<Slow>(SLOW[0]);
  const [soundOn, setSound] = useState(false);
  const tones = useBatSound(soundOn && !preview);
  const chase = useMemo(() => chaseOf(hunt), [hunt]);
  const call = lastCall(chase.calls, clock);
  const shown = useMemo(() => figures({ ...hunt, distance_m: call.distance_m }), [hunt, call.distance_m]);
  const pace = preview ? PREVIEW.slow : slow;
  const over = clock >= chase.end_s;

  useFrameLoop(running, (dt) => {
    const next = clock + dt / pace;
    if (preview) {
      setClock(next < chase.end_s + PREVIEW.rest / pace ? next : 0);
      return;
    }
    sound(tones.play, hunt, chase, shown, pace, clock, Math.min(next, chase.end_s));
    setClock(Math.min(next, chase.end_s));
    if (next >= chase.end_s) setRunning(false);
  });

  /** Another hunt, and the bat back at its start. */
  const change = (next: Hunt) => {
    setRunning(false);
    setClock(0);
    setHunt(next);
  };

  // A check case's "Set it up": its call, its insect and how far that is.
  useCheckSetting("bat", (setting) => {
    if (preview) return false;
    change({
      distance_m: settingNumber(setting, "distance_m", hunt.distance_m),
      speed_ms: settingNumber(setting, "speed_ms", hunt.speed_ms),
      pitch_khz: settingNumber(setting, "pitch_khz", hunt.pitch_khz),
      prey_mm: settingNumber(setting, "prey_mm", hunt.prey_mm),
      level_db: settingNumber(setting, "level_db", hunt.level_db),
    });
    return true;
  });

  const scene = <HuntView hunt={hunt} chase={chase} clock={clock} slow={pace} />;
  if (preview) return scene;

  const p: Words = (key, o) => t(`experiments.bat.play.${key}`, o);
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle
            speeds={SLOW}
            value={slow}
            onChange={setSlow}
            label={p("speed")}
            labelOf={(n) => p("speed_of", { n: String(n) })}
          />
          <SoundSwitch checked={soundOn} onChange={setSound} available={tones.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption_hunt")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart hunt={hunt} shown={shown} metres={call.distance_m} />
            <figcaption className="text-center text-caption text-muted">{p("caption_rate")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, locale, chase, clock, call.distance_m, shown)}
          </p>
          <HuntSliders hunt={hunt} onHunt={change} />
          <EchoTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
