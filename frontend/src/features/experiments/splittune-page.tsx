import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { SplittuneRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/splittune";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEATS,
  GAP_MS,
  SHIFT_ST,
  SONGS,
  figures,
  hz,
  played,
  type Setup,
  type Song,
  type SongFigures,
} from "./simulate/splittune";
import { SplittuneComputed, SplittuneModel, SplittuneTrick } from "./splittune-sections";
import { ROUND, useSongs } from "./splittune-sound";
import { ApartView, TonesView, type Hear, type Join } from "./splittune-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SONG_KEYS = Object.keys(SONGS) as Song[];
/** The two buttons: the songs on top of each other, and the second an octave up. */
const SCENES = [
  ["jumble", 0],
  ["octave", 12],
] as const;
/** The most marks kept on the scale: the oldest goes first. */
const MOST_MARKS = 12;
/** The preview: the second song an octave up at first, then down in the jumble, then up again a semitone at a time; seconds. */
const PREVIEW = { apart_s: 5, jumble_s: 2.5, step_s: 0.25, up_st: 12 } as const;
const PREVIEW_S = PREVIEW.apart_s + PREVIEW.jumble_s + PREVIEW.up_st * PREVIEW.step_s;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.splittune.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Two songs in one line (`experiments.splittune`): "Frère Jacques" and a second song, a tone of the one, a tone of the other; the
 * second is moved up until each stands by itself. From the browser port (`simulate/splittune.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. The reader's marks stay in the page's state, neither stored nor
 * sent.
 */
export function SplittunePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.splittune as SplittuneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="splittune"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.splittune.at.songs")}</p>
          <p>{t("experiments.splittune.at.you")}</p>
        </>
      }
      whatHappens={<SplittuneModel />}
      computed={<SplittuneComputed />}
      sweetSpot={<SplittuneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SplittunePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Two songs side by side, then the jumble, silent, for the overview. */
export function SplittunePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.splittune as SplittuneRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** How far up the second song stands in the preview, whole semitones. */
function previewShift(clock: number): number {
  if (clock < PREVIEW.apart_s) return PREVIEW.up_st;
  const climbing = clock - PREVIEW.apart_s - PREVIEW.jumble_s;
  return clamp(Math.floor(climbing / PREVIEW.step_s), [0, PREVIEW.up_st]);
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW_S));
  const setup = { ...start, shift_st: previewShift(clock) };
  return <TonesView setup={setup} slot={(clock * 1000) / start.gap_ms} join="near" hear="both" />;
}

/** What nearness makes of the pairs: lines that change songs, a shared tone, or each song by itself. */
function linesKind(shown: SongFigures): "swapped" | "level" | "clear" | "apart" {
  if (shown.right + shown.level < BEATS) return "swapped";
  if (shown.level > 0) return "level";
  return shown.apart_st > 0 ? "apart" : "clear";
}

function tempoKind(shown: SongFigures): "none" | "some" | "every" {
  if (shown.torn === 0) return "none";
  return shown.torn === 2 * BEATS - 1 ? "every" : "some";
}

function StatusLine({ shown }: { shown: SongFigures }) {
  const { p, n } = useWords();
  const swapped = BEATS - shown.right - shown.level;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`lines.${linesKind(shown)}`, { swapped: n(swapped, 0), level: n(shown.level, 0) })}{" "}
      {p(`tempo.${tempoKind(shown)}`, { pace: n(shown.per_s, 1), torn: n(shown.torn, 0) })}
    </p>
  );
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("shift")}
        unit=""
        value={setup.shift_st}
        min={SHIFT_ST[0]}
        max={SHIFT_ST[1]}
        step={1}
        digits={0}
        marks={[6, 12]}
        hint={p("shift_hint")}
        onChange={(v) => onChange({ shift_st: clamp(Math.round(v), SHIFT_ST) })}
      />
      <SliderField
        label={p("gap")}
        unit="ms"
        value={setup.gap_ms}
        min={GAP_MS[0]}
        max={GAP_MS[1]}
        step={1}
        digits={0}
        marks={[125]}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_ms: clamp(v, GAP_MS) })}
      />
      <ToggleGroup
        label={p("second")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.song}
        onChange={(song: Song) => onChange({ song })}
        options={SONG_KEYS.map((song) => ({ value: song, label: p(`songs.${song}`) }))}
      />
    </>
  );
}

function Tiles({ shown }: { shown: SongFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "apart", label: p("apart_tile"), value: shown.apart_st, digits: 0, note: p(`named.${shown.named}`) },
        {
          key: "right",
          label: p("right_tile"),
          value: shown.right,
          digits: 0,
          unit: `/ ${BEATS}`,
          note: p("right_note", { clear: n(shown.clear_st, 0) }),
        },
        {
          key: "torn",
          label: p("torn_tile"),
          value: shown.torn,
          digits: 0,
          unit: `/ ${2 * BEATS - 1}`,
          note: p("torn_note", { holds: n(shown.holds_st, 1) }),
        },
        {
          key: "leap",
          label: p("leap_tile"),
          value: shown.leap_near_st,
          digits: 1,
          note: p("leap_note", { played: n(shown.leap_played_st, 1) }),
        },
      ]}
    />
  );
}

/** Where the reader himself hears both songs: a button, live only while both sound, and how many marks stand on the scale. */
function Marks({
  live,
  marks,
  onMark,
  onClear,
}: {
  live: boolean;
  marks: readonly number[];
  onMark: () => void;
  onClear: () => void;
}) {
  const { p, n } = useWords();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={!live} onClick={onMark}>
          {p("mark")}
        </Button>
        {marks.length > 0 && <IconAction icon={Eraser} label={p("clear")} onClick={onClear} variant="secondary" />}
      </div>
      <p className="text-sm text-muted">
        {marks.length === 0
          ? p("mark_none")
          : p("marked", { marks: n(marks.length, 0), last: n(marks[marks.length - 1], 0) })}
      </p>
    </div>
  );
}

function Scenes({ onShift }: { onShift: (shift: number) => void }) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap gap-2">
      {SCENES.map(([key, shift]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onShift(shift)}>
          {p(`scenes.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** The two choices that change no number: which song sounds, and what the lines in the drawing join. */
function Looks({
  hear,
  join,
  onHear,
  onJoin,
}: {
  hear: Hear;
  join: Join;
  onHear: (hear: Hear) => void;
  onJoin: (join: Join) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <ToggleGroup
        label={p("hear")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={hear}
        onChange={onHear}
        options={(["both", "first", "second"] as const).map((value) => ({ value, label: p(`hears.${value}`) }))}
      />
      <ToggleGroup
        label={p("join")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={join}
        onChange={onJoin}
        options={(["played", "near", "songs"] as const).map((value) => ({ value, label: p(`joins.${value}`) }))}
      />
    </>
  );
}

/** The frequencies in their order, Hz, and null at the places of a song that is to be silent. */
function pitchesOf(setup: Setup, hear: Hear): (number | null)[] {
  return played(setup).map((st, place) => {
    const song: Hear = place % 2 === 0 ? "first" : "second";
    return hear === "both" || hear === song ? hz(st) : null;
  });
}

function SplittunePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [slot, setSlot] = useState(0);
  const [sound, setSound] = useState(false);
  const [hear, setHear] = useState<Hear>("both");
  const [join, setJoin] = useState<Join>("played");
  const [marks, setMarks] = useState<number[]>([]);
  const shown = figures(setup);
  const { available } = useSongs(sound, running, slot, setup.gap_ms, pitchesOf(setup, hear));
  useFrameLoop(running, (dt) => setSlot((was) => was + (dt * 1000) / setup.gap_ms));

  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  /** The sound switched on starts the tones too, from the songs' beginning: a switch that stayed silent would look broken. */
  const switchSound = (on: boolean) => {
    setSound(on);
    if (!on) return;
    setSlot(0);
    setRunning(true);
  };

  // A check case's "Set it up": its song, its shift and its tempo.
  useCheckSetting("splittune", (setting) => {
    setSetup({
      song: SONG_KEYS.find((song) => song === setting.song) ?? setup.song,
      shift_st: clamp(settingNumber(setting, "shift_st", setup.shift_st), SHIFT_ST),
      gap_ms: clamp(settingNumber(setting, "gap_ms", setup.gap_ms), GAP_MS),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={slot > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SoundSwitch checked={sound} onChange={switchSound} available={available} hint={p("sound_hint")} />
          <Scenes onShift={(shift_st) => change({ shift_st })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TonesView setup={setup} slot={slot} join={join} hear={hear} />
            <figcaption className="text-center text-caption text-muted">{p(`captions.${join}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ApartView apartSt={shown.apart_st} marks={marks} />
            <figcaption className="text-center text-caption text-muted">{p("scale_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine shown={shown} />
          <Controls setup={setup} onChange={change} />
          <Looks hear={hear} join={join} onHear={setHear} onJoin={setJoin} />
          <Marks
            live={sound && running && hear === "both"}
            marks={marks}
            onMark={() => setMarks((was) => [...was, shown.apart_st].slice(-MOST_MARKS))}
            onClear={() => setMarks([])}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
