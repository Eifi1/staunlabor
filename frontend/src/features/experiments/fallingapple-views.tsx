/**
 * The drawings of the falling apple: `SceneView`, `AppleView`, `TrickView`.
 *
 * The page (`fallingapple-page.tsx`) holds the state and the play, `fallingapple-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/fallingapple.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HAND_M, moment, PAST_M, shot, type Shot, type Throw } from "./simulate/fallingapple";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const APPLE_HUE = 2;
const LATE_HUE = 3;

interface Point {
  x: number;
  y: number;
}
type At = (point: Point) => Point;

const joined = (points: readonly Point[]) => points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, and the metres kept free: behind the hand, past the last point of the path, over everything. */
const SCENE = { width: 600, height: 340, ground: 30, behind: 1.6, beyond: 0.7, over: 0.4 };
/** The crown of the tree over the apple, m, and the least size ball and apple are drawn at. */
const CROWN = { x: 1.4, y: 0.9, r: 1.1 };
const DRAWN = { ball: 6, apple: 7.5, dot: 3 };
/** Ball and apple are left where they were every so often, s. */
const FLASH_S = 0.1;

/** The scale at which the whole throw fits, and where a point of it is drawn; the hand is nought. */
function sceneOf(thrown: Throw, thrownShot: Shot): { scale: number; at: At } {
  const top = Math.max(
    thrown.up_m + CROWN.y + CROWN.r,
    thrown.up_m + thrown.above_m,
    ...thrownShot.path.map(([, y]) => y),
  );
  const wide = thrown.apart_m + PAST_M + SCENE.behind + SCENE.beyond;
  const scale = Math.min(SCENE.width / wide, (SCENE.height - SCENE.ground) / (top + HAND_M + SCENE.over));
  const x0 = (SCENE.width - scale * wide) / 2 + scale * SCENE.behind;
  const y0 = SCENE.height - SCENE.ground - scale * HAND_M;
  return { scale, at: ({ x, y }) => ({ x: x0 + scale * x, y: y0 - scale * y }) };
}

/** Who throws and the tree, in metres from the hand and from the branch, both pale: sketches. */
function Surroundings({ at, scale, thrown }: { at: At; scale: number; thrown: Throw }) {
  const place = (point: Point) => {
    const { x, y } = at(point);
    return `translate(${x} ${y}) scale(${scale} ${-scale})`;
  };
  const down = -HAND_M - thrown.up_m;
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <g transform={place({ x: 0, y: 0 })} strokeWidth={0.11}>
        <path d="M0,0 L-0.28,-0.1 L-0.6,-0.12 L-0.65,-0.72 L-0.42,-1.44 M-0.65,-0.72 L-0.95,-1.44 M-0.6,-0.12 L-0.95,-0.45" />
        <circle cx={-0.6} cy={0.13} r={0.13} strokeWidth={0.02} className="fill-current" />
      </g>
      <g transform={place({ x: thrown.apart_m, y: thrown.up_m })} strokeOpacity={0.45}>
        <circle cx={CROWN.x} cy={CROWN.y} r={CROWN.r} fill="currentColor" fillOpacity={0.14} stroke="none" />
        <path d={`M1.4,${down} V0.9`} strokeWidth={0.22} />
        <path d="M1.4,0.55 L0.6,0.35 L-0.1,0.3 M0,0.3 V0.1" strokeWidth={0.08} />
      </g>
    </g>
  );
}

/** The apple, a disc with a leaf. */
function AppleMark({ x, y, r }: Point & { r: number }) {
  const hue = useChartHue();
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={hue(APPLE_HUE)} />
      <path
        d={`M${x},${y - r} q${r * 0.3},${-r * 0.9} ${r},${-r * 0.8}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The throw from the side, to scale but for ball and apple, which are drawn larger: the line of aim (dashed), the ball's path so far, both every
 * tenth of a second, and how far each has dropped, the ball below the line, the apple below its branch.
 */
export function SceneView({ thrown, thrownShot, clock }: { thrown: Throw; thrownShot: Shot; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { scale, at } = sceneOf(thrown, thrownShot);
  const placed = (time: number) => {
    const m = moment(thrown, thrownShot.path, time);
    return {
      ball: at({ x: m.x_m, y: m.y_m }),
      line: at({ x: m.x_m, y: m.y_m + m.under_m }),
      apple: at({ x: thrown.apart_m, y: m.apple_m }),
    };
  };
  const now = placed(clock);
  const [hand, aim] = [at({ x: 0, y: 0 }), at({ x: thrown.apart_m, y: thrown.up_m + thrown.above_m })];
  const branch = at({ x: thrown.apart_m, y: thrown.up_m });
  const flown = Array.from({ length: 41 }, (_, i) => placed((clock * i) / 40).ball);
  const flashes = Array.from({ length: Math.ceil(clock / FLASH_S) }, (_, k) => k * FLASH_S);
  const ground = SCENE.height - SCENE.ground;
  const right = SCENE.width - 16;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fallingapple.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={ground} width={SCENE.width} height={SCENE.ground} fill="currentColor" fillOpacity={0.18} />
      <Surroundings at={at} scale={scale} thrown={thrown} />
      <line
        x1={hand.x}
        y1={hand.y}
        x2={aim.x}
        y2={aim.y}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="7 6"
      />
      <line x1={now.line.x} y1={now.line.y} x2={now.ball.x} y2={now.ball.y} stroke={hue(BALL_HUE)} strokeWidth={3} />
      <line x1={branch.x} y1={branch.y} x2={now.apple.x} y2={now.apple.y} stroke={hue(APPLE_HUE)} strokeWidth={3} />
      <polyline points={joined(flown)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={1.8} />
      {flashes.map((time) => {
        const { ball, apple } = placed(time);
        return (
          <g key={time}>
            <circle cx={ball.x} cy={ball.y} r={DRAWN.dot} fill={hue(BALL_HUE)} />
            <circle cx={apple.x} cy={apple.y} r={DRAWN.dot} fill={hue(APPLE_HUE)} />
          </g>
        );
      })}
      <AppleMark {...now.apple} r={DRAWN.apple} />
      <circle cx={now.ball.x} cy={now.ball.y} r={DRAWN.ball} fill={hue(BALL_HUE)} />
      {thrownShot.hit && clock >= thrownShot.end_s && (
        <circle cx={now.apple.x} cy={now.apple.y} r={20} fill="none" stroke="currentColor" strokeWidth={2.5} />
      )}
      <path d={`M${right - 2 * scale},${ground + 12} v6 H${right} v-6`} fill="none" stroke="currentColor" />
      <text x={right - 2 * scale - 8} y={ground + 21} fontSize={16} textAnchor="end" className="fill-current">
        {"2\u00a0m"}
      </text>
    </svg>
  );
}

const SEEN = { width: 340, height: 220, pad: 18 };

/** The ball as the falling apple sees it, m from the apple. */
function seenAt(thrown: Throw, thrownShot: Shot, time: number): Point {
  const m = moment(thrown, thrownShot.path, time);
  return { x: m.x_m - thrown.apart_m, y: m.y_m - m.apple_m };
}

/** Where a point seen from the apple is drawn, so that the whole throw fits. */
function seenLayout(thrown: Throw, thrownShot: Shot): At {
  const ways = Array.from({ length: 61 }, (_, i) => seenAt(thrown, thrownShot, (thrownShot.end_s * i) / 60).y);
  const [low, high] = [Math.min(...ways, thrown.above_m, 0), Math.max(...ways, thrown.above_m, 0)];
  const wide = thrown.apart_m + PAST_M;
  const scale = Math.min((SEEN.width - 2 * SEEN.pad) / wide, (SEEN.height - 2 * SEEN.pad) / (high - low));
  const x0 = (SEEN.width - scale * wide) / 2 + scale * thrown.apart_m;
  const y0 = (SEEN.height + scale * (high + low)) / 2;
  return ({ x, y }) => ({ x: x0 + scale * x, y: y0 - scale * y });
}

/**
 * The same throw as the apple sees it, which stays in its place here: the ball's way towards it up to now, and dashed the line of aim. Without air
 * and with an apple that lets go at once, the two are one straight line.
 */
export function AppleView({ thrown, thrownShot, clock }: { thrown: Throw; thrownShot: Shot; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const at = seenLayout(thrown, thrownShot);
  const seen = (time: number) => at(seenAt(thrown, thrownShot, time));
  const flown = Array.from({ length: 41 }, (_, i) => seen((clock * i) / 40));
  const flashes = Array.from({ length: Math.ceil(clock / FLASH_S) }, (_, k) => k * FLASH_S);
  const [start, aim, apple] = [
    at({ x: -thrown.apart_m, y: -thrown.up_m }),
    at({ x: 0, y: thrown.above_m }),
    at({ x: 0, y: 0 }),
  ];
  const ball = seen(clock);
  return (
    <svg
      viewBox={`0 0 ${SEEN.width} ${SEEN.height}`}
      role="img"
      aria-label={t("experiments.fallingapple.view_apple")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={start.x} y1={start.y} x2={aim.x} y2={aim.y} stroke="currentColor" strokeDasharray="5 5" />
      <polyline points={joined(flown)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      {flashes.map((time) => {
        const { x, y } = seen(time);
        return <circle key={time} cx={x} cy={y} r={DRAWN.dot} fill={hue(BALL_HUE)} />;
      })}
      <AppleMark {...apple} r={DRAWN.apple} />
      <circle cx={ball.x} cy={ball.y} r={DRAWN.ball} fill={hue(BALL_HUE)} />
    </svg>
  );
}

/** The trick's chart in its own units; the speeds, km/h, and heights, m, it spans. */
const CHART = { width: 340, height: 230, left: 34, right: 328, top: 30, base: 184, low: -5, high: 1 };
const KMH = { from: 36, to: 108, per: 3.6 };
/** The late apple lets go so long after the ball has left the hand, s. */
const LATE_S = 0.2;
const LEGEND = { x: 170, y: 104, row: 17, sample: 18 };

/**
 * How far above the apple the ball passes, over the speed of the throw, aimed straight at the apple from the page's place: an apple that lets go at
 * once, without air and with, one that lets go late and one that stays.
 */
export function TrickView({ thrown }: { thrown: Throw }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.fallingapple.trick.${key}`, values);
  const x = (kmh: number) => CHART.left + ((kmh - KMH.from) / (KMH.to - KMH.from)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - ((m - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  const curves = useMemo(() => {
    const straight: Throw = { ...thrown, above_m: 0, apple: "falls", late_s: 0, air: "without" };
    const over = (change: Partial<Throw>) =>
      Array.from({ length: 37 }, (_, i) => KMH.from + 2 * i).flatMap((kmh) => {
        const { gap_m } = shot({ ...straight, ...change, speed_m_s: kmh / KMH.per });
        return gap_m === null ? [] : [{ kmh, gap: gap_m }];
      });
    return {
      once: over({}),
      air: over({ air: "with" }),
      late: over({ late_s: LATE_S }),
      stays: over({ apple: "stays" }),
    };
  }, [thrown]);
  const drawn = [
    { key: "once", hue: hue(BALL_HUE), dash: undefined },
    { key: "air", hue: hue(BALL_HUE), dash: "4 3" },
    { key: "late", hue: hue(LATE_HUE), dash: undefined },
    { key: "stays", hue: hue(APPLE_HUE), dash: undefined },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fallingapple.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={6} y={16} fontSize={10.5} className="fill-current">
        {words("axis")}
      </text>
      {[0, -2, -4].map((m) => (
        <text key={m} x={CHART.left - 6} y={y(m) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {[40, 60, 80, 100].map((kmh) => (
        <text key={kmh} x={x(kmh)} y={CHART.base + 15} fontSize={10.5} textAnchor="middle" className="fill-current">
          {formatNumber(kmh, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 32} fontSize={10.5} textAnchor="end" className="fill-current">
        {words("speed")}
      </text>
      {drawn.map((line, i) => {
        const row = LEGEND.y + i * LEGEND.row;
        return (
          <g key={line.key}>
            <polyline
              points={joined(curves[line.key].map(({ kmh, gap }) => ({ x: x(kmh), y: y(gap) })))}
              fill="none"
              stroke={line.hue}
              strokeWidth={2.2}
              strokeDasharray={line.dash}
            />
            <line
              x1={LEGEND.x}
              x2={LEGEND.x + LEGEND.sample}
              y1={row - 3.5}
              y2={row - 3.5}
              stroke={line.hue}
              strokeWidth={2.2}
              strokeDasharray={line.dash}
            />
            <text x={LEGEND.x + LEGEND.sample + 5} y={row} fontSize={10.5} className="fill-current">
              {words(line.key, { late: formatNumber(LATE_S, 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
