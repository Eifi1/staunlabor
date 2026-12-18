/**
 * The drawings of Caesar's shift: `WheelView`, `TextsView`, `ProfileView`, `ChiView`.
 *
 * Apart from `caesar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `caesar-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number in them is the port's (`simulate/caesar.ts`).
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { ALPHABET, LETTERS } from "./simulate/caesar";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wheel in its own units: the plain ring outside, the cipher ring inside. */
const WHEEL = { size: 260, c: 130, outer: 112, plain: 101, middle: 88, cipher: 76, inner: 62 };
const STEP_DEG = 360 / LETTERS;
/** The hues: the marked pair, the text used for the crack, the guess, the truth. */
export const MARK_HUE = 4;
export const USED_HUE = 0;
const GUESS_HUE = 2;
const TRUTH_HUE = 4;

const capital = (i: number) => ALPHABET[i].toUpperCase();

/** A point at `deg` clockwise from the top, `r` from the middle. */
function at(deg: number, r: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [WHEEL.c + r * Math.sin(rad), WHEEL.c - r * Math.cos(rad)];
}

/**
 * The wheel: the plain alphabet round the outer ring, the cipher's inside it,
 * turned by `turn` places (a whole number at rest, between two while the
 * preview turns it), so every plain letter stands over the one it becomes.
 * `mark` (a plain letter) and its cipher letter are coloured.
 */
export function WheelView({ turn, mark }: { turn: number; mark: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const markedCipher = (mark + Math.round(turn)) % LETTERS;
  return (
    <svg
      viewBox={`0 0 ${WHEEL.size} ${WHEEL.size}`}
      role="img"
      aria-label={t("experiments.caesar.view_wheel")}
      className={`${VIEW_FRAME} mx-auto aspect-square ${STAGE.wide} max-w-xs`}
    >
      <circle cx={WHEEL.c} cy={WHEEL.c} r={WHEEL.outer} fill="none" stroke="currentColor" />
      <circle cx={WHEEL.c} cy={WHEEL.c} r={WHEEL.middle} fill="none" stroke="currentColor" />
      <circle cx={WHEEL.c} cy={WHEEL.c} r={WHEEL.inner} fill="none" stroke="currentColor" />
      {Array.from({ length: LETTERS }, (_, j) => {
        const [x1, y1] = at((j + 0.5) * STEP_DEG, WHEEL.middle);
        const [x2, y2] = at((j + 0.5) * STEP_DEG, WHEEL.outer);
        return <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.4} />;
      })}
      {Array.from({ length: LETTERS }, (_, j) => {
        const [x, y] = at(j * STEP_DEG, WHEEL.plain);
        const marked = j === mark;
        return (
          <text
            key={`p${j}`}
            x={x}
            y={y}
            fontSize={13}
            textAnchor="middle"
            dominantBaseline="central"
            fill={marked ? hue(MARK_HUE) : "currentColor"}
            fontWeight={marked ? 700 : 400}
          >
            {ALPHABET[j]}
          </text>
        );
      })}
      <g>
        {Array.from({ length: LETTERS }, (_, i) => {
          const [x, y] = at((i - turn) * STEP_DEG, WHEEL.cipher);
          const marked = i === markedCipher;
          return (
            <text
              key={`c${i}`}
              x={x}
              y={y}
              fontSize={12}
              textAnchor="middle"
              dominantBaseline="central"
              fill={marked ? hue(MARK_HUE) : "currentColor"}
              fontWeight={marked ? 700 : 500}
              className={marked ? undefined : "fill-current"}
            >
              {capital(i)}
            </text>
          );
        })}
      </g>
      <text
        x={WHEEL.c}
        y={WHEEL.c}
        fontSize={22}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-current"
      >
        {Math.round(turn) % LETTERS}
      </text>
    </svg>
  );
}

/**
 * The cipher and the text the guess reads it as, the letters that went into
 * the count coloured and the rest dimmed: `used` is how many of the text's
 * letters were counted.
 */
export function TextsView({
  cipher,
  read,
  used,
  guess,
}: {
  cipher: string;
  read: string;
  used: number;
  guess: number;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.play.${key}`, values);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <MarkedText label={p("cipher")} text={cipher} used={used} />
      <MarkedText label={p("read", { shift: guess })} text={read} used={used} />
    </div>
  );
}

/** A text in a box, its first `used` letters (and what stands between them) set apart from the rest. */
function MarkedText({ label, text, used }: { label: string; text: string; used: number }) {
  let seen = 0;
  let cut = text.length;
  for (let i = 0; i < text.length; i++) {
    if (/[a-z]/i.test(text[i])) seen += 1;
    if (seen === used) {
      cut = i + 1;
      break;
    }
  }
  return (
    <figure className="space-y-1">
      <figcaption className="text-caption text-muted">{label}</figcaption>
      <p className="max-h-36 overflow-y-auto rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-sm break-words">
        <span className="font-semibold text-primary">{text.slice(0, cut)}</span>
        <span className="text-muted">{text.slice(cut)}</span>
      </p>
    </figure>
  );
}

/** The bar charts in their own units: 26 columns from `left` to `right`. */
const BARS = { width: 360, height: 150, left: 10, right: 350, top: 12, base: 128 };
const colX = (i: number) => BARS.left + ((i + 0.5) * (BARS.right - BARS.left)) / LETTERS;
const COL_W = ((BARS.right - BARS.left) / LETTERS) * 0.7;

/**
 * The cipher's letters, each a bar as tall as its share of those counted, and
 * the language's shares as dots, turned by the guess: where bars and dots
 * agree, the guess is the shift.
 */
export function ProfileView({
  counted,
  shares,
  guess,
}: {
  counted: readonly number[];
  shares: readonly number[];
  guess: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = counted.reduce((a, b) => a + b, 0);
  const seen = counted.map((x) => (n ? x / n : 0));
  const expected = seen.map((_, i) => shares[(i - guess + LETTERS) % LETTERS]);
  const top = Math.max(0.2, ...seen, ...expected);
  const y = (share: number) => BARS.base - (share / top) * (BARS.base - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.caesar.view_profile")}
      className={`${VIEW_FRAME} max-h-[40svh]`}
    >
      <line x1={BARS.left} y1={BARS.base} x2={BARS.right} y2={BARS.base} stroke="currentColor" />
      {seen.map((s, i) => (
        <g key={i}>
          <rect
            x={colX(i) - COL_W / 2}
            y={y(s)}
            width={COL_W}
            height={BARS.base - y(s)}
            fill={hue(USED_HUE)}
            fillOpacity={0.75}
          />
          <circle cx={colX(i)} cy={y(expected[i])} r={2.6} fill={hue(MARK_HUE)} />
          <text x={colX(i)} y={BARS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {capital(i)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * χ² for each of the 26 shifts, a bar each: the shortest is the guess
 * (coloured), the true shift marked with a triangle under its bar.
 */
export function ChiView({ chi, tied, truth }: { chi: readonly number[]; tied: readonly number[]; truth: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = Math.max(...chi);
  const y = (v: number) => BARS.base - (v / most) * (BARS.base - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.caesar.view_chi")}
      className={`${VIEW_FRAME} max-h-[40svh]`}
    >
      <line x1={BARS.left} y1={BARS.base} x2={BARS.right} y2={BARS.base} stroke="currentColor" />
      {chi.map((v, k) => {
        const best = tied.includes(k);
        return (
          <g key={k}>
            <rect
              x={colX(k) - COL_W / 2}
              y={Math.min(y(v), BARS.base - 1.5)}
              width={COL_W}
              height={Math.max(BARS.base - y(v), 1.5)}
              fill={best ? hue(GUESS_HUE) : "currentColor"}
              fillOpacity={best ? 1 : 0.35}
            />
            {/* The guess's bar is often a sliver: a dot over it says where it is. */}
            {best && <circle cx={colX(k)} cy={Math.min(y(v), BARS.base - 1.5) - 6} r={3} fill={hue(GUESS_HUE)} />}
            {k % 5 === 0 && (
              <text x={colX(k)} y={BARS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
                {k}
              </text>
            )}
          </g>
        );
      })}
      <path
        d={`M ${colX(truth)} ${BARS.base + 15} l -4 7 h 8 z`}
        fill={hue(TRUTH_HUE)}
        aria-hidden
        data-truth={truth}
      />
    </svg>
  );
}
