import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { BottlesRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BottlesChoices, BottlesControls, nameOf, type Setup } from "./bottles-controls";
import { BottlesComputed, BottlesModel, BottlesTrick } from "./bottles-sections";
import { OrganView, ToneChart } from "./bottles-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/bottles";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BEAT_S, MELODIES, figures, scaleShares, toneHz, type Bottle, type MelodyName } from "./simulate/bottles";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the clock counts from: the tune played, or one bottle blown. */
type Mode = "tune" | "blow";

const SLOTS = 8;
/** A bottle blown by a tap sounds this long, s. */
const BLOW_S = 1.2;
/** A note's swell and fade, and the breath between two notes, s. */
const ATTACK_S = 0.03;
const RELEASE_S = 0.1;
const GAP_S = 0.04;
/** The longest step the clock takes between two frames, s: real time up to this, so a slow
 *  phone still plays the tune in time, as the xylophone's does. */
const LONGEST_STEP_S = 0.25;
/** The preview plays the scale again after this rest, s. */
const PREVIEW_REST_S = 0.8;
/** The sound's share of the hook's quiet master. */
const VOLUME = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The eight bottles tuned to the scale; a step out of reach, full. */
const tuned = (b: Bottle) => scaleShares(b).map((share) => share ?? 1);

function startOf(start: BottlesRequest, preview = false): Setup {
  const { body_d_m, volume_m3, neck_d_m, neck_l_m, air_c } = start;
  const bottle = { body_d_m, volume_m3, neck_d_m, neck_l_m, air_c };
  const shares = preview ? tuned(bottle) : Array.from({ length: SLOTS }, () => 0);
  return { bottle, name: start.bottle, shares, slot: 0, melody: start.melody };
}

/** The setup a check case asks for: its bottle and air, and the water in the bottle it names. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const b = current.bottle;
  const bottle = {
    body_d_m: n("body_d_m", b.body_d_m),
    volume_m3: n("volume_m3", b.volume_m3),
    neck_d_m: n("neck_d_m", b.neck_d_m),
    neck_l_m: n("neck_l_m", b.neck_l_m),
    air_c: n("air_c", b.air_c),
  };
  const slot = clamp(Math.round(n("slot", current.slot + 1)) - 1, 0, SLOTS - 1);
  const shares = current.shares.map((s, k) => (k === slot ? clamp(n("share", s), 0, 1) : s));
  return { ...current, bottle, name: nameOf(bottle), shares, slot };
}

/** How long the tune lasts, s. */
const tuneS = (melody: MelodyName) => MELODIES[melody].reduce((sum, [, beats]) => sum + beats * BEAT_S, 0);

/** Which bottle sounds at `clock`, since when and for how long: the tune's note then, or the one blown. */
function soundingAt(
  melody: MelodyName,
  mode: Mode,
  blown: number,
  clock: number,
): { slot: number; since: number; length: number } | null {
  if (mode === "blow") return clock < BLOW_S ? { slot: blown, since: clock, length: BLOW_S } : null;
  let start = 0;
  for (const [step, beats] of MELODIES[melody]) {
    const length = beats * BEAT_S;
    if (clock < start + length) return { slot: step, since: clock - start, length };
    start += length;
  }
  return null;
}

/** A note's loudness: up in `ATTACK_S`, down in `RELEASE_S` before the breath between notes. */
function envelope(since: number, length: number): number {
  return clamp(since / ATTACK_S, 0, 1) * clamp((length - GAP_S - since) / RELEASE_S, 0, 1);
}

/**
 * The bottle organ (`experiments.bottles`): eight bottles the reader fills,
 * blows and tunes to the scale, the tune they play, their tones from the
 * browser port (`simulate/bottles.ts`, held to the engine by
 * `simulate.test.ts`); the sound, muted until switched on. No route: the start
 * comes with the defaults.
 */
export function BottlesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bottles as BottlesRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="bottles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bottles.at.row")}</p>
          <p>{t("experiments.bottles.at.water")}</p>
          <p>{t("experiments.bottles.at.question")}</p>
        </>
      }
      whatHappens={<BottlesModel />}
      computed={<BottlesComputed />}
      sweetSpot={<BottlesTrick bottle={start ? startOf(start).bottle : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BottlesPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The eight bottles tuned, playing the scale over and over, for the overview. */
export function BottlesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bottles as BottlesRequest | undefined;
  return start ? <BottlesPlay setup={startOf(start, true)} preview paused={paused} /> : <PreviewPending />;
}

function BottlesPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: preview });
  const [mode, setMode] = useState<Mode>("tune");
  const [blown, setBlown] = useState(0);
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const end = mode === "tune" ? tuneS(setup.melody) : BLOW_S;

  // The clock also in a ref, and the last frame's time: frames can come faster
  // than renders, and a dropped frame must not stretch the tune.
  const ticked = useRef(0);
  const lastFrame = useRef<number | null>(null);
  useFrameLoop(running, (dt, now) => {
    const step = lastFrame.current === null ? dt : Math.min(LONGEST_STEP_S, (now - lastFrame.current) / 1000);
    lastFrame.current = now;
    const after = preview ? (ticked.current + step) % (end + PREVIEW_REST_S) : ticked.current + step;
    ticked.current = after;
    if (!preview && after >= end) setRunning(false);
    setClock(after);
  });

  /** The clock from naught, for the tune or a bottle blown. */
  const begin = (next: Mode, slot = blown) => {
    setMode(next);
    setBlown(slot);
    ticked.current = 0;
    lastFrame.current = null;
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": the case's bottle and water, and the bottle it names blown.
  useCheckSetting("bottles", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    begin("blow", next.slot);
    return true;
  });

  const shown = useMemo(
    () => figures(setup.bottle, setup.shares[setup.slot]),
    [setup.bottle, setup.shares, setup.slot],
  );
  const sounding = running ? soundingAt(setup.melody, mode, blown, clock) : null;
  const hz = sounding ? toneHz(setup.bottle, setup.shares[sounding.slot]) : shown.tone_hz;
  const level = sounding && hz <= HIGHEST_PLAYED_HZ ? envelope(sounding.since, sounding.length) : 0;
  const tones = useGlidingTones(soundOn && !preview, [{ hz, level }], VOLUME, 1);

  const blow = (slot: number) => {
    onSetup?.({ ...setup, slot });
    begin("blow", slot);
  };
  const organ = (
    <OrganView
      bottle={setup.bottle}
      shares={setup.shares}
      slot={setup.slot}
      sounding={sounding?.slot ?? null}
      onBlow={preview || !onSetup ? undefined : blow}
    />
  );
  if (preview || !onSetup) return organ;

  const p = (key: string) => t(`experiments.bottles.play.${key}`);
  /** Run plays the tune from where it stood, or from its start once it has ended or a bottle was blown. */
  const play = (next: boolean) => {
    if (next && (mode !== "tune" || ticked.current >= end)) begin("tune");
    else setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, shares: tuned(setup.bottle) })}>
            {p("tune")}
          </Button>
          <RunPauseButton running={running} onRunningChange={play} />
          <RestartButton onClick={() => begin("tune")} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BottlesChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {organ}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ToneChart bottle={setup.bottle} shares={setup.shares} slot={setup.slot} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bottles.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BottlesControls
            setup={setup}
            onSetup={onSetup}
            shown={shown}
            sound={{ on: soundOn, set: setSound, available: tones.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
