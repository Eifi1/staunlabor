import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HearingageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hearingage";
import { ExhibitFrame } from "./exhibit-frame";
import { HearingageComputed, HearingageModel, HearingageTrick } from "./hearingage-sections";
import { useClimbingTone } from "./hearingage-sound";
import { ListenersView } from "./hearingage-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AGES,
  figures,
  LAST_AGE,
  LEVEL_DB,
  PITCHES_HZ,
  type Ears,
  type HearingFigures,
  type Tone,
} from "./simulate/hearingage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const PITCH_HZ: [number, number] = [PITCHES_HZ[0], PITCHES_HZ[PITCHES_HZ.length - 1]];
/** How long the tone climbs from one end to the other, s, evenly by octaves. */
const CLIMB_S = 16;
/** The preview's round: the climb and a rest at the top; it begins where the oldest have just lost the tone. */
const PREVIEW = { rest: 2, from: 0.89 * CLIMB_S } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The pitch after `clock` seconds of climbing; the last hair's breadth counts as the top. */
const pitchAt = (clock: number) =>
  clock >= CLIMB_S - 1e-6 ? PITCH_HZ[1] : PITCH_HZ[0] * (PITCH_HZ[1] / PITCH_HZ[0]) ** (clock / CLIMB_S);
const clockAt = (hz: number) => (CLIMB_S * Math.log(hz / PITCH_HZ[0])) / Math.log(PITCH_HZ[1] / PITCH_HZ[0]);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.hearingage.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The tone only the young hear (`experiments.hearingage`): a tone climbs and six people from 20 to 70 lose it one after the
 * other, from the browser port (`simulate/hearingage.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing sounds until the reader asks, and nothing about the reader is asked, kept or sent.
 */
export function HearingagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hearingage as HearingageRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hearingage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hearingage.at.tone")}</p>
          <p>{t("experiments.hearingage.at.you")}</p>
        </>
      }
      whatHappens={<HearingageModel />}
      computed={<HearingageComputed />}
      sweetSpot={<HearingageTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HearingagePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tone climbing again and again, for the overview. */
export function HearingagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hearingage as HearingageRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Tone } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (CLIMB_S + PREVIEW.rest)));
  const tone = { ...start, hz: pitchAt(clock) };
  return <ListenersView tone={tone} shown={figures(tone)} />;
}

/** Who still hears the tone, in a sentence that holds at every setting. */
function Status({ tone, shown }: { tone: Tone; shown: HearingFigures }) {
  const { p, n } = useWords();
  const heard = shown.hears.filter(Boolean).length;
  const kind = shown.last_age === null ? "none" : heard === AGES.length ? "all" : "some";
  const values = {
    hz: n(tone.hz, 0),
    // A check case sets a tenth, which the slider shows too.
    level: n(tone.level_db, Number.isInteger(tone.level_db) ? 0 : 1),
    // Whole years lived: at 69.6 the ear of 70 has lost it already.
    age: n(Math.floor((shown.last_age ?? 0) + 1e-6), 0),
    heard: n(heard, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${kind}`, values)}
    </p>
  );
}

function Sliders({ tone, onChange }: { tone: Tone; onChange: (change: Partial<Tone>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={tone.hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[2000, 4000, 8000]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ hz: clamp(v, PITCH_HZ) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={tone.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={1}
        digits={1}
        marks={[60]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_db: clamp(v, LEVEL_DB) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: HearingFigures }) {
  const { p, n } = useWords();
  const age = shown.last_age;
  const edges = [0, 2, 4].map((k) => ({
    key: `edge${AGES[k]}`,
    label: p("edge_tile", { age: n(AGES[k], 0) }),
    value: shown.edges_hz[k] / 1000,
    digits: 1,
    unit: "kHz",
    note: shown.edges_hz[k] === PITCH_HZ[1] ? p("edge_more") : undefined,
  }));
  return (
    <Figures
      tiles={[
        {
          key: "last",
          label: p("last_tile"),
          value: age,
          digits: 1,
          note: age === null ? p("last_none") : age === LAST_AGE ? p("last_more") : p("last_note"),
        },
        ...edges,
        { key: "young", label: p("needed_tile", { age: n(AGES[0], 0) }), value: shown.young_db, digits: 1, unit: "dB" },
        {
          key: "middle",
          label: p("needed_tile", { age: n(AGES[2], 0) }),
          value: shown.middle_db,
          digits: 1,
          unit: "dB",
        },
      ]}
    />
  );
}

function HearingagePlay({ start }: { start: Tone }) {
  const { p } = useWords();
  // The tone waits at the bottom, so that the reader can guess and slide it up by hand.
  const { running, setRunning } = useRunning({ initially: false });
  const [tone, setTone] = useState<Tone>(start);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useClimbingTone(soundOn, tone.hz, () => setSoundOn(false));
  const shown = figures(tone);
  const atTop = tone.hz >= PITCH_HZ[1];

  const climbTo = (clock: number) => {
    const hz = pitchAt(clock);
    setTone((was) => ({ ...was, hz }));
    if (hz === PITCH_HZ[1]) setRunning(false);
  };
  useFrameLoop(running, (dt) => climbTo(clockAt(tone.hz) + dt));

  /** Climbs, from the bottom if it stands at the top; for a reader who asked for reduced motion it is there at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      climbTo(CLIMB_S);
      return;
    }
    if (on && atTop) climbTo(0);
    setRunning(on);
  };
  const again = () => climbTo(0);
  /** After the restart: up again, but for a reader who asked for reduced motion it waits at the bottom. */
  const runAgain = (on: boolean) => setRunning(on && startsRunning());

  // A check case's "Set it up": its tone and its ears.
  useCheckSetting("hearingage", (setting) => {
    setRunning(false);
    setTone((was) => ({
      hz: clamp(settingNumber(setting, "hz", was.hz), PITCH_HZ),
      level_db: clamp(settingNumber(setting, "level_db", was.level_db), LEVEL_DB),
      ears: setting.ears === "men" || setting.ears === "women" ? setting.ears : was.ears,
    }));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={tone.hz > PITCH_HZ[0] && !atTop} onRunningChange={run} />
          <RestartButton onClick={again} onRunningChange={runAgain} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("ears")}
            labelPlacement="above"
            size="sm"
            value={tone.ears}
            onChange={(ears: Ears) => setTone((was) => ({ ...was, ears }))}
            options={[
              { value: "men", label: p("men") },
              { value: "women", label: p("women") },
            ]}
          />
          <p className="text-caption text-muted">{p("ears_note")}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ListenersView tone={tone} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status tone={tone} shown={shown} />
          <Sliders
            tone={tone}
            onChange={(change) => {
              setRunning(false);
              setTone((was) => ({ ...was, ...change }));
            }}
          />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={sound.available} hint={p("sound_hint")} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
