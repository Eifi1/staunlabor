/**
 * The drawings of the bar code: `BarsView`, the label with its bars and the sum
 * under it, and `StepsView`, by how much a slip moves the sum.
 *
 * Apart from `barcode-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11). The bars and the sum are the port's
 * (`simulate/barcode.ts`).
 */

import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { bars, FIRST, mends, moduleOf, products, sum, type Digits } from "./simulate/barcode";
import { STAGE, VIEW_FRAME } from "./stage";

/** The label in its own units: a module's width, where the first module stands, the bars, and the rows
 *  under them. The quiet zone left of the bars holds the first digit, as printed. */
const LABEL = { width: 480, unit: 4, left: 60, top: 22, foot: 112, guard: 120, digits: 138 } as const;
const ROWS = { times: 164, terms: 186, line: 195, sum: 218, mend: 246, mends: 268 } as const;
const HEIGHT = { plain: 230, mend: 280 } as const;
/** What a scanner sees, in either appearance: dark bars on a light label. */
const INK = "#111827";
const PAPER = "#ffffff";
const MARK = "#fbbf24";
const WRONG = "#b91c1c";
/** The guards at both ends and in the middle reach further down, as they are printed. */
const GUARDS = [0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94];

const at = (module: number) => LABEL.left + module * LABEL.unit;
/** Where a digit's column begins and how wide it is; the first stands before the bars. */
const columnOf = (place: number) =>
  place ? { x: at(moduleOf(place)), width: 7 * LABEL.unit } : { x: 18, width: 7 * LABEL.unit };
const middleOf = (place: number) => columnOf(place).x + 3.5 * LABEL.unit;

const onKey = (act: () => void) => (e: KeyboardEvent) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  act();
};

/** The bars, those of the digits touched last on a yellow ground; the first digit has none of its
 *  own and shows in the sets of the six on the left, so their letters stand over them. */
function Bars({ digits, touched }: { digits: Digits; touched: readonly number[] }) {
  const { left, top, foot, guard, unit } = LABEL;
  const first = touched.includes(0);
  const marked = [...new Set([...touched.filter((place) => place > 0), ...(first ? [1, 2, 3, 4, 5, 6] : [])])];
  return (
    <>
      <rect x={8} y={4} width={LABEL.width - 16} height={LABEL.digits + 4} rx={4} fill={PAPER} />
      {marked.map((place) => (
        <rect key={place} x={columnOf(place).x} y={top - 2} width={7 * unit} height={foot - top + 2} fill={MARK} />
      ))}
      {[...bars(digits)].map((module, k) =>
        module === "1" ? (
          <rect
            key={k}
            x={left + k * unit}
            y={top}
            width={unit}
            height={(GUARDS.includes(k) ? guard : foot) - top}
            fill={INK}
          />
        ) : null,
      )}
      {first &&
        [...FIRST[digits[0]]].map((set, k) => (
          <text key={k} x={middleOf(k + 1)} y={16} fontSize={12} fontWeight={600} textAnchor="middle" fill={INK}>
            {set}
          </text>
        ))}
    </>
  );
}

/** Under a digit: how often it counts and what that makes. */
function Column({ digit, term, place, changed }: { digit: number; term: number; place: number; changed: boolean }) {
  const x = middleOf(place);
  return (
    <>
      {changed && (
        <rect
          x={x - 9}
          y={LABEL.digits - 16}
          width={18}
          height={19}
          rx={3}
          fill="none"
          stroke={WRONG}
          strokeWidth={1.6}
        />
      )}
      <text
        x={x}
        y={LABEL.digits}
        fontSize={18}
        fontWeight={changed ? 700 : 500}
        textAnchor="middle"
        fill={changed ? WRONG : INK}
      >
        {digit}
      </text>
      <text x={x} y={ROWS.times} fontSize={13} textAnchor="middle" className="fill-current">
        {`×${1 + 2 * (place % 2)}`}
      </text>
      <text x={x} y={ROWS.terms} fontSize={16} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {term}
      </text>
    </>
  );
}

/**
 * The label: 95 modules of bars, the thirteen digits under them, each counted
 * once or three times, and the sum against the multiple of ten below it. A digit
 * that is not the printed one is framed. With `onDigit` every digit is a button,
 * in `swap` all but the last; with `mend` the row of digits stands under it of
 * which any single one would make the sum come out.
 */
export function BarsView({
  digits,
  printed,
  touched,
  mend = false,
  swap = false,
  faint = false,
  onDigit,
}: {
  digits: Digits;
  printed: Digits;
  touched: readonly number[];
  mend?: boolean;
  swap?: boolean;
  /** The number drawn is not the one being typed. */
  faint?: boolean;
  onDigit?: (place: number) => void;
}) {
  const { t } = useTranslation();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.barcode.${key}`, values);
  const total = sum(digits);
  const over = total % 10;
  const terms = products(digits);
  const middle = LABEL.width / 2;
  return (
    <svg
      viewBox={`0 0 ${LABEL.width} ${mend ? HEIGHT.mend : HEIGHT.plain}`}
      role={onDigit ? "group" : "img"}
      aria-label={w("view_bars")}
      opacity={faint ? 0.4 : undefined}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Bars digits={digits} touched={touched} />
      {digits.map((digit, place) => (
        <Column key={place} digit={digit} term={terms[place]} place={place} changed={digit !== printed[place]} />
      ))}
      <path d={`M18 ${ROWS.line}H${at(95)}`} stroke="currentColor" strokeWidth={1.2} />
      <text
        x={middle}
        y={ROWS.sum}
        fontSize={17}
        fontWeight={700}
        textAnchor="middle"
        className={`fill-current ${over ? "text-danger" : "text-success"}`}
      >
        {w(over ? "sum_over" : "sum_even", {
          sum: String(total),
          tens: String((total - over) / 10),
          over: String(over),
        })}
      </text>
      {mend && (
        <>
          <text x={middle} y={ROWS.mend} fontSize={13} textAnchor="middle" className="fill-current">
            {w(over ? "mend_one" : "mend_none")}
          </text>
          {over > 0 &&
            mends(digits).map((digit, place) => (
              <text
                key={place}
                x={middleOf(place)}
                y={ROWS.mends}
                fontSize={16}
                textAnchor="middle"
                className="fill-current"
              >
                {digit}
              </text>
            ))}
        </>
      )}
      {onDigit &&
        digits.slice(0, swap ? -1 : undefined).map((digit, place) => {
          const act = () => onDigit(place);
          return (
            <rect
              key={place}
              {...columnOf(place)}
              y={LABEL.top}
              height={ROWS.terms - LABEL.top + 6}
              rx={4}
              fill="transparent"
              strokeWidth={2.5}
              role="button"
              tabIndex={0}
              aria-label={w("digit", { place: String(place + 1), digit: String(digit) })}
              className="cursor-pointer outline-none focus-visible:stroke-primary"
              onClick={act}
              onKeyDown={onKey(act)}
            />
          );
        })}
    </svg>
  );
}

const STEPS = { width: 480, height: 196, left: 158, pitch: 34, cell: 28, head: 44, rows: [78, 116, 154] } as const;
/** How much a slip counts: a digit once or three times, two changed over by the difference of the two. */
const COUNTS = [1, 3, 2] as const;

/** By how much the last figure of the sum moves for an error of 1 to 9: only the changed-over pair,
 *  which counts twice, can come back to 0. */
export function StepsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.barcode.steps.${key}`);
  const { left, pitch, cell, head, rows } = STEPS;
  const errors = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const x = (error: number) => left + (error - 0.5) * pitch;
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={t("experiments.barcode.view_steps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x(5)} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {w("error")}
      </text>
      {errors.map((error) => (
        <text
          key={error}
          x={x(error)}
          y={head}
          fontSize={14}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {error}
        </text>
      ))}
      {COUNTS.map((count, r) => (
        <g key={count}>
          <text x={12} y={rows[r] + 5} fontSize={14} fill="var(--text-primary)">
            {w(`count${count}`)}
          </text>
          {errors.map((error) => {
            const moved = (count * error) % 10;
            return (
              <g key={error} className={moved ? undefined : "text-danger"}>
                <rect
                  x={x(error) - cell / 2}
                  y={rows[r] - cell / 2}
                  width={cell}
                  height={cell}
                  rx={5}
                  fill={moved ? hue(0) : "currentColor"}
                  fillOpacity={0.18}
                  stroke={moved ? "none" : "currentColor"}
                  strokeWidth={2.5}
                />
                <text
                  x={x(error)}
                  y={rows[r] + 5.5}
                  fontSize={15}
                  fontWeight={600}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                >
                  {moved}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      <text x={x(5)} y={STEPS.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {w("moved")}
      </text>
    </svg>
  );
}
