import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PianostretchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pianostretch";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { PianostretchComputed, PianostretchModel, PianostretchTrick } from "./pianostretch-sections";
import { KeyboardChart, OctaveView } from "./pianostretch-views";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AUDIBLE_HZ,
  figures,
  KEYS,
  MIDI,
  OCTAVE,
  PAIRS,
  partialHz,
  RULES,
  STRETCH_CENTS,
  STRINGS,
  stretch,
  type Octave,
  type OctaveFigures,
  type Rule,
  type Strings,
} from "./simulate/pianostretch";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How the octave is set: by one of the engine's rules, or by hand with the slider. */
type Way = Rule | "hand";

/** Everything the reader sets; `cents` counts only by hand, a rule gives its own for every key. */
interface Setup {
  strings: Strings;
  key: number;
  way: Way;
  cents: number;
}

/** The notes' international names, the same in all seven languages: A4 is the 440 Hz the tuning starts from. */
const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;
/** The A's a lower key can be. */
const MARKS = [1, 13, 25, 37, 49, 61, 73];
/** What sounds: the lower string's partials up to the last common one, and the upper's. */
const HEARD = { lower: 2 * PAIRS, upper: PAIRS } as const;
/** The preview, s: from the numbers to the tuner's width, resting there, and back. */
const PREVIEW = { widen: 3, rest: 2, back: 2, pause: 1 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const noteName = (key: number) => `${NAMES[(key + MIDI) % OCTAVE]}${Math.floor((key + MIDI) / OCTAVE) - 1}`;
const isStrings = (v: unknown): v is Strings => (STRINGS as readonly unknown[]).includes(v);
const isWay = (v: unknown): v is Way => v === "hand" || (RULES as readonly unknown[]).includes(v);

/** The octave the engine is asked about. */
const octaveOf = ({ strings, key, way, cents }: Setup): Octave => ({
  strings,
  key,
  stretch_cents: way === "hand" ? cents : stretch(strings, key, way),
});

/** The page's start: the defaults' octave, 2 : 1, which is the first rule. */
const setupFrom = (start: PianostretchRequest): Setup => ({
  strings: start.strings,
  key: start.key,
  way: start.stretch_cents === 0 ? "numbers" : "hand",
  cents: start.stretch_cents,
});

/** What a check case asks for, over the reader's. */
function setupWith(current: Setup, setting: CheckSetting): Setup {
  return {
    strings: isStrings(setting.strings) ? setting.strings : current.strings,
    key: settingNumber(setting, "key", current.key),
    way: isWay(setting.rule) ? setting.rule : current.way,
    cents: settingNumber(setting, "stretch_cents", current.cents),
  };
}

/**
 * The piano whose octaves are too wide (`experiments.pianostretch`): two strings
 * an octave apart, tuned by the numbers or by ear, the beats of the partials
 * they share, and what that adds up to over the keyboard, from the browser port
 * (`simulate/pianostretch.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function PianostretchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pianostretch as PianostretchRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? (start && setupFrom(start));
  return (
    <ExhibitFrame
      exhibit="pianostretch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pianostretch.at.octave")}</p>
          <p>{t("experiments.pianostretch.at.tune")}</p>
        </>
      }
      whatHappens={<PianostretchModel />}
      computed={<PianostretchComputed />}
      sweetSpot={<PianostretchTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PianostretchPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The octave widened from the numbers to the tuner's width and back, again and again, for the overview. */
export function PianostretchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pianostretch as PianostretchRequest | undefined;
  return start ? <WideningOctave start={start} preview paused={paused} /> : <PreviewPending />;
}

/** How far the preview has widened the octave, 0 to 1, `clock` seconds in. */
function widened(clock: number): number {
  const { widen, rest, back, pause } = PREVIEW;
  const at = clock % (widen + rest + back + pause);
  if (at < widen) return at / widen;
  if (at < widen + rest) return 1;
  return Math.max(0, 1 - (at - widen - rest) / back);
}

function WideningOctave({ start, preview, paused }: { start: PianostretchRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const cents = widened(clock) * stretch(start.strings, start.key, "tuner");
  const shown = useMemo(() => figures({ ...start, stretch_cents: cents }), [start, cents]);
  return <OctaveView shown={shown} />;
}

/** What the reader is told: which pairs of partials are quiet, and which one beats the fastest. */
function useStatus(shown: OctaveFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = (number: number) => `${2 * number}:${number}`;
  const rate = (hz: number) => formatNumber(hz, hz < 9.95 ? 1 : 0, locale);
  const heard = [...shown.pairs.filter((pair) => pair.audible)].sort((a, b) => a.beats_hz - b.beats_hz);
  const [slowest, fastest] = [heard[0], heard[heard.length - 1]];
  const key = shown.silent.length === heard.length ? "all" : shown.silent.length > 0 ? "some" : "none";
  return t(`experiments.pianostretch.play.status.${key}`, {
    quiet: shown.silent.map(name).join(", "),
    slow: name(slowest.number),
    slowly: rate(slowest.beats_hz),
    fast: name(fastest.number),
    quickly: rate(fastest.beats_hz),
  });
}

/** The switch, silent until asked: both strings at once, as steady tones that beat as the drawing says. */
function StringSound({ shown }: { shown: OctaveFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const voices = useMemo<Voice[]>(() => {
    const string = (firstHz: number, b: number, count: number) =>
      Array.from({ length: count }, (_, i) => {
        const hz = partialHz(firstHz, b, i + 1);
        return { hz: Math.min(hz, AUDIBLE_HZ), level: hz <= AUDIBLE_HZ ? 1 / (i + 1) : 0 };
      });
    return [
      ...string(shown.lower_hz, shown.lower_b, HEARD.lower),
      ...string(shown.upper_hz, shown.upper_b, HEARD.upper),
    ];
  }, [shown]);
  const { available } = useSlidingTones(on, voices);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={available}
      hint={t("experiments.pianostretch.play.sound_hint")}
    />
  );
}

/** The strings, and the rule the octave is tuned by; none is marked while the slider sets it. */
function OctaveChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pianostretch.play.${key}`);
  return (
    <>
      <ToggleGroup<Strings>
        label={p("strings")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.strings}
        onChange={(strings) => onSetup({ ...setup, strings })}
        options={STRINGS.map((value) => ({ value, label: p(`strings_${value}`) }))}
      />
      <ToggleGroup<Rule | "">
        label={p("rule")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way === "hand" ? "" : setup.way}
        onChange={(rule) => {
          if (rule) onSetup({ ...setup, way: rule });
        }}
        options={RULES.map((value) => ({ value, label: p(`rule_${value}`) }))}
      />
    </>
  );
}

/** The lower key, the octave's width by hand, what the page says and the figures. */
function OctaveControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: OctaveFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(shown);
  const p = (key: string) => t(`experiments.pianostretch.play.${key}`);
  return (
    <>
      <SliderField
        label={p("key")}
        unit={noteName(setup.key)}
        value={setup.key}
        min={KEYS[0]}
        max={KEYS[1]}
        step={1}
        digits={0}
        marks={MARKS}
        hint={p("key_hint")}
        onChange={(v) => onSetup({ ...setup, key: Math.round(clamp(v, KEYS)) })}
      />
      <SliderField
        label={p("stretch")}
        unit="ct"
        value={octaveOf(setup).stretch_cents}
        min={STRETCH_CENTS[0]}
        max={STRETCH_CENTS[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("stretch_hint")}
        onChange={(v) => onSetup({ ...setup, way: "hand", cents: clamp(v, STRETCH_CENTS) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "upper", label: p("upper"), value: shown.upper_hz, digits: 1, unit: "Hz" },
          { key: "double", label: p("double"), value: 2 * shown.lower_hz, digits: 1, unit: "Hz" },
          { key: "partial", label: p("second_partial"), value: shown.pairs[0].lower_hz, digits: 1, unit: "Hz" },
          { key: "tuner", label: p("tuner_width"), value: shown.rules.tuner, digits: 1, unit: "ct" },
        ]}
      />
    </>
  );
}

function PianostretchPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(octaveOf(setup)), [setup]);
  const p = (key: string) => t(`experiments.pianostretch.play.${key}`);

  // A check case's "Set it up": its strings, its key and its rule, or its width.
  useCheckSetting("pianostretch", (setting) => {
    onSetup(setupWith(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => onSetup({ ...setup, way: setup.way === "tuner" ? "numbers" : "tuner" })}>
          {p(setup.way === "tuner" ? "untune" : "tune")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <OctaveChoices setup={setup} onSetup={onSetup} />
          <StringSound shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <OctaveView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <KeyboardChart strings={setup.strings} octaveKey={setup.key} />
            <figcaption className="text-center text-caption text-muted">{p("keyboard_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OctaveControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
