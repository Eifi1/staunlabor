/**
 * The drawings of the password page: `StrengthView`, `PiecesView`, and how a time and a large number are written.
 *
 * Apart from `password-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `password-sections.tsx` the text below it. Every width drawn is the port's (`simulate/password.ts`); the letters and words in the
 * blocks are fixed examples and are not drawn by lot, so that nobody takes one for a password of his own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CASES,
  DIGITS,
  SETS,
  SIGNS,
  WORDS,
  YEAR_S,
  type Kind,
  type PasswordFigures,
  type Setup,
} from "./simulate/password";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** One decimal below ten, none from there on. */
const digitsOf = (value: number) => (value < 9.95 ? 1 : 0);

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** From here on a number is written with a power of ten. */
const MOST_WRITTEN = 1e6;

/** A number of any size: "1.7", "4664", "4.8·10²⁷". */
export function largeText(value: number, locale: string): string {
  if (value < MOST_WRITTEN) return formatNumber(value, digitsOf(value), locale);
  let power = Math.floor(Math.log10(value));
  // 9.96 would be written 10.0.
  if (value / 10 ** power >= 9.95) power += 1;
  const raised = [...String(power)].map((digit) => SUPERSCRIPTS[Number(digit)]).join("");
  return `${formatNumber(value / 10 ** power, 1, locale)}·10${raised}`;
}

/** The units a time is written in and their size, s; Intl has their words in every language. */
const UNITS = [
  ["year", YEAR_S],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
] as const;

function inUnits(value: number, unit: string, digits: number, locale: string): string {
  const words = new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "long",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return words.format(value).replaceAll(" ", NBSP);
}

/** The words for times: "20 years", "2.4 million years", "less than a second". */
export function useTimeText(): (seconds: number) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const long = (key: string, value: number) =>
    t(`experiments.password.time.${key}`, { number: formatNumber(value, digitsOf(value), locale) });
  return (seconds) => {
    const years = seconds / YEAR_S;
    if (years >= 1e12) return t("experiments.password.time.years", { number: largeText(years, locale) });
    if (years >= 1e9) return long("billions", years / 1e9);
    if (years >= 1e6) return long("millions", years / 1e6);
    const [unit, size] = UNITS.find(([, one]) => seconds >= one) ?? ["", 0];
    if (!unit) return t("experiments.password.time.under");
    const value = seconds / size;
    return inUnits(value, unit, digitsOf(value), locale);
  };
}

/** The view in its own units: a bar for each recipe, `per` of them a bit, the marked times under the last one. */
const VIEW = {
  width: 520,
  height: 278,
  left: 12,
  per: 4.68,
  row: 74,
  name: 24,
  bar: 34,
  high: 30,
  marks: 248,
} as const;
/** A block narrower than this stays without its letter. */
const LETTERED = 12;

/** Fixed examples, as long as the longest password of each set. */
const LETTERS: Readonly<Record<Kind, string>> = {
  digits: "7302951846381570",
  lower: "qmzvkxhwbtgfrjyp",
  lower_digits: "q7mzv2kxh9wbt4gf",
  letters_digits: "Q7mzV2kXh9wBt4Gf",
  all: "k#T7w)Qm2&xR9;dZ",
};
const HABIT_DIGITS = "1234";
const HABIT_SIGN = "!";

interface Block {
  bits: number;
  letters: string;
}

const BITS = { word: Math.log2(WORDS), digit: Math.log2(DIGITS), sign: Math.log2(SIGNS), capital: Math.log2(CASES) };

/** The three passwords cut into their pieces, each as wide as the bits it brings. */
function rowsOf(setup: Setup, shown: PasswordFigures, words: readonly string[], habit: string) {
  const { kind, length, words: number, digits } = setup;
  const characters: Block[] = [...LETTERS[kind].slice(0, length)].map((letters) => ({
    bits: Math.log2(SETS[kind]),
    letters,
  }));
  const drawn: Block[] = Array.from({ length: number }, (_, k) => ({ bits: BITS.word, letters: words[k] ?? "" }));
  const usual: Block[] = [
    { bits: BITS.word, letters: habit },
    { bits: BITS.capital, letters: "" },
    ...[...HABIT_DIGITS.slice(0, digits)].map((letters) => ({ bits: BITS.digit, letters })),
    { bits: BITS.sign, letters: HABIT_SIGN },
  ];
  return [
    { key: "words", blocks: drawn, strength: shown.words },
    { key: "characters", blocks: characters, strength: shown.characters },
    { key: "habit", blocks: usual, strength: shown.habit },
  ];
}

/** One password: its name and time over a bar of blocks. */
function Bar({ name, time, blocks, hue }: { name: string; time: string; blocks: Block[]; hue: string }) {
  const starts = blocks.reduce<number[]>((at, { bits }) => [...at, at[at.length - 1] + bits * VIEW.per], [VIEW.left]);
  return (
    <>
      <text x={VIEW.left} y={VIEW.name} fontSize={15} className="fill-current">
        {name}
      </text>
      <text
        x={VIEW.width - VIEW.left}
        y={VIEW.name}
        fontSize={15}
        fontWeight={700}
        textAnchor="end"
        className="fill-current"
      >
        {time}
      </text>
      {blocks.map(({ bits, letters }, k) => (
        <g key={k}>
          <rect
            data-testid="piece"
            x={starts[k]}
            y={VIEW.bar}
            width={bits * VIEW.per}
            height={VIEW.high}
            fill={hue}
            fillOpacity={0.25}
            stroke={hue}
            strokeWidth={1.5}
          />
          {bits * VIEW.per >= LETTERED && (
            <text
              x={starts[k] + (bits * VIEW.per) / 2}
              y={VIEW.bar + 20}
              fontSize={14}
              textAnchor="middle"
              className="fill-current"
            >
              {letters}
            </text>
          )}
        </g>
      ))}
    </>
  );
}

/** The marked times' words and rows: neighbours stand on different lines, so that they stay clear of each other. */
const MARKS = [
  { unit: "second", line: 0 },
  { unit: "day", line: 1 },
  { unit: "year", line: 0 },
  { key: "million", line: 0 },
  { key: "universe", line: 1 },
] as const;
/** Right of this a mark's words end at the frame instead of standing under it. */
const LAST_CENTRED = 445;

/** Three passwords in blocks, the wider the more work for the thief, and how far he comes in a second, a day, a year. */
export function StrengthView({ setup, shown }: { setup: Setup; shown: PasswordFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const time = useTimeText();
  const rows = rowsOf(
    setup,
    shown,
    t("experiments.password.examples.words").split(" "),
    t("experiments.password.examples.habit"),
  );
  const marks = MARKS.map((mark, k) => ({
    line: mark.line,
    x: VIEW.left + shown.marks[k] * VIEW.per,
    words: "unit" in mark ? inUnits(1, mark.unit, 0, locale) : t(`experiments.password.marks.${mark.key}`),
  })).filter(({ x }) => x <= VIEW.width - VIEW.left);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.password.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, blocks, strength }, row) => {
        const end = VIEW.left + strength.bits * VIEW.per;
        return (
          <g key={key} transform={`translate(0 ${VIEW.row * row})`}>
            <Bar
              name={t(`experiments.password.rows.${key}`)}
              time={time(strength.mean_s)}
              blocks={blocks}
              hue={hue(row)}
            />
            {marks.map(({ x, words }) => (
              // Beside the bar the mark crosses the whole row, under it only the gap: no line through a word.
              <path
                key={words}
                d={`M${x},${x > end ? VIEW.bar : VIEW.bar + VIEW.high + 2} V${VIEW.bar + VIEW.high + 9}`}
                stroke="currentColor"
                strokeDasharray="3 3"
              />
            ))}
          </g>
        );
      })}
      {marks.map(({ x, words, line }) => (
        <text
          key={words}
          x={x > LAST_CENTRED && line === 1 ? VIEW.width - VIEW.left : x}
          y={VIEW.marks + 20 * line}
          fontSize={14}
          textAnchor={x > LAST_CENTRED && line === 1 ? "end" : "middle"}
          className="fill-current"
        >
          {words}
        </text>
      ))}
    </svg>
  );
}

/** The chart in its own units: a name and its factor over each bar, the bar as long as the piece's bits. */
const CHART = { width: 340, left: 10, long: 320, row: 34 } as const;
const PIECES = [
  ["capital", CASES],
  ["digit", DIGITS],
  ["letter", SETS.lower],
  ["sign", SIGNS],
  ["character", SETS.all],
  ["word", WORDS],
] as const;

/** What one more piece of each sort multiplies the thief's work by. */
export function PiecesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.row * PIECES.length + 8}`}
      role="img"
      aria-label={t("experiments.password.pieces.view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PIECES.map(([key, factor], k) => (
        <g key={key} transform={`translate(${CHART.left} ${6 + CHART.row * k})`}>
          <text y={12} fontSize={12} className="fill-current">
            {t(`experiments.password.pieces.${key}`)}
          </text>
          <text x={CHART.long} y={12} fontSize={12} fontWeight={700} textAnchor="end" className="fill-current">
            {`×${NBSP}${formatNumber(factor, 0, locale)}`}
          </text>
          <rect
            y={18}
            width={(CHART.long * Math.log2(factor)) / Math.log2(WORDS)}
            height={8}
            rx={2}
            fill={hue(key === "word" ? 0 : 1)}
          />
        </g>
      ))}
    </svg>
  );
}
