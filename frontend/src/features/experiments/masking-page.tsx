import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { MaskingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/masking";
import { ExhibitFrame } from "./exhibit-frame";
import { MaskingComputed, MaskingModel, MaskingTrick } from "./masking-sections";
import { BitsChart, SpectrumView } from "./masking-views";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CD_BITS, cdKbit, figures, KINDS, type Kind, type MaskingFigures, type Sound } from "./simulate/masking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Which tones are played: all, the ones the model hears, or the ones it leaves out. */
type Part = "all" | "heard" | "left";
const PARTS: readonly Part[] = ["all", "heard", "left"];

/** The sliders' ends: pitches in Hz, levels in dB, the chord's lowest note, its fall per octave. */
const PITCH = { lowest: 50, highest: 12_000 } as const;
const LEVEL = { lowest: 0, highest: 90 } as const;
const ROOT = { lowest: 50, highest: 800 } as const;
const FALL = { lowest: 3, highest: 24 } as const;
/** The low chord of the page's start, C2, and the same two octaves higher. */
const LOW_HZ = 65.4;
const HIGH_HZ = 261.6;
/** How many voices share the full level: a chord's many partials are weak, their sum is about this. */
const TOGETHER: Record<Kind, number> = { two: 2, chord: 4 };
/** The preview: the soft tone swings this many octaves up and down past the loud one, a round in so many seconds. */
const PREVIEW = { octaves: 1.5, loop: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The sound a check case asks for, over the reader's. */
function soundFrom(current: Sound, setting: CheckSetting): Sound {
  const n = (key: "a_hz" | "a_db" | "b_hz" | "b_db" | "root_hz" | "chord_db" | "fall_db") =>
    settingNumber(setting, key, current[key]);
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    a_hz: n("a_hz"),
    a_db: n("a_db"),
    b_hz: n("b_hz"),
    b_db: n("b_db"),
    root_hz: n("root_hz"),
    chord_db: n("chord_db"),
    fall_db: n("fall_db"),
  };
}

/**
 * What can be left out (`experiments.masking`): two tones or a chord, the curve below which
 * nothing is heard while they sound, and the bits that are enough for the rest. From the
 * browser port (`simulate/masking.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing sounds until the reader asks.
 */
export function MaskingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.masking as MaskingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="masking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.masking.at.tones")}</p>
          <p>{t("experiments.masking.at.chord")}</p>
        </>
      }
      whatHappens={<MaskingModel />}
      computed={<MaskingComputed />}
      sweetSpot={<MaskingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MaskingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The soft tone sliding past the loud one, under its curve and out again, for the overview. */
export function MaskingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.masking as MaskingRequest | undefined;
  return start ? <MaskingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told of the two tones: whether one hides the other, and by how much. */
function statusOfTwo(s: Say, shown: MaskingFigures, locale: string): string {
  const db = (v: number) => formatNumber(v, 1, locale);
  const lots = shown.tones.map((tone, i) => ({ ...tone, name: i === 0 ? "A" : "B" }));
  if (shown.heard === 0) return s("silent");
  const out = lots.find((tone) => tone.state !== "heard");
  if (!out) return s("both");
  if (out.state === "quiet") return s("quiet", { x: out.name });
  // Only the other of the two can hide it.
  return s("masked", { x: out.name, y: out.name === "A" ? "B" : "A", under: db(out.threshold_db - out.db) });
}

/** What the reader is told of the chord: how many of its partials can go, and the bits for the rest. */
function statusOfChord(s: Say, shown: MaskingFigures, locale: string): string {
  const whole = (v: number) => formatNumber(v, 0, locale);
  if (shown.heard === 0) return s("chord_silent");
  const counts = { n: whole(shown.left_out), all: whole(shown.tones.length) };
  const lost = shown.left_out === 0 ? s("chord_all", counts) : s("chord_lost", counts);
  return `${lost} ${s("chord_bits", { bits: whole(shown.most_bits) })}`;
}

/** Two tones or a chord, and which of its tones are played. */
function MaskingChoices({
  sound,
  onSound,
  part,
  onPart,
}: {
  sound: Sound;
  onSound: (next: Sound) => void;
  part: Part;
  onPart: (next: Part) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.masking.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={sound.kind}
        onChange={(kind: Kind) => onSound({ ...sound, kind })}
        options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
      />
      <ToggleGroup
        label={p("part")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={part}
        onChange={onPart}
        options={PARTS.map((value) => ({ value, label: p(`parts.${value}`) }))}
      />
    </>
  );
}

/** The pitch and level of the two tones. */
function TwoSliders({ sound, onSound }: { sound: Sound; onSound: (next: Sound) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.masking.play.${key}`);
  const pitch = (key: "a_hz" | "b_hz") => (
    <SliderField
      label={p(key)}
      unit="Hz"
      value={sound[key]}
      min={PITCH.lowest}
      max={PITCH.highest}
      step={1}
      digits={0}
      log
      marks={[1000]}
      hint={p("pitch_hint")}
      onChange={(v) => onSound({ ...sound, [key]: Math.round(clamp(v, PITCH.lowest, PITCH.highest)) })}
    />
  );
  const level = (key: "a_db" | "b_db") => (
    <SliderField
      label={p(key)}
      unit="dB"
      value={sound[key]}
      min={LEVEL.lowest}
      max={LEVEL.highest}
      step={1}
      digits={0}
      hint={p("level_hint")}
      onChange={(v) => onSound({ ...sound, [key]: clamp(v, LEVEL.lowest, LEVEL.highest) })}
    />
  );
  return (
    <>
      {pitch("a_hz")}
      {level("a_db")}
      {pitch("b_hz")}
      {level("b_db")}
    </>
  );
}

/** The chord's lowest note, how loud it is, and how fast its partials get weaker upwards. */
function ChordSliders({ sound, onSound }: { sound: Sound; onSound: (next: Sound) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.masking.play.${key}`);
  return (
    <>
      <SliderField
        label={p("root")}
        unit="Hz"
        value={sound.root_hz}
        min={ROOT.lowest}
        max={ROOT.highest}
        step={0.1}
        digits={1}
        log
        marks={[LOW_HZ, HIGH_HZ]}
        hint={p("root_hint")}
        onChange={(v) => onSound({ ...sound, root_hz: Math.round(10 * clamp(v, ROOT.lowest, ROOT.highest)) / 10 })}
      />
      <SliderField
        label={p("chord_db")}
        unit="dB"
        value={sound.chord_db}
        min={LEVEL.lowest}
        max={LEVEL.highest}
        step={1}
        digits={0}
        hint={p("chord_db_hint")}
        onChange={(v) => onSound({ ...sound, chord_db: clamp(v, LEVEL.lowest, LEVEL.highest) })}
      />
      <SliderField
        label={p("fall")}
        unit="dB"
        value={sound.fall_db}
        min={FALL.lowest}
        max={FALL.highest}
        step={1}
        digits={0}
        hint={p("fall_hint")}
        onChange={(v) => onSound({ ...sound, fall_db: clamp(v, FALL.lowest, FALL.highest) })}
      />
    </>
  );
}

/** The thresholds or the counts, then the bits and what they come to a second. */
function MaskingTiles({ kind, shown }: { kind: Kind; shown: MaskingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.masking.play.${key}`, o);
  const [a, b] = shown.tones;
  const own: Tile[] =
    kind === "two"
      ? [
          { key: "at_a", label: p("at_a"), value: a.threshold_db, digits: 1, unit: "dB" },
          { key: "at_b", label: p("at_b"), value: b.threshold_db, digits: 1, unit: "dB" },
        ]
      : [
          { key: "heard", label: p("heard_tile"), value: shown.heard, digits: 0 },
          { key: "left", label: p("left_tile"), value: shown.left_out, digits: 0 },
        ];
  return (
    <Figures
      tiles={[
        ...own,
        {
          key: "bits",
          label: p("bits_tile"),
          value: shown.most_bits,
          digits: 0,
          note: p("bits_note", { cd: formatNumber(CD_BITS, 0, locale) }),
        },
        {
          key: "rate",
          label: p("rate_tile"),
          value: shown.rate_kbit,
          digits: 1,
          unit: "kbit/s",
          note: p("rate_note", { cd: formatNumber(cdKbit(1), 1, locale) }),
        },
        {
          key: "filled",
          label: p("filled_tile"),
          value: shown.filled_kbit,
          digits: 0,
          unit: "kbit/s",
          note: p("filled_note"),
        },
      ]}
    />
  );
}

/** Each tone's loudness in the loudspeaker against the loudest of the sound, naught for those not played. */
function levelsOf(shown: MaskingFigures, part: Part): number[] {
  const loudest = Math.max(...shown.tones.map((tone) => tone.db));
  return shown.tones.map((tone) => {
    const played = part === "all" || (part === "heard") === (tone.state === "heard");
    return played ? 10 ** ((tone.db - loudest) / 20) : 0;
  });
}

/** The preview's sound `seconds` into its loop: the soft tone up past the loud one, down, and back. */
function previewed(start: Sound, seconds: number): Sound {
  const octaves = PREVIEW.octaves * Math.sin((2 * Math.PI * seconds) / PREVIEW.loop);
  return { ...start, b_hz: start.b_hz * 2 ** octaves };
}

function MaskingPlay({ start, preview = false, paused = false }: { start: Sound } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  const [chosen, setSound] = useState<Sound>(start);
  const [seconds, setSeconds] = useState(0);
  const [part, setPart] = useState<Part>("all");
  const [soundOn, setSoundOn] = useState(false);
  const sound = preview ? previewed(start, seconds) : chosen;
  const shown = figures(sound);

  useFrameLoop(preview && running, (dt) => setSeconds((s) => s + dt));

  const tones = useTones(
    soundOn && !preview,
    shown.tones.map((tone) => tone.hz),
    levelsOf(shown, part),
    TOGETHER[sound.kind],
  );

  // A check case's "Set it up": its two tones.
  useCheckSetting("masking", (setting) => {
    if (preview) return false;
    setSound(soundFrom(chosen, setting));
    return true;
  });

  const scene = <SpectrumView kind={sound.kind} shown={shown} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.masking.play.${key}`, o);
  const status = sound.kind === "two" ? statusOfTwo : statusOfChord;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        sound.kind === "two" ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSound({ ...sound, a_hz: sound.b_hz, b_hz: sound.a_hz })}
          >
            {p("swap")}
          </Button>
        ) : (
          <>
            <Button variant="secondary" size="sm" onClick={() => setSound({ ...sound, root_hz: LOW_HZ })}>
              {p("low")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSound({ ...sound, root_hz: HIGH_HZ })}>
              {p("high")}
            </Button>
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MaskingChoices sound={sound} onSound={setSound} part={part} onPart={setPart} />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={tones.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <BitsChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.masking.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {sound.kind === "two" ? (
            <TwoSliders sound={sound} onSound={setSound} />
          ) : (
            <ChordSliders sound={sound} onSound={setSound} />
          )}
          <p className="text-sm font-medium text-primary" role="status">
            {status((key, o) => p(`status.${key}`, o), shown, locale)}
          </p>
          <MaskingTiles kind={sound.kind} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
