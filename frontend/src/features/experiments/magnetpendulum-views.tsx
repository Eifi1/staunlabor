/**
 * The drawings of the pendulum over three magnets: `TableView` (the two balls from above), `MapView` (which start ends at which magnet)
 * and `ShareChart` (how often a start's precision does not suffice); and `useMapImage`, the map's picture, painted piece by piece.
 *
 * The page (`magnetpendulum-page.tsx`) holds the state and the play, `magnetpendulum-sections.tsx` the text below it. Every way, every
 * magnet and every count drawn is the port's (`simulate/magnetpendulum.ts`); here are only the scale and the colours.
 */

import { useEffect, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, CM, doubtful, MAGNETS, NUDGES_MM, STARTS, winner, type Path, type Setup } from "./simulate/magnetpendulum";
import { STAGE, VIEW_FRAME } from "./stage";

/** The magnets' names, the same in every language. */
export const LETTERS = ["A", "B", "C"] as const;
/** Dark, light and between, so that they differ without their hues too; the last for a ball that stays between the magnets. */
const COLOURS = ["#1f4e8c", "#f2b134", "#4fb3a5", "#808080"] as const;

/** Both square pictures in their own units; below the map a strip for its scale and its colours. */
const VIEW = { size: 440, strip: 44, words: 17 } as const;
/** So many starts across the map while the hand still moves, and once it rests. */
const COARSE = 40;
const FINE = 160;
/** How long one piece of the reckoning may take before the page is let draw again, ms. */
const PIECE_MS = 10;

/** The part of the plane the map shows, cm: how wide, and its middle. */
export interface Sight {
  width: number;
  cx: number;
  cy: number;
}

/** A length with its unit, in mm below a centimetre. */
export function lengthOf(cm: number, locale: string): string {
  const [value, unit] = cm < 0.999 ? [10 * cm, "mm"] : [cm, "cm"];
  const digits = value < 0.0999 ? 2 : value < 0.999 ? 1 : 0;
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

const rgbOf = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const PIXELS = COLOURS.map((hex) => [...rgbOf(hex), 255]);

/**
 * The map as an image: coarse at first, then in full, a few milliseconds at a time so that the balls go on moving; none where nothing
 * can be drawn (a test's page).
 */
export function useMapImage(
  { width, cx, cy }: Sight,
  { damping, height_cm }: Pick<Setup, "damping" | "height_cm">,
): string | undefined {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const paint = (across: number, then: () => void) => {
      [canvas.width, canvas.height] = [across, across];
      const image = ctx.createImageData(across, across);
      const piece = (from: number) => {
        const until = performance.now() + PIECE_MS;
        let k = from;
        for (; k < across * across && performance.now() < until; k++) {
          const x = cx + (((k % across) + 0.5) / across - 0.5) * width;
          const y = cy - ((Math.floor(k / across) + 0.5) / across - 0.5) * width;
          image.data.set(PIXELS[winner(x / CM, y / CM, damping, height_cm / CM) ?? 3], 4 * k);
        }
        if (k < across * across) {
          timer = setTimeout(() => piece(k), 0);
          return;
        }
        ctx.putImageData(image, 0, 0);
        setHref(canvas.toDataURL("image/png"));
        then();
      };
      timer = setTimeout(() => piece(0), 0);
    };
    paint(COARSE, () => paint(FINE, () => {}));
    return () => clearTimeout(timer);
  }, [width, cx, cy, damping, height_cm]);
  return href;
}

/** The ball's way up to `clock`, or until it is caught; a point each time it has gone two millimetres. */
function trailOf(ball: Path, clock: number, place: (x: number, y: number) => string): string {
  const until = Math.min(clock, ball.caught_s ?? Number.POSITIVE_INFINITY);
  const points: string[] = [];
  let [lastX, lastY] = [Number.POSITIVE_INFINITY, 0];
  for (const m of ball.moments) {
    if (m.t_s > until) break;
    if (Math.hypot(m.x_cm - lastX, m.y_cm - lastY) < 0.2) continue;
    [lastX, lastY] = [m.x_cm, m.y_cm];
    points.push(place(m.x_cm, m.y_cm));
  }
  const now = at(ball, until);
  return [...points, place(now.x_cm, now.y_cm)].join(" ");
}

/** The three magnets seen from above, each in its colour with its letter outside. */
function Magnets({ scale, middle }: { scale: number; middle: number }) {
  return (
    <g>
      {MAGNETS.map(([mx, my], i) => (
        <g key={LETTERS[i]}>
          <circle
            cx={middle + scale * CM * mx}
            cy={middle - scale * CM * my}
            r={1.9 * scale}
            fill={COLOURS[i]}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <text
            x={middle + scale * CM * mx * 1.62}
            y={middle - scale * CM * my * 1.62 + 7}
            fontSize={20}
            fontWeight={700}
            textAnchor="middle"
            stroke="var(--bg-surface-2)"
            strokeWidth={4}
            paintOrder="stroke"
            className="fill-current"
          >
            {LETTERS[i]}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A length to compare with, at the lower left. */
function Scale({ cm, scale, y }: { cm: number; scale: number; y: number }) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M14 ${y - 5}v10M14 ${y}h${cm * scale}m0 -5v10`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={22 + cm * scale} y={y + 6} fontSize={VIEW.words} className="fill-current">
        {lengthOf(cm, locale)}
      </text>
    </g>
  );
}

/**
 * The magnets and the two balls from above, `half` centimetres from the middle to each edge: the first ball full with a solid line, the
 * second hollow with a dashed one, the crosses where they were let go. `under` is the map, for the overview's picture.
 */
export function TableView({
  balls,
  clock,
  half,
  under,
}: {
  balls: readonly [Path, Path];
  clock: number;
  half: number;
  under?: string;
}) {
  const { t } = useTranslation();
  const middle = VIEW.size / 2;
  const scale = middle / half;
  const px = (x: number) => middle + scale * x;
  const py = (y: number) => middle - scale * y;
  const place = (x: number, y: number) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`;
  const [one, other] = balls.map((ball) => at(ball, clock));
  const start = balls[0].moments[0];
  const size = Math.max(9, 1.1 * scale);
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t("experiments.magnetpendulum.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {under && <image href={under} width={VIEW.size} height={VIEW.size} opacity={0.6} />}
      <Magnets scale={scale} middle={middle} />
      <path
        d={`M${px(start.x_cm) - 9} ${py(start.y_cm)}h18m-9 -9v18`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fill="none" stroke="currentColor" strokeLinejoin="round">
        <polyline data-testid="way" points={trailOf(balls[0], clock, place)} strokeWidth={2} />
        <polyline
          data-testid="way"
          points={trailOf(balls[1], clock, place)}
          strokeWidth={2}
          strokeDasharray="5 5"
          strokeOpacity={0.7}
        />
      </g>
      <g strokeWidth={2}>
        <circle cx={px(one.x_cm)} cy={py(one.y_cm)} r={size} fill="currentColor" stroke="var(--bg-surface-2)" />
        <circle
          cx={px(other.x_cm)}
          cy={py(other.y_cm)}
          r={0.65 * size}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
        />
      </g>
      {!under && <Scale cm={10} scale={scale} y={VIEW.size - 18} />}
    </svg>
  );
}

/** The map of starts: each place in the colour of the magnet that catches a ball let go there. The ring is the reader's start. */
export function MapView({
  setup,
  sight,
  onPick,
}: {
  setup: Setup;
  sight: Sight;
  onPick: (x_cm: number, y_cm: number) => void;
}) {
  const { t } = useTranslation();
  const href = useMapImage(sight, setup);
  const scale = VIEW.size / sight.width;
  const px = (x: number) => VIEW.size / 2 + scale * (x - sight.cx);
  const py = (y: number) => VIEW.size / 2 - scale * (y - sight.cy);
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const spot = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!spot) return;
    // A hair inside the edge: by rounding, a place on it could count as off the map, and the map would follow the hand.
    const along = (value: number) => Math.min(0.995, Math.max(0.005, value / VIEW.size)) - 0.5;
    onPick(sight.cx + along(spot[0]) * sight.width, sight.cy - along(spot[1]) * sight.width);
  };
  const beside = (scale * setup.nudge_mm) / 10;
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size + VIEW.strip}`}
      role="img"
      aria-label={t("experiments.magnetpendulum.view_map")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-crosshair touch-none`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons > 0) pick(e);
      }}
    >
      {href && <image href={href} width={VIEW.size} height={VIEW.size} style={{ imageRendering: "pixelated" }} />}
      {MAGNETS.map(([mx, my], i) => {
        const [x, y] = [px(CM * mx), py(CM * my)];
        const seen = x > 0 && x < VIEW.size && y > 0 && y < VIEW.size;
        return (
          seen && <circle key={LETTERS[i]} cx={x} cy={y} r={7} fill={COLOURS[i]} stroke="#ffffff" strokeWidth={2.5} />
        );
      })}
      <g data-testid="start" fill="none" pointerEvents="none">
        {beside > 12 && beside < VIEW.size && (
          <>
            <circle cx={px(setup.x_cm) + beside} cy={py(setup.y_cm)} r={6} stroke="#000000" strokeWidth={5} />
            <circle cx={px(setup.x_cm) + beside} cy={py(setup.y_cm)} r={6} stroke="#ffffff" strokeWidth={2} />
          </>
        )}
        <circle cx={px(setup.x_cm)} cy={py(setup.y_cm)} r={10} stroke="#000000" strokeWidth={6} />
        <circle cx={px(setup.x_cm)} cy={py(setup.y_cm)} r={10} stroke="#ffffff" strokeWidth={3} />
      </g>
      <rect y={VIEW.size} width={VIEW.size} height={VIEW.strip} fill="var(--bg-surface-2)" />
      <Scale cm={sight.width / 4} scale={scale} y={VIEW.size + VIEW.strip / 2} />
      {LETTERS.map((letter, i) => (
        <g key={letter} transform={`translate(${VIEW.size - 156 + 52 * i} ${VIEW.size + VIEW.strip / 2})`}>
          <rect y={-9} width={18} height={18} fill={COLOURS[i]} stroke="currentColor" />
          <text x={24} y={6} fontSize={VIEW.words} fontWeight={700} className="fill-current">
            {letter}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** So many starts are asked at once, before the page may draw again; and how long the hand must rest before the count begins, ms. */
const AT_ONCE = 10;
const REST_MS = 250;

/** The port's counts for the reader's friction and height, of all `STARTS`; null while they are being counted. */
function useDoubts({ damping, height_cm }: Setup): readonly number[] | null {
  const of = `${damping} ${height_cm}`;
  const [found, setFound] = useState<{ of: string; counts: readonly number[] } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const count = (first: number, sums: readonly number[]) => {
      const more = doubtful(damping, height_cm, first, Math.min(STARTS, first + AT_ONCE - 1));
      const counts = sums.map((sum, k) => sum + more[k]);
      if (first + AT_ONCE > STARTS) setFound({ of, counts });
      else timer = setTimeout(() => count(first + AT_ONCE, counts), 0);
    };
    timer = setTimeout(
      () =>
        count(
          1,
          NUDGES_MM.map(() => 0),
        ),
      REST_MS,
    );
    return () => clearTimeout(timer);
  }, [of, damping, height_cm]);
  return found?.of === of ? found.counts : null;
}

const CHART = { width: 400, height: 196, left: 92, right: 326, top: 10, row: 46, bar: 26 } as const;

/** Of a hundred starts, how many end elsewhere when moved a little: a bar for each precision, the reader's framed. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const counts = useDoubts(setup);
  const length = CHART.right - CHART.left;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.magnetpendulum.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {NUDGES_MM.map((nudge, k) => {
        const y = CHART.top + CHART.row * k;
        const share = counts && counts[k] / STARTS;
        const chosen = nudge === setup.nudge_mm;
        return (
          <g key={nudge} fontSize={VIEW.words} className="tabular-nums">
            <text
              x={CHART.left - 10}
              y={y + CHART.bar - 7}
              textAnchor="end"
              fontWeight={chosen ? 700 : 400}
              className="fill-current"
            >
              {lengthOf(nudge / 10, locale)}
            </text>
            <rect
              x={CHART.left}
              y={y}
              width={length}
              height={CHART.bar}
              fill="none"
              stroke="currentColor"
              strokeWidth={chosen ? 2.5 : 1}
              strokeOpacity={chosen ? 1 : 0.4}
            />
            {share !== null && (
              <>
                <rect x={CHART.left} y={y} width={length * share} height={CHART.bar} fill={hue(0)} />
                <text x={CHART.right + 8} y={y + CHART.bar - 7} className="fill-current">
                  {`${formatNumber(100 * share, 1, locale)}\u00a0%`}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
