/**
 * The drawings of the galton exhibit's page: `BoardView`.
 *
 * Apart from `galton-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `galton-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { shares } from "./simulate/galton";
import { VIEW_FRAME } from "./stage";

/** The balls' timing, drawn, not computed: a ball a twentieth of a second,
 *  from the funnel to the first pin, from pin to pin, and into its bin. */
export const RATE_PER_S = 20;
const LEAD_S = 0.15;
const ROW_S = 0.06;
const FALL_S = 0.25;

/** The drawing: its width, the side margins, where the pins start, the bins' height. */
const VIEW = { width: 300, margin: 10, funnel: 24, pins: 34, bins: 110 } as const;
/** The tallest expected bin fills this share of the bins' height. */
const HEAP_FILL = 0.8;

const BALL_HUE = 2;
export const EXPECT_HUE = 4;

/** When ball `i` has landed, at the run's time `t`: the balls landed by then. */
export function landedBy(t: number, balls: number, flight: number): number {
  if (t < flight) return 0;
  return Math.min(balls, Math.floor((t - flight) * RATE_PER_S) + 1);
}

export function flightOf(rows: number): number {
  return LEAD_S + rows * ROW_S + FALL_S;
}

/** The board: the funnel, the pins, the bins with the landed balls as heaps,
 *  the balls in flight, and, once out, the heap the binomial distribution expects. */
export function BoardView({
  rows,
  p,
  balls,
  turns,
  bins,
  time,
  expected,
}: {
  rows: number;
  p: number;
  balls: number;
  turns: boolean[][];
  bins: number[];
  time: number;
  expected: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const b = (VIEW.width - 2 * VIEW.margin) / (rows + 1);
  const dy = Math.min(b * 0.9, 18);
  const cx = VIEW.width / 2;
  const pinR = Math.min(2.2, b * 0.15);
  const ballR = Math.min(3.5, b * 0.28);
  const pinY = (j: number) => VIEW.pins + j * dy;
  const binsTop = pinY(rows);
  const binsBottom = binsTop + VIEW.bins;
  const height = binsBottom + 6;
  const share = shares(rows, p);
  const unit = (VIEW.bins * HEAP_FILL) / (balls * Math.max(...share));
  const flight = flightOf(rows);
  const landed = landedBy(time, balls, flight);
  const counts = Array.from({ length: rows + 1 }, () => 0);
  for (let i = 0; i < landed; i++) counts[bins[i]] += 1;
  const heap = (k: number) => Math.min(VIEW.bins, counts[k] * unit);
  const binX = (k: number) => cx + (k - rows / 2) * b;
  const top = (j: number) => pinY(j) - pinR - ballR;

  // Each ball in flight: on its way from the funnel to the first pin, hopping
  // from pin to pin to the side its turn says, and dropping into its bin.
  const flying: { i: number; x: number; y: number }[] = [];
  const released = Math.min(balls - 1, Math.floor(time * RATE_PER_S));
  for (let i = landed; i <= released; i++) {
    const age = time - i / RATE_PER_S;
    if (age < 0) continue;
    if (age < LEAD_S) {
      flying.push({ i, x: cx, y: VIEW.funnel + (top(0) - VIEW.funnel) * (age / LEAD_S) });
      continue;
    }
    const along = age - LEAD_S;
    const j = Math.floor(along / ROW_S);
    if (j < rows) {
      const f = along / ROW_S - j;
      let rights = 0;
      for (let r = 0; r < j; r++) if (turns[i][r]) rights += 1;
      const x = cx + (rights - j / 2) * b + (turns[i][j] ? 1 : -1) * (b / 2) * f;
      const y = top(j) + (top(j + 1) - top(j)) * f - dy * 0.35 * Math.sin(Math.PI * f);
      flying.push({ i, x, y });
      continue;
    }
    const f = Math.min(1, (along - rows * ROW_S) / FALL_S);
    const k = bins[i];
    const end = binsBottom - heap(k) - ballR;
    flying.push({ i, x: binX(k), y: top(rows) + (end - top(rows)) * f * f });
  }

  const outline = share
    .map((s, k) => {
      const y = binsBottom - Math.min(VIEW.bins, balls * s * unit);
      return `${k === 0 ? "M" : "L"}${binX(k) - b / 2},${y} L${binX(k) + b / 2},${y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.galton.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {/* The funnel. */}
      <path
        d={`M${cx - 26},4 L${cx - ballR - 1.5},${VIEW.funnel} M${cx + 26},4 L${cx + ballR + 1.5},${VIEW.funnel}`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      {Array.from({ length: rows }, (_, j) =>
        Array.from({ length: j + 1 }, (_, i) => (
          <circle key={`${j} ${i}`} cx={cx + (i - j / 2) * b} cy={pinY(j)} r={pinR} className="fill-current" />
        )),
      )}
      {/* The bins' walls and floor. */}
      {Array.from({ length: rows + 2 }, (_, k) => (
        <line
          key={`w${k}`}
          x1={VIEW.margin + k * b}
          y1={binsTop}
          x2={VIEW.margin + k * b}
          y2={binsBottom}
          stroke="currentColor"
          strokeOpacity={0.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <line
        x1={VIEW.margin}
        y1={binsBottom}
        x2={VIEW.width - VIEW.margin}
        y2={binsBottom}
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
      />
      {counts.map((count, k) =>
        count > 0 ? (
          <rect
            key={`h${k}`}
            x={binX(k) - b / 2 + 1}
            y={binsBottom - heap(k)}
            width={Math.max(0.5, b - 2)}
            height={heap(k)}
            fill={hue(BALL_HUE)}
            fillOpacity={0.55}
          />
        ) : null,
      )}
      {expected && (
        <path
          d={outline}
          fill="none"
          stroke={hue(EXPECT_HUE)}
          strokeWidth={1.5}
          strokeDasharray="4 2"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {flying.map((ball) => (
        <circle key={ball.i} cx={ball.x} cy={ball.y} r={ballR} fill={hue(BALL_HUE)} />
      ))}
    </svg>
  );
}
