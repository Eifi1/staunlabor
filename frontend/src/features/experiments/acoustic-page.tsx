import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AcousticRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AcousticComputed, AcousticModel, AcousticTrick } from "./acoustic-sections";
import { SceneView } from "./acoustic-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/acoustic";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BEADS, figures, type AcousticFigures, type Levitator, type Material } from "./simulate/acoustic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the level in dB, the tone in kHz, the bead across in mm, the air in °C. */
const LEVEL_DB = { lowest: 120, highest: 175 } as const;
const TONE_KHZ = { lowest: 20, highest: 100 } as const;
const SIZE_MM = { lowest: 0.2, highest: 5 } as const;
const AIR_C = { lowest: 0, highest: 40 } as const;
/** How many times a second the wave's swing is drawn, slowed down from its 40,000. */
const SHOWN_HZ = 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isBead = (v: unknown): v is Material => typeof v === "string" && (BEADS as string[]).includes(v);

/** The levitator a check case asks for, over the reader's. */
function setupFrom(current: Levitator, setting: CheckSetting): Levitator {
  const n = (key: keyof Levitator) => settingNumber(setting, key, current[key] as number);
  return {
    frequency_hz: n("frequency_hz"),
    level_db: n("level_db"),
    diameter_m: n("diameter_m"),
    material: isBead(setting.material) ? setting.material : current.material,
    temp_c: n("temp_c"),
  };
}

/** The least level on the slider's tenths that still carries the bead; null where none does. */
function enoughDb(shown: AcousticFigures): number | null {
  const least = Math.ceil(shown.threshold_db * 10) / 10;
  return shown.fits && least <= LEVEL_DB.highest ? Math.max(least, LEVEL_DB.lowest) : null;
}

/**
 * Floating in sound (`experiments.acoustic`): beads held in a standing wave
 * between two arrays of ultrasonic loudspeakers, from the browser port
 * (`simulate/acoustic.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. No sound: 40 kHz is too high to
 * hear, and the page plays none.
 */
export function AcousticPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.acoustic as AcousticRequest | undefined) ?? null;
  const [chosen, setLevitator] = useState<Levitator | null>(null);
  const lev = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="acoustic"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.acoustic.at.arrays")}</p>
          <p>{t("experiments.acoustic.at.beads")}</p>
          <p>{t("experiments.acoustic.at.quieter")}</p>
        </>
      }
      whatHappens={<AcousticModel />}
      computed={<AcousticComputed />}
      sweetSpot={<AcousticTrick lev={start} />}
    >
      {defaults.isPending || !lev ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AcousticPlay lev={lev} onLevitator={setLevitator} />
      )}
    </ExhibitFrame>
  );
}

/** The page's beads in their swinging wave, for the overview. */
export function AcousticPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.acoustic as AcousticRequest | undefined;
  return start ? <AcousticPlay lev={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how many beads float and where, or why they fall. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  lev: Levitator,
  shown: AcousticFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.acoustic.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const rough = shown.gorkov ? "" : ` ${s("rough")}`;
  if (!shown.fits) {
    return s("too_big", { d: n(1000 * lev.diameter_m, 1), half: n(1000 * shown.spacing_m, 2) });
  }
  if (!shown.floats) {
    return `${s("falls", { share: n(100 * shown.carry, 0), db: n(shown.threshold_db, 1) })}${rough}`;
  }
  const floats = s("floats", {
    n: String(shown.beads_m.length),
    sag: n(1e6 * (shown.sag_m ?? 0), 0),
    spacing: n(1000 * shown.spacing_m, 2),
    carry: n(shown.carry, 1),
  });
  return `${floats}${rough}`;
}

/** The bead's stuff, above the views. */
function AcousticChoices({ lev, onLevitator }: { lev: Levitator; onLevitator: (next: Levitator) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.acoustic.play.${key}`);
  return (
    <Select
      label={p("material")}
      value={lev.material}
      onChange={(e) => isBead(e.target.value) && onLevitator({ ...lev, material: e.target.value })}
    >
      {BEADS.map((b) => (
        <option key={b} value={b}>
          {p(`materials.${b}`)}
        </option>
      ))}
    </Select>
  );
}

/** The level, the tone, the bead and the air, the status and the figures, beside the views. */
function AcousticControls({
  lev,
  onLevitator,
  shown,
}: {
  lev: Levitator;
  onLevitator: (next: Levitator) => void;
  shown: AcousticFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.acoustic.play.${key}`, o);
  const set = (next: Partial<Levitator>) => onLevitator({ ...lev, ...next });
  const falls = shown.floats ? undefined : p("falls_note");
  return (
    <>
      <SliderField
        label={p("level")}
        unit="dB"
        value={lev.level_db}
        min={LEVEL_DB.lowest}
        max={LEVEL_DB.highest}
        step={0.1}
        digits={1}
        marks={[150]}
        hint={p("level_hint")}
        onChange={(v) => set({ level_db: clamp(v, LEVEL_DB.lowest, LEVEL_DB.highest) })}
      />
      <SliderField
        label={p("frequency")}
        unit="kHz"
        value={lev.frequency_hz / 1000}
        min={TONE_KHZ.lowest}
        max={TONE_KHZ.highest}
        step={0.5}
        digits={1}
        marks={[40]}
        hint={p("frequency_hint")}
        onChange={(v) => set({ frequency_hz: 1000 * clamp(v, TONE_KHZ.lowest, TONE_KHZ.highest) })}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={lev.diameter_m * 1000}
        min={SIZE_MM.lowest}
        max={SIZE_MM.highest}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("diameter_hint")}
        onChange={(v) => set({ diameter_m: clamp(v, SIZE_MM.lowest, SIZE_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={lev.temp_c}
        min={AIR_C.lowest}
        max={AIR_C.highest}
        step={1}
        digits={0}
        marks={[20, 25]}
        hint={p("temp_hint")}
        onChange={(v) => set({ temp_c: clamp(v, AIR_C.lowest, AIR_C.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, lev, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "amplitude", label: p("amplitude"), value: shown.amplitude_pa, digits: 0, unit: "Pa" },
          {
            key: "threshold",
            label: p("threshold"),
            value: shown.threshold_db,
            digits: 1,
            unit: "dB",
            note: p("threshold_note", { pa: formatNumber(shown.threshold_pa, 0, locale) }),
          },
          { key: "carry", label: p("carry"), value: shown.carry, digits: 2, unit: "×" },
          { key: "wavelength", label: p("wavelength"), value: 1000 * shown.wavelength_m, digits: 2, unit: "mm" },
          {
            key: "sag",
            label: p("sag"),
            value: shown.sag_m === null ? null : 1e6 * shown.sag_m,
            digits: 0,
            unit: "µm",
            note: falls,
          },
          { key: "trap", label: p("trap"), value: shown.trap_hz, digits: 0, unit: "Hz", note: falls },
          { key: "weight", label: p("weight"), value: 1e6 * shown.weight_n, digits: 3, unit: "µN" },
          {
            key: "share",
            label: p("share"),
            value: shown.size_share,
            digits: 3,
            note: p("share_note"),
            tone: shown.gorkov ? undefined : "warning",
          },
        ]}
      />
    </>
  );
}

function AcousticPlay({
  lev,
  onLevitator,
  preview = false,
  paused = false,
}: { lev: Levitator; onLevitator?: (next: Levitator) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [phase, setPhase] = useState(0);
  const shown = figures(lev);

  useFrameLoop(running, (dt) => setPhase((at) => (at + 2 * Math.PI * SHOWN_HZ * dt) % (2 * Math.PI)));

  // A check case's "Set it up": its levitator and bead.
  useCheckSetting("acoustic", (setting) => {
    if (preview || !onLevitator) return false;
    onLevitator(setupFrom(lev, setting));
    return true;
  });

  const scene = <SceneView lev={lev} shown={shown} phase={phase} />;
  if (preview || !onLevitator) return scene;

  const p = (key: string) => t(`experiments.acoustic.play.${key}`);
  const enough = enoughDb(shown);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={phase > 0} />
          <Button
            variant="secondary"
            size="sm"
            disabled={enough === null}
            onClick={() => enough !== null && onLevitator({ ...lev, level_db: enough })}
          >
            {p("enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <AcousticChoices lev={lev} onLevitator={onLevitator} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AcousticControls lev={lev} onLevitator={onLevitator} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
