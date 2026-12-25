import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vowels";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  KINDS,
  VOWELS,
  figures,
  formantsHz,
  harmonics,
  makeTube,
  preset,
  speedOfSoundMS,
  type Kind,
  type Tube,
  type VowelFigures,
  type Vowel,
} from "./simulate/vowels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VowelsComputed, VowelsModel, VowelsTrick } from "./vowels-sections";
import { useBuzz } from "./vowels-sound";
import { ChartView, SpectrumView, TubeView } from "./vowels-views";

/** The page's start, as the defaults carry it. */
interface VowelsStart {
  kind: Kind;
  vowel: Vowel;
  temperature_c: number;
  pitch_hz: number;
  end: "corrected" | "ideal";
}

/** The vowels' tubes: Arai's plates or Story's MRI tract. */
type VowelSet = Exclude<Kind, "straight">;

/** Everything the reader sets: the tube and what it was made as (none once
 *  dragged), the set the vowels' buttons take, the air, the buzz, the open end. */
interface Setup {
  tube: Tube;
  which: { kind: Kind; vowel: Vowel } | null;
  set: VowelSet;
  temperature_c: number;
  pitch_hz: number;
  corrected: boolean;
}

/** The sliders' ends: the tube's length in cm, the air in °C, the buzz in Hz. */
const LENGTH = { lowest: 10, highest: 20 } as const;
const AIR = { lowest: 0, highest: 40 } as const;
const PITCH = { lowest: 60, highest: 300 } as const;
/** The preview's tubes, one after the other, this long each, s. */
const PREVIEW_EACH_S = 1.2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function made(kind: Kind, vowel: Vowel, setup: Omit<Setup, "tube" | "which">): Setup {
  return { ...setup, tube: preset(kind, vowel), which: { kind, vowel } };
}

function startOf(start: VowelsStart): Setup {
  const set: VowelSet = start.kind === "mri" ? "mri" : "plates";
  const air = { set, temperature_c: start.temperature_c, pitch_hz: start.pitch_hz };
  return made(start.kind, start.vowel, { ...air, corrected: start.end !== "ideal" });
}

/** The setup a check case asks for: its tube, its air and its open end. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const kind = KINDS.find((k) => k === setting.kind) ?? "straight";
  const vowel = VOWELS.find((v) => v === setting.vowel) ?? "a";
  return made(kind, vowel, {
    set: kind === "straight" ? current.set : kind,
    temperature_c: settingNumber(setting, "temperature_c", current.temperature_c),
    pitch_hz: current.pitch_hz,
    corrected: setting.end !== "ideal",
  });
}

/**
 * The talking tubes (`experiments.vowels`): one buzz through a tube the
 * reader picks or shapes, its formants, its spectrum and its place on the
 * vowel chart, from the browser port (`simulate/vowels.ts`, held to the
 * engine by `simulate.test.ts`); its sound, muted until switched on. No
 * route: the start comes with the defaults.
 */
export function VowelsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vowels as VowelsStart | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="vowels"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vowels.at.reed")}</p>
          <p>{t("experiments.vowels.at.tubes")}</p>
          <p>{t("experiments.vowels.at.question")}</p>
        </>
      }
      whatHappens={<VowelsModel />}
      computed={<VowelsComputed />}
      sweetSpot={<VowelsTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VowelsPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Arai's five tubes one after the other, for the overview. */
export function VowelsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vowels as VowelsStart | undefined;
  return start ? <VowelsPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The tube, the set the vowels come from, and the open end, above the views. */
function VowelsChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vowels.play.${key}`);
  const { which, set } = setup;
  const pick = (v: string) => {
    if (v === "straight") onSetup(made("straight", which?.vowel ?? "a", setup));
    else onSetup(made(set, v as Vowel, setup));
  };
  const own = which === null;
  return (
    <>
      <ToggleGroup
        label={own ? p("tube_own") : p("tube")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={own ? "" : which.kind === "straight" ? "straight" : which.vowel}
        onChange={pick}
        options={[{ value: "straight", label: p("straight") }, ...VOWELS.map((v) => ({ value: v, label: v }))]}
      />
      <ToggleGroup
        label={p("set")}
        labelPlacement="above"
        size="sm"
        value={set}
        onChange={(s: VowelSet) => {
          const vowel = which && which.kind !== "straight" ? which.vowel : null;
          onSetup(vowel ? made(s, vowel, { ...setup, set: s }) : { ...setup, set: s });
        }}
        options={[
          { value: "plates", label: p("sets.plates") },
          { value: "mri", label: p("sets.mri") },
        ]}
      />
      <ToggleGroup
        label={p("end")}
        labelPlacement="above"
        size="sm"
        value={setup.corrected ? "corrected" : "ideal"}
        onChange={(v: "corrected" | "ideal") => onSetup({ ...setup, corrected: v === "corrected" })}
        options={[
          { value: "corrected", label: p("ends.corrected") },
          { value: "ideal", label: p("ends.ideal") },
        ]}
      />
    </>
  );
}

/** What the reader is told: which tube, how long, and its lowest three formants. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  f: VowelFigures,
  locale: string,
) {
  const n = (v: number | undefined) => (v === undefined ? "–" : formatNumber(v, 0, locale));
  const { which } = setup;
  const name = !which
    ? t("experiments.vowels.play.names.own")
    : which.kind === "straight"
      ? t("experiments.vowels.play.names.straight")
      : t(`experiments.vowels.play.names.${which.kind}`, { vowel: which.vowel });
  const [f1, f2, f3] = f.formants_hz;
  return t("experiments.vowels.play.status", {
    name,
    length: formatNumber(f.length_m * 100, 1, locale),
    f1: n(f1),
    f2: n(f2),
    f3: n(f3),
  });
}

/** The tube's length, the air, the buzz, what the page says, the figures and the sound. */
function VowelsControls({
  setup,
  onSetup,
  shown,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: VowelFigures;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.vowels.play.${key}`);
  const [f1, f2, f3] = shown.formants_hz;
  const formant = (key: string, value: number | undefined) =>
    value === undefined ? [] : [{ key, label: p(key), value, digits: 0, unit: "Hz" }];
  return (
    <>
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.tube.length_m * 100}
        min={LENGTH.lowest}
        max={LENGTH.highest}
        step={0.1}
        digits={1}
        marks={[16, 17.5]}
        hint={p("length_hint")}
        onChange={(v) =>
          onSetup({ ...setup, tube: makeTube(setup.tube.areas_cm2, clamp(v, LENGTH.lowest, LENGTH.highest) / 100) })
        }
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.temperature_c}
        min={AIR.lowest}
        max={AIR.highest}
        step={0.5}
        digits={1}
        marks={[20, 37]}
        hint={p("air_hint")}
        onChange={(v) => onSetup({ ...setup, temperature_c: clamp(v, AIR.lowest, AIR.highest) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={setup.pitch_hz}
        min={PITCH.lowest}
        max={PITCH.highest}
        step={1}
        digits={0}
        log
        marks={[120]}
        hint={p("pitch_hint")}
        onChange={(v) => onSetup({ ...setup, pitch_hz: Math.round(clamp(v, PITCH.lowest, PITCH.highest)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          ...formant("f1", f1),
          ...formant("f2", f2),
          ...formant("f3", f3),
          { key: "quarter", label: p("quarter"), value: shown.quarter_hz, digits: 0, unit: "Hz" },
          { key: "end_mm", label: p("end_mm"), value: shown.end_m * 1000, digits: 1, unit: "mm" },
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        ]}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}

/** The five vowels' tubes of `set` in this air, as (F1, F2), for the chart's faint dots. */
function setPoints(set: VowelSet, celsius: number, corrected: boolean): [number, number][] {
  const c = speedOfSoundMS(celsius);
  return VOWELS.map((v) => {
    const [f1, f2] = formantsHz(preset(set, v), c, corrected);
    return [f1, f2];
  });
}

function VowelsPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const [soundOn, setSound] = useState(false);
  const previewVowel = VOWELS[Math.floor(clock / PREVIEW_EACH_S) % VOWELS.length];
  const shownTube = useMemo(
    () => (preview ? preset("plates", previewVowel) : setup.tube),
    [preview, previewVowel, setup.tube],
  );
  const shown = useMemo(
    () => figures(shownTube, setup.temperature_c, setup.corrected),
    [shownTube, setup.temperature_c, setup.corrected],
  );
  const amplitudes = useMemo(() => harmonics(setup.pitch_hz, shown.formants_hz), [setup.pitch_hz, shown]);
  const buzz = useBuzz(soundOn && !preview, setup.pitch_hz, amplitudes);
  const others = useMemo(
    () => setPoints(setup.set, setup.temperature_c, setup.corrected),
    [setup.set, setup.temperature_c, setup.corrected],
  );

  // A check case's "Set it up": the case's tube, its air and its open end.
  useCheckSetting("vowels", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const view = <TubeView tube={shownTube} endM={shown.end_m} />;
  if (preview || !onSetup) return view;

  const p = (key: string) => t(`experiments.vowels.play.${key}`);
  const reshape = (index: number, area: number) => {
    const areas = setup.tube.areas_cm2.map((a, i) => (i === index ? area : a));
    onSetup({ ...setup, tube: makeTube(areas, setup.tube.length_m), which: null });
  };
  const [f1, f2] = shown.formants_hz;
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <VowelsChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            <TubeView tube={setup.tube} endM={shown.end_m} onShape={reshape} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {/* Laid flat on a phone (`flat`, `app.css`): the spectrum docks beside the
              stuck tube on its own, and the chart stays in the column under it. */}
          <div className="flat grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1">
              <SpectrumView pitchHz={setup.pitch_hz} formants={shown.formants_hz} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.vowels.spectrum.caption")}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <ChartView point={f2 === undefined ? null : [f1, f2]} others={others} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.vowels.chart.caption")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <VowelsControls
            setup={setup}
            onSetup={onSetup}
            shown={shown}
            sound={{ on: soundOn, set: setSound, available: buzz.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
