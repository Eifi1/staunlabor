/**
 * The drawings of the machine of four rules: `TapeView` (the tape, the head and
 * the card in the machine), `WayView` (the tape at one step under the other)
 * and `LapsView` (the champion of five cards, lap after lap).
 *
 * Apart from `turing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `turing-controls.tsx`
 * the cards, `turing-map.tsx` the machines of two cards. Every symbol drawn is
 * the port's (`simulate/turing.ts`).
 */

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { laps, letterOf, REACH, STOP, symbolAt, type Rule, type Walk } from "./simulate/turing";
import { STAGE, VIEW_FRAME } from "./stage";
import { rowOf, type Way } from "./turing-history";

/** A square that says 1, a rule in force, and the ink on both: the same in light and dark mode. */
const ONE = "#f59e0b";
const GLOW = "#fde68a";
const INK = "#1f2937";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const ONE_HUE = 0;
const HEAD_HUE = 3;

/** A rule as the page writes it: what is written, which way, which card. */
export const ruleText = (rule: Rule): string => `${rule.write} ${rule.move > 0 ? "→" : "←"} ${letterOf(rule.card)}`;

/** The tape in its own units: a square's side, its top, and the card under the head. */
const TAPE = { width: 480, height: 158, cell: 36, top: 14, card: 70, cardWidth: 172, cardHeight: 80 };
/** How far from the middle the head goes before the tape moves instead of it. */
const FREE = 5;

/** A square before the start: a tap or Enter turns its symbol over. */
function Square({ x, symbol, label, onTurn }: { x: number; symbol: number; label: string; onTurn?: () => void }) {
  const [focused, setFocused] = useState(false);
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTurn?.();
  };
  const own = onTurn && {
    role: "button",
    tabIndex: 0,
    "aria-pressed": symbol === 1,
    "aria-label": label,
    onClick: onTurn,
    onKeyDown: keys,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  };
  return (
    <g {...own} className={onTurn ? "cursor-pointer outline-none" : undefined}>
      <rect
        x={x}
        y={TAPE.top}
        width={TAPE.cell}
        height={TAPE.cell}
        fill={symbol ? ONE : "var(--bg-surface)"}
        stroke="currentColor"
        strokeWidth={focused ? 3 : 1}
      />
      <text
        x={x + TAPE.cell / 2}
        y={TAPE.top + 25}
        fontSize={20}
        fontWeight={symbol ? 700 : 400}
        fontFamily={MONO}
        textAnchor="middle"
        fill={symbol ? INK : "currentColor"}
        fillOpacity={symbol ? 1 : 0.5}
      >
        {symbol}
      </text>
    </g>
  );
}

/** The card in the machine: its letter, its two rules, the one in force lit; or that the machine has stopped. */
function CardInside({ x, cards, card, read }: { x: number; cards: readonly Rule[]; card: number; read: number }) {
  const { t } = useTranslation();
  const middle = TAPE.card + TAPE.cardHeight / 2;
  return (
    <g>
      <rect
        x={x}
        y={TAPE.card}
        width={TAPE.cardWidth}
        height={TAPE.cardHeight}
        rx={8}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={x + 24} y={middle + 11} fontSize={32} fontWeight={700} textAnchor="middle" className="fill-current">
        {letterOf(card)}
      </text>
      {card === STOP ? (
        <text x={x + 106} y={middle + 6} fontSize={17} textAnchor="middle" className="fill-current">
          {t("experiments.turing.tape.halt")}
        </text>
      ) : (
        [0, 1].map((symbol) => {
          const y = TAPE.card + 8 + symbol * 32;
          const lit = symbol === read;
          return (
            <g key={symbol}>
              {lit && <rect x={x + 46} y={y} width={118} height={31} rx={6} fill={GLOW} />}
              <text
                x={x + 105}
                y={y + 22}
                fontSize={18}
                fontWeight={lit ? 700 : 400}
                fontFamily={MONO}
                textAnchor="middle"
                fill={lit ? INK : "currentColor"}
              >
                {`${symbol}: ${ruleText(cards[2 * card + symbol])}`}
              </text>
            </g>
          );
        })
      )}
    </g>
  );
}

/**
 * The tape as far as the frame shows it, the head over one square, and under it
 * the card in the machine. The head goes to and fro near the middle; further
 * out the tape moves instead. Before the start the squares near the head can be
 * turned from 0 to 1.
 */
export function TapeView({
  walk,
  cards,
  onTurn,
}: {
  walk: Walk;
  cards: readonly Rule[];
  onTurn?: (at: number) => void;
}) {
  const { t } = useTranslation();
  const away = Math.sign(walk.at) * Math.max(0, Math.abs(walk.at) - FREE);
  const xOf = (at: number) => TAPE.width / 2 + (at - away - 0.5) * TAPE.cell;
  const middle = xOf(walk.at) + TAPE.cell / 2;
  const box = Math.max(6, Math.min(TAPE.width - TAPE.cardWidth - 6, middle - TAPE.cardWidth / 2));
  const foot = TAPE.top + TAPE.cell;
  return (
    <svg
      viewBox={`0 0 ${TAPE.width} ${TAPE.height}`}
      role={onTurn ? "group" : "img"}
      aria-label={t("experiments.turing.view_tape")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: 2 * REACH + 3 }, (_, i) => away + i - REACH - 1).map((at) => {
        const symbol = symbolAt(walk, at);
        return (
          <Square
            key={at}
            x={xOf(at)}
            symbol={symbol}
            label={t("experiments.turing.tape.square", { at: String(at).replace("-", "−"), symbol })}
            onTurn={onTurn && Math.abs(at) <= REACH ? () => onTurn(at) : undefined}
          />
        );
      })}
      <rect
        x={xOf(walk.at) + 1}
        y={TAPE.top + 1}
        width={TAPE.cell - 2}
        height={TAPE.cell - 2}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        pointerEvents="none"
      />
      <path d={`M${middle} ${foot + 3} l11 ${TAPE.card - foot - 2} h-22 z`} className="fill-current" />
      <CardInside x={box} cards={cards} card={walk.card} read={symbolAt(walk, walk.at)} />
    </svg>
  );
}

// ── the way so far ───────────────────────────────────────────────────────────

/** The picture's pixels, and the largest square of the tape in it. */
const PICTURE = { width: 720, height: 390, cell: 26 };

type Colour = readonly [number, number, number];
const colourOf = (hex: string): Colour => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Rows of the tape under one another, the first at the top: a one full, a
 *  square visited faint, the head in its own colour where it can be seen.
 *  Where several squares share a pixel, it shows how many of them say 1. */
function paint(canvas: HTMLCanvasElement | null, way: Way, ones: readonly number[], one: Colour, head: Colour) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return;
  const { width, height } = PICTURE;
  const now = rowOf(way.walk, ones);
  const rows = way.walk.steps === (way.rows.length - 1) * way.every ? way.rows : [...way.rows, now];
  const across = Math.min(PICTURE.cell, width / now.cells.length);
  const down = Math.min(PICTURE.cell, height / rows.length);
  const start = (width - across * now.cells.length) / 2;
  const image = ctx.createImageData(width, height);
  const gap = Math.min(across, down) >= 5 ? 1 : 0;
  rows.forEach((row, r) => {
    const [top, foot] = [Math.round(r * down), Math.round((r + 1) * down) - gap];
    for (let x = 0; x < width; x++) {
      const first = (x - start) / across + now.from - row.from;
      const square = Math.floor(first);
      if (square < 0 || square >= row.cells.length) continue;
      if (gap && first - square < 1 / across) continue;
      let said = 0;
      const next = Math.max(square + 1, Math.min(row.cells.length, Math.floor(first + 1 / across)));
      for (let k = square; k < next; k++) said += row.cells[k];
      const here = across >= 3 && square + row.from === row.at;
      const [red, green, blue] = here ? head : one;
      const alpha = here ? 255 : 26 + Math.round((229 * said) / (next - square));
      for (let y = top; y < foot || y === top; y++) {
        const p = 4 * (y * width + x);
        image.data[p] = red;
        image.data[p + 1] = green;
        image.data[p + 2] = blue;
        image.data[p + 3] = alpha;
      }
    }
  });
  ctx.putImageData(image, 0, 0);
}

/** The machine's whole way in one picture, time running down. */
export function WayView({ way, ones }: { way: Way; ones: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [one, head] = [hue(ONE_HUE), hue(HEAD_HUE)];
  useEffect(() => paint(canvas.current, way, ones, colourOf(one), colourOf(head)), [way, ones, one, head]);
  return (
    <div className={`${VIEW_FRAME} p-2`}>
      <canvas
        ref={canvas}
        width={PICTURE.width}
        height={PICTURE.height}
        role="img"
        aria-label={t("experiments.turing.view_way")}
        className={`mx-auto block w-full object-contain ${STAGE.wide}`}
        style={{ aspectRatio: `${PICTURE.width} / ${PICTURE.height}` }}
      />
    </div>
  );
}

// ── the champion's laps ──────────────────────────────────────────────────────

const LAPS = { width: 480, height: 190, foot: 158, left: 9, pitch: 31, bar: 24, tall: 128 };

/** The ones at the start of every lap, on a logarithmic scale, and what is
 *  left of each number after dividing by three: the first 2 ends it. */
export function LapsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const all = laps();
  const most = Math.log10(all[all.length - 1].n + 1);
  return (
    <svg
      viewBox={`0 0 ${LAPS.width} ${LAPS.height}`}
      role="img"
      aria-label={t("experiments.turing.view_laps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {all.map(({ n }, i) => {
        const x = LAPS.left + i * LAPS.pitch;
        const tall = (LAPS.tall * Math.log10(n + 1)) / most;
        const rest = n % 3;
        return (
          <g key={n}>
            <rect
              x={x}
              y={LAPS.foot - tall}
              width={LAPS.bar}
              height={tall}
              fill={hue(rest === 2 ? HEAD_HUE : ONE_HUE)}
              fillOpacity={rest === 2 ? 1 : 0.6}
            />
            <text x={x + 12} y={LAPS.foot - tall - 5} fontSize={10} textAnchor="middle" className="fill-current">
              {n}
            </text>
            <text
              x={x + 12}
              y={LAPS.foot + 20}
              fontSize={15}
              fontWeight={rest === 2 ? 700 : 400}
              fontFamily={MONO}
              textAnchor="middle"
              className="fill-current"
            >
              {rest}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
