/**
 * The drawings of the numbers of the elements: `LadderView` (the elements at one spot, a strip of film each, with its line),
 * `DriftView` (all of Moseley's lines against the reader's count) and `StridesView` (weight against line, step by step).
 *
 * Apart from `moseley-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `moseley-sections.tsx` the text below it. Every number drawn is the port's (`simulate/moseley.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { drift, strides, type Ladder, type MoseleyFigures, type Rung } from "./simulate/moseley";
import { STAGE, VIEW_FRAME } from "./stage";

/** The symbols of the elements drawn, by number. */
const SYMBOLS: Readonly<Record<number, string>> = {
  ...{ 23: "V", 24: "Cr", 25: "Mn", 26: "Fe", 27: "Co", 28: "Ni", 29: "Cu", 30: "Zn", 40: "Zr", 41: "Nb", 42: "Mo" },
  ...{ 44: "Ru", 45: "Rh", 46: "Pd", 58: "Ce", 59: "Pr", 60: "Nd", 62: "Sm", 63: "Eu", 64: "Gd", 68: "Er", 69: "Tm" },
  ...{ 70: "Yb", 71: "Lu", 73: "Ta", 74: "W", 76: "Os", 77: "Ir", 78: "Pt", 79: "Au" },
};

/** The film, the line on it and the straight line through the row: the same by day and night. */
const FILM = "#20252e";
const LIGHT = "#ffe9a8";
const GUIDE = "#dd7420";

/** The ladder in its own units: the strips, and how wide a step is; seven steps and a bit fit on a strip. */
const LADDER = { width: 360, height: 284, left: 62, right: 350, top: 8, row: 30, strip: 22, floor: 250, step: 35 };
const TICKS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

const stepX = (steps: number) => LADDER.left + (steps + 0.5) * LADDER.step;
const rowY = (row: number) => LADDER.top + row * LADDER.row + LADDER.strip / 2;

/** One place in the row: its number and element, its strip of film, and its line. */
function Strip({ rung, row, from, words }: { rung: Rung; row: number; from: number; words: (key: string) => string }) {
  const y = rowY(row);
  const empty = rung.number === null;
  const says = empty ? words("empty") : rung.steps === null ? words("unmeasured") : null;
  const x = rung.steps === null ? null : stepX(rung.steps - from);
  return (
    <g>
      <text x={LADDER.left - 8} y={y + 5} fontSize={13} textAnchor="end" className="fill-current">
        {`${rung.place} ${rung.number === null ? "?" : SYMBOLS[rung.number]}`}
      </text>
      <rect
        x={LADDER.left}
        y={y - LADDER.strip / 2}
        width={LADDER.right - LADDER.left}
        height={LADDER.strip}
        rx={2}
        fill={empty ? "none" : FILM}
        stroke="currentColor"
        strokeDasharray={empty ? "5 4" : undefined}
      />
      {x !== null && (
        <line
          x1={x}
          x2={x}
          y1={y - LADDER.strip / 2 + 2}
          y2={y + LADDER.strip / 2 - 2}
          stroke={empty ? "currentColor" : LIGHT}
          strokeWidth={empty ? 2 : 4}
          strokeDasharray={empty ? "4 3" : undefined}
        />
      )}
      {says && (
        <text
          x={LADDER.right - 7}
          y={y + 4}
          fontSize={12}
          textAnchor="end"
          fill={empty ? undefined : "#e8e8e8"}
          className={empty ? "fill-current" : undefined}
        >
          {says}
        </text>
      )}
    </g>
  );
}

/**
 * The spot the reader looks at: a strip of film for each place, the lightest element on top, its line the further right the
 * higher its frequency. The orange line goes on by one step a place from the first element: where the count is right, every
 * line lies on it.
 */
export function LadderView({ shown }: { shown: MoseleyFigures }) {
  const { t } = useTranslation();
  const words = (key: string) => t(`experiments.moseley.ladder.${key}`);
  const from = shown.rungs[0].steps ?? 0;
  const last = shown.rungs.length - 1;
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.moseley.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.rungs.map((rung, row) => (
        <Strip key={rung.place} rung={rung} row={row} from={from} words={words} />
      ))}
      <line x1={stepX(0)} y1={rowY(0)} x2={stepX(last)} y2={rowY(last)} stroke={GUIDE} strokeWidth={2} />
      <line x1={LADDER.left} x2={LADDER.right} y1={LADDER.floor} y2={LADDER.floor} stroke="currentColor" />
      {TICKS.map((step) => (
        <line
          key={step}
          x1={stepX(step)}
          x2={stepX(step)}
          y1={LADDER.floor}
          y2={LADDER.floor + 6}
          stroke="currentColor"
        />
      ))}
      <text x={LADDER.right} y={LADDER.floor + 23} fontSize={12} textAnchor="end" className="fill-current">
        {words("axis")}
      </text>
    </svg>
  );
}

/** All lines in their own units: the places from 10 to 85, and the place less the steps from −1 to 12. */
const DRIFT = { width: 360, height: 226, left: 32, right: 350, top: 24, floor: 180 };
const PLACES = [20, 40, 60, 80] as const;
const LEVELS = [0, 5, 10] as const;

const placeX = (place: number) => DRIFT.left + ((place - 10) / 75) * (DRIFT.right - DRIFT.left);
const driftY = (value: number) => DRIFT.floor - ((value + 1) / 13) * (DRIFT.floor - DRIFT.top);

/** Of every line Moseley measured, its place in the reader's row less its steps: level where the count is right. */
export function DriftView({ ladder, shown }: { ladder: Ladder; shown: MoseleyFigures }) {
  const { t } = useTranslation();
  const words = (key: string) => t(`experiments.moseley.drift.${key}`);
  const from = placeX(shown.rungs[0].place - 0.5);
  const to = placeX(shown.rungs[shown.rungs.length - 1].place + 0.5);
  return (
    <svg
      viewBox={`0 0 ${DRIFT.width} ${DRIFT.height}`}
      role="img"
      aria-label={t("experiments.moseley.view_drift")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={from}
        y={DRIFT.top}
        width={to - from}
        height={DRIFT.floor - DRIFT.top}
        className="fill-current"
        fillOpacity={0.14}
      />
      {LEVELS.map((level) => (
        <line
          key={level}
          x1={DRIFT.left}
          x2={DRIFT.right}
          y1={driftY(level)}
          y2={driftY(level)}
          stroke="currentColor"
          strokeOpacity={0.35}
        />
      ))}
      <line x1={DRIFT.left} x2={DRIFT.right} y1={DRIFT.floor} y2={DRIFT.floor} stroke="currentColor" />
      {drift(ladder).map(([series, place, value]) => (
        <circle
          key={`${series}${place}`}
          cx={placeX(place)}
          cy={driftY(value)}
          r={3}
          fill={series === "K" ? "currentColor" : GUIDE}
        />
      ))}
      <g fontSize={12} className="fill-current">
        {LEVELS.map((level) => (
          <text key={level} x={DRIFT.left - 6} y={driftY(level) + 4} textAnchor="end">
            {level}
          </text>
        ))}
        {PLACES.map((place) => (
          <text key={place} x={placeX(place)} y={DRIFT.floor + 16} textAnchor="middle">
            {place}
          </text>
        ))}
        <text x={DRIFT.left} y={15}>
          {words("axis_drift")}
        </text>
        <text x={DRIFT.right} y={DRIFT.floor + 34} textAnchor="end">
          {words("axis_place")}
        </text>
        <text x={placeX(37.5)} y={driftY(7.2) + 4} textAnchor="end">
          {words("l")}
        </text>
        <text x={placeX(51)} y={driftY(1.2) + 4}>
          {words("k")}
        </text>
      </g>
    </svg>
  );
}

/** Seven pairs of neighbours in two rows of bars: a unit of weight and a step of the line as so many units of the drawing. */
const STRIDES = { width: 360, height: 228, left: 8, column: 49, bar: 26 };
const WEIGHT_ROW = { title: 15, base: 104, unit: 13 };
const LINE_ROW = { title: 134, base: 202, unit: 40 };

function Bars({ row, values, title }: { row: typeof WEIGHT_ROW; values: readonly number[]; title: string }) {
  const locale = useLocale();
  return (
    <g>
      <text x={STRIDES.left} y={row.title} fontSize={12} fontWeight={600} className="fill-current">
        {title}
      </text>
      {values.map((value, i) => {
        const middle = STRIDES.left + (i + 0.5) * STRIDES.column;
        const tall = Math.abs(value) * row.unit;
        return (
          <g key={i}>
            <rect
              x={middle - STRIDES.bar / 2}
              y={value < 0 ? row.base : row.base - tall}
              width={STRIDES.bar}
              height={tall}
              fill={GUIDE}
            />
            <text
              x={middle}
              y={row.base - Math.max(0, value) * row.unit - 5}
              fontSize={12}
              textAnchor="middle"
              className="fill-current"
            >
              {formatNumber(value, 2, locale)}
            </text>
          </g>
        );
      })}
      <line
        x1={STRIDES.left}
        x2={STRIDES.width - STRIDES.left}
        y1={row.base}
        y2={row.base}
        stroke="currentColor"
        strokeWidth={1}
      />
    </g>
  );
}

/** From vanadium to zinc, element by element: how much the atomic weight grows, and how many steps the X-ray line. */
export function StridesView() {
  const { t } = useTranslation();
  const pairs = useMemo(() => strides(), []);
  return (
    <svg
      viewBox={`0 0 ${STRIDES.width} ${STRIDES.height}`}
      role="img"
      aria-label={t("experiments.moseley.view_strides")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bars row={WEIGHT_ROW} values={pairs.map((p) => p[1])} title={t("experiments.moseley.strides.weight")} />
      <Bars row={LINE_ROW} values={pairs.map((p) => p[2])} title={t("experiments.moseley.strides.line")} />
      {pairs.map(([number], i) => (
        <text
          key={number}
          x={STRIDES.left + (i + 0.5) * STRIDES.column}
          y={LINE_ROW.base + 17}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {`${SYMBOLS[number - 1]}–${SYMBOLS[number]}`}
        </text>
      ))}
    </svg>
  );
}
