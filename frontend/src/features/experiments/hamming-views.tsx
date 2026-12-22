/**
 * The drawings of the word on an error that gives itself away: `VennView`, `WordView`, `TrickView`.
 *
 * Apart from `hamming-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hamming-sections.tsx`
 * the text below it, `hamming-line-views.tsx` the line's drawings, and this file
 * the word's. Each view's own comment says what it shows. Every bit drawn is the
 * port's (`simulate/hamming.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { CHECKS, DATA, EXTRA, POSITIONS, type Played } from "./simulate/hamming";
import { STAGE, VIEW_FRAME } from "./stage";

/** The circles' hues, one a check, in the order of `CHECKS`. */
export const CIRCLE_HUES = [0, 1, 2] as const;

/** The Venn picture in its own units: each check's circle and where each position sits. */
const VENN = { width: 400, height: 310, r: 82, cell: 36 };
const CENTRES: Record<number, readonly [number, number]> = { 1: [155, 118], 2: [245, 118], 4: [200, 196] };
const SPOTS: Record<number, readonly [number, number]> = {
  1: [110, 95],
  2: [290, 95],
  3: [200, 82],
  4: [200, 248],
  5: [160, 167],
  6: [240, 167],
  7: [200, 144],
  8: [352, 262],
};
/** Where each circle's name stands, and which way it reads. */
const NAMES: Record<number, readonly [number, number, "start" | "end"]> = {
  1: [18, 30, "start"],
  2: [382, 30, "end"],
  4: [112, 268, "end"],
};

const binary = (value: number, digits = 3) => value.toString(2).padStart(digits, "0");

/** A check bit's tint: its own circle's hue, the eighth bit a fourth; a message bit none. */
function tintOf(hue: (i: number) => string, position: number): string | null {
  if (position === EXTRA) return hue(3);
  const check = (CHECKS as readonly number[]).indexOf(position);
  return check >= 0 ? hue(CIRCLE_HUES[check]) : null;
}

/** Whether an element took the focus from the keyboard rather than a click: only
 *  then is its ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** The words a bit's button speaks: its position, its role and its value. */
function bitLabel(t: (key: string, o?: Record<string, string>) => string, position: number, bit: number) {
  const data = (DATA as readonly number[]).indexOf(position);
  const role = data >= 0 ? `d${data + 1}` : `p${position}`;
  return t("experiments.hamming.bit", { position: String(position), role, bit: String(bit) });
}

/** A keyboard's Enter or Space on a bit flips it, as a tap does. */
const onKeys = (flip: () => void) => (e: KeyboardEvent) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  flip();
};

/** One bit's cell: its value, its position small in the corner, a check bit
 *  tinted, a flipped one in the danger tone, the one the receiver flips back
 *  ringed (in the success tone if that mends the word, else the danger tone). */
function Cell({
  x,
  y,
  size,
  position,
  bit,
  flippedHere,
  ring,
  tint,
}: {
  x: number;
  y: number;
  size: number;
  position: number;
  bit: number;
  flippedHere: boolean;
  ring: "good" | "bad" | null;
  tint: string | null;
}) {
  const h = size / 2;
  return (
    <g>
      {ring && (
        <circle
          cx={x}
          cy={y}
          r={h + 7}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeDasharray="5 3"
          className={ring === "good" ? "text-success" : "text-danger"}
        />
      )}
      <rect
        x={x - h}
        y={y - h}
        width={size}
        height={size}
        rx={6}
        fill={tint ?? "var(--bg-surface)"}
        fillOpacity={tint ? 0.3 : 1}
        stroke="currentColor"
        strokeWidth={flippedHere ? 3 : 1.2}
        className={flippedHere ? "text-danger" : undefined}
      />
      <text
        x={x}
        y={y + size * 0.2}
        fontSize={size * 0.55}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
      >
        {bit}
      </text>
      <text x={x - h + 3} y={y - h + 10} fontSize={9} className="fill-current">
        {position}
      </text>
    </g>
  );
}

/**
 * The word in the three circles, as Wikipedia and MacKay draw it: each check's
 * circle holds the positions of its bit (1: 1, 3, 5, 7; 2: 2, 3, 6, 7; 4: 4, 5,
 * 6, 7), the message's bits where two or three meet, each check bit alone in
 * its own. A circle whose count of 1s is odd is dashed in the danger tone and
 * says so. The eighth bit, with it, stands outside all three. A tap or Enter on
 * a bit flips it, as the line would.
 */
export function VennView({ played, onFlip }: { played: Played; onFlip?: (position: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState<number | null>(null);
  const { received, heard, sent } = played;
  const ring = (position: number) =>
    heard.mend === position ? (played.wrong_bits === 0 ? "good" : "bad") : (null as "good" | "bad" | null);
  return (
    <svg
      viewBox={`0 0 ${VENN.width} ${VENN.height}`}
      role={onFlip ? "group" : "img"}
      aria-label={t("experiments.hamming.view_venn")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {CHECKS.map((c, i) => {
        const odd = heard.circles[i] === 1;
        const [cx, cy] = CENTRES[c];
        const [nx, ny, anchor] = NAMES[c];
        return (
          <g key={c} className={odd ? "text-danger" : undefined}>
            <circle
              cx={cx}
              cy={cy}
              r={VENN.r}
              fill={hue(CIRCLE_HUES[i])}
              fillOpacity={0.08}
              stroke={odd ? "currentColor" : hue(CIRCLE_HUES[i])}
              strokeWidth={odd ? 3 : 2}
              strokeDasharray={odd ? "8 5" : undefined}
            />
            <text x={nx} y={ny} fontSize={13} fontWeight={odd ? 700 : 400} textAnchor={anchor} className="fill-current">
              {t(`experiments.hamming.venn.${odd ? "odd" : "even"}`, { check: String(c) })}
            </text>
          </g>
        );
      })}
      {received.map((bit, i) => {
        const position = i + 1;
        const [x, y] = SPOTS[position];
        const flip = () => onFlip?.(position);
        return (
          <g
            key={position}
            role={onFlip ? "button" : undefined}
            tabIndex={onFlip ? 0 : undefined}
            aria-pressed={onFlip ? bit !== sent[i] : undefined}
            aria-label={bitLabel(t, position, bit)}
            className={onFlip ? "cursor-pointer outline-none" : undefined}
            onClick={onFlip ? flip : undefined}
            onKeyDown={onFlip ? onKeys(flip) : undefined}
            onFocus={(e) => setFocused(keyboardFocus(e.currentTarget) ? position : null)}
            onBlur={() => setFocused(null)}
          >
            {focused === position && (
              <rect
                x={x - VENN.cell / 2 - 5}
                y={y - VENN.cell / 2 - 5}
                width={VENN.cell + 10}
                height={VENN.cell + 10}
                rx={8}
                fill="none"
                stroke="currentColor"
                strokeDasharray="4 3"
              />
            )}
            <Cell
              x={x}
              y={y}
              size={VENN.cell}
              position={position}
              bit={bit}
              flippedHere={bit !== sent[i]}
              ring={ring(position)}
              tint={tintOf(hue, position)}
            />
          </g>
        );
      })}
      {received.length === EXTRA && (
        <text x={SPOTS[EXTRA][0]} y={SPOTS[EXTRA][1] + 34} fontSize={11} textAnchor="middle" className="fill-current">
          {t("experiments.hamming.venn.extra", {
            parity: t(`experiments.hamming.venn.${heard.overall ? "odd_short" : "even_short"}`),
          })}
        </text>
      )}
    </svg>
  );
}

/** The word's rows in their own units: the label column, a cell's pitch and size, the rows' tops. */
const WORD = { width: 420, left: 96, pitch: 38, cell: 28, head: 16, rows: [52, 92, 132], foot: 178, height: 190 };

/**
 * The word as a row of bits, three times: as sent, as received (a flipped bit
 * in the danger tone) and as mended (the bit flipped back ringed). Over each
 * column its position, in decimal and binary; the check positions tinted.
 * Under it the checking number in binary and the position it names, and the
 * message read from positions 3, 5, 6 and 7.
 */
export function WordView({ played }: { played: Played }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { sent, received, heard } = played;
  const x = (i: number) => WORD.left + i * WORD.pitch + WORD.pitch / 2;
  const rows = [
    { key: "sent", bits: sent },
    { key: "received", bits: received },
    { key: "mended", bits: heard.corrected },
  ] as const;
  const message = heard.message === null ? null : binary(heard.message, 4);
  const right = heard.message !== null && played.wrong_bits === 0;
  return (
    <svg
      viewBox={`0 0 ${WORD.width} ${WORD.height}`}
      role="img"
      aria-label={t("experiments.hamming.view_word")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sent.map((_, i) => (
        <g key={i}>
          <text x={x(i)} y={WORD.head} fontSize={11} fontWeight={700} textAnchor="middle" className="fill-current">
            {i + 1}
          </text>
          <text x={x(i)} y={WORD.head + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {i + 1 === EXTRA ? "∑" : binary(i + 1)}
          </text>
        </g>
      ))}
      {rows.map(({ key, bits }, r) => (
        <g key={key}>
          <text x={8} y={WORD.rows[r] + 5} fontSize={11} className="fill-current">
            {t(`experiments.hamming.word.${key}`)}
          </text>
          {bits.map((bit, i) => (
            <Cell
              key={i}
              x={x(i)}
              y={WORD.rows[r]}
              size={WORD.cell}
              position={i + 1}
              bit={bit}
              flippedHere={key === "received" && bit !== sent[i]}
              ring={key === "mended" && heard.mend === i + 1 ? (played.wrong_bits === 0 ? "good" : "bad") : null}
              tint={tintOf(hue, i + 1)}
            />
          ))}
        </g>
      ))}
      <text x={8} y={WORD.foot} fontSize={11.5} className="fill-current">
        {t(
          `experiments.hamming.word.${heard.verdict === "refused" ? "refused" : heard.mend !== null ? "names" : "none"}`,
          {
            binary: binary(heard.syndrome),
            position: String(heard.mend ?? heard.syndrome),
          },
        )}
      </text>
      <text
        x={WORD.width - 8}
        y={WORD.foot}
        fontSize={11.5}
        fontWeight={700}
        textAnchor="end"
        className={message === null ? "fill-current" : right ? "fill-current text-success" : "fill-current text-danger"}
      >
        {message === null
          ? t("experiments.hamming.word.no_message")
          : t("experiments.hamming.word.message", { bits: message, mark: right ? "✓" : "✗" })}
      </text>
    </svg>
  );
}

/** The trick's table in its own units: the label column, a column's pitch, the rows' tops. */
const TRICK = { width: 400, left: 104, pitch: 40, rows: [44, 80, 116], cell: 28, height: 176 };
/** The checks from the top row down: 4, 2, 1, so a column reads its position in binary. */
const TRICK_CHECKS = [4, 2, 1] as const;

/**
 * Why the odd circles name the flipped bit: a column for each position 1 to 7,
 * a row for each check, 4 on top; a cell is 1 where the check takes the
 * position, and each column, read from the top, is its position in binary. No
 * two columns are alike, and none is all naughts. The column the checking
 * number names is framed and the rows of the odd circles marked.
 */
export function TrickView({ named, odd }: { named: number; odd: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (position: number) => TRICK.left + (position - 1) * TRICK.pitch + TRICK.pitch / 2;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.hamming.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {named > 0 && (
        <rect
          x={x(named) - TRICK.pitch / 2 + 2}
          y={8}
          width={TRICK.pitch - 4}
          height={TRICK.rows[2] + 24}
          rx={6}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          className="text-danger"
        />
      )}
      {Array.from({ length: POSITIONS }, (_, i) => (
        <text key={i} x={x(i + 1)} y={22} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-current">
          {i + 1}
        </text>
      ))}
      {TRICK_CHECKS.map((c, r) => {
        const hueIndex = CIRCLE_HUES[CHECKS.indexOf(c)];
        const isOdd = odd[CHECKS.indexOf(c)] === 1;
        return (
          <g key={c}>
            <text
              x={8}
              y={TRICK.rows[r] + 4}
              fontSize={11}
              fontWeight={isOdd ? 700 : 400}
              className={isOdd ? "fill-current text-danger" : "fill-current"}
            >
              {t(`experiments.hamming.trick.${isOdd ? "odd" : "check"}`, { check: String(c) })}
            </text>
            {Array.from({ length: POSITIONS }, (_, i) => {
              const on = ((i + 1) & c) !== 0;
              return (
                <g key={i}>
                  <rect
                    x={x(i + 1) - TRICK.cell / 2}
                    y={TRICK.rows[r] - TRICK.cell / 2}
                    width={TRICK.cell}
                    height={TRICK.cell * 0.8}
                    rx={4}
                    fill={on ? hue(hueIndex) : "none"}
                    fillOpacity={on ? 0.7 : 1}
                    stroke="currentColor"
                    strokeOpacity={0.5}
                  />
                  <text
                    x={x(i + 1)}
                    y={TRICK.rows[r] + 2}
                    fontSize={12}
                    fontWeight={on ? 700 : 400}
                    textAnchor="middle"
                    className="fill-current"
                  >
                    {on ? 1 : 0}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <text x={TRICK.width / 2} y={TRICK.height - 14} fontSize={12} textAnchor="middle" className="fill-current">
        {named > 0
          ? t("experiments.hamming.trick.named", { position: String(named), binary: binary(named) })
          : t("experiments.hamming.trick.none")}
      </text>
    </svg>
  );
}
