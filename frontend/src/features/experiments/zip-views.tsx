/**
 * The drawings of shorter without loss: `TextView`, `FileLine`, `Bars`, `CourseView`.
 *
 * Apart from `zip-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `zip-sections.tsx` the
 * text below it, and this file the text with its repeats, the file written out,
 * the bars of what each way takes, and the trick's chart. Every pointer and
 * every bit drawn is the port's (`simulate/zip.ts`).
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Packed, Token } from "./simulate/zip";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: what a pointer copies, and where it copies from. */
const COPY_HUE = 0;
const FROM_HUE = 3;

/** A character of the text and where its bytes stand. */
export interface Letter {
  shown: string;
  at: number;
  bytes: number;
}

/** A character as the drawings write it: the space as "␣", a control character as "·". */
function shownLetter(ch: string): string {
  if (ch === " ") return "␣";
  const code = ch.codePointAt(0) ?? 0;
  return code < 32 || (code >= 127 && code < 160) ? "·" : ch;
}

/** The text's characters, each with its place among the bytes. */
export function lettersOf(text: string): Letter[] {
  const encoder = new TextEncoder();
  let at = 0;
  return [...text].map((ch) => {
    const bytes = encoder.encode(ch).length;
    const letter = { shown: shownLetter(ch), at, bytes };
    at += bytes;
    return letter;
  });
}

/** The text in its own units: characters a line, a line's pitch, a cell's height. */
const TEXT = { width: 420, side: 6, columns: 30, top: 8, pitch: 24, cell: 19 };

/** Whether the byte `at` is one that `token` copies from. */
const isSource = (token: Token | null, at: number) =>
  token !== null &&
  token.back > 0 &&
  at >= token.at - token.back &&
  at < token.at - token.back + Math.min(token.back, token.length);

/**
 * The text, a cell a character. What the file writes out stands plain, what a
 * pointer copies is tinted, a bar where each copy begins. The pointer picked
 * is drawn full, the piece it copies from in a dashed frame of another hue.
 * `built` is how many of the file's tokens have been read; what comes later
 * stands as empty cells. A character belongs to the token its first byte does.
 */
export function TextView({
  letters,
  file,
  built,
  picked,
  onPick,
}: {
  letters: readonly Letter[];
  file: Packed;
  built: number;
  picked: number | null;
  onPick?: (token: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const width = (TEXT.width - 2 * TEXT.side) / TEXT.columns;
  const lines = Math.max(1, Math.ceil(letters.length / TEXT.columns));
  const marked = picked === null ? null : file.tokens[picked];
  const owners = ownersOf(letters, file.tokens);
  return (
    <svg
      viewBox={`0 0 ${TEXT.width} ${2 * TEXT.top + lines * TEXT.pitch - (TEXT.pitch - TEXT.cell)}`}
      role="img"
      aria-label={t("experiments.zip.view_text")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {letters.map((letter, i) => {
        const x = TEXT.side + (i % TEXT.columns) * width;
        const y = TEXT.top + Math.floor(i / TEXT.columns) * TEXT.pitch;
        const owner = owners[i];
        const token = file.tokens[owner];
        const read = owner < built;
        const copied = read && token.back > 0;
        const first = copied && (i === 0 || owners[i - 1] !== owner);
        const from = read && isSource(marked, letter.at);
        return (
          <g
            key={i}
            aria-hidden
            className={copied && onPick ? "cursor-pointer" : undefined}
            onClick={copied && onPick ? () => onPick(owner) : undefined}
          >
            <rect
              x={x}
              y={y}
              width={width}
              height={TEXT.cell}
              fill={copied ? hue(COPY_HUE) : "transparent"}
              fillOpacity={owner === picked ? 0.5 : 0.18}
              stroke="currentColor"
              strokeOpacity={read ? 0.12 : 0.3}
              strokeWidth={0.6}
            />
            {first && <rect x={x} y={y} width={2} height={TEXT.cell} fill={hue(COPY_HUE)} />}
            {from && (
              <rect
                x={x + 1}
                y={y + 1}
                width={width - 2}
                height={TEXT.cell - 2}
                fill="none"
                stroke={hue(FROM_HUE)}
                strokeWidth={1.6}
                strokeDasharray="3 2"
              />
            )}
            {read && (
              <text x={x + width / 2} y={y + 13.5} fontSize={12} textAnchor="middle" fill="var(--text-primary)">
                {letter.shown}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** For each character the token its first byte belongs to. */
function ownersOf(letters: readonly Letter[], tokens: readonly Token[]): number[] {
  let token = 0;
  return letters.map((letter) => {
    while (token + 1 < tokens.length && tokens[token + 1].at <= letter.at) token += 1;
    return token;
  });
}

/** A piece of the file: written-out characters, or the number of a pointer. */
type Piece = { written: string } | { token: number };

/** The first `built` tokens as pieces: a run of bytes as its characters, a byte
 *  whose character a pointer cuts in two in hexadecimal. */
function piecesOf(letters: readonly Letter[], data: readonly number[], tokens: readonly Token[], built: number) {
  const at = new Map(letters.map((letter) => [letter.at, letter]));
  const out: Piece[] = [];
  let i = 0;
  while (i < built) {
    if (tokens[i].back) {
      out.push({ token: i });
      i += 1;
      continue;
    }
    let written = "";
    while (i < built && !tokens[i].back) {
      const letter = at.get(tokens[i].at);
      const whole = letter ? tokens.slice(i, Math.min(built, i + letter.bytes)) : [];
      if (letter && whole.length === letter.bytes && whole.every((token) => !token.back)) {
        written += letter.shown;
        i += letter.bytes;
      } else {
        written += `‹${data[tokens[i].at].toString(16).toUpperCase().padStart(2, "0")}›`;
        i += 1;
      }
    }
    out.push({ written });
  }
  return out;
}

/** What stands in the file: the characters written out, and in their places the
 *  pointers, how far back and how many bytes; a press picks one. */
export function FileLine({
  letters,
  data,
  file,
  built,
  picked,
  onPick,
}: {
  letters: readonly Letter[];
  data: readonly number[];
  file: Packed;
  built: number;
  picked: number | null;
  onPick: (token: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <div className="space-y-1">
      <p className="text-caption text-muted">{t("experiments.zip.file.title")}</p>
      <div
        role="group"
        aria-label={t("experiments.zip.file.title")}
        className="rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-sm leading-8 break-all text-primary"
      >
        {piecesOf(letters, data, file.tokens, built).map((piece, i) => {
          if ("written" in piece) return <Fragment key={i}>{piece.written}</Fragment>;
          const token = file.tokens[piece.token];
          return (
            <button
              key={i}
              type="button"
              aria-pressed={piece.token === picked}
              aria-label={t("experiments.zip.file.pointer", { back: n(token.back), length: n(token.length) })}
              onClick={() => onPick(piece.token)}
              className={`mx-0.5 rounded-md border px-1.5 text-xs leading-6 whitespace-nowrap ${
                piece.token === picked ? "border-current font-bold" : "border-subtle text-secondary"
              }`}
            >
              {`←${n(token.back)} ×${n(token.length)}`}
            </button>
          );
        })}
      </div>
      <p className="text-caption text-muted">{t("experiments.zip.file.caption")}</p>
    </div>
  );
}

/** A bar: its words with the bytes in them, the bytes, its hue, and the part of them that is the table. */
interface Bar {
  key: string;
  label: string;
  bytes: number;
  hue: number;
  table?: number;
}

/** The bars in their own units: a label's line over each bar. */
const BARS = { width: 420, side: 8, top: 6, label: 14, bar: 13, pitch: 38 };

/** Files side by side, each a bar as long as its bytes, all to one scale. */
export function Bars({ label, bars }: { label: string; bars: readonly Bar[] }) {
  const hue = useChartHue();
  const most = Math.max(1, ...bars.map((bar) => bar.bytes));
  const long = (bytes: number) => (bytes / most) * (BARS.width - 2 * BARS.side);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.top + bars.length * BARS.pitch}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {bars.map((bar, i) => {
        const y = BARS.top + i * BARS.pitch;
        return (
          <g key={bar.key}>
            <text x={BARS.side} y={y + 10} fontSize={11.5} fontWeight={600} className="fill-current">
              {bar.label}
            </text>
            <rect
              x={BARS.side}
              y={y + BARS.label}
              width={long(bar.bytes)}
              height={BARS.bar}
              rx={2}
              fill={hue(bar.hue)}
              fillOpacity={0.55}
            />
            {bar.table ? (
              <rect
                x={BARS.side}
                y={y + BARS.label}
                width={long(bar.table)}
                height={BARS.bar}
                rx={2}
                fill={hue(bar.hue)}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units. */
const COURSE = { width: 400, height: 250, left: 40, right: 388, base: 212, top: 24 };

/** A round step for an axis with about four marks up to `most`. */
function stepOf(most: number): number {
  const rough = Math.max(1, most / 4);
  const ten = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((f) => f * ten).find((step) => step >= rough) ?? rough;
}

/**
 * How the file grows as the text is read: along the axis the text's bytes,
 * upwards the file's. The dashed line is a text written out, a byte a byte;
 * where a pointer copies, the file's line runs nearly level.
 */
export function CourseView({ file, raw }: { file: Packed; raw: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ends: [number, number][] = [[0, file.head / 8]];
  let bits = file.head;
  file.tokens.forEach((token, i) => {
    bits += file.spent[i];
    ends.push([token.at + token.length, bits / 8]);
  });
  const highest = Math.max(raw, bits / 8);
  const x = (v: number) => COURSE.left + (v / raw) * (COURSE.right - COURSE.left);
  const y = (v: number) => COURSE.base - (v / highest) * (COURSE.base - COURSE.top);
  const marks = (most: number) => {
    const step = stepOf(most);
    return Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  };
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.zip.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {marks(highest).map((m) => (
        <g key={m}>
          <line x1={COURSE.left} x2={COURSE.right} y1={y(m)} y2={y(m)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={COURSE.left - 6} y={y(m) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {n(m)}
          </text>
        </g>
      ))}
      {marks(raw).map((m) => (
        <text key={m} x={x(m)} y={COURSE.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {n(m)}
        </text>
      ))}
      <line x1={COURSE.left} x2={COURSE.right} y1={COURSE.base} y2={COURSE.base} stroke="currentColor" />
      <line x1={COURSE.left} x2={COURSE.left} y1={COURSE.base} y2={COURSE.top} stroke="currentColor" />
      <line x1={x(0)} y1={y(0)} x2={x(raw)} y2={y(raw)} stroke={hue(2)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline
        points={ends.map(([read, spent]) => `${x(read).toFixed(1)},${y(spent).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(COPY_HUE)}
        strokeWidth={2.5}
      />
      <text x={4} y={13} fontSize={10.5} className="fill-current">
        {t("experiments.zip.course.axis_file")}
      </text>
      <text x={COURSE.right} y={COURSE.height - 8} fontSize={10.5} textAnchor="end" className="fill-current">
        {t("experiments.zip.course.axis_text")}
      </text>
    </svg>
  );
}
