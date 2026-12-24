/**
 * The drawings of three letters, one building block: `StrandView`, `TableView`, `HeapView`, `Rows`.
 *
 * Apart from `codon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `codon-sections.tsx` the
 * text below it, and this file the strand with its chain, the table of all
 * words, the heap of random codes, and the trick's bars. Every meaning and
 * every count drawn is the port's (`simulate/codon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN_FROM,
  BIN_WIDTH,
  BINS,
  FIRST_PLACE,
  kindOf,
  LETTERS,
  meaning,
  NATURAL,
  neighbours,
  POLAR,
  STOP,
  WORD,
  type Heap,
  type Outcome,
  type Reading,
} from "./simulate/codon";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: a block's tint, what is new in the chain, the reader's frame and the chain's end. */
const BLOCK_HUE = 0;
const FRESH_HUE = 1;
const READER_HUE = 3;

/** The amino acids' three-letter names, the same in every language. */
const SHORT: Readonly<Record<string, string>> = {
  A: "Ala",
  R: "Arg",
  N: "Asn",
  D: "Asp",
  C: "Cys",
  Q: "Gln",
  E: "Glu",
  G: "Gly",
  H: "His",
  I: "Ile",
  L: "Leu",
  K: "Lys",
  M: "Met",
  F: "Phe",
  P: "Pro",
  S: "Ser",
  T: "Thr",
  W: "Trp",
  Y: "Tyr",
  V: "Val",
  [STOP]: "■",
};

/** How full a block is tinted: faint for one that shuns water, full for one that keeps to it. */
const tintOf = (block: string) => (block === STOP ? 0 : 0.06 + 0.44 * ((POLAR[block] - 4.8) / 8.2));

/** The strand in its own units: five words a line, over each its number, under it its block. */
const LINE = { width: 420, side: 7, words: 5, word: 82, letter: 24, top: 6, number: 13, cell: 22, bead: 20, pitch: 66 };
const LEAST_LINES = 4;

/**
 * The strand, word by word, and under each word read its block. `built` is how
 * many words have been read; the frame stands round the last of them while
 * there are more to come. A block that is not the old chain's has a thick
 * edge. What stands behind a stop word is pale: nothing reads it.
 */
export function StrandView({
  strand,
  reading,
  outcome,
  built,
  place,
  onPlace,
}: {
  strand: string;
  reading: Reading;
  outcome: Outcome;
  built: number;
  place?: number;
  onPlace?: (place: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const count = Math.ceil(strand.length / WORD);
  const lines = Math.max(LEAST_LINES, Math.ceil(count / LINE.words));
  const fresh = (i: number) => i >= outcome.front && i < outcome.front + outcome.fresh.length;
  return (
    <svg
      viewBox={`0 0 ${LINE.width} ${LINE.top + lines * LINE.pitch}`}
      role="img"
      aria-label={t("experiments.codon.view_strand")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: count }, (_, i) => {
        const x = LINE.side + (i % LINE.words) * LINE.word;
        const y = LINE.top + Math.floor(i / LINE.words) * LINE.pitch;
        const word = strand.slice(i * WORD, (i + 1) * WORD);
        const block = i < built ? meaning(reading.words[i]) : null;
        const beadY = y + LINE.number + LINE.cell + 3;
        return (
          <g key={i} aria-hidden opacity={i < reading.words.length ? 1 : 0.4}>
            <text x={x + 1.5 * LINE.letter} y={y + 10} fontSize={10.5} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
            {[...word].map((letter, j) => {
              const at = i * WORD + j + 1;
              const free = onPlace && at >= FIRST_PLACE;
              return (
                <g
                  key={j}
                  className={free ? "cursor-pointer" : undefined}
                  onClick={free ? () => onPlace(at) : undefined}
                >
                  <rect
                    x={x + j * LINE.letter}
                    y={y + LINE.number}
                    width={LINE.letter}
                    height={LINE.cell}
                    fill="var(--bg-surface)"
                    stroke="currentColor"
                    strokeOpacity={0.4}
                    strokeWidth={0.8}
                  />
                  <text
                    x={x + (j + 0.5) * LINE.letter}
                    y={y + LINE.number + 16}
                    fontSize={15}
                    fontWeight={at === place ? 700 : 500}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                  >
                    {letter}
                  </text>
                </g>
              );
            })}
            {block && (
              <Bead x={x} y={beadY} block={block} edge={block !== STOP && fresh(i) ? hue(FRESH_HUE) : undefined} />
            )}
            {i === built - 1 && built < reading.words.length && (
              <rect
                x={x - 3}
                y={y + LINE.number - 3}
                width={WORD * LINE.letter + 6}
                height={LINE.cell + 6}
                rx={4}
                fill="none"
                stroke={hue(READER_HUE)}
                strokeWidth={2.4}
              />
            )}
          </g>
        );
      })}
      {place !== undefined && <Ring place={place} />}
    </svg>
  );
}

/** A block under its word: tinted by how it keeps to water, its three-letter name on it. */
function Bead({ x, y, block, edge }: { x: number; y: number; block: string; edge?: string }) {
  const hue = useChartHue();
  return (
    <>
      <rect
        x={x + 6}
        y={y}
        width={WORD * LINE.letter - 12}
        height={LINE.bead}
        rx={LINE.bead / 2}
        fill={hue(BLOCK_HUE)}
        fillOpacity={tintOf(block)}
        stroke={edge ?? "currentColor"}
        strokeOpacity={edge ? 1 : 0.5}
        strokeWidth={edge ? 2.6 : 0.8}
      />
      <text
        x={x + 1.5 * LINE.letter}
        y={y + 14.5}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        fill={block === STOP ? hue(READER_HUE) : "var(--text-primary)"}
      >
        {SHORT[block]}
      </text>
    </>
  );
}

/** The ring round the letter looked at, over its neighbours' edges. */
function Ring({ place }: { place: number }) {
  const word = Math.floor((place - 1) / WORD);
  return (
    <rect
      aria-hidden
      x={LINE.side + (word % LINE.words) * LINE.word + ((place - 1) % WORD) * LINE.letter}
      y={LINE.top + Math.floor(word / LINE.words) * LINE.pitch + LINE.number}
      width={LINE.letter}
      height={LINE.cell}
      rx={2}
      fill="none"
      stroke="var(--text-primary)"
      strokeWidth={2.2}
      className="pointer-events-none"
    />
  );
}

/** The table in its own units: the first letter down the left edge, the second along the top. */
const TABLE = { width: 420, left: 20, top: 20, column: 99, row: 16, gap: 5 };
const MARKS = { same: "=", other: "≠", stop: "■" } as const;

/**
 * All 64 words with their blocks, tinted as in the chain. The word looked at
 * has a thick edge; the nine words one wrong letter away have a thin one and a
 * sign for what the mistake does.
 */
export function TableView({ word }: { word: string | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const near = new Set(word ? neighbours(word) : []);
  const letters = [...LETTERS];
  const boxX = (j: number) => TABLE.left + j * TABLE.column;
  const boxY = (i: number) => TABLE.top + i * (4 * TABLE.row + TABLE.gap);
  const width = TABLE.column - TABLE.gap;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${boxY(4)}`}
      role="img"
      aria-label={t("experiments.codon.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {letters.map((letter, i) => (
        <g key={letter} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current" aria-hidden>
          <text x={boxX(i) + width / 2} y={14}>
            {letter}
          </text>
          <text x={10} y={boxY(i) + 2 * TABLE.row + 5}>
            {letter}
          </text>
        </g>
      ))}
      {letters.flatMap((a, i) =>
        letters.flatMap((b, j) =>
          letters.map((c, k) => {
            const here = a + b + c;
            const block = meaning(here);
            const y = boxY(i) + k * TABLE.row;
            return (
              <g key={here} aria-hidden>
                <rect
                  x={boxX(j)}
                  y={y}
                  width={width}
                  height={TABLE.row}
                  fill={hue(BLOCK_HUE)}
                  fillOpacity={tintOf(block)}
                />
                <text x={boxX(j) + 4} y={y + 12.3} fontSize={12.5} fill="var(--text-primary)">
                  {here}
                </text>
                <text x={boxX(j) + 41} y={y + 12.3} fontSize={12.5} fontWeight={600} fill="var(--text-primary)">
                  {SHORT[block]}
                </text>
                {(here === word || near.has(here)) && (
                  <rect
                    x={boxX(j) + 1}
                    y={y + 1}
                    width={width - 2}
                    height={TABLE.row - 2}
                    rx={2}
                    fill="none"
                    stroke={here === word ? "var(--text-primary)" : hue(FRESH_HUE)}
                    strokeWidth={here === word ? 2.4 : 1.4}
                  />
                )}
                {word && near.has(here) && (
                  <text
                    x={boxX(j) + width - 10}
                    y={y + 12.3}
                    fontSize={12.5}
                    fontWeight={700}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                  >
                    {MARKS[kindOf(word, here)]}
                  </text>
                )}
              </g>
            );
          }),
        ),
      )}
    </svg>
  );
}

/** The heap in its own units. */
const HEAP = { width: 420, height: 230, left: 10, right: 410, top: 44, base: 184 };

/** The random codes heaped up by what a wrong letter costs in them, and where the real code stands. */
export function HeapView({ heap }: { heap: Heap }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = (HEAP.right - HEAP.left) / BINS;
  const x = (cost: number) => HEAP.left + ((cost - BIN_FROM) / BIN_WIDTH) * width;
  const most = Math.max(...heap.bins);
  const ticks = Array.from({ length: Math.floor((BINS * BIN_WIDTH) / 2) - 1 }, (_, i) => BIN_FROM + 2 * (i + 1));
  return (
    <svg
      viewBox={`0 0 ${HEAP.width} ${HEAP.height}`}
      role="img"
      aria-label={t("experiments.codon.view_heap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {heap.bins.map((n, i) => {
        const height = (n / most) * (HEAP.base - HEAP.top);
        return (
          <rect
            key={i}
            x={HEAP.left + i * width + 0.75}
            y={HEAP.base - height}
            width={width - 1.5}
            height={height}
            fill={hue(BLOCK_HUE)}
            fillOpacity={0.6}
          />
        );
      })}
      <line x1={HEAP.left} x2={HEAP.right} y1={HEAP.base} y2={HEAP.base} stroke="currentColor" strokeWidth={1} />
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1={HEAP.base} y2={HEAP.base + 5} stroke="currentColor" />
          <text x={x(tick)} y={HEAP.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={x(NATURAL)}
        x2={x(NATURAL)}
        y1={26}
        y2={HEAP.base}
        stroke={hue(READER_HUE)}
        strokeWidth={2.4}
        strokeDasharray="6 3"
      />
      <text x={x(NATURAL) - 8} y={19} fontSize={13} fontWeight={700} fill="var(--text-primary)">
        {t("experiments.codon.heap.real", { cost: formatNumber(NATURAL, 2, locale) })}
      </text>
      <text x={HEAP.right} y={HEAP.height - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.codon.heap.axis")}
      </text>
    </svg>
  );
}

/** A row of the trick's bars: its words, and its parts from the left, each with its hue. */
interface Row {
  key: string;
  label: string;
  parts: readonly { n: number; hue: number }[];
}

const ROWS = { width: 420, side: 8, top: 4, label: 17, bar: 15, pitch: 42 };

/** Bars to one scale, a line of words over each; a dashed line across them at `mark`. */
export function Rows({
  label,
  rows,
  most,
  mark,
}: {
  label: string;
  rows: readonly Row[];
  most: number;
  mark?: number;
}) {
  const hue = useChartHue();
  const long = (n: number) => (n / most) * (ROWS.width - 2 * ROWS.side);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.top + rows.length * ROWS.pitch}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map((row, i) => {
        const y = ROWS.top + i * ROWS.pitch;
        const from = (j: number) => row.parts.slice(0, j).reduce((sum, part) => sum + part.n, 0);
        return (
          <g key={row.key}>
            <text x={ROWS.side} y={y + 12} fontSize={12.5} fontWeight={600} className="fill-current">
              {row.label}
            </text>
            {row.parts.map((part, j) => (
              <rect
                key={j}
                x={ROWS.side + long(from(j))}
                y={y + ROWS.label}
                width={long(part.n)}
                height={ROWS.bar}
                fill={hue(part.hue)}
                fillOpacity={0.65}
              />
            ))}
            {mark !== undefined && (
              <line
                x1={ROWS.side + long(mark)}
                x2={ROWS.side + long(mark)}
                y1={y + ROWS.label - 3}
                y2={y + ROWS.label + ROWS.bar + 4}
                stroke="var(--text-primary)"
                strokeWidth={2}
                strokeDasharray="4 2"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
