import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TuningForkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, useGlidingTones, type Voice } from "./doppler-sound";
import { CHECKS } from "./checks/tuningfork";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HARD_S,
  MODES,
  PURE_DB,
  SOFT_S,
  decayS,
  decibels,
  figures,
  frequencyHz,
  heard,
  nodes,
  swings,
  wavenumber,
  type Ear,
  type Fork,
  type Strike,
  type TuningForkFigures,
} from "./simulate/tuningfork";
import { SIDE } from "./stage";
import { TuningForkComputed, TuningForkModel, TuningForkTrick } from "./tuningfork-sections";
import { AT_LOWEST, FieldView, ForkView, SpectrumView } from "./tuningfork-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.tuningfork.play.status",
  widest: {
    ringing: { clang: "−00.0", third: "−000.0" },
    pure: { t: "00.0" },
  },
};

type Mallet = "hard" | "soft";

/** Everything the reader sets: the fork, where and with what it is struck, where the ear is. */
interface Setup {
  fork: Fork;
  at: number;
  mallet: Mallet;
  ear: Ear;
}

/** The sliders' ends: the tines' length in cm, the ear's distance in cm, the turn in degrees. */
const LENGTH = { lowest: 20, highest: 80 } as const;
const DISTANCE = { lowest: 2, highest: 500 } as const;
const TURN = { lowest: 0, highest: 180 } as const;
/** The clock stops when the fundamental is this far down, dB. */
const QUIET_DB = 60;
/** The preview strikes again after this long, s. */
const PREVIEW_S = 3;
/** The sound's volume: the three voices share the hook's quiet master. */
const VOLUME = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const strikeOf = (setup: Setup): Strike => ({ at: setup.at, contact_s: setup.mallet === "hard" ? HARD_S : SOFT_S });

function startOf(start: TuningForkRequest): Setup {
  const { length_m, thickness_m, youngs_pa, density_kg_m3 } = start;
  return {
    fork: { length_m, thickness_m, youngs_pa, density_kg_m3 },
    at: start.at,
    mallet: start.mallet,
    ear: { distance_m: start.distance_m, turn_deg: start.turn_deg },
  };
}

/** The setup a check case asks for: its tines, its blow and its ear, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    fork: { ...current.fork, length_m: settingNumber(setting, "length_m", current.fork.length_m) },
    at: settingNumber(setting, "at", current.at),
    mallet: setting.mallet === "soft" ? "soft" : setting.mallet === "hard" ? "hard" : current.mallet,
    ear: {
      distance_m: settingNumber(setting, "distance_m", current.ear.distance_m),
      turn_deg: settingNumber(setting, "turn_deg", current.ear.turn_deg),
    },
  };
}

/** Each mode's `k·r` at the ear. */
const krsOf = (setup: Setup) =>
  Array.from({ length: MODES }, (_, i) => wavenumber(frequencyHz(setup.fork, i + 1)) * setup.ear.distance_m);

/**
 * The tuning fork's pure tone (`experiments.tuningfork`): a large steel fork
 * struck where and with what the reader chooses, its three lowest modes dying
 * each at its own rate, heard at an ear the fork is turned against, from the
 * browser port (`simulate/tuningfork.ts`, held to the engine by
 * `simulate.test.ts`); its sound, muted until switched on. No route: the fork
 * comes with the defaults.
 */
export function TuningForkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tuningfork as TuningForkRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="tuningfork"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tuningfork.at.fork")}</p>
          <p>{t("experiments.tuningfork.at.strike")}</p>
          <p>{t("experiments.tuningfork.at.turn")}</p>
        </>
      }
      whatHappens={<TuningForkModel />}
      computed={<TuningForkComputed />}
      sweetSpot={<TuningForkTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TuningForkPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The fork as the page starts, struck hard at the tip again and again, for the overview. */
export function TuningForkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tuningfork as TuningForkRequest | undefined;
  return start ? <TuningForkPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far under the fundamental the overtones are now, and the ear. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  now: readonly number[],
  clock: number,
  shown: TuningForkFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const under = now.slice(1).map((h) => decibels(h / now[0]));
  const tone =
    Math.max(...under) <= -PURE_DB
      ? t("experiments.tuningfork.play.status.pure", { t: n(clock, 1), hz: n(shown.frequencies_hz[0], 1) })
      : t("experiments.tuningfork.play.status.ringing", {
          t: n(clock, 1),
          clang: n(under[0], 1),
          third: n(under[1], 1),
          pure: n(shown.pure_s, 2),
        });
  const cm = setup.ear.distance_m * 100;
  const ear = t("experiments.tuningfork.play.status.ear", {
    r: cm < 100 ? `${n(cm, cm < 10 ? 1 : 0)} cm` : `${n(cm / 100, 2)} m`,
    turn: n(setup.ear.turn_deg, 1),
    db: n(shown.at_ear_db, 1),
  });
  return `${tone} ${ear}`;
}

/** The blow, the tines, the ear, what is heard, the figures and the sound, in the column beside the views. */
function TuningForkControls({
  setup,
  onSetup,
  shown,
  status,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: TuningForkFigures;
  status: string;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.tuningfork.play.${key}`);
  const { ear } = setup;
  return (
    <>
      <SliderField
        label={p("at")}
        unit="%"
        value={setup.at * 100}
        min={AT_LOWEST * 100}
        max={100}
        step={0.5}
        digits={1}
        marks={[nodes(2)[0] * 100, 100]}
        hint={p("at_hint")}
        onChange={(v) => onSetup({ ...setup, at: clamp(v, AT_LOWEST * 100, 100) / 100 })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.fork.length_m * 100}
        min={LENGTH.lowest}
        max={LENGTH.highest}
        step={0.1}
        digits={1}
        marks={[50]}
        hint={p("length_hint")}
        onChange={(v) =>
          onSetup({ ...setup, fork: { ...setup.fork, length_m: clamp(v, LENGTH.lowest, LENGTH.highest) / 100 } })
        }
      />
      <SliderField
        label={p("distance")}
        unit="cm"
        value={ear.distance_m * 100}
        min={DISTANCE.lowest}
        max={DISTANCE.highest}
        step={0.1}
        digits={1}
        log
        marks={[5, 70]}
        hint={p("distance_hint")}
        onChange={(v) =>
          onSetup({ ...setup, ear: { ...ear, distance_m: clamp(v, DISTANCE.lowest, DISTANCE.highest) / 100 } })
        }
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={ear.turn_deg}
        min={TURN.lowest}
        max={TURN.highest}
        step={0.1}
        digits={1}
        marks={[45, 90]}
        hint={p("turn_hint")}
        onChange={(v) => onSetup({ ...setup, ear: { ...ear, turn_deg: clamp(v, TURN.lowest, TURN.highest) } })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "fundamental", label: p("fundamental"), value: shown.frequencies_hz[0], digits: 1, unit: "Hz" },
          {
            key: "clang",
            label: p("clang"),
            value: shown.frequencies_hz[1],
            digits: 0,
            unit: "Hz",
            note: t("experiments.tuningfork.play.times", { ratio: formatNumber(shown.ratios[1], 2, locale) }),
          },
          { key: "decay", label: p("decay"), value: shown.decay_s[0], digits: 2, unit: "s" },
          { key: "decay_clang", label: p("decay_clang"), value: shown.decay_s[1], digits: 2, unit: "s" },
          { key: "pure", label: p("pure"), value: shown.pure_s, digits: 2, unit: "s" },
          { key: "kr", label: p("kr"), value: shown.kr, digits: 2 },
          { key: "at_ear", label: p("at_ear"), value: shown.at_ear_db, digits: 1, unit: "dB" },
          { key: "quietest", label: p("quietest"), value: shown.quietest_deg, digits: 1, unit: "°" },
        ]}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}

/** The speaker's voices: each mode at its tone, as loud as it is at the ear over the loudest at the
 *  blow along the tines; silent while the clock stands, and above what a speaker plays. */
function voicesOf(fork: Fork, strike: Strike, ear: Ear, clock: number, sounding: boolean): Voice[] {
  const most = Math.max(...swings(fork, strike, 0));
  return heard(fork, strike, ear, clock).map((h, i) => {
    const hz = frequencyHz(fork, i + 1);
    return { hz, level: sounding && hz <= HIGHEST_PLAYED_HZ ? h / most : 0 };
  });
}

function TuningForkPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const strike = strikeOf(setup);
  const { fork, ear } = setup;
  // The fundamental 60 dB down: nothing left to hear, and the clock stops.
  const quietAfter = decayS(fork, 1) * Math.log(10 ** (QUIET_DB / 20));
  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt > PREVIEW_S ? 0 : c + dt));
      return;
    }
    if (clock + dt >= quietAfter) setRunning(false);
    setClock((c) => Math.min(quietAfter, c + dt));
  });

  /** A blow: the clock from naught, the fork ringing. */
  const strikeNow = (next: Setup = setup) => {
    onSetup?.(next);
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": the case's tines, blow and ear, and the fork struck.
  useCheckSetting("tuningfork", (setting) => {
    if (preview || !onSetup) return false;
    strikeNow(setupFrom(setup, setting));
    return true;
  });

  // Closed forms over three modes: cheap enough to work out afresh every frame.
  const shown = figures(fork, strike, ear);
  const now = heard(fork, strike, ear, clock);
  const most = Math.max(...swings(fork, strike, 0));
  const shares = swings(fork, strike, clock).map((s) => s / most);
  const voices = voicesOf(fork, strike, ear, clock, running && !preview);
  const tones = useGlidingTones(soundOn && !preview, voices, VOLUME, MODES);

  const view = (
    <ForkView
      fork={fork}
      at={setup.at}
      shares={shares}
      onStrike={preview || !onSetup ? undefined : (at) => strikeNow({ ...setup, at })}
    />
  );
  if (preview || !onSetup) return view;

  const p = (key: string) => t(`experiments.tuningfork.play.${key}`);
  const krs = krsOf(setup);
  const distance = formatNumber(ear.distance_m * 100, ear.distance_m < 0.1 ? 1 : 0, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => strikeNow()}>
            {p("strike")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSetup({ ...setup, ear: { ...ear, turn_deg: shown.quietest_deg } })}
          >
            {p("quiet")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mallet")}
            labelPlacement="above"
            size="sm"
            value={setup.mallet}
            onChange={(v: Mallet) => strikeNow({ ...setup, mallet: v })}
            options={[
              { value: "soft", label: p("mallets.soft") },
              { value: "hard", label: p("mallets.hard") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The fork from the side sticks on a phone, the view from above docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {view}
              <FieldView krs={krs} turnDeg={ear.turn_deg} distanceLabel={`${p("distance")}: ${distance} cm`} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpectrumView tones={shown.frequencies_hz} levels={now.map(decibels)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tuningfork.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TuningForkControls
            setup={setup}
            onSetup={onSetup}
            shown={shown}
            status={statusOf(t, setup, now, clock, shown, locale)}
            sound={{ on: soundOn, set: setSound, available: tones.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
