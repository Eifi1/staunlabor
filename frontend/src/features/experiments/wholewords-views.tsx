/**
 * The drawings of the page "The word helps its letter": `TrialView` (the card on which the visitor's four letters flash
 * up, and how often he was right), `NetView` (the model at one moment: the screen, its letters, its words), `CurveView`
 * (the letter's activation over the cycles, in its text and alone) and `PushView` (what texts like READ push into READ).
 *
 * Apart from `wholewords-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the
 * port's (`simulate/wholewords.ts`) or the visitor's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { span } from "./simulate/attentionblink";
import {
  CYCLES,
  LEAST,
  LETTERS,
  PLACE,
  PLACES,
  RIGHT,
  SHOWN,
  SIGN,
  STROKES,
  TOLD,
  push,
  type Kind,
  type Moment,
  type Setup,
} from "./simulate/wholewords";
import { STAGE, VIEW_FRAME } from "./stage";

const WORD_HUE = 2;
const LETTER_HUE = 4;
const ALONE_HUE = 1;

/** The cards are dark in both appearances, so that a flash is the same for everyone. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";
const FAINT = "#8b93a1";

/** From where to where every stroke goes, in a letter one wide and one high, numbered as the engine's. */
const LINES = [
  [0, 0, 1, 0],
  [0, 1, 1, 1],
  [0, 0, 0, 0.5],
  [0, 0.5, 0, 1],
  [1, 0, 1, 0.5],
  [1, 0.5, 1, 1],
  [0, 0.5, 0.5, 0.5],
  [0.5, 0.5, 1, 0.5],
  [0.5, 0, 0.5, 0.5],
  [0.5, 0.5, 0.5, 1],
  [0.5, 0.5, 0, 0],
  [0.5, 0.5, 1, 0],
  [0.5, 0.5, 0, 1],
  [0.5, 0.5, 1, 1],
] as const;
const EVERY_STROKE = Array.from({ length: STROKES }, (_, k) => k);

/** Strokes in the box at `x`, `y`: a letter's, or all of them, which is the mask. */
function Strokes({
  strokes,
  x,
  y,
  width,
  height,
  thick,
}: {
  strokes: readonly number[];
  x: number;
  y: number;
  width: number;
  height: number;
  thick: number;
}) {
  const d = strokes
    .map((k) => LINES[k])
    .map(([x1, y1, x2, y2]) => `M${x + x1 * width},${y + y1 * height}L${x + x2 * width},${y + y2 * height}`)
    .join("");
  return <path d={d} fill="none" stroke={PRINT} strokeWidth={thick} strokeLinecap="round" />;
}

/** What the visitor's card shows: the cross, four letters or signs, the mask, or the place he is asked for. */
export type Face =
  | { kind: "cross" }
  | { kind: "text"; text: string; marked: number | null }
  | { kind: "mask" }
  | { kind: "ask"; place: number };

/** How often the visitor was right, for one kind. */
export interface Tally {
  kind: Kind;
  shown: number;
  right: number;
}

/** The trial's drawing in its own units: the card with its four places, the three kinds' bars under it. */
const TRIAL = { width: 400, height: 230, cardX: 70, cardY: 8, cardW: 260, cardH: 104, first: 116, apart: 56 } as const;
const BARS = { left: 152, right: 332, top: 156, row: 25, high: 10 } as const;
const LETTER_SIZE = 46;
const placeX = (place: number) => TRIAL.first + place * TRIAL.apart;
const LETTER_FOOT = TRIAL.cardY + TRIAL.cardH / 2 + LETTER_SIZE * 0.35;

function Card({ face }: { face: Face }) {
  if (face.kind === "cross") {
    return (
      <text x={200} y={LETTER_FOOT - 4} fontSize={36} textAnchor="middle" fill={PRINT} data-testid="cross">
        +
      </text>
    );
  }
  if (face.kind === "mask") {
    return (
      <g data-testid="mask">
        {Array.from({ length: PLACES }, (_, place) => (
          <Strokes key={place} strokes={EVERY_STROKE} x={placeX(place) - 15} y={42} width={30} height={36} thick={5} />
        ))}
      </g>
    );
  }
  const framed = face.kind === "ask" ? face.place : face.marked;
  return (
    <>
      {framed !== null && (
        <rect
          data-testid="asked"
          x={placeX(framed) - 24}
          y={28}
          width={48}
          height={64}
          rx={6}
          fill="none"
          stroke={FAINT}
          strokeWidth={2.5}
        />
      )}
      {Array.from({ length: PLACES }, (_, place) =>
        face.kind === "ask" ? (
          place !== face.place && (
            <line
              key={place}
              x1={placeX(place) - 14}
              x2={placeX(place) + 14}
              y1={78}
              y2={78}
              stroke={FAINT}
              strokeWidth={2.5}
            />
          )
        ) : (
          <text
            key={place}
            x={placeX(place)}
            y={LETTER_FOOT}
            fontSize={LETTER_SIZE}
            fontWeight={700}
            fontFamily="monospace"
            textAnchor="middle"
            fill={PRINT}
          >
            {face.text[place]}
          </text>
        ),
      )}
    </>
  );
}

/** The visitor's card, and under it for every kind the share he had right, with the span it leaves open. */
export function TrialView({
  face,
  progress,
  tallies,
}: {
  face: Face;
  progress: string | null;
  tallies: readonly Tally[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (share: number) => BARS.left + share * (BARS.right - BARS.left);
  return (
    <svg
      viewBox={`0 0 ${TRIAL.width} ${TRIAL.height}`}
      role="img"
      aria-label={t("experiments.wholewords.view_trial")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={TRIAL.cardX} y={TRIAL.cardY} width={TRIAL.cardW} height={TRIAL.cardH} rx={8} fill={PAPER} />
      <Card face={face} />
      {progress && (
        <text x={200} y={134} fontSize={12} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      )}
      {tallies.map(({ kind, shown, right }, k) => {
        const y = BARS.top + k * BARS.row;
        const [low, high] = shown > 0 ? span(right, shown) : [0, 0];
        return (
          <g key={kind}>
            <text x={BARS.left - 8} y={y + 9} fontSize={12} textAnchor="end" className="fill-current">
              {t(`experiments.wholewords.run.kinds.${kind}`)}
            </text>
            <rect
              x={BARS.left}
              y={y}
              width={BARS.right - BARS.left}
              height={BARS.high}
              fill="none"
              stroke="currentColor"
              opacity={0.4}
            />
            {shown > 0 && (
              <>
                <rect
                  x={BARS.left}
                  y={y}
                  width={x(right / shown) - BARS.left}
                  height={BARS.high}
                  fill={hue(LETTER_HUE)}
                />
                <line
                  data-testid="span"
                  x1={x(low)}
                  y1={y + BARS.high + 4}
                  x2={x(high)}
                  y2={y + BARS.high + 4}
                  stroke="currentColor"
                  strokeWidth={2}
                />
              </>
            )}
            <text x={BARS.right + 8} y={y + 9} fontSize={12} className="fill-current">
              {`${right} / ${shown}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The model's drawing: words above, letters in the middle, the screen at the foot. */
const NET = { width: 400, height: 272, left: 10, first: 92, apart: 72 } as const;
const WORDS = { top: 32, row: 18, bar: 78, long: 250 } as const;
const CELLS = { top: 146, foot: 182 } as const;
const SCREEN = { top: 208, high: 54 } as const;
const cellX = (place: number) => NET.first + place * NET.apart;

/** The most active words, each with its bar; a word at its full height would fill the strip. */
function Words({ moment }: { moment: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue()(WORD_HUE);
  if (moment.words.length === 0) {
    return (
      <text x={WORDS.bar} y={WORDS.top + 6} fontSize={13} className="fill-current">
        {t("experiments.wholewords.net.no_word")}
      </text>
    );
  }
  return moment.words.slice(0, TOLD).map(([word, active], k) => {
    const y = WORDS.top + k * WORDS.row;
    return (
      <g key={word} data-testid="word">
        <text x={WORDS.bar - 8} y={y + 5} fontSize={13} textAnchor="end" className="fill-current">
          {word}
        </text>
        <rect x={WORDS.bar} y={y - 5} width={Math.max(1, active * WORDS.long)} height={10} fill={hue} />
      </g>
    );
  });
}

/** The arrows between the letters and the words: up always, down as wide as the words' way back is open. */
function Ways({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const reached = setup.kind !== "alone";
  const n = (key: string) => t(`experiments.wholewords.net.${key}`);
  const arrow = (x: number, up: boolean, wide: number, colour: string) => {
    const [from, tip] = up ? [124, 104] : [104, 124];
    const back = up ? tip + 8 : tip - 8;
    return (
      <>
        <line x1={x} y1={from} x2={x} y2={back} stroke={colour} strokeWidth={wide} />
        <path d={`M${x - 7},${back} L${x + 7},${back} L${x},${tip} Z`} fill={colour} />
      </>
    );
  };
  return (
    <g data-testid="ways">
      {reached && arrow(84, true, 3, hue(LETTER_HUE))}
      <text x={98} y={118} fontSize={12} className="fill-current">
        {n(reached ? "up" : "not_reached")}
      </text>
      {reached && setup.feedback > 0 && arrow(238, false, 1 + 16 * setup.feedback, hue(WORD_HUE))}
      {reached && (
        <text x={252} y={118} fontSize={12} className="fill-current">
          {n(setup.feedback > 0 ? "back" : "no_back")}
        </text>
      )}
    </g>
  );
}

/** The model after `cycle` cycles: what is on the screen, how active its letters are, and which words. */
export function NetView({ setup, cycle, moment }: { setup: Setup; cycle: number; moment: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue()(LETTER_HUE);
  const n = (key: string) => t(`experiments.wholewords.net.${key}`);
  const shown = SHOWN[setup.kind];
  const masked = cycle > setup.mask_at;
  return (
    <svg
      viewBox={`0 0 ${NET.width} ${NET.height}`}
      role="img"
      aria-label={t("experiments.wholewords.view_net")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={NET.left} y={15} fontSize={12} className="fill-current">
        {n("words")}
      </text>
      <Words moment={moment} />
      <Ways setup={setup} />
      <text x={NET.left} y={140} fontSize={12} className="fill-current">
        {n("letters")}
      </text>
      {[...shown].map((letter, place) => {
        const x = cellX(place);
        const high = Math.max(0, moment.letters[place]) * (CELLS.foot - CELLS.top);
        return (
          <g key={place}>
            {letter !== SIGN && (
              <text
                x={x - 6}
                y={CELLS.foot - 10}
                fontSize={18}
                fontWeight={place === PLACE ? 700 : undefined}
                textAnchor="end"
                className="fill-current"
              >
                {letter}
              </text>
            )}
            <rect
              x={x}
              y={CELLS.top}
              width={16}
              height={CELLS.foot - CELLS.top}
              fill="none"
              stroke="currentColor"
              strokeWidth={place === PLACE ? 2 : 1}
              opacity={place === PLACE ? 1 : 0.4}
            />
            <rect data-testid="cell" x={x} y={CELLS.foot - high} width={16} height={high} fill={hue} />
          </g>
        );
      })}
      <text x={NET.left} y={201} fontSize={12} className="fill-current">
        {n(masked ? "mask" : "screen")}
      </text>
      <rect x={60} y={SCREEN.top} width={280} height={SCREEN.high} rx={6} fill={PAPER} />
      {[...shown].map((letter, place) =>
        letter === SIGN && !masked ? (
          <text key={place} x={cellX(place)} y={246} fontSize={32} textAnchor="middle" fill={PRINT}>
            {SIGN}
          </text>
        ) : (
          <Strokes
            key={place}
            strokes={masked ? EVERY_STROKE : LETTERS[letter]}
            x={cellX(place) - 11}
            y={SCREEN.top + 11}
            width={22}
            height={32}
            thick={3}
          />
        ),
      )}
    </svg>
  );
}

/** The chart's frame in its own units; the plot stands under its legend. */
const PLOT = { width: 400, height: 262, left: 44, right: 384, top: 62, foot: 216 } as const;
const chartX = (cycle: number) => PLOT.left + (cycle / CYCLES) * (PLOT.right - PLOT.left);
const chartY = (active: number) => PLOT.foot - ((active - LEAST) / (1 - LEAST)) * (PLOT.foot - PLOT.top);

function Legend({ line, name, children }: { line: number; name: string; children: ReactNode }) {
  return (
    <>
      <g transform={`translate(${PLOT.left},${32 + line * 17})`}>{children}</g>
      <text x={PLOT.left + 34} y={36 + line * 17} fontSize={12} className="fill-current">
        {name}
      </text>
    </>
  );
}

/** The letter's activation over the cycles: in the text chosen and, for comparison, among signs. */
export function CurveView({
  setup,
  course,
  alone,
  cycle,
}: {
  setup: Setup;
  course: readonly Moment[];
  alone: readonly Moment[];
  cycle: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.wholewords.chart.${key}`, values);
  const line = (moments: readonly Moment[]) =>
    moments.map((m, k) => `${chartX(k).toFixed(1)},${chartY(m.letters[PLACE]).toFixed(1)}`).join(" ");
  const active = course[cycle].letters[PLACE];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.wholewords.view_curve")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={12} className="fill-current">
        {c("active", { letter: RIGHT })}
      </text>
      {setup.kind !== "alone" && (
        <Legend line={0} name={c("in_text", { text: SHOWN[setup.kind] })}>
          <line x1={0} y1={0} x2={26} y2={0} stroke={hue(LETTER_HUE)} strokeWidth={3} />
        </Legend>
      )}
      <Legend line={1} name={c("alone")}>
        <line x1={0} y1={0} x2={26} y2={0} stroke={hue(ALONE_HUE)} strokeWidth={2.5} strokeDasharray="6 4" />
      </Legend>
      {[0, 0.5, 1].map((a) => (
        <g key={a}>
          <line
            x1={PLOT.left}
            y1={chartY(a)}
            x2={PLOT.right}
            y2={chartY(a)}
            stroke="currentColor"
            opacity={a === 0 ? 0.8 : 0.2}
          />
          <text x={PLOT.left - 6} y={chartY(a) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(a, a === 0.5 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <rect
        data-testid="masked"
        x={chartX(setup.mask_at)}
        y={PLOT.top + 8}
        width={PLOT.right - chartX(setup.mask_at)}
        height={PLOT.foot - PLOT.top - 8}
        fill="currentColor"
        opacity={0.12}
      />
      {[0, 10, 20, 30, 40].map((k) => (
        <text key={k} x={chartX(k)} y={PLOT.foot + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {String(k)}
        </text>
      ))}
      <text x={PLOT.right} y={PLOT.foot + 36} fontSize={12} textAnchor="end" className="fill-current">
        {c("cycles")}
      </text>
      <polyline
        points={line(alone)}
        fill="none"
        stroke={hue(ALONE_HUE)}
        strokeWidth={2.5}
        strokeDasharray={setup.kind === "alone" ? undefined : "6 4"}
      />
      {setup.kind !== "alone" && (
        <polyline points={line(course)} fill="none" stroke={hue(LETTER_HUE)} strokeWidth={3} opacity={0.85} />
      )}
      <circle
        data-testid="now"
        cx={chartX(cycle)}
        cy={chartY(active)}
        r={5.5}
        fill={hue(setup.kind === "alone" ? ALONE_HUE : LETTER_HUE)}
      />
    </svg>
  );
}

/** The push's drawing: a text, its bar from naught, its number. */
const PUSH = { width: 400, height: 172, naught: 190, scale: 420, top: 34, row: 27 } as const;
const PUSHED = ["READ", "YEAD", "RAED", "ROUD", "DAER"];

/** What each of five texts pushes into the word READ: only letters in their place count. */
export function PushView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${PUSH.width} ${PUSH.height}`}
      role="img"
      aria-label={t("experiments.wholewords.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={16} fontSize={12} className="fill-current">
        {t("experiments.wholewords.push_title")}
      </text>
      <line x1={PUSH.naught} y1={26} x2={PUSH.naught} y2={164} stroke="currentColor" opacity={0.6} />
      {PUSHED.map((text, k) => {
        const y = PUSH.top + k * PUSH.row;
        const pushed = push(text, PUSHED[0]);
        const x = PUSH.naught + pushed * PUSH.scale;
        return (
          <g key={text}>
            <text x={16} y={y + 14} fontSize={15} fontFamily="monospace" className="fill-current">
              {text}
            </text>
            <rect
              x={Math.min(x, PUSH.naught)}
              y={y + 2}
              width={Math.abs(x - PUSH.naught)}
              height={15}
              fill={hue(pushed > 0 ? WORD_HUE : ALONE_HUE)}
            />
            <text x={Math.max(x, PUSH.naught) + 8} y={y + 14} fontSize={12} className="fill-current">
              {formatNumber(pushed, 2, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
