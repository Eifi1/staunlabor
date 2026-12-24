/**
 * The drawings of the code on how much is in a message: `TreeView`, `WordChips`, `BitsView`, `BitsText`.
 *
 * Apart from `entropy-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `entropy-sections.tsx`
 * the text below it, `entropy-coin.tsx` the bent coin's card,
 * `entropy-charts.tsx` the trick's and Shannon's charts, and this file the
 * tree, its words and the text's bits. Each view's own comment says what it
 * shows. Every word and bit drawn is the port's (`simulate/entropy.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { decode, encode, type Code } from "./simulate/entropy";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the way of a 0 and of a 1, and the character picked. */
const ZERO_HUE = 0;
const ONE_HUE = 3;
const PICKED_HUE = 4;

/** A character as the drawings write it: the space as "␣", a control character as "·". */
export function shownSymbol(symbol: string): string {
  if (symbol === " ") return "␣";
  const code = symbol.codePointAt(0) ?? 0;
  return code < 32 || (code >= 127 && code < 160) ? "·" : symbol;
}

/** The tree in its own units: at least this wide, the bits' axis on the left, a character's pitch. */
const TREE = { width: 420, left: 34, right: 8, pitch: 14, top: 22, bottom: 18, rows: 224, box: 12 };

interface Placed {
  /** Each node's place, characters first, then the nodes in the order they were made. */
  x: number[];
  depth: number[];
  /** The deepest word, and the characters from left to right. */
  deepest: number;
}

/** Where every node stands once the tree is whole: a character a column, from
 *  the all-0 way to the all-1 way, a node midway between its two, each as
 *  many rows down as its way has bits. A part of the tree stands where the
 *  whole will have it, so the steps never move what is drawn. */
function placed(code: Code): Placed {
  const k = code.symbols.length;
  const x = Array.from({ length: k + code.merges.length }, () => 0);
  const depth = Array.from({ length: k + code.merges.length }, () => 0);
  const inOrder = code.words.map((w, i) => [w, i] as const).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  inOrder.forEach(([word, i], column) => {
    x[i] = column;
    depth[i] = word.length;
  });
  code.merges.forEach((m, j) => (x[k + j] = (x[m.left] + x[m.right]) / 2));
  for (let j = code.merges.length - 1; j >= 0; j--) {
    depth[code.merges[j].left] = depth[code.merges[j].right] = depth[k + j] + 1;
  }
  return { x, depth, deepest: Math.max(...depth) };
}

/** The ways on the picked character's word: each step's node and the one above it. */
function wayTo(code: Code, picked: number): Set<number> {
  const way = new Set<number>([picked]);
  let node = picked;
  code.merges.forEach((m, j) => {
    if (m.left === node || m.right === node) {
      node = code.symbols.length + j;
      way.add(node);
    }
  });
  return way;
}

/**
 * Huffman's tree, the root on top: every step down is one bit, 0 to the left
 * and 1 to the right, so a character stands as many rows down as its word has
 * bits. The commoner a character, the fuller its box. `built` is how many of
 * the pairs have been joined; a character not yet joined stands without a
 * thread, and the pair joined last is drawn bold with its joint share. The
 * picked character's way is marked, its bits beside it.
 */
export function TreeView({
  code,
  built,
  picked,
  onPick,
}: {
  code: Code;
  built: number;
  picked: number;
  onPick?: (index: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = code.symbols.length;
  const whole = built >= code.merges.length;
  const width = Math.max(TREE.width, TREE.left + TREE.right + k * TREE.pitch);
  const place = placed(code);
  const pitch = (width - TREE.left - TREE.right) / k;
  const row = Math.min(44, TREE.rows / Math.max(1, place.deepest));
  const x = (node: number) => TREE.left + (place.x[node] + 0.5) * pitch;
  const y = (node: number) => TREE.top + place.depth[node] * row;
  const height = TREE.top + place.deepest * row + TREE.bottom;
  const way = whole ? wayTo(code, picked) : new Set<number>();
  const last = whole ? null : code.merges[built - 1];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.entropy.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.entropy.tree.bits")}
      </text>
      {Array.from({ length: place.deepest + 1 }, (_, d) => (
        <g key={d}>
          <line
            x1={TREE.left - 8}
            x2={width - TREE.right}
            y1={TREE.top + d * row}
            y2={TREE.top + d * row}
            stroke="currentColor"
            strokeOpacity={0.14}
          />
          <text x={TREE.left - 12} y={TREE.top + d * row + 3} fontSize={10} textAnchor="end" className="fill-current">
            {d}
          </text>
        </g>
      ))}
      {code.merges.slice(0, built).map((m, j) =>
        [m.left, m.right].map((child, side) => {
          const node = k + j;
          const marked = way.has(child) && way.has(node);
          const bold = marked || m === last;
          return (
            <g key={`${j}-${side}`}>
              <line
                x1={x(node)}
                y1={y(node)}
                x2={x(child)}
                y2={y(child)}
                stroke={marked ? hue(PICKED_HUE) : hue(side === 0 ? ZERO_HUE : ONE_HUE)}
                strokeWidth={bold ? 3 : 1.4}
              />
              {(marked || k <= 8) && (
                <text
                  x={(x(node) + x(child)) / 2 + (side === 0 ? -5 : 5)}
                  y={(y(node) + y(child)) / 2 + 2}
                  fontSize={11}
                  fontWeight={700}
                  textAnchor={side === 0 ? "end" : "start"}
                  className="fill-current"
                >
                  {side}
                </text>
              )}
            </g>
          );
        }),
      )}
      {code.symbols.map((symbol, i) => (
        <g
          key={symbol}
          className={onPick ? "cursor-pointer" : undefined}
          onClick={onPick ? () => onPick(i) : undefined}
          aria-hidden
        >
          <rect x={x(i) - pitch / 2} y={y(i) - TREE.box} width={pitch} height={2 * TREE.box + 6} fill="transparent" />
          <rect
            x={x(i) - Math.min(pitch - 1, 22) / 2}
            y={y(i) - TREE.box / 2}
            width={Math.min(pitch - 1, 22)}
            height={TREE.box + 6}
            rx={3}
            fill="var(--bg-surface)"
            stroke={whole && i === picked ? hue(PICKED_HUE) : "currentColor"}
            strokeWidth={whole && i === picked ? 2.5 : 0.8}
          />
          <rect
            x={x(i) - Math.min(pitch - 1, 22) / 2}
            y={y(i) - TREE.box / 2}
            width={Math.min(pitch - 1, 22)}
            height={TREE.box + 6}
            rx={3}
            fill={hue(PICKED_HUE)}
            fillOpacity={0.55 * (code.weights[i] / code.weights[0])}
          />
          <text
            x={x(i)}
            y={y(i) + 7.5}
            fontSize={symbol.length > 1 ? 10 : 12.5}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {shownSymbol(symbol)}
          </text>
        </g>
      ))}
      {last && (
        <g>
          <circle cx={x(k + built - 1)} cy={y(k + built - 1)} r={4} fill="currentColor" />
          <text
            x={x(k + built - 1)}
            y={y(k + built - 1) - 7}
            fontSize={11}
            fontWeight={700}
            textAnchor="middle"
            className="fill-current"
          >
            {`${formatNumber((100 * last.weight) / code.total, 1, locale)} %`}
          </text>
        </g>
      )}
    </svg>
  );
}

/** The code as a list, every character with its word: a press picks it, its way marked in the tree. */
export function WordChips({ code, picked, onPick }: { code: Code; picked: number; onPick: (index: number) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={t("experiments.entropy.words.label")}>
      {code.symbols.map((symbol, i) => (
        <button
          key={symbol}
          type="button"
          aria-pressed={i === picked}
          onClick={() => onPick(i)}
          className={`rounded-md border px-1.5 py-1 font-mono text-xs ${
            i === picked ? "border-current bg-surface-2 font-bold text-primary" : "border-subtle text-secondary"
          }`}
        >
          <span className="font-bold">{shownSymbol(symbol)}</span> {code.words[i] || "–"}
        </button>
      ))}
    </div>
  );
}

/** The text's bits in their own units: the label's line, a line of characters, the most lines a code takes. */
const BITS = { width: 420, side: 6, head: 18, line: 17, gap: 10, lines: 5, least: 60 };

interface Cell {
  symbol: string;
  x: number;
  line: number;
  width: number;
}

/** The characters one after the other, each as wide as its bits, a new line where one no longer fits. */
function laid(characters: readonly string[], bitsOf: (ch: string) => number, unit: number): Cell[] {
  const right = BITS.width - BITS.side;
  let x: number = BITS.side;
  let line = 0;
  return characters.map((symbol) => {
    const width = bitsOf(symbol) * unit;
    if (x + width > right + 0.01) {
      x = BITS.side;
      line += 1;
    }
    const cell = { symbol, x, line, width };
    x += width;
    return cell;
  });
}

/**
 * The text three times, every character as wide as the bits it takes: in words
 * of one length, in Huffman's words, and by its information, log₂(1/p), the
 * width no code of whole words gets below on average. All three to one scale,
 * so the lines saved are the bits saved.
 */
export function BitsView({
  text,
  code,
  even,
  huffman,
  least,
}: {
  text: string;
  code: Code;
  even: number;
  huffman: number;
  least: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const characters = [...text];
  const at = new Map(code.symbols.map((s, i) => [s, i]));
  const index = (ch: string) => at.get(ch) ?? 0;
  // A code's lines never fill to the last bit: a little room, so the widest takes at most `lines`.
  const unit = (BITS.width - 2 * BITS.side) / Math.max(BITS.least, Math.ceil(even / (BITS.lines - 0.4)));
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const rows = [
    { key: "even", bits: n(even), hue: 1, cells: laid(characters, () => code.even, unit) },
    { key: "huffman", bits: n(huffman), hue: 0, cells: laid(characters, (ch) => code.words[index(ch)].length, unit) },
    { key: "least", bits: n(least, 1), hue: 2, cells: laid(characters, (ch) => code.ideal[index(ch)], unit) },
  ];
  const linesOf = (cells: Cell[]) => (cells.length ? cells[cells.length - 1].line + 1 : 1);
  const tops = rows.map((_, r) =>
    rows.slice(0, r).reduce((s, row) => s + BITS.head + linesOf(row.cells) * BITS.line + BITS.gap, 4),
  );
  const height = tops[2] + BITS.head + linesOf(rows[2].cells) * BITS.line + 6;
  return (
    <svg
      viewBox={`0 0 ${BITS.width} ${height}`}
      role="img"
      aria-label={t("experiments.entropy.view_bits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row, r) => (
        <g key={row.key}>
          <text x={BITS.side} y={tops[r] + 12} fontSize={11.5} fontWeight={600} className="fill-current">
            {t(`experiments.entropy.bits.${row.key}`, { bits: row.bits })}
          </text>
          {row.cells.map((cell, i) => (
            <g key={i}>
              <rect
                x={cell.x}
                y={tops[r] + BITS.head + cell.line * BITS.line}
                width={cell.width}
                height={BITS.line - 2}
                fill={hue(row.hue)}
                fillOpacity={0.28}
                stroke="currentColor"
                strokeWidth={0.5}
              />
              {cell.width >= 5 && (
                <text
                  x={cell.x + cell.width / 2}
                  y={tops[r] + BITS.head + cell.line * BITS.line + 11.5}
                  fontSize={11}
                  textAnchor="middle"
                  className="fill-current"
                >
                  {shownSymbol(cell.symbol)}
                </text>
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** The text as Huffman's words write it, one bit after the other with no gaps, and read back from them. */
export function BitsText({ text, code }: { text: string; code: Code }) {
  const { t } = useTranslation();
  const bits = encode(text, code);
  return (
    <div className="space-y-1">
      <p className="text-caption text-muted">{t("experiments.entropy.bits.stream")}</p>
      <p className="max-h-28 overflow-y-auto rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-xs break-all">
        {bits || "–"}
      </p>
      <p className="text-caption text-muted">{t("experiments.entropy.bits.back")}</p>
      <p className="rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-xs break-words">
        {decode(bits, code.total, code)}
      </p>
    </div>
  );
}
