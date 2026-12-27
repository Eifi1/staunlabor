import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrumpetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trumpet";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HIGHEST_HZ,
  LONGEST_EXTRA_M,
  LOWEST_HZ,
  figures,
  play,
  resonancesHz,
  type Build,
  type Horn,
  type Played,
  type TrumpetFigures,
  type Tune,
} from "./simulate/trumpet";
import { SIDE } from "./stage";
import { TrumpetComputed, TrumpetModel, TrumpetTrick } from "./trumpet-sections";
import { HornView, TuneChart, isOff, useNoteName } from "./trumpet-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long each note of a tune sounds, s, and how many beats the preview rests on the last one. */
const EACH_S = 0.5;
const REST = 2;

const BUILDS: readonly Build[] = ["pipe", "bell", "whole"];
const TUNES: readonly Tune[] = ["call", "low", "high"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The tube a check case asks for, over the reader's. */
function hornFrom(current: Horn, setting: CheckSetting): Horn {
  return {
    build: BUILDS.find((build) => build === setting.build) ?? current.build,
    extra_m: settingNumber(setting, "extra_m", current.extra_m),
    lips_hz: settingNumber(setting, "lips_hz", current.lips_hz),
  };
}

/** The tube's own tones, sought once for a tube: they do not depend on the lips. */
function useTones({ build, extra_m }: Horn): number[] {
  return useMemo(() => resonancesHz({ build, extra_m, lips_hz: LOWEST_HZ }), [build, extra_m]);
}

/**
 * Many notes without a valve (`experiments.trumpet`): a natural trumpet pulled out straight, the lips' pitch, the tube's
 * own tones and three tunes on them, from the browser port (`simulate/trumpet.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TrumpetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trumpet as TrumpetRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="trumpet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trumpet.at.trumpet")}</p>
          <p>{t("experiments.trumpet.at.lips")}</p>
        </>
      }
      whatHappens={<TrumpetModel />}
      computed={<TrumpetComputed />}
      sweetSpot={<TrumpetTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrumpetPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The melody high up, again and again, for the overview. */
export function TrumpetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trumpet as TrumpetRequest | undefined;
  return start ? <PlayingHorn horn={start} preview paused={paused} /> : <PreviewPending />;
}

function PlayingHorn({ horn, preview, paused }: { horn: Horn } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const tones = useTones(horn);
  const notes = useMemo(() => play(tones, "high"), [tones]);
  const at = Math.min(notes.length - 1, Math.floor(clock / EACH_S) % (notes.length + REST));
  const now = useMemo(() => ({ ...horn, lips_hz: notes[at].wanted_hz }), [horn, notes, at]);
  const shown = useMemo(() => figures(now, tones), [now, tones]);
  return <HornView horn={now} shown={shown} />;
}

/** What the reader is told: the lips' pitch, the tone that sounds, and where it stands in the row. */
function useStatus(horn: Horn, shown: TrumpetFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteName();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.trumpet.play.status.${key}`, values);
  const main = s("sounds", {
    lips: n(horn.lips_hz),
    n: String(shown.number),
    note: named(shown.key, shown.octave),
    hz: n(shown.tone_hz),
  });
  if (horn.build === "pipe") return shown.number === 1 ? main : `${main} ${s("pipe", { steps: n(shown.steps, 2) })}`;
  if (shown.number === 1) return `${main} ${s("first")}`;
  return `${main} ${s("row", { steps: n(shown.steps, 2), step: n(shown.step_hz, 1) })}`;
}

/** Which tube, and which piece Run plays on it. */
function Choices({
  build,
  tune,
  onBuild,
  onTune,
}: {
  build: Build;
  tune: Tune;
  onBuild: (next: Build) => void;
  onTune: (next: Tune) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trumpet.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup<Build>
        label={p("build")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={build}
        onChange={onBuild}
        options={BUILDS.map((value) => ({ value, label: p(`build_${value}`) }))}
      />
      <ToggleGroup<Tune>
        label={p("tune")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tune}
        onChange={onTune}
        options={TUNES.map((value) => ({ value, label: p(`tune_${value}`) }))}
      />
    </div>
  );
}

/** The switch, silent until asked, and how loud. */
function TrumpetSound({ hz }: { hz: number }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(50);
  const p = (key: string) => t(`experiments.trumpet.play.${key}`);
  const voices = useMemo(() => [{ hz, level: 1 }], [hz]);
  const { available } = useGlidingTones(on, voices, volume / 100, 1);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      {on && (
        <SliderField
          label={p("loud")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
    </>
  );
}

/** The figures under the controls. */
function TrumpetTiles({ shown, notes }: { shown: TrumpetFigures; notes: readonly Played[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteName();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.trumpet.play.${key}`, o);
  const cents = Math.round(shown.cents) || 0;
  const signed = `${cents > 0 ? "+" : ""}${formatNumber(cents, 0, locale)}`;
  return (
    <Figures
      tiles={[
        {
          key: "tone",
          label: p("tone"),
          value: shown.tone_hz,
          digits: 1,
          unit: "Hz",
          note: p("tone_note", { note: named(shown.key, shown.octave), cents: signed }),
        },
        { key: "number", label: p("number"), value: shown.number, digits: 0 },
        { key: "from", label: p("from"), value: shown.from_hz, digits: 1, unit: "Hz" },
        { key: "to", label: p("to"), value: shown.to_hz, digits: 1, unit: "Hz" },
        { key: "off", label: p("off"), value: notes.filter(isOff).length, digits: 0 },
      ]}
    />
  );
}

/** The chosen piece on the chosen tube, and how many of its notes are off. */
function TuneFigure({ notes, tune, now }: { notes: readonly Played[]; tune: Tune; now: number | null }) {
  const { t } = useTranslation();
  const off = notes.filter(isOff).length;
  const values = { off: String(off), all: String(notes.length) };
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      <TuneChart notes={notes} tune={tune} now={now} />
      <p className="text-center text-sm font-medium text-primary" data-testid="tune-says">
        {t(`experiments.trumpet.tune.${off ? "off" : "fits"}`, values)}
      </p>
      <figcaption className="text-center text-caption text-muted">{t("experiments.trumpet.tune.caption")}</figcaption>
    </figure>
  );
}

/** The two sliders: the lips' pitch and the piece of tube put in. */
function Sliders({ horn, onHorn }: { horn: Horn; onHorn: (next: Horn) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trumpet.play.${key}`);
  return (
    <>
      <SliderField
        label={p("lips")}
        unit="Hz"
        value={horn.lips_hz}
        min={LOWEST_HZ}
        max={HIGHEST_HZ}
        step={1}
        digits={0}
        hint={p("lips_hint")}
        onChange={(v) => onHorn({ ...horn, lips_hz: clamp(v, LOWEST_HZ, HIGHEST_HZ) })}
      />
      <SliderField
        label={p("extra")}
        unit="cm"
        value={horn.extra_m * 100}
        min={0}
        max={LONGEST_EXTRA_M * 100}
        step={0.5}
        digits={1}
        hint={p("extra_hint")}
        onChange={(v) => onHorn({ ...horn, extra_m: clamp(v / 100, 0, LONGEST_EXTRA_M) })}
      />
    </>
  );
}

function TrumpetPlay({ start }: { start: Horn }) {
  const { t } = useTranslation();
  const [horn, setHorn] = useState<Horn>(start);
  const [tune, setTune] = useState<Tune>("call");
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState(0);
  const tones = useTones(horn);
  const shown = useMemo(() => figures(horn, tones), [horn, tones]);
  const notes = useMemo(() => play(tones, tune), [tones, tune]);
  const status = useStatus(horn, shown);
  const p = (key: string) => t(`experiments.trumpet.play.${key}`);

  // The piece: the lips aim at its next note every `EACH_S`, once through, then they stay where they are.
  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    const at = Math.floor(next / EACH_S);
    if (at >= notes.length) {
      setClock(0);
      setRunning(false);
      return;
    }
    if (clock === 0 || at !== Math.floor(clock / EACH_S)) setHorn({ ...horn, lips_hz: notes[at].wanted_hz });
    setClock(next);
  });

  /** Another piece, or the reader's own lips, end the one that plays. */
  const stop = () => {
    setClock(0);
    setRunning(false);
  };
  const change = (next: Horn) => {
    if (next.lips_hz !== horn.lips_hz) stop();
    setHorn(next);
  };

  // A check case's "Set it up": its tube and its lips.
  useCheckSetting("trumpet", (setting) => {
    stop();
    setHorn(hornFrom(horn, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <IconAction
            icon={RotateCcw}
            label={p("again")}
            variant="secondary"
            onClick={() => {
              stop();
              setTune("call");
              setHorn(start);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices
            build={horn.build}
            tune={tune}
            onBuild={(build) => change({ ...horn, build })}
            onTune={(next) => {
              stop();
              setTune(next);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <HornView horn={horn} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <TuneFigure notes={notes} tune={tune} now={clock > 0 ? Math.floor(clock / EACH_S) : null} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Sliders horn={horn} onHorn={change} />
          <TrumpetSound hz={shown.tone_hz} />
          <TrumpetTiles shown={shown} notes={notes} />
        </div>
      </div>
    </WidgetCard>
  );
}
