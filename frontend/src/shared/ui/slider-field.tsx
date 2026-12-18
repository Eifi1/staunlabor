/**
 * A slider with its number beside it: the kit's `SliderField` (0.67, which
 * took it from here), on this site's three conventions:
 *
 * - `log` for a track from `min` to `max` on a logarithmic scale;
 * - no zero stop on such a track unless asked (see `zeroStop`);
 * - the hint as the kit's `FieldHint`, the "?" beside the label.
 *
 * The kit's field keeps what this one was for: the number is the truth and the
 * slider a view of it (a value typed outside the range is kept and the thumb
 * pins at the end), it commits on blur or Enter, so typing "12.5" simulates
 * once, and a screen reader hears the value with its unit in the page's language
 * and with all its digits ("2.0 mm", since 0.68.1).
 */

import { FieldHint, SliderField as KitSliderField, type SliderMark } from "@eifi1/ui-kit";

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
  readoutClassName,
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
  /** The typed number's width (the kit's, default `w-32`): wider for a value
   *  of many digits beside its unit, as the pupil's 0.0001 to 10 000 cd/m²,
   *  which the default cut to "1000". */
  readoutClassName?: string;
  onChange: (next: number) => void;
}) {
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
      readoutClassName={readoutClassName}
      onChange={onChange}
      className="space-y-1"
    />
  );
}
