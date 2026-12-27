import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OvertonesingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/overtonesing";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { OvertoneComputed, OvertoneModel, OvertoneTrick } from "./overtonesing-sections";
import { PICTURES, SongView } from "./overtonesing-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  partialsDb,
  PITCH_HZ,
  TARGET_HZ,
  TIGHT,
  TOP_HZ,
  type Song,
  type SongFigures,
} from "./simulate/overtonesing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's own tune, a partial of the drone a beat; `test_experiment_overtonesing.py` holds every one of them to the model. */
const TUNE = [8, 9, 10, 12, 10, 9, 10, 10, 12, 13, 12, 10, 9, 10, 8, 8];
/** A beat, s: slow enough to see each step. */
const BEAT_S = 0.7;
/** The slider's marks: the partials the tune is made of. */
const MARKED = [8, 9, 10, 12, 13];
/** As many voices as the lowest drone has partials: a higher one leaves some silent. */
const VOICES = Math.floor(TOP_HZ / PITCH_HZ[0]);

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The tune's song after `clock` seconds over a drone. */
const tuneAt = (clock: number, pitch_hz: number): Song => ({
  pitch_hz,
  target_hz: TUNE[Math.floor(clock / BEAT_S) % TUNE.length] * pitch_hz,
  tight: 100,
});

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.overtonesing.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Two notes from one mouth (`experiments.overtonesing`): a held low note's partials, two resonances of the mouth that lift one of them
 * out, and a tune played on them, from the browser port (`simulate/overtonesing.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults. Nothing sounds or moves until the reader asks, and nothing is stored.
 */
export function OvertonesingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.overtonesing as OvertonesingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="overtonesing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.overtonesing.at.voice")}</p>
          <p>{t("experiments.overtonesing.at.you")}</p>
        </>
      }
      whatHappens={<OvertoneModel />}
      computed={<OvertoneComputed />}
      sweetSpot={<OvertoneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OvertonePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tune over the page's drone, for the overview. */
export function OvertonesingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.overtonesing as OvertonesingRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Song } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <SongView song={tuneAt(clock, start.pitch_hz)} />;
}

function Sliders({ song, onChange }: { song: Song; onChange: (change: Partial<Song>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("tight")}
        unit="%"
        value={song.tight}
        min={TIGHT[0]}
        max={TIGHT[1]}
        step={1}
        digits={0}
        hint={p("tight_hint")}
        onChange={(v) => onChange({ tight: clamp(v, TIGHT) })}
      />
      <SliderField
        label={p("target")}
        unit="Hz"
        value={song.target_hz}
        min={TARGET_HZ[0]}
        max={TARGET_HZ[1]}
        step={5}
        digits={0}
        marks={MARKED.map((n) => n * song.pitch_hz)}
        hint={p("target_hint")}
        onChange={(v) => onChange({ target_hz: clamp(v, TARGET_HZ) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={song.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        marks={[150]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_hz: clamp(v, PITCH_HZ) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: SongFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        {
          key: "melody",
          label: p("melody_tile"),
          value: shown.melody_hz,
          digits: 0,
          unit: "Hz",
          note: p("melody_note", { partial: String(shown.partial) }),
        },
        { key: "lead", label: p("lead_tile"), value: shown.lead_db, digits: 1, unit: "dB", note: p("lead_note") },
        {
          key: "drone",
          label: p("drone_tile"),
          value: shown.over_drone_db,
          digits: 1,
          unit: "dB",
          note: p("drone_note"),
        },
        {
          key: "off",
          label: p("off_tile"),
          value: shown.off_cents,
          digits: 0,
          unit: "ct",
          note: p("off_note", { key: String(shown.key) }),
        },
      ]}
    />
  );
}

/** The voice as computed, every partial a sine; silent until switched on. */
function Sound({ song }: { song: Song }) {
  const { p } = useWords();
  const [on, setOn] = useState(false);
  const { pitch_hz, target_hz, tight } = song;
  // By value: a new array a frame would set every voice anew while the clock runs.
  const voices = useMemo<Voice[]>(() => {
    const levels = partialsDb({ pitch_hz, target_hz, tight });
    return Array.from({ length: VOICES }, (_, i) => ({
      hz: (i + 1) * pitch_hz,
      level: i < levels.length ? 10 ** (levels[i] / 20) : 0,
    }));
  }, [pitch_hz, target_hz, tight]);
  const { available } = useSlidingTones(on, voices);
  return <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />;
}

function OvertonePlay({ start }: { start: Song }) {
  const { p, n } = useWords();
  // The tune waits for its button: until then the picture is the reader's.
  const { running, setRunning } = useRunning({ initially: false });
  const [own, setOwn] = useState<Song>(start);
  const [clock, setClock] = useState(0);
  /** Whether the tune moves the resonances, or the reader does. */
  const [tune, setTune] = useState(false);
  const song = tune ? tuneAt(clock, own.pitch_hz) : own;
  const shown = figures(song);

  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  const play = (on: boolean) => {
    if (on) setTune(true);
    setRunning(on);
  };
  /** The reader takes over where the tune stands. */
  const take = (change: Partial<Song>) => {
    setOwn({ ...song, ...change });
    setTune(false);
    setRunning(false);
  };
  // Another drone moves the whole tune and does not stop it.
  const change = (to: Partial<Song>) => (tune && to.pitch_hz !== undefined ? setOwn({ ...own, ...to }) : take(to));

  // A check case's "Set it up": its drone, its resonances.
  useCheckSetting("overtonesing", (setting) => {
    take({
      pitch_hz: clamp(settingNumber(setting, "pitch_hz", song.pitch_hz), PITCH_HZ),
      target_hz: clamp(settingNumber(setting, "target_hz", song.target_hz), TARGET_HZ),
      tight: clamp(settingNumber(setting, "tight", song.tight), TIGHT),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={clock > 0} onRunningChange={play} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PICTURES.map(({ key, target_hz, tight }) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              onClick={() => take({ pitch_hz: start.pitch_hz, target_hz, tight })}
            >
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SongView song={song} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>
            {p(`status.${shown.kind}`, { partial: String(shown.partial), lead: n(shown.lead_db, 1) })}
          </StatusLine>
          <Sliders song={song} onChange={change} />
          <Tiles shown={shown} />
          <Sound song={song} />
        </div>
      </div>
    </WidgetCard>
  );
}
