/**
 * The drawings of the juggler's page: `SceneView`, `LadderView`, `HeightsChart`.
 *
 * Apart from `juggling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `juggling-sections.tsx` the text below it. The scene is to scale, its scale chosen so that the highest throw fits; only the balls
 * have a least size. Where hands and balls are is the port's (`simulate/juggling.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CATCH_X_M, DIP_M, THROW_X_M, figures, type Ball, type JugglingFigures, type Setup } from "./simulate/juggling";
import { STAGE, VIEW_FRAME } from "./stage";

const CRASH_HUE = 4;
const BAR_HUE = 1;

/** The scene in its own units: the juggler's middle, the ruler, the room above and below. */
const SCENE = { width: 400, height: 300, x: 178, ruler: 336, top: 14, bottom: 14 } as const;
/** The sketch, metres over the hands: hips, shoulders and half their width, the head's middle and radius. */
const BODY = { hips: -0.15, shoulders: 0.38, half: 0.2, head: 0.62, radius: 0.11 } as const;
/** A juggling ball's radius, metres, and the least it is drawn with. */
const BALL = { radius_m: 0.035, least: 5 } as const;

interface Frame {
  x: (metres: number) => number;
  y: (metres: number) => number;
  scale: number;
}

/** The scale at which the highest throw, or at least the juggler's head, fits over the hands. */
function frameOf(height: number): Frame {
  const { x, top, bottom } = SCENE;
  const above = Math.max(BODY.head + BODY.radius, height + 2 * BALL.radius_m) + 0.05;
  const below = DIP_M + 0.12;
  const scale = (SCENE.height - top - bottom) / (above + below);
  return { x: (metres) => x + metres * scale, y: (metres) => top + (above - metres) * scale, scale };
}

/** The juggler, a pale sketch behind the balls: head, trunk and the arms to where the hands are. */
function Juggler({ hands, frame }: { hands: [number, number][]; frame: Frame }) {
  const { x, y, scale } = frame;
  return (
    <g stroke="currentColor" fill="none" strokeOpacity={0.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx={x(0)} cy={y(BODY.head)} r={BODY.radius * scale} strokeWidth={2} />
      <path
        d={`M${x(-BODY.half)},${y(BODY.shoulders)} L${x(BODY.half)},${y(BODY.shoulders)} L${x(0.7 * BODY.half)},${y(BODY.hips)} L${x(-0.7 * BODY.half)},${y(BODY.hips)} Z`}
        strokeWidth={2}
      />
      {hands.map(([hx, hy], hand) => {
        const side = hand === 0 ? 1 : -1;
        return (
          <path
            key={hand}
            d={`M${x(side * BODY.half)},${y(BODY.shoulders)} L${x(side * 0.36)},${y(0.05)} L${x(hx)},${y(hy)}`}
            strokeWidth={Math.max(2, 0.05 * scale)}
          />
        );
      })}
    </g>
  );
}

/** The two parabolas, from either hand, of every number in the row that flies. */
function Paths({ shown, frame, numbers }: { shown: JugglingFigures; frame: Frame; numbers: number[] }) {
  const { x, y } = frame;
  return (
    <g stroke="currentColor" strokeOpacity={0.3} fill="none" aria-hidden>
      {numbers.flatMap((number) =>
        [1, -1].map((side) => {
          const from = side * THROW_X_M;
          const to = side * CATCH_X_M * (number % 2 ? -1 : 1);
          return (
            <path
              key={`${number}${side}`}
              d={`M${x(from)},${y(0)} Q${x((from + to) / 2)},${y(2 * shown.heights_m[number])} ${x(to)},${y(0)}`}
            />
          );
        }),
      )}
    </g>
  );
}

/** Metres above the hands, in steps that leave at most seven marks. */
function Ruler({ frame }: { frame: Frame }) {
  const locale = useLocale();
  const { ruler: x, top } = SCENE;
  const most = (frame.y(0) - top) / frame.scale;
  const every = [0.2, 0.5, 1, 2, 5].find((step) => most / step <= 6) ?? 5;
  const marks = Array.from({ length: Math.floor(most / every + 1e-9) + 1 }, (_, k) => k * every);
  return (
    <g>
      <line x1={x} y1={frame.y(0)} x2={x} y2={top} stroke="currentColor" />
      {marks.map((mark) => (
        <g key={mark}>
          <line x1={x} y1={frame.y(mark)} x2={x + 5} y2={frame.y(mark)} stroke="currentColor" />
          <text x={x + 9} y={frame.y(mark) + 4} fontSize={12} className="fill-current">
            {`${formatNumber(mark, every < 1 && mark > 0 ? 1 : 0, locale)}\u00a0m`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Where a ball is drawn: in the air where it is, in a hand on the palm, the waiting ones piled up beside and above it. */
function spot(ball: Ball, frame: Frame, radius: number): { cx: number; cy: number } {
  const outwards = ball.x_m >= 0 ? 1 : -1;
  const [beside, above] = [ball.slot % 2, Math.floor(ball.slot / 2)];
  return {
    cx: frame.x(ball.x_m) + outwards * beside * 1.9 * radius,
    cy: frame.y(ball.y_m) - above * 1.8 * radius,
  };
}

/** Two hands and their balls at a moment, to scale, with the paths of the row's throws and the highest one's height. */
export function SceneView({ shown, pattern, crashed }: { shown: JugglingFigures; pattern: string; crashed: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const frame = frameOf(shown.height_m);
  const radius = Math.max(BALL.least, BALL.radius_m * frame.scale);
  const numbers = [...new Set(Array.from(pattern, Number))].filter((number) => number > 2);
  const top = frame.y(shown.height_m);
  const meet = shown.crash && crashed ? shown.hands[shown.crash.beat % 2] : null;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.juggling.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Juggler hands={shown.hands} frame={frame} />
      <Paths shown={shown} frame={frame} numbers={numbers} />
      <Ruler frame={frame} />
      {numbers.length > 0 && (
        <g>
          <line x1={62} y1={top} x2={SCENE.ruler} y2={top} stroke="currentColor" strokeDasharray="4 4" />
          <text x={8} y={top + 4} fontSize={13} fontWeight={600} className="fill-current">
            {`${formatNumber(100 * shown.height_m, 0, locale)}\u00a0cm`}
          </text>
        </g>
      )}
      {shown.hands.map(([hx, hy], hand) => (
        <path
          key={hand}
          d={`M${frame.x(hx) - 1.6 * radius},${frame.y(hy)} a${1.6 * radius},${1.5 * radius} 0 0 0 ${3.2 * radius},0`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      {shown.now.map((ball) => (
        <circle
          key={ball.ball}
          {...spot(ball, frame, radius)}
          r={radius}
          fill={hue(ball.ball)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1}
        />
      ))}
      {meet && (
        <circle
          cx={frame.x(meet[0])}
          cy={frame.y(meet[1])}
          r={2.6 * radius}
          fill="none"
          stroke={hue(CRASH_HUE)}
          strokeWidth={3}
        />
      )}
    </svg>
  );
}

/** The ladder in its own units: the beats shown, the first one's place, a beat's width, the line the balls start from. */
const LADDER = { width: 400, height: 158, beats: 13, left: 20, beat: 29, base: 108, rise: 10.5 } as const;

/** Every throw as an arc over the beats, from where it is thrown to where it is thrown again, round the moment `at`. */
export function LadderView({ shown, pattern, at }: { shown: JugglingFigures; pattern: string; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, beat: wide, base, beats, rise } = LADDER;
  // The moment stands in the window's middle once it has got there; what lies ahead is what the port has played.
  const first = Math.max(0, Math.min(at, shown.end) - beats / 2);
  const x = (beat: number) => left + (beat - first) * wide;
  const last = shown.crash ? shown.crash.beat : Math.floor(first) + beats + 1;
  const start = Math.floor(first);
  const marks = Array.from({ length: Math.max(0, last - start + 1) }, (_, k) => start + k).filter(
    (beat) => x(beat) >= 12 && x(beat) <= LADDER.width - 12,
  );
  const now = x(Math.min(at, shown.end));
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.juggling.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={now} y1={8} x2={now} y2={base} stroke="currentColor" strokeOpacity={0.5} />
      {shown.throws.map(({ beat, number, ball }) => (
        <path
          key={beat}
          d={`M${x(beat)},${base} A${(number * wide) / 2},${number * rise} 0 0 1 ${x(beat + number)},${base}`}
          fill="none"
          stroke={hue(ball)}
          strokeWidth={2.5}
        />
      ))}
      {marks.map((beat) => (
        <g key={beat}>
          <circle
            cx={x(beat)}
            cy={base}
            r={4}
            fill={beat % 2 ? "var(--bg-surface-2)" : "currentColor"}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          {beat !== shown.crash?.beat && (
            <text x={x(beat)} y={base + 23} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
              {pattern[beat % pattern.length]}
            </text>
          )}
          <text x={x(beat)} y={base + 42} fontSize={11} textAnchor="middle" className="fill-current">
            {beat}
          </text>
        </g>
      ))}
      {shown.crash && (
        <circle cx={x(shown.crash.beat)} cy={base} r={11} fill="none" stroke={hue(CRASH_HUE)} strokeWidth={3} />
      )}
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 400, height: 230, left: 24, right: 388, top: 46, base: 186 } as const;
/** The rows of equal throws it compares. */
const FEWEST = 3;

/** How high the throws of three to nine balls go, at one rate and hold. */
export function HeightsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heights = figures(setup, 0).heights_m.slice(FEWEST);
  const { left, right, top, base } = CHART;
  const step = (right - left) / heights.length;
  const most = heights[heights.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.juggling.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={20} fontSize={12} className="fill-current">
        {t("experiments.juggling.chart.height")}
      </text>
      {heights.map((height, k) => {
        const middle = left + (k + 0.5) * step;
        const y = base - (height / most) * (base - top);
        return (
          <g key={k}>
            <rect x={middle - 14} y={y} width={28} height={base - y} fill={hue(BAR_HUE)} />
            <text x={middle} y={y - 6} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {formatNumber(100 * height, 0, locale)}
            </text>
            <text x={middle} y={base + 17} fontSize={13} textAnchor="middle" className="fill-current">
              {k + FEWEST}
            </text>
          </g>
        );
      })}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <text x={right} y={base + 36} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.juggling.chart.balls")}
      </text>
    </svg>
  );
}
