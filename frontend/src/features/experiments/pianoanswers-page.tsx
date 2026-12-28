import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PianoanswersRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pianoanswers";
import { ExhibitFrame } from "./exhibit-frame";
import { PianoanswersComputed, PianoanswersModel, PianoanswersTrick } from "./pianoanswers-sections";
import { useSong } from "./pianoanswers-sound";
import { noteName, PianoView, TuningChart } from "./pianoanswers-views";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANSWERS_DB,
  answers,
  CENTS,
  figures,
  FREE,
  KEYS,
  RING_S,
  SING_S,
  SUNG,
  VOICES,
  voiceLevels,
  type Free,
  type Song,
  type SongFigures,
  type Voice,
} from "./simulate/pianoanswers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The C's and A's one can sing, and those to hold. */
const SUNG_MARKS = [25, 28, 37, 40, 49];
const HELD_MARKS = [16, 28, 40, 52, 64];
/** The picture is empty below this level, dB: when the strings have fallen so far the run is over. */
const EMPTY_DB = -40;
/** How long the preview listens after the voice, s. */
const PREVIEW_ECHO_S = 4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isVoice = (v: unknown): v is Voice => (VOICES as readonly unknown[]).includes(v);
const isFree = (v: unknown): v is Free => (FREE as readonly unknown[]).includes(v);

/** What a check case asks for, over the reader's. */
function songWith(current: Song, setting: CheckSetting): Song {
  const n = (key: "key" | "cents" | "sing_s" | "ring_s" | "held") => settingNumber(setting, key, current[key]);
  return {
    voice: isVoice(setting.voice) ? setting.voice : current.voice,
    key: n("key"),
    cents: n("cents"),
    sing_s: n("sing_s"),
    ring_s: n("ring_s"),
    free: isFree(setting.free) ? setting.free : current.free,
    held: n("held"),
  };
}

/** How long a run lasts, s: the song, and until the loudest string has left the picture. */
const lasts = (song: Song, loudestDb: number) => song.sing_s + Math.max(1, (song.ring_s * (loudestDb - EMPTY_DB)) / 20);

/**
 * The string nobody plucks (`experiments.pianoanswers`): somebody sings into a
 * piano with its dampers up, the strings that share a partial with the voice
 * swing along and sound on, from the browser port (`simulate/pianoanswers.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function PianoanswersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Song | null>(null);
  const song = chosen ?? (defaults.data?.pianoanswers as PianoanswersRequest | undefined);
  return (
    <ExhibitFrame
      exhibit="pianoanswers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pianoanswers.at.piano")}</p>
          <p>{t("experiments.pianoanswers.at.sing")}</p>
          <p>{t("experiments.pianoanswers.at.helmholtz")}</p>
        </>
      }
      whatHappens={<PianoanswersModel />}
      computed={<PianoanswersComputed />}
      sweetSpot={<PianoanswersTrick />}
    >
      {defaults.isPending || !song ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PianoanswersPlay song={song} onSong={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The song and its answer, again and again, for the overview. */
export function PianoanswersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pianoanswers as PianoanswersRequest | undefined;
  return start ? <SingingPiano song={start} preview paused={paused} /> : <PreviewPending />;
}

function SingingPiano({ song, preview, paused }: { song: Song } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  // From the moment the voice stops: the still picture is the fullest one.
  const [clock, setClock] = useState(song.sing_s);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (song.sing_s + PREVIEW_ECHO_S)));
  return <PianoView song={song} clock={clock} />;
}

/** What the reader is told: which strings answer as the voice stops, the loudest, and by which partial. */
function useStatus(song: Song, shown: SongFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  // Rounded first, and a naught without its minus.
  const n = (v: number, digits: number) => formatNumber(Number(v.toFixed(digits)) + 0, digits, locale);
  const { loudest } = shown;
  const gap = Math.abs(loudest.gap_cents);
  const values: Record<string, string> = {
    number: String(shown.answering),
    loudest: noteName(loudest.key),
    db: n(loudest.db, 0),
    own: noteName(song.key),
    own_db: n(shown.own_db, 0),
    least: n(ANSWERS_DB, 0),
    string_partial: String(loudest.string_partial),
    voice_partial: String(loudest.voice_partial),
    // With a string that rings long even a twentieth of a cent counts: never told as 0.0.
    gap: n(gap, gap < 0.1 ? 2 : 1),
  };
  const key =
    song.free === "one"
      ? shown.answering > 0
        ? "one_answers"
        : shown.met_db < ANSWERS_DB
          ? "one_weak"
          : "one_silent"
      : shown.answering === 0
        ? "none"
        : loudest.key === song.key
          ? "own"
          : "other";
  return t(`experiments.pianoanswers.play.status.${key}`, values);
}

/** The voice, and which dampers are up. */
function SongChoices({ song, onSong }: { song: Song; onSong: (next: Song) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pianoanswers.play.${key}`);
  return (
    <>
      <ToggleGroup<Voice>
        label={p("voice")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={song.voice}
        onChange={(voice) => onSong({ ...song, voice })}
        options={VOICES.map((value) => ({ value, label: p(`voice_${value}`) }))}
      />
      <ToggleGroup<Free>
        label={p("free")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={song.free}
        onChange={(free) => onSong({ ...song, free })}
        options={FREE.map((value) => ({ value, label: p(`free_${value}`) }))}
      />
    </>
  );
}

/** The note, how nearly it is met, how long it is sung and a string rings; what the page says and the figures. */
function SongControls({ song, onSong, shown }: { song: Song; onSong: (next: Song) => void; shown: SongFigures }) {
  const { t } = useTranslation();
  const status = useStatus(song, shown);
  const p = (key: string) => t(`experiments.pianoanswers.play.${key}`);
  return (
    <>
      <SliderField
        label={p("key")}
        unit={noteName(song.key)}
        value={song.key}
        min={SUNG[0]}
        max={SUNG[1]}
        step={1}
        digits={0}
        marks={SUNG_MARKS}
        hint={p("key_hint")}
        onChange={(v) => onSong({ ...song, key: Math.round(clamp(v, SUNG)) })}
      />
      <SliderField
        label={p("cents")}
        unit="ct"
        value={song.cents}
        min={CENTS[0]}
        max={CENTS[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("cents_hint")}
        onChange={(v) => onSong({ ...song, cents: clamp(v, CENTS) })}
      />
      {song.free === "one" && (
        <SliderField
          label={p("held")}
          unit={noteName(song.held)}
          value={song.held}
          min={KEYS[0]}
          max={KEYS[1]}
          step={1}
          digits={0}
          marks={HELD_MARKS}
          hint={p("held_hint")}
          onChange={(v) => onSong({ ...song, held: Math.round(clamp(v, KEYS)) })}
        />
      )}
      <SliderField
        label={p("sing_s")}
        unit="s"
        value={song.sing_s}
        min={SING_S[0]}
        max={SING_S[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("sing_hint")}
        onChange={(v) => onSong({ ...song, sing_s: clamp(v, SING_S) })}
      />
      <SliderField
        label={p("ring_s")}
        unit="s"
        value={song.ring_s}
        min={RING_S[0]}
        max={RING_S[1]}
        step={0.1}
        digits={1}
        marks={[3.4]}
        hint={p("ring_hint")}
        onChange={(v) => onSong({ ...song, ring_s: clamp(v, RING_S) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "sung", label: p("sung_tile"), value: shown.sung_hz, digits: 1, unit: "Hz" },
          {
            key: "meets",
            label: p("meets_tile"),
            value: shown.loudest.voice_partial * shown.sung_hz,
            digits: 1,
            unit: "Hz",
          },
          // Rounded first: a naught without its minus.
          {
            key: "gap",
            label: p("gap_tile"),
            value: Number(shown.loudest.gap_cents.toFixed(1)) + 0,
            digits: 1,
            unit: "ct",
          },
          { key: "tenth", label: p("tenth_tile"), value: shown.tenth_cents, digits: 1, unit: "ct" },
        ]}
      />
    </>
  );
}

function PianoanswersPlay({ song, onSong }: { song: Song; onSong: (next: Song) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useSong(soundOn);
  const shown = useMemo(() => figures(song), [song]);
  const curves = useMemo(() => [song], [song]);
  const p = (key: string) => t(`experiments.pianoanswers.play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt;
    const end = lasts(song, shown.loudest.db);
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Back to the picture of the moment the voice stops. */
  const stop = () => {
    sound.hush();
    setRunning(false);
    setClock(null);
  };
  const change = (next: Song) => {
    stop();
    onSong(next);
  };
  const sing = () => {
    setClock(0);
    setRunning(true);
    sound.sing(
      voiceLevels(song).map((level, i) => ({ hz: (i + 1) * shown.sung_hz, level })),
      answers(song, song.sing_s).map(({ hz, db }) => ({ hz, level: 10 ** (db / 20) })),
      song.sing_s,
      song.ring_s,
    );
  };

  // A check case's "Set it up": its voice, its key, its dampers and its times.
  useCheckSetting("pianoanswers", (setting) => {
    change(songWith(song, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={running ? stop : sing}>
          {p(running ? "stop" : "sing")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SongChoices song={song} onSong={change} />
          <SoundSwitch
            checked={soundOn}
            onChange={setSoundOn}
            available={sound.available}
            hint={t("experiments.pianoanswers.play.sound_hint")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PianoView song={song} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <TuningChart songs={curves} mark={song.cents} />
            <figcaption className="text-center text-caption text-muted">{p("tuning_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SongControls song={song} onSong={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
