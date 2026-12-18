/**
 * The column beside the sounding bars' views: `XylophoneControls`, the bar's
 * and the run's sliders, the tunings and the tunes, the status, the figures
 * and the sound.
 *
 * Apart from `xylophone-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state, the clock and the views.
 */

import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { SoundSwitch } from "./play-controls";
import {
  DEEPEST,
  MELODIES,
  NARROWEST,
  SLENDER,
  octaveLengthM,
  tuned,
  type Bar,
  type Melody,
  type Tuning,
  type XylophoneFigures,
} from "./simulate/xylophone";
import { LONGEST_M } from "./xylophone-views";

/** Everything the reader sets: the bar, where it is struck, the run's slope and its eight steps of the scale. */
export interface Setup {
  bar: Bar;
  at: number;
  angle_deg: number;
  notes: number[];
}

/** The sliders' ends: the bar's length and thickness in cm, the slope in degrees. */
const LENGTH = { lowest: 15, highest: LONGEST_M * 100 } as const;
const THICK = { lowest: 1, highest: 4 } as const;
const SLOPE = { lowest: 1, highest: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The thickest a bar may be for its length: the run's shortest bar, an
 *  octave up at `L/√2`, stays a beam, five times as long as it is thick. */
const thickestM = (lengthM: number) => Math.min(THICK.highest / 100, lengthM / Math.SQRT2 / SLENDER);

/** The bar an octave up, or none where it would leave the slider's range or be too thick to stay a beam. */
function octaveOf(bar: Bar): Bar | null {
  const length = octaveLengthM(bar);
  return length * 100 >= LENGTH.lowest && bar.thickness_m <= thickestM(length) ? { ...bar, length_m: length } : null;
}

function BarSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.xylophone.play.${key}`);
  const { bar } = setup;
  const set = (over: Partial<Bar>) => onSetup({ ...setup, bar: { ...bar, ...over } });
  return (
    <>
      <SliderField
        label={p("length")}
        unit="cm"
        value={bar.length_m * 100}
        min={LENGTH.lowest}
        max={LENGTH.highest}
        step={0.1}
        digits={1}
        marks={[40, 40 / Math.SQRT2]}
        hint={p("length_hint")}
        onChange={(v) => {
          const length = clamp(v, LENGTH.lowest, LENGTH.highest) / 100;
          set({ length_m: length, thickness_m: Math.min(bar.thickness_m, thickestM(length)) });
        }}
      />
      <SliderField
        label={p("thickness")}
        unit="cm"
        value={bar.thickness_m * 100}
        min={THICK.lowest}
        max={THICK.highest}
        step={0.05}
        digits={2}
        hint={p("thickness_hint")}
        onChange={(v) =>
          set({ thickness_m: Math.min(clamp(v, THICK.lowest, THICK.highest) / 100, thickestM(bar.length_m)) })
        }
      />
      <SliderField
        label={p("depth")}
        unit="%"
        value={bar.depth * 100}
        min={0}
        max={DEEPEST * 100}
        step={0.5}
        digits={1}
        hint={p("depth_hint")}
        onChange={(v) => set({ depth: clamp(v, 0, DEEPEST * 100) / 100 })}
      />
      <SliderField
        label={p("width")}
        unit="%"
        value={bar.width * 100}
        min={NARROWEST * 100}
        max={100}
        step={0.5}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => set({ width: clamp(v, NARROWEST * 100, 100) / 100 })}
      />
    </>
  );
}

/** The bar's buttons: carved as a xylophone's or a marimba's, not cut, an octave up. */
function BarButtons({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.xylophone.play.${key}`);
  const carve = (kind: Tuning) => {
    const [depth, width] = tuned(kind);
    onSetup({ ...setup, bar: { ...setup.bar, depth, width } });
  };
  const octave = octaveOf(setup.bar);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => carve("xylophone")}>
        {p("tune_xylophone")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => carve("marimba")}>
        {p("tune_marimba")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, bar: { ...setup.bar, depth: 0 } })}>
        {p("uncut")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={octave === null}
        onClick={() => octave && onSetup({ ...setup, bar: octave })}
      >
        {p("octave")}
      </Button>
    </div>
  );
}

/** The run's tunes and slope, and where the bar is struck. */
function RunControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.xylophone.play.${key}`);
  const tune = (name: Melody) => onSetup({ ...setup, notes: [...MELODIES[name]] });
  return (
    <>
      <SliderField
        label={p("at")}
        unit="%"
        value={setup.at * 100}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        marks={[22.4, 50]}
        hint={p("at_hint")}
        onChange={(v) => onSetup({ ...setup, at: clamp(v, 0, 100) / 100 })}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => tune("scale")}>
          {p("tunes.scale")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => tune("jacques")}>
          {p("tunes.jacques")}
        </Button>
      </div>
      <SliderField
        label={p("slope")}
        unit="°"
        value={setup.angle_deg}
        min={SLOPE.lowest}
        max={SLOPE.highest}
        step={0.1}
        digits={1}
        hint={p("slope_hint")}
        onChange={(v) => onSetup({ ...setup, angle_deg: clamp(v, SLOPE.lowest, SLOPE.highest) })}
      />
    </>
  );
}

/** The bar, the run, what is heard, the figures and the sound, in the column beside the views. */
export function XylophoneControls({
  setup,
  onSetup,
  shown,
  status,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: XylophoneFigures;
  status: string;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.xylophone.play.${key}`);
  const times = (r: number) => t("experiments.xylophone.play.times", { ratio: formatNumber(r, 2, locale) });
  const last = shown.arrivals_s.length - 1;
  return (
    <>
      <BarSliders setup={setup} onSetup={onSetup} />
      <BarButtons setup={setup} onSetup={onSetup} />
      <RunControls setup={setup} onSetup={onSetup} />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "fundamental", label: p("fundamental"), value: shown.frequencies_hz[0], digits: 1, unit: "Hz" },
          {
            key: "second",
            label: p("second"),
            value: shown.frequencies_hz[1],
            digits: 0,
            unit: "Hz",
            note: times(shown.ratios[1]),
          },
          {
            key: "third",
            label: p("third"),
            value: shown.frequencies_hz[2],
            digits: 0,
            unit: "Hz",
            note: times(shown.ratios[2]),
          },
          { key: "octave", label: p("octave_length"), value: shown.octave_length_m * 100, digits: 2, unit: "cm" },
          { key: "node", label: p("node"), value: shown.nodes[0] * 100, digits: 1, unit: "%" },
          { key: "decay", label: p("decay"), value: shown.decay_s[0], digits: 3, unit: "s" },
          { key: "tune", label: p("tune_length"), value: shown.arrivals_s[last], digits: 2, unit: "s" },
          { key: "speed", label: p("speed"), value: shown.speeds_m_s[last], digits: 2, unit: "m/s" },
        ]}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}
