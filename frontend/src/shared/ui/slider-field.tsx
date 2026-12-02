/**
 * A slider with its number beside it: the kit's `SliderField` (0.67, which
 * took it from here), on this site's three conventions:
 *
 * - `log` for a track from `min` to `max` on a logarithmic scale;
 * - no zero stop on such a track unless asked (see `zeroStop`);
 * - the hint as the kit's `FieldHint`, the "?" beside the label;
 * - the spoken value with all its digits ("2.0 mm", where the kit trims to
 *   "2 mm"), as the page's figures write it.
 *
 * The kit's field keeps what this one was for: the number is the truth and the
 * slider a view of it (a value typed outside the range is kept and the thumb
 * pins at the end), it commits on blur or Enter, so typing "12.5" simulates
 * once, and a screen reader hears the value with its unit in the page's language.
 */

import { FieldHint, SliderField as KitSliderField, type SliderMark } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber, formatQuantity } from "@/shared/lib/format";

export function SliderField({
  label,
  unit,
  value,
  min,
  max,
  step,
  digits,
  log = false,
  zeroStop = false,
  hint,
  disabled,
  marks,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  /** The slider's step on a linear scale, ignored on a logarithmic one. */
  step: number;
  digits: number;
  /** A logarithmic track, from `min` to `max`, for a quantity that spans
   *  orders of magnitude. */
  log?: boolean;
  /** Whether a logarithmic track has that zero stop at all. **Off here**,
   *  against the kit's default: every log slider on an exhibit is a physical
   *  quantity — a stiffness, a Reynolds number — where zero is not a setting
   *  but a different equation, and the engine's bounds refuse it, so the
   *  leftmost stop answered with an error. */
  zeroStop?: boolean;
  /** What the value is and what turning it up costs — a fact, so a
   *  `FieldHint`: the "?" beside the label on a desktop, and since ui-kit 0.34
   *  the words under the track on a touch screen and at Large, where a "?"
   *  cannot be hovered open. */
  hint?: string;
  disabled?: boolean;
  /** Ticks under the track (the kit's `marks`), visual only: a value worth
   *  finding on it, as the buckling ruler's critical load once found. */
  marks?: ReadonlyArray<number | SliderMark>;
  onChange: (next: number) => void;
}) {
  const locale = useLocale();
  return (
    <KitSliderField
      label={label}
      unit={unit || undefined}
      digits={digits}
      hint={hint ? <FieldHint label={hint} /> : undefined}
      value={value}
      min={min}
      max={max}
      step={step}
      scale={log ? "log" : "linear"}
      zeroStop={zeroStop}
      disabled={disabled}
      marks={marks}
      formatValue={(v) => (unit ? formatQuantity(v, digits, unit, locale) : formatNumber(v, digits, locale))}
      onChange={onChange}
      className="space-y-1"
    />
  );
}
