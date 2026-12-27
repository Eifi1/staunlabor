import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GlassbreakRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glassbreak";
import { ExhibitFrame } from "./exhibit-frame";
import { GlassbreakComputed, GlassbreakModel, GlassbreakTrick } from "./glassbreak-sections";
import { GlassView, StressChart } from "./glassbreak-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEVEL_DB,
  OFF_HZ,
  QUALITY,
  SCRATCH_UM,
  WALL_MM,
  type GlassbreakFigures,
  type Song,
} from "./simulate/glassbreak";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the loudspeaker breaks the glass, then it lies broken for a while, in seconds. */
const PREVIEW = { level_db: 125, rest: 2.5 } as const;

/** The four songs to choose from, over the page's start: a voice, a loudspeaker, one per cent beside the note, a weak glass. */
type Kind = "voice" | "speaker" | "beside" | "thin";
const KINDS: Record<Kind, Partial<Song>> = {
  voice: {},
  speaker: { level_db: 125 },
  beside: { level_db: 125, off_hz: 6.5 },
  thin: { wall_mm: 0.5, scratch_um: 100 },
};
const KIND_NAMES = Object.keys(KINDS) as Kind[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const same = (a: Song, b: Song) => (Object.keys(a) as (keyof Song)[]).every((key) => a[key] === b[key]);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.glassbreak.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The glass sung at (`experiments.glassbreak`): a tone held on or beside a wine glass's own note, until its rim breaks or the
 * breath ends, from the browser port (`simulate/glassbreak.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults. Nothing sounds: the levels it is about would harm an ear.
 */
export function GlassbreakPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassbreak as GlassbreakRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glassbreak"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glassbreak.at.glass")}</p>
          <p>{t("experiments.glassbreak.at.guess")}</p>
        </>
      }
      whatHappens={<GlassbreakModel />}
      computed={<GlassbreakComputed />}
      sweetSpot={<GlassbreakTrick glasses={start ? { ordinary: start, thin: { ...start, ...KINDS.thin } } : null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlassbreakPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The loudspeaker breaking the glass again and again, for the overview. */
export function GlassbreakPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassbreak as GlassbreakRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Song } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const song = useMemo(() => ({ ...start, level_db: PREVIEW.level_db }), [start]);
  const end = useMemo(() => figures(song).end_s, [song]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <GlassView song={song} seconds={Math.min(end, clock % (end + PREVIEW.rest))} />;
}

/** The song a check case asks for, over the reader's. */
function songFrom(was: Song, setting: CheckSetting): Song {
  const n = (key: keyof Song) => settingNumber(setting, key, was[key]);
  return {
    level_db: n("level_db"),
    off_hz: n("off_hz"),
    quality: n("quality"),
    wall_mm: n("wall_mm"),
    scratch_um: n("scratch_um"),
  };
}

/** The tone and the glass. */
function GlassbreakSliders({ song, onChange }: { song: Song; onChange: (change: Partial<Song>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("level")}
        unit="dB"
        value={song.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={1}
        digits={0}
        marks={[105, 125]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_db: clamp(v, LEVEL_DB) })}
      />
      <SliderField
        label={p("off")}
        unit="Hz"
        value={song.off_hz}
        min={OFF_HZ[0]}
        max={OFF_HZ[1]}
        step={0.1}
        digits={1}
        marks={[0, 6.5]}
        hint={p("off_hint")}
        onChange={(v) => onChange({ off_hz: clamp(v, OFF_HZ) })}
      />
      <SliderField
        label={p("quality")}
        unit=""
        value={song.quality}
        min={QUALITY[0]}
        max={QUALITY[1]}
        step={50}
        digits={0}
        marks={[3000]}
        hint={p("quality_hint")}
        onChange={(v) => onChange({ quality: clamp(v, QUALITY) })}
      />
      <SliderField
        label={p("wall")}
        unit="mm"
        value={song.wall_mm}
        min={WALL_MM[0]}
        max={WALL_MM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        onChange={(v) => onChange({ wall_mm: clamp(v, WALL_MM) })}
      />
      <SliderField
        label={p("scratch")}
        unit="µm"
        value={song.scratch_um}
        min={SCRATCH_UM[0]}
        max={SCRATCH_UM[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("scratch_hint")}
        onChange={(v) => onChange({ scratch_um: clamp(v, SCRATCH_UM) })}
      />
    </>
  );
}

/** The glass as it is, and, once the tone is over, what became of it: before, the figures would give it away. */
function GlassbreakTiles({ shown, done }: { shown: GlassbreakFigures; done: boolean }) {
  const { p } = useWords();
  const later = (value: number) => (done ? value : null);
  return (
    <Figures
      tiles={[
        { key: "own", label: p("own_tile"), value: shown.own_hz, digits: 0, unit: "Hz" },
        { key: "width", label: p("width_tile"), value: shown.width_hz, digits: 2, unit: "Hz" },
        { key: "ring", label: p("ring_tile"), value: shown.ring_s, digits: 1, unit: "s" },
        { key: "bears", label: p("bears_tile"), value: shown.bears_mpa, digits: 0, unit: "MPa" },
        { key: "stress", label: p("stress_tile"), value: later(shown.stress_mpa), digits: 1, unit: "MPa" },
        { key: "needed", label: p("needed_tile"), value: later(shown.needed_db), digits: 1, unit: "dB" },
      ]}
    />
  );
}

function GlassbreakPlay({ start }: { start: Song }) {
  const { p, n } = useWords();
  // Silent at first, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [song, setSong] = useState<Song>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(song), [song]);
  const done = seconds >= shown.end_s;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt;
    setSeconds(Math.min(next, shown.end_s));
    if (next >= shown.end_s) setRunning(false);
  });

  /** Another tone or glass begins in silence, the glass whole; a tone that sounds starts over. */
  const change = (next: Partial<Song>) => {
    setSong((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  /** Sings; for a reader who asked for reduced motion the tone is over at once. */
  const go = (next: Song) => {
    const moves = startsRunning();
    setSong(next);
    setSeconds(moves ? 0 : figures(next).end_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its tone and glass, and off it goes.
  useCheckSetting("glassbreak", (setting) => {
    go(songFrom(song, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(song);
    else setRunning(on);
  };
  const said = () => {
    if (!done) return p(seconds > 0 ? "status.sounds" : "status.guess");
    if (shown.break_s === null) return p("status.holds", { needed: n(shown.needed_db, 1) });
    return p("status.breaks", {
      time: n(shown.break_s, shown.break_s < 1 ? 2 : 1),
      swing: n(shown.swing_mm, 1),
    });
  };
  const kind = KIND_NAMES.find((name) => same(song, { ...start, ...KINDS[name] }));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind ?? ""}
            onChange={(v: string) => {
              const next = KIND_NAMES.find((name) => name === v);
              if (next) change({ ...start, ...KINDS[next] });
            }}
            options={KIND_NAMES.map((name) => ({ value: name as string, label: p(`kinds.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GlassView song={song} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StressChart song={song} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("stress_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {said()}
          </p>
          <GlassbreakSliders song={song} onChange={change} />
          <GlassbreakTiles shown={shown} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
