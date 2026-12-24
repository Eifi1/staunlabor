import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { SilenceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/silence";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SilenceComputed, SilenceModel, SilenceTrick } from "./silence-sections";
import { LevelChart, SceneView } from "./silence-views";
import {
  COUNTERS,
  KINDS,
  figures,
  type Counter,
  type Kind,
  type Phones,
  type SilenceFigures,
} from "./simulate/silence";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the pitch in Hz, the delay in µs, the strength in percent. */
const PITCH = { lowest: 50, highest: 5000 } as const;
const DELAY = { lowest: 0, highest: 1000 } as const;
const STRENGTH = { lowest: 10, highest: 150 } as const;
/** The two pitches of the page's comparison, and one whole swing late: half a millisecond at 2000 Hz. */
const LOW_HZ = 100;
const HIGH_HZ = 3000;
const WHOLE_SWING = { pitch_hz: 2000, delay_us: 500, strength: 1, counter: "inverted" } as const;
/** How fast the drawn waves pass, swings a second. */
const RATE = 0.6;
/** The preview: the noise alone, the counter sound growing up to full, then silence; seconds. */
const PREVIEW = { alone: 1, full: 3, loop: 7 } as const;
/** Under this a level counts as unchanged: it would be written as 0.0 dB. */
const EVEN_DB = 0.05;
/** The sound's volume for the noise alone, so that the strongest sum just reaches full. */
const VOLUME = 0.4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The headphones a check case asks for, over the reader's. */
function phonesFrom(current: Phones, setting: CheckSetting): Phones {
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    counter: (Object.keys(COUNTERS) as Counter[]).find((counter) => counter === setting.counter) ?? current.counter,
    pitch_hz: settingNumber(setting, "pitch_hz", current.pitch_hz),
    delay_us: settingNumber(setting, "delay_us", current.delay_us),
    strength: settingNumber(setting, "strength", current.strength),
  };
}

/**
 * Silence from two sounds (`experiments.silence`): a noise, the same noise upside down from
 * a loudspeaker, and what the two leave at the ear when the second comes late or too weak.
 * From the browser port (`simulate/silence.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults. Nothing sounds until the reader asks.
 */
export function SilencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.silence as SilenceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="silence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.silence.at.phones")}</p>
          <p>{t("experiments.silence.at.answer")}</p>
          <p>{t("experiments.silence.at.late")}</p>
        </>
      }
      whatHappens={<SilenceModel />}
      computed={<SilenceComputed />}
      sweetSpot={<SilenceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SilencePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drone alone, then its counter sound growing until nothing is left, for the overview. */
export function SilencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.silence as SilenceRequest | undefined;
  return start ? <SilencePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how loud it is at the ear, and how late the counter sound came. */
function statusOf(s: Say, phones: Phones, shown: SilenceFigures, locale: string): string {
  if (phones.counter === "off") return s("off");
  const db = shown.level_db;
  const late = s("late", { late: formatNumber(100 * shown.late_swings, 1, locale) });
  if (db === null) return `${s("silent")} ${late}`;
  if (Math.abs(db) < EVEN_DB) return `${s("even")} ${late}`;
  return `${s(db < 0 ? "quieter" : "louder", { db: formatNumber(Math.abs(db), 1, locale) })} ${late}`;
}

/** The noise, what the loudspeaker plays, and the counter sound a whole swing late. */
function SilenceChoices({ phones, onPhones }: { phones: Phones; onPhones: (next: Phones) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.silence.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("counter")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={phones.counter}
        onChange={(counter: Counter) => onPhones({ ...phones, counter })}
        options={(Object.keys(COUNTERS) as Counter[]).map((value) => ({ value, label: p(`counters.${value}`) }))}
      />
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("kind")}
          labelPlacement="above"
          size="sm"
          value={phones.kind}
          onChange={(kind: Kind) => onPhones({ ...phones, kind })}
          options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
        />
        <Button variant="secondary" size="sm" onClick={() => onPhones({ ...phones, ...WHOLE_SWING })}>
          {p("whole")}
        </Button>
      </div>
    </>
  );
}

/** The pitch, the delay and the strength. */
function SilenceSliders({ phones, onPhones }: { phones: Phones; onPhones: (next: Phones) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.silence.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={phones.pitch_hz}
        min={PITCH.lowest}
        max={PITCH.highest}
        step={1}
        digits={0}
        log
        marks={[LOW_HZ, 1000, HIGH_HZ]}
        hint={p("pitch_hint")}
        onChange={(v) => onPhones({ ...phones, pitch_hz: Math.round(clamp(v, PITCH.lowest, PITCH.highest)) })}
      />
      <SliderField
        label={p("delay")}
        unit="µs"
        value={phones.delay_us}
        min={DELAY.lowest}
        max={DELAY.highest}
        step={5}
        digits={0}
        marks={[20, 500]}
        hint={p("delay_hint")}
        onChange={(v) => onPhones({ ...phones, delay_us: clamp(v, DELAY.lowest, DELAY.highest) })}
      />
      <SliderField
        label={p("strength")}
        unit="%"
        value={100 * phones.strength}
        min={STRENGTH.lowest}
        max={STRENGTH.highest}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("strength_hint")}
        onChange={(v) =>
          onPhones({ ...phones, strength: Math.round(clamp(v, STRENGTH.lowest, STRENGTH.highest)) / 100 })
        }
      />
    </>
  );
}

/** What is left at the ear, the two limits of a steady tone and the patch in a room. */
function SilenceTiles({ phones, shown }: { phones: Phones; shown: SilenceFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.silence.play.${key}`);
  const steady = phones.kind === "tone" && phones.counter === "inverted";
  /** A limit in hertz, or why there is none. */
  const limit = (hz: number | null) => ({
    value: steady && hz !== null && hz > 0 ? hz : null,
    note: !steady ? p("steady_note") : hz === null ? p("every_note") : hz === 0 ? p("never_note") : undefined,
  });
  return (
    <Figures
      tiles={[
        {
          key: "level",
          label: p("level_tile"),
          value: shown.level_db,
          digits: 1,
          unit: "dB",
          note: shown.level_db === null ? p("silent_note") : undefined,
        },
        {
          key: "left",
          label: p("left_tile"),
          value: 100 * shown.residue,
          digits: 1,
          unit: "%",
          note: phones.kind === "knock" ? p("energy_note") : undefined,
        },
        { key: "way", label: p("way_tile"), value: 1000 * shown.way_m, digits: 1, unit: "mm" },
        { key: "quiet", label: p("quiet_tile"), digits: 0, unit: "Hz", ...limit(shown.quiet_hz) },
        { key: "gain", label: p("gain_tile"), digits: 0, unit: "Hz", ...limit(shown.gain_hz) },
        { key: "patch", label: p("patch_tile"), value: 100 * shown.patch_m, digits: 1, unit: "cm" },
      ]}
    />
  );
}

/** The preview's headphones `seconds` into its loop: the counter sound off, growing, full. */
function previewed(start: Phones, seconds: number): Phones {
  const at = seconds % PREVIEW.loop;
  return { ...start, strength: clamp((at - PREVIEW.alone) / (PREVIEW.full - PREVIEW.alone), 0, 1) };
}

function SilencePlay({ start, preview = false, paused = false }: { start: Phones } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setPhones] = useState<Phones>(start);
  const [seconds, setSeconds] = useState(0);
  const [soundOn, setSound] = useState(false);
  const phones = preview ? previewed(start, seconds) : chosen;
  const shown = figures(phones);

  useFrameLoop(running, (dt) => setSeconds((s) => s + dt));

  const audible = soundOn && !preview && phones.kind === "tone";
  const tones = useTones(audible, [phones.pitch_hz], [VOLUME * shown.residue]);

  // A check case's "Set it up": its noise, its counter sound, how late and how strong.
  useCheckSetting("silence", (setting) => {
    if (preview) return false;
    setPhones(phonesFrom(chosen, setting));
    return true;
  });

  const scene = <SceneView phones={phones} shown={shown} clock={RATE * seconds} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.silence.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={seconds > 0} />
          {[LOW_HZ, HIGH_HZ].map((hz) => (
            <Button key={hz} variant="secondary" size="sm" onClick={() => setPhones({ ...phones, pitch_hz: hz })}>
              {`${formatNumber(hz, 0, locale)} Hz`}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SilenceChoices phones={phones} onPhones={setPhones} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LevelChart phones={phones} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.silence.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SilenceSliders phones={phones} onPhones={setPhones} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), phones, shown, locale)}
          </p>
          <SilenceTiles phones={phones} shown={shown} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={tones.available} hint={p("sound_hint")} />
        </div>
      </div>
    </WidgetCard>
  );
}
