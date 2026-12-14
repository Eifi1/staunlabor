import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDownRight, ArrowUpLeft } from "lucide-react";
import { Button, RunPauseButton, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RampRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { useGlidingTones, type Voice } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RampBuild, RampComputed, RampModel, RampTrick } from "./ramp-sections";
import { BellTable, PlaceChart, RampView } from "./ramp-views";
import {
  CLOSEST_M,
  LEAST_ANGLE_DEG,
  LONGEST_M,
  MOST_ANGLE_DEG,
  SHORTEST_M,
  WIDEST_GROOVE,
  bellHz,
  checkRamp,
  equalBells,
  evenBells,
  figures,
  placeM,
  ringLevel,
  rings,
  runS,
  speedMS,
  type Ramp,
  type Ring,
} from "./simulate/ramp";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The counts of bells the page offers; the sound keeps a voice for the most. */
const COUNTS = [5, 6, 7] as const;
const VOICES = 7;
/** A beat counts as even once its longest and shortest intervals differ by
 *  less than this share of their mean: some 13 ms at the page's 0.67 s. */
const EVEN_WITHIN = 0.02;
/** How long the clock runs on past the ball's last ring, s: the bell fades. */
const TAIL_S = 1.5;
/** The preview lets the ball go again this long after it arrived, s. */
const PREVIEW_REST_S = 1.2;
/** The longest step the clock takes between two frames, s: real time up to
 *  this, so a slow phone that drops frames still rings the beat on time
 *  (the kit's `dt` stops at 50 ms and would stretch it), and a tab come back
 *  from the background does not jump the ball to the foot. */
const LONGEST_STEP_S = 0.25;

type Spacing = "equal" | "even";
interface Run {
  pushed: boolean;
}

/** The bells' places as shares of the track, the engine's: evenly spaced, or
 *  for an even beat. Shares, so a longer track carries them along. */
function sharesOf(ramp: Ramp, spacing: Spacing, count: number): number[] {
  return (spacing === "even" ? evenBells : equalBells)(ramp, count).map((s) => s / ramp.length_m);
}

/** The bells in metres on a track `length` long, kept in order and at least
 *  `CLOSEST_M` apart, as the engine asks: a track shortened under bells dragged
 *  close would otherwise squeeze them together. */
function fitBells(shares: readonly number[], length: number): number[] {
  const out = shares.map((share) => length * share);
  for (let k = 0; k < out.length; k++) out[k] = Math.max(out[k], (k === 0 ? 0 : out[k - 1]) + CLOSEST_M);
  for (let k = out.length - 1; k >= 0; k--)
    out[k] = Math.min(out[k], k === out.length - 1 ? length : out[k + 1] - CLOSEST_M);
  return out;
}

/** Each bell's tone left at `clock`: from its latest ring before then. */
function levelsAt(heard: readonly Ring[], count: number, clock: number): number[] {
  const levels = Array.from({ length: count }, () => 0);
  for (const ring of heard) if (ring.time_s <= clock) levels[ring.bell] = ringLevel(clock - ring.time_s);
  return levels;
}

const rampOf = ({ count: _count, ...ramp }: RampRequest): Ramp => ramp;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The track a check case's setting asks for, held to the engine's bounds. */
function rampFor(ramp: Ramp, setting: CheckSetting): Ramp {
  return checkRamp({
    ...ramp,
    angle_deg: clamp(settingNumber(setting, "angle_deg", ramp.angle_deg), LEAST_ANGLE_DEG, MOST_ANGLE_DEG),
    length_m: clamp(settingNumber(setting, "length_m", ramp.length_m), SHORTEST_M, LONGEST_M),
    groove_m: clamp(settingNumber(setting, "groove_m", ramp.groove_m), 0, WIDEST_GROOVE * ramp.ball_m),
  });
}

/**
 * Galileo's bells (`experiments.ramp`): a ball rolling down a gentle slope past
 * bells it rings, let go or pushed up. From the browser port (`simulate/ramp.ts`,
 * held to the engine by `simulate.test.ts`): the rolling ball's acceleration,
 * its place and every ring, closed forms. No route.
 */
export function RampPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ramp as RampRequest | undefined) ?? null;
  const [built, setBuilt] = useState<Ramp | null>(null);
  const [chosen, setShares] = useState<number[] | null>(null);
  const ramp = built ?? (start ? rampOf(start) : null);
  const shares = chosen ?? (start ? sharesOf(rampOf(start), "equal", start.count) : null);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="ramp"
      atTheExhibit={
        <>
          <p>{t("experiments.ramp.at.track")}</p>
          <p>{t("experiments.ramp.at.question")}</p>
        </>
      }
      whatHappens={<RampModel />}
      computed={<RampComputed />}
      sweetSpot={<RampTrick beats={shares?.length ?? 6} />}
    >
      {defaults.isPending || !ramp || !shares ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RampPlay ramp={ramp} shares={shares} onShares={setShares} onRamp={setBuilt} held={held} />
          <RampBuild ramp={ramp} onChange={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The ball let go again and again past the bells as the page starts, silent,
 *  for the overview. */
export function RampPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ramp as RampRequest | undefined;
  if (!start) return <PreviewPending />;
  return (
    <RampPlay ramp={rampOf(start)} shares={sharesOf(rampOf(start), "equal", start.count)} preview paused={paused} />
  );
}

/** The status under the track: an even beat and its interval, or how far apart
 *  the shortest and the longest interval lie. */
function useStatus(intervals: readonly number[], unevenness: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 2, locale);
  if (unevenness < EVEN_WITHIN) return t("experiments.ramp.play.status.even", { beat: n(intervals[0]) });
  return t("experiments.ramp.play.status.uneven", {
    shortest: n(Math.min(...intervals)),
    longest: n(Math.max(...intervals)),
  });
}

function RampPlay({
  ramp,
  shares,
  onShares,
  onRamp,
  held,
  preview = false,
  paused = false,
}: {
  ramp: Ramp;
  shares: readonly number[];
  onShares?: (next: number[]) => void;
  onRamp?: (next: Ramp) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const [run, setRun] = useState<Run | null>(preview ? { pushed: false } : null);
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const bells = useMemo(() => fitBells(shares, ramp.length_m), [shares, ramp.length_m]);
  const shown = figures(ramp, bells);
  const pushed = run?.pushed ?? false;
  const end = runS(ramp) * (pushed ? 2 : 1);
  const heard = useMemo(() => (run ? rings(ramp, bells, run.pushed) : []), [ramp, bells, run]);

  // The clock also in a ref: frames can come faster than renders, and the
  // moment the ball reaches the foot must be seen from the frame's own time.
  const ticked = useRef(0);
  // The last frame's timestamp, ms; none after a let-go, a push or a pause.
  const lastFrame = useRef<number | null>(null);
  useFrameLoop(running && run !== null && (preview || clock < end + TAIL_S), (dt, now) => {
    const step = lastFrame.current === null ? dt : Math.min(LONGEST_STEP_S, (now - lastFrame.current) / 1000);
    lastFrame.current = now;
    const before = ticked.current;
    const after = preview ? (before + step) % (end + PREVIEW_REST_S) : before + step;
    ticked.current = after;
    setClock(after);
    // Arrived with the bells ringing an even beat: the answer is out.
    if (!preview && before < end && after >= end && shown.unevenness < EVEN_WITHIN) held?.show();
  });

  const roll = (next: boolean) => {
    setRun({ pushed: next });
    ticked.current = 0;
    lastFrame.current = null;
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": its track, six bells spaced as it says, and
  // the ball let go or pushed.
  useCheckSetting("ramp", (setting) => {
    if (preview) return false;
    const next = rampFor(ramp, setting);
    onRamp?.(next);
    const count = clamp(Math.round(settingNumber(setting, "count", shares.length)), COUNTS[0], VOICES);
    onShares?.(sharesOf(next, setting.spacing === "even" ? "even" : "equal", count));
    roll(setting.run === "push");
    return true;
  });

  const levels = run ? levelsAt(heard, bells.length, clock) : [];
  const voices: Voice[] = bells.map((_, k) => ({ hz: bellHz(k), level: running ? (levels[k] ?? 0) : 0 }));
  const tones = useGlidingTones(soundOn && !preview, voices, volume / 100, VOICES);
  const place = run ? placeM(ramp, clock, pushed) : 0;
  const status = useStatus(shown.intervals_s, shown.unevenness);

  const view = (
    <RampView
      ramp={ramp}
      bells={bells}
      place={place}
      levels={levels}
      onBell={
        preview ? undefined : (k, s) => onShares?.(shares.map((share, i) => (i === k ? s / ramp.length_m : share)))
      }
    />
  );
  if (preview) return view;

  return (
    <WidgetCard
      title={t("experiments.ramp.play.title")}
      hint={t("experiments.ramp.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => roll(false)}>
            <ArrowDownRight className="size-4" aria-hidden />
            {t("experiments.ramp.play.release")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => roll(true)}>
            <ArrowUpLeft className="size-4" aria-hidden />
            {t("experiments.ramp.play.push")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              lastFrame.current = null;
              setRunning(next);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ramp.play.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlaceChart ramp={ramp} bells={bells} pushed={pushed} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ramp.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <RampControls
          ramp={ramp}
          bells={bells}
          onRamp={(next) => onRamp?.(next)}
          onSpacing={(spacing, count) => onShares?.(sharesOf(ramp, spacing, count))}
          momentum={run ? ramp.mass_kg * Math.abs(speedMS(ramp, clock, pushed)) : 0}
          sound={{ on: soundOn, setOn: setSound, volume, setVolume, available: tones.available }}
        />
      </div>
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm font-medium text-primary">{t("experiments.ramp.play.verdict")}</p>
          <EvenAnswer ramp={ramp} count={bells.length} />
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}

/** The answer: the same bells spaced for an even beat, their beat and how
 *  many times the first gap the last one is. */
function EvenAnswer({ ramp, count }: { ramp: Ramp; count: number }) {
  const { t } = useTranslation();
  const even = figures(ramp, fitBells(sharesOf(ramp, "even", count), ramp.length_m));
  return (
    <Figures
      tiles={[
        { key: "beat", label: t("experiments.ramp.play.beat"), value: even.intervals_s[0], digits: 3, unit: "s" },
        { key: "odd", label: t("experiments.ramp.play.last_gap"), value: even.gap_ratios[count - 1], digits: 1 },
      ]}
    />
  );
}

interface Sound {
  on: boolean;
  setOn: (on: boolean) => void;
  volume: number;
  setVolume: (volume: number) => void;
  available: boolean;
}

/** The column beside the track: how many bells and how they stand, the slope,
 *  the sound, the run's figures, the ball's momentum now (growing by the same
 *  step in every beat) and each bell's place and interval. */
function RampControls({
  ramp,
  bells,
  onRamp,
  onSpacing,
  momentum,
  sound,
}: {
  ramp: Ramp;
  bells: readonly number[];
  onRamp: (next: Ramp) => void;
  onSpacing: (spacing: Spacing, count: number) => void;
  /** The ball's momentum now, kg·m/s. */
  momentum: number;
  sound: Sound;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ramp.play.${key}`);
  const shown = figures(ramp, bells);
  return (
    <div className={SIDE.column}>
      <ToggleGroup
        label={p("count")}
        labelPlacement="above"
        size="sm"
        value={String(bells.length)}
        onChange={(v: string) => onSpacing("equal", Number(v))}
        options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onSpacing("equal", bells.length)}>
          {p("equal")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onSpacing("even", bells.length)}>
          {p("even")}
        </Button>
      </div>
      <SliderField
        label={p("angle")}
        unit="°"
        value={ramp.angle_deg}
        min={LEAST_ANGLE_DEG}
        max={MOST_ANGLE_DEG}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("angle_hint")}
        onChange={(v) => onRamp({ ...ramp, angle_deg: clamp(v, LEAST_ANGLE_DEG, MOST_ANGLE_DEG) })}
      />
      <SoundSwitch checked={sound.on} onChange={sound.setOn} available={sound.available} hint={p("sound_hint")} />
      {sound.on && (
        <SliderField
          label={p("volume")}
          unit="%"
          value={sound.volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => sound.setVolume(clamp(v, 0, 100))}
        />
      )}
      <Figures
        tiles={[
          { key: "run", label: p("run"), value: shown.run_s, digits: 2, unit: "s" },
          { key: "uneven", label: p("uneven"), value: shown.unevenness * 100, digits: 1, unit: "%" },
          { key: "momentum", label: p("momentum"), value: momentum, digits: 3, unit: "kg·m/s" },
        ]}
      />
      <BellTable ramp={ramp} bells={bells} />
    </div>
  );
}
