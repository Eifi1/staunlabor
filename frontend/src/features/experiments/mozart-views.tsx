/**
 * The drawings of the mozart exhibit's page: `TableView`, `RollView`.
 *
 * Apart from `mozart-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mozart-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BARS,
  COLUMNS,
  HIGHEST,
  LOWEST,
  PART,
  SECOND_ENDING,
  SIXTEENTHS,
  TABLE,
  parse,
  type Throw,
} from "./simulate/mozart";
import { VIEW_FRAME } from "./stage";

/** The table's columns by the print's letters, each part's A to H. */
export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
export const SUMS = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => LOWEST + i);

/** The drawing of the table: the two dice above it, then the two parts' tables
 *  side by side, a cell for each bar, the sums down both sides. */
const VIEW = { width: 360, height: 250 } as const;
const DIE = { size: 40, top: 6, first: 106, second: 158, sum: 212 } as const;
const GRID = { left: 16, second: 188, top: 88, w: 20, h: 14, letters: 80, titles: 66 } as const;

/** The waltz as a roll of notes: sixteen bars across, the keys from the bass's
 *  low C to the treble's high E, a row each. */
const ROLL = { width: 360, height: 144, left: 6, right: 354, top: 14, key: 2.3, low: 36, high: 88 } as const;
const BAR_W = (ROLL.right - ROLL.left) / COLUMNS;

export const PICK_HUE = 2;
const TREBLE_HUE = 0;
const BASS_HUE = 3;
const CURSOR_HUE = 1;

/** Where a face's pips sit, in its half size. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

const SECOND_BASS = parse(SECOND_ENDING).bass;

/** The sums of throws. */
export const sumsOf = (thrown: readonly Throw[]) => thrown.map((t) => t.first + t.second);

/** A die's face, `size` across, centred on the origin. */
function Face({ face, size }: { face: number; size: number }) {
  return (
    <>
      {PIPS[face].map(([x, y], k) => (
        <circle key={k} cx={x * size * 0.27} cy={y * size * 0.27} r={size * 0.09} fill="currentColor" />
      ))}
    </>
  );
}

/** The table: the latest throw's two dice and their sum above; each part's
 *  columns A to H, a row for each sum, the bar every thrown column took lit,
 *  the latest the strongest, the next column's letter marked. */
export function TableView({ thrown }: { thrown: readonly Throw[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sums = sumsOf(thrown);
  const last = thrown.length > 0 ? thrown[thrown.length - 1] : null;
  const pick = hue(PICK_HUE);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mozart.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {[DIE.first, DIE.second].map((x, k) => (
        <g key={k}>
          <rect
            x={x}
            y={DIE.top}
            width={DIE.size}
            height={DIE.size}
            rx={7}
            fill="var(--bg-surface)"
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <g transform={`translate(${x + DIE.size / 2} ${DIE.top + DIE.size / 2})`}>
            {last ? (
              <Face face={k === 0 ? last.first : last.second} size={DIE.size} />
            ) : (
              <text textAnchor="middle" dominantBaseline="central" fontSize={18} className="fill-current">
                ?
              </text>
            )}
          </g>
        </g>
      ))}
      <text
        x={DIE.sum}
        y={DIE.top + DIE.size / 2}
        dominantBaseline="central"
        fontSize={20}
        className="fill-current font-semibold text-primary"
      >
        {last ? `= ${last.first + last.second}` : ""}
      </text>
      {[0, 1].map((part) => {
        const x0 = part === 0 ? GRID.left : GRID.second;
        return (
          <g key={part}>
            <text
              x={x0 + (GRID.w * PART) / 2}
              y={GRID.titles}
              textAnchor="middle"
              fontSize={10}
              className="fill-current"
            >
              {t(part === 0 ? "experiments.mozart.first_part" : "experiments.mozart.second_part")}
            </text>
            {LETTERS.map((letter, k) => {
              const column = part * PART + k;
              const next = column === sums.length;
              return (
                <text
                  key={letter}
                  x={x0 + (k + 0.5) * GRID.w}
                  y={GRID.letters}
                  textAnchor="middle"
                  fontSize={10}
                  fill={next ? pick : "currentColor"}
                  fontWeight={next ? 700 : 400}
                >
                  {letter}
                </text>
              );
            })}
            {SUMS.map((total, r) =>
              LETTERS.map((_, k) => {
                const column = part * PART + k;
                const lit = sums[column] === total;
                const latest = lit && column === sums.length - 1;
                const x = x0 + k * GRID.w;
                const y = GRID.top + r * GRID.h;
                return (
                  <g key={`${total}-${k}`}>
                    <rect
                      x={x + 0.5}
                      y={y + 0.5}
                      width={GRID.w - 1}
                      height={GRID.h - 1}
                      rx={2}
                      fill={lit ? pick : "var(--bg-surface)"}
                      fillOpacity={lit ? (latest ? 0.8 : 0.35) : 1}
                      stroke={lit ? pick : "currentColor"}
                      strokeOpacity={lit ? 1 : 0.25}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={x + GRID.w / 2}
                      y={y + GRID.h / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9}
                      fontWeight={lit ? 700 : 400}
                      className="fill-current"
                    >
                      {TABLE[r][column]}
                    </text>
                  </g>
                );
              }),
            )}
          </g>
        );
      })}
      {SUMS.map((total, r) => (
        <g key={total} className="fill-current" fontSize={9}>
          <text x={GRID.left / 2} y={GRID.top + (r + 0.5) * GRID.h} textAnchor="middle" dominantBaseline="central">
            {total}
          </text>
          <text
            x={GRID.second + PART * GRID.w + (VIEW.width - GRID.second - PART * GRID.w) / 2}
            y={GRID.top + (r + 0.5) * GRID.h}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {total}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The waltz as a roll: a row for each key, a bar for each note, the treble
 *  and the bass in two colours; the eighth bar's second ending's bass hollow;
 *  the bars not yet thrown empty; while it plays, a line where it is. */
export function RollView({
  bars,
  place,
}: {
  bars: readonly number[];
  place: { column: number; within: number } | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (key: number) => ROLL.top + (ROLL.high - key) * ROLL.key;
  const x = (column: number, sixteenth: number) => ROLL.left + (column + sixteenth / SIXTEENTHS) * BAR_W;
  const note = (column: number, onset: number, length: number, key: number, colour: string, hollow = false) => (
    <rect
      key={`${column}-${onset}-${key}-${hollow ? "h" : "f"}`}
      x={x(column, onset) + 0.4}
      y={y(key) - ROLL.key / 2}
      width={Math.max(1, (length / SIXTEENTHS) * BAR_W - 0.8)}
      height={ROLL.key}
      rx={0.8}
      fill={hollow ? "none" : colour}
      stroke={colour}
      strokeWidth={hollow ? 0.8 : 0}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${ROLL.width} ${ROLL.height}`}
      role="img"
      aria-label={t("experiments.mozart.roll", { bars: bars.length })}
      className={`select-none ${VIEW_FRAME}`}
    >
      <line
        x1={ROLL.left}
        x2={ROLL.right}
        y1={y(60)}
        y2={y(60)}
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeDasharray="2 3"
        vectorEffect="non-scaling-stroke"
      />
      {place && (
        <rect
          x={x(place.column, 0)}
          y={ROLL.top - 4}
          width={BAR_W}
          height={ROLL.height - ROLL.top}
          fill={hue(CURSOR_HUE)}
          fillOpacity={0.12}
        />
      )}
      {Array.from({ length: COLUMNS + 1 }, (_, k) => (
        <line
          key={k}
          x1={x(k, 0)}
          x2={x(k, 0)}
          y1={ROLL.top - 4}
          y2={ROLL.height - 2}
          stroke="currentColor"
          strokeOpacity={k === PART ? 0.9 : 0.3}
          strokeWidth={k === PART ? 2 : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {bars.map((number, column) => (
        <g key={column}>
          <text x={x(column, SIXTEENTHS / 2)} y={9} textAnchor="middle" fontSize={7} className="fill-current">
            {number}
          </text>
          {BARS[number].treble.map((n) => note(column, n.onset, n.length, n.key, hue(TREBLE_HUE)))}
          {BARS[number].bass.map((n) => note(column, n.onset, n.length, n.key, hue(BASS_HUE)))}
          {column === PART - 1 && SECOND_BASS.map((n) => note(column, n.onset, n.length, n.key, hue(BASS_HUE), true))}
        </g>
      ))}
      {place && (
        <line
          x1={x(place.column, place.within * SIXTEENTHS)}
          x2={x(place.column, place.within * SIXTEENTHS)}
          y1={ROLL.top - 4}
          y2={ROLL.height - 2}
          stroke={hue(CURSOR_HUE)}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
