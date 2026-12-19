/**
 * The bottle organ's controls: `BottlesChoices` above the views (the bottle and
 * the tune) and `BottlesControls` beside or under them (the water in the
 * chosen bottle, the bottle's sizes, the air, the status, the figures, the
 * sound).
 *
 * Apart from `bottles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11), as the xylophone's controls are: the page holds the state and
 * the play, this file what the reader sets.
 */

import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { signedCents, useNoteNames } from "./bottles-views";
import { SoundSwitch } from "./play-controls";
import {
  BOTTLES,
  bottle,
  note,
  type Bottle,
  type BottleFigures,
  type BottleName,
  type MelodyName,
} from "./simulate/bottles";

/** Everything the reader sets: the bottle, its name if it is one of the page's, the
 *  water in each of the eight, the bottle chosen (0 to 7), the tune. */
export interface Setup {
  bottle: Bottle;
  name: BottleName | null;
  shares: number[];
  slot: number;
  melody: MelodyName;
}

/** The sliders' ends: the water in %, the air in °C, the body in L, the neck in cm. */
const WATER_PCT = { lowest: 0, highest: 100 } as const;
const AIR_C = { lowest: -10, highest: 40 } as const;
const VOLUME_L = { lowest: 0.1, highest: 3 } as const;
const NECK_L_CM = { lowest: 0, highest: 15 } as const;
const NECK_D_CM = { lowest: 0.5, highest: 4 } as const;
const MELODY_NAMES: readonly MelodyName[] = ["scale", "twinkle", "joy"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Which of the page's bottles `b` is, whatever its air. */
export function nameOf(b: Bottle): BottleName | null {
  const found = BOTTLES.find(
    ([, body, volume, neck, length]) =>
      body === b.body_d_m && volume === b.volume_m3 && neck === b.neck_d_m && length === b.neck_l_m,
  );
  return found ? found[0] : null;
}

/** The bottle and the tune, above the views. */
export function BottlesChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bottles.play.${key}`);
  // A press on the chosen bottle again would empty the group: it keeps the bottle.
  const pick = (name: BottleName | null) => {
    if (!name) return;
    onSetup({ ...setup, name, bottle: bottle(name, setup.bottle.air_c) });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        allowEmpty
        label={p("bottle")}
        labelPlacement="above"
        size="sm"
        value={setup.name}
        onChange={pick}
        options={BOTTLES.map(([name]) => ({ value: name, label: p(`bottles.${name}`) }))}
      />
      <ToggleGroup
        label={p("melody")}
        labelPlacement="above"
        size="sm"
        value={setup.melody}
        onChange={(melody: MelodyName) => onSetup({ ...setup, melody })}
        options={MELODY_NAMES.map((name) => ({ value: name, label: p(`melodies.${name}`) }))}
      />
    </div>
  );
}

/** What the reader is told: the chosen bottle, how full, its tone and note, and how far above the empty one. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: BottleFigures,
  locale: string,
  named: (hz: number) => string,
) {
  return t("experiments.bottles.play.status", {
    n: String(setup.slot + 1),
    share: formatNumber(100 * shown.share, 1, locale),
    hz: formatNumber(shown.tone_hz, 1, locale),
    note: named(shown.tone_hz),
    cents: signedCents(note(shown.tone_hz).cents, locale),
    over: formatNumber(Math.round(shown.cents_over_empty), 0, locale),
  });
}

/** The water in the chosen bottle, the bottle's sizes and the air, the status, the figures and the sound. */
export function BottlesControls({
  setup,
  onSetup,
  shown,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: BottleFigures;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteNames();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bottles.play.${key}`, o);
  const b = setup.bottle;
  const withBottle = (next: Partial<Bottle>) => {
    const changed = { ...b, ...next };
    onSetup({ ...setup, bottle: changed, name: nameOf(changed) });
  };
  const water = (v: number) =>
    onSetup({
      ...setup,
      shares: setup.shares.map((s, k) => (k === setup.slot ? clamp(v, WATER_PCT.lowest, WATER_PCT.highest) / 100 : s)),
    });
  return (
    <>
      <SliderField
        label={p("water", { n: String(setup.slot + 1) })}
        unit="%"
        value={100 * shown.share}
        min={WATER_PCT.lowest}
        max={WATER_PCT.highest}
        step={0.1}
        digits={1}
        marks={[75]}
        hint={p("water_hint")}
        onChange={water}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale, named)}
      </p>
      <Figures
        tiles={[
          { key: "tone", label: p("tone_tile"), value: shown.tone_hz, digits: 1, unit: "Hz" },
          { key: "formula", label: p("formula_tile"), value: shown.formula_hz, digits: 1, unit: "Hz" },
          {
            key: "excess",
            label: p("excess_tile"),
            value: shown.excess === null ? null : 100 * shown.excess,
            digits: 1,
            unit: "%",
          },
          { key: "water", label: p("water_tile"), value: shown.water_m3 * 1e6, digits: 0, unit: "mL" },
          {
            key: "octave",
            label: p("octave_tile"),
            value: shown.octave_share === null ? null : 100 * shown.octave_share,
            digits: 1,
            unit: "%",
          },
          {
            key: "formula_octave",
            label: p("formula_octave_tile"),
            value: 100 * shown.formula_octave_share,
            digits: 1,
            unit: "%",
          },
          { key: "fails", label: p("fails_tile"), value: 100 * shown.fails_share, digits: 1, unit: "%" },
          { key: "neck", label: p("neck_tile"), value: shown.neck_hz, digits: 0, unit: "Hz" },
          { key: "effective", label: p("effective_tile"), value: shown.effective_m * 100, digits: 2, unit: "cm" },
          { key: "sound", label: p("sound_tile"), value: shown.sound_m_s, digits: 1, unit: "m/s" },
        ]}
      />
      <SliderField
        label={p("volume")}
        unit="L"
        value={b.volume_m3 * 1000}
        min={VOLUME_L.lowest}
        max={VOLUME_L.highest}
        step={0.005}
        digits={3}
        log
        marks={[0.435, 0.75, 2]}
        hint={p("volume_hint")}
        onChange={(v) => withBottle({ volume_m3: clamp(v, VOLUME_L.lowest, VOLUME_L.highest) / 1000 })}
      />
      <SliderField
        label={p("neck_l")}
        unit="cm"
        value={b.neck_l_m * 100}
        min={NECK_L_CM.lowest}
        max={NECK_L_CM.highest}
        step={0.1}
        digits={1}
        marks={[3.05, 7, 9]}
        hint={p("neck_l_hint")}
        onChange={(v) => withBottle({ neck_l_m: clamp(v, NECK_L_CM.lowest, NECK_L_CM.highest) / 100 })}
      />
      <SliderField
        label={p("neck_d")}
        unit="cm"
        value={b.neck_d_m * 100}
        min={NECK_D_CM.lowest}
        max={Math.min(NECK_D_CM.highest, b.body_d_m * 100 - 0.1)}
        step={0.05}
        digits={2}
        marks={[1.85, 2.22, 2.9]}
        hint={p("neck_d_hint")}
        onChange={(v) => withBottle({ neck_d_m: clamp(v, NECK_D_CM.lowest, NECK_D_CM.highest) / 100 })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={b.air_c}
        min={AIR_C.lowest}
        max={AIR_C.highest}
        step={0.1}
        digits={1}
        marks={[20]}
        hint={p("air_hint")}
        onChange={(v) => withBottle({ air_c: clamp(v, AIR_C.lowest, AIR_C.highest) })}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}
