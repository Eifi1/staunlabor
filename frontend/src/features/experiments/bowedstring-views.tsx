/**
 * The drawings of the bowed string's page: `StringView`, `SpeedChart`, `LimitsChart`, `TrickView`.
 *
 * Apart from `bowedstring-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bowedstring-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/bowedstring.ts`).
 */

import { useId, useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FARTHEST,
  HEAVIEST_N,
  KEPT,
  LIGHTEST_N,
  NEAREST,
  STEPS,
  TONE_HZ,
  corner,
  leastForceN,
  mostForceN,
  shapeM,
  type BowedFigures,
  type Bowing,
  type Motion,
} from "./simulate/bowedstring";
import { STAGE, VIEW_FRAME } from "./stage";

const STRING_HUE = 0;
const BOW_HUE = 4;
const LIMIT_HUE = 2;

/** The string's drawing in its own units: the bridge on the left, the other end on the right, the string at rest along
 *  `mid`, the highest swing `high` units; the bow's hair from `top` to `foot`, a mark on it every `mark` units. */
const SCENE = { width: 560, height: 236, bridge: 44, end: 516, mid: 122, high: 72, top: 30, foot: 212, mark: 18 };

/** How far the string gets to a side in the kept rounds, m: looked at eight times a round. */
function furthest(run: Motion): number {
  let far = 0;
  for (let step = 0; step < KEPT * STEPS; step += STEPS / 8) {
    for (const y of shapeM(run, step)) far = Math.max(far, Math.abs(y));
  }
  return far;
}

/** Points of the lens the ideal corner runs along, half width 1, from end to end and back. */
const LENS = Array.from({ length: 81 }, (_, i) => corner(0, i / 80));

/**
 * The string at a `step` of the kept rounds, seen along the bow's stroke: the bridge left, the lens of the ideal motion
 * dashed, the bow's hair as a band that moves up at its own speed. The dot is the string at the bow: filled while it
 * sticks, hollow while it slips. The sideways motion is drawn much larger than it is.
 */
export function StringView({
  bowing,
  run,
  shown,
  step,
}: {
  bowing: Bowing;
  run: Motion;
  shown: BowedFigures;
  step: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const s = (key: string) => t(`experiments.bowedstring.scene.${key}`);
  const far = useMemo(() => furthest(run), [run]);
  const scale = SCENE.high / Math.max(far, shown.swing_m);
  const heights = shapeM(run, step);
  const x = (share: number) => SCENE.bridge + share * (SCENE.end - SCENE.bridge);
  const y = (m: number) => SCENE.mid - m * scale;
  const line = heights.map((h, i) => `${x(i / (heights.length - 1)).toFixed(1)},${y(h).toFixed(1)}`).join(" ");
  const lens = LENS.map(([at, h]) => `${x(at).toFixed(1)},${y(h * shown.swing_m).toFixed(1)}`).join(" ");
  const bow = x(bowing.place);
  const held = heights[run.bridgeSteps / 2];
  const slips = run.slips[step] === 1;
  const gone = (bowing.speed_m_s * step * scale) / (STEPS * TONE_HZ);
  const marks = Array.from({ length: 13 }, (_, i) => SCENE.foot + SCENE.mark - i * SCENE.mark - (gone % SCENE.mark));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bowedstring.view_string")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={bow - 7} y={SCENE.top} width={14} height={SCENE.foot - SCENE.top} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} stroke={hue(BOW_HUE)}>
        <rect
          x={bow - 7}
          y={SCENE.top}
          width={14}
          height={SCENE.foot - SCENE.top}
          fill={hue(BOW_HUE)}
          fillOpacity={0.22}
          stroke="none"
        />
        {marks.map((at, i) => (
          <line key={i} x1={bow - 7} y1={at} x2={bow + 7} y2={at} strokeWidth={2} strokeOpacity={0.7} />
        ))}
      </g>
      {[SCENE.bridge, SCENE.end].map((end) => (
        <line
          key={end}
          x1={end}
          y1={SCENE.mid - 20}
          x2={end}
          y2={SCENE.mid + 20}
          stroke="currentColor"
          strokeWidth={6}
        />
      ))}
      <polyline points={lens} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 4" />
      <polyline points={line} fill="none" stroke={hue(STRING_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle
        cx={bow}
        cy={y(held)}
        r={6}
        fill={slips ? "var(--bg-surface-2)" : hue(BOW_HUE)}
        stroke={hue(BOW_HUE)}
        strokeWidth={2.5}
      />
      <text x={bow + 14} y={22} fontSize={16} fontWeight={700} className="fill-current">
        {s(slips ? "slips" : "sticks")}
      </text>
      <text x={6} y={228} fontSize={13} className="fill-current">
        {s("bridge")}
      </text>
      <text x={bow + 14} y={228} fontSize={13} className="fill-current">
        {s("bow")}
      </text>
      <text x={SCENE.width - 6} y={228} fontSize={13} textAnchor="end" className="fill-current">
        {s("end")}
      </text>
    </svg>
  );
}

/** The chart of the string's speed, in its own units, and how many rounds it shows. */
const SPEED = { width: 360, height: 156, left: 34, right: 350, top: 24, base: 128 } as const;
const SHOWN = 3;

/** The string's speed at the bow over three rounds: level with the bow while it sticks, far below while it slips back;
 *  the bow's own speed dashed, the moment drawn above as an upright line. */
export function SpeedChart({ bowing, run, step }: { bowing: Bowing; run: Motion; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bowedstring.speed.${key}`);
  const from = Math.min(KEPT - SHOWN, Math.floor(step / STEPS / SHOWN) * SHOWN) * STEPS;
  const [low, high] = useMemo(
    () => run.speed.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [0, bowing.speed_m_s * 1.5]),
    [run, bowing],
  );
  const x = (at: number) => SPEED.left + (at / (SHOWN * STEPS)) * (SPEED.right - SPEED.left);
  const y = (v: number) => SPEED.base - ((v - low) / (high - low)) * (SPEED.base - SPEED.top);
  const points = Array.from(run.speed.subarray(from, from + SHOWN * STEPS), (v, i) =>
    i % 2 === 0 ? `${x(i).toFixed(1)},${y(v).toFixed(1)}` : "",
  ).filter(Boolean);
  return (
    <svg
      viewBox={`0 0 ${SPEED.width} ${SPEED.height}`}
      role="img"
      aria-label={t("experiments.bowedstring.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={13} fontSize={9} className="fill-current">
        {c("axis")}
      </text>
      <text x={SPEED.right} y={13} fontSize={9} textAnchor="end" className="fill-current">
        {c("bow")}
      </text>
      {(y(low) - y(0) > 10 ? [0, low] : [0]).map((v) => (
        <g key={v}>
          <line x1={SPEED.left} y1={y(v)} x2={SPEED.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.3} />
          <text x={SPEED.left - 4} y={y(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(100 * v, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={SPEED.left}
        y1={y(bowing.speed_m_s)}
        x2={SPEED.right}
        y2={y(bowing.speed_m_s)}
        stroke={hue(BOW_HUE)}
        strokeDasharray="5 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(STRING_HUE)} strokeWidth={1.8} />
      <line
        x1={x(step - from)}
        y1={SPEED.top}
        x2={x(step - from)}
        y2={SPEED.base}
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {Array.from({ length: SHOWN + 1 }, (_, i) => (
        <text key={i} x={x(i * STEPS)} y={SPEED.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {i}
        </text>
      ))}
      <text x={SPEED.right} y={SPEED.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("rounds")}
      </text>
    </svg>
  );
}

/** The map of the bow's place and force, in its own units; both axes logarithmic. */
const MAP = { width: 360, height: 244, left: 36, right: 350, top: 22, base: 206 } as const;
const PLACES = Array.from({ length: 41 }, (_, i) => NEAREST * (FARTHEST / NEAREST) ** (i / 40));
const PLACE_TICKS = [0.04, 0.06, 0.1, 0.18];
const FORCE_TICKS = [0.01, 0.1, 1, 10];
const mapX = (place: number) =>
  MAP.left + (Math.log(place / NEAREST) / Math.log(FARTHEST / NEAREST)) * (MAP.right - MAP.left);
const mapY = (force: number) =>
  MAP.base - (Math.log(force / LIGHTEST_N) / Math.log(HEAVIEST_N / LIGHTEST_N)) * (MAP.base - MAP.top);

/** Schelleng's diagram at the bow's speed: between his two limits the full tone is possible. The reader's bowing is the
 *  dot; given `onPick`, a finger takes it anywhere. */
export function LimitsChart({ bowing, onPick }: { bowing: Bowing; onPick: (place: number, force_n: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const c = (key: string) => t(`experiments.bowedstring.limits.${key}`);
  const limit = (of: (b: Bowing) => number) =>
    PLACES.map((place) => `${mapX(place).toFixed(1)},${mapY(of({ ...bowing, place })).toFixed(1)}`);
  const [most, least] = [limit(mostForceN), limit(leastForceN)];
  const middle = { ...bowing, place: 0.13 };
  const take = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p) return;
    const along = (p[0] - MAP.left) / (MAP.right - MAP.left);
    const up = (MAP.base - p[1]) / (MAP.base - MAP.top);
    onPick(NEAREST * (FARTHEST / NEAREST) ** along, LIGHTEST_N * (HEAVIEST_N / LIGHTEST_N) ** up);
  };
  const letGo = () => {
    held.current = false;
  };
  const [cx, cy] = [mapX(bowing.place), mapY(bowing.force_n)];
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="group"
      aria-label={t("experiments.bowedstring.view_limits")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      data-no-dock
      onPointerMove={(e) => {
        if (held.current) take(e);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <polygon points={[...most, ...[...least].reverse()].join(" ")} fill={hue(LIMIT_HUE)} fillOpacity={0.18} />
      {[most, least].map((points, i) => (
        <polyline key={i} points={points.join(" ")} fill="none" stroke={hue(LIMIT_HUE)} strokeWidth={2} />
      ))}
      <line x1={MAP.left} y1={MAP.base} x2={MAP.right} y2={MAP.base} stroke="currentColor" />
      <line x1={MAP.left} y1={MAP.top} x2={MAP.left} y2={MAP.base} stroke="currentColor" />
      <g fontSize={9} className="fill-current">
        {FORCE_TICKS.map((force) => (
          <text key={force} x={MAP.left - 4} y={mapY(force) + 3} textAnchor="end">
            {formatNumber(force, force < 0.1 ? 2 : force < 1 ? 1 : 0, locale)}
          </text>
        ))}
        {PLACE_TICKS.map((place) => (
          <text key={place} x={mapX(place)} y={MAP.base + 12} textAnchor="middle">
            {formatNumber(100 * place, 0, locale)}
          </text>
        ))}
        <text x={6} y={12}>
          {c("axis_force")}
        </text>
        <text x={MAP.right} y={MAP.height - 6} textAnchor="end">
          {c("axis_place")}
        </text>
        <text x={MAP.right - 6} y={mapY(6)} fontSize={11} textAnchor="end">
          {c("hard")}
        </text>
        <text x={MAP.left + 6} y={mapY(0.013)} fontSize={11}>
          {c("light")}
        </text>
        <text
          x={mapX(middle.place)}
          y={mapY(Math.sqrt(leastForceN(middle) * mostForceN(middle))) + 4}
          fontSize={11}
          textAnchor="middle"
        >
          {c("full")}
        </text>
      </g>
      <g
        ref={holdTouch}
        data-testid="bowedstring-grip"
        className="cursor-grab"
        onPointerDown={(e) => {
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
        }}
      >
        <circle cx={cx} cy={cy} r={18} fill="transparent" />
        <circle cx={cx} cy={cy} r={6} fill={hue(BOW_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      </g>
    </svg>
  );
}

/** The trick's four moments, two by two, in the drawing's own units; when in the round each is, and how far ahead of
 *  the corner its arrow points: no further than the bridge, where the corner turns round. */
const TRICK = { width: 360, height: 216, wide: 150, high: 30, left: 18, across: 174, top: 46, down: 104 } as const;
const MOMENTS = [
  { turns: 0.15, ahead: 0.06, key: "away" },
  { turns: 0.6, ahead: 0.06, key: "back" },
  { turns: 0.9, ahead: 0.045, key: "loose" },
  { turns: 0.925, ahead: 0.02, key: "slips" },
] as const;

/** One round of the ideal corner in four moments: on its way out and back while the string sticks, at the bow as it
 *  tears loose, and between bow and bridge while the string slips. An arrow shows where the corner goes. */
export function TrickView({ place }: { place: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const head = useId();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bowedstring.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id={head} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" className="fill-current" />
        </marker>
      </defs>
      {MOMENTS.map(({ turns, ahead, key }, i) => {
        const left = TRICK.left + (i % 2) * TRICK.across;
        const mid = TRICK.top + Math.floor(i / 2) * TRICK.down;
        const at = ([share, height]: readonly [number, number]) =>
          [left + share * TRICK.wide, mid - height * TRICK.high] as const;
        const [cx, cy] = at(corner(place, turns));
        const [nx, ny] = at(corner(place, turns + ahead));
        const bow = left + place * TRICK.wide;
        const slips = key === "slips";
        const out = cy < mid ? -9 : 9;
        return (
          <g key={key}>
            <rect x={bow - 3} y={mid - 32} width={6} height={64} fill={hue(BOW_HUE)} fillOpacity={0.3} />
            <polyline
              points={LENS.map((p) =>
                at(p)
                  .map((v) => v.toFixed(1))
                  .join(),
              ).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeDasharray="3 3"
            />
            <polyline
              points={`${left},${mid} ${cx.toFixed(1)},${cy.toFixed(1)} ${left + TRICK.wide},${mid}`}
              fill="none"
              stroke={hue(STRING_HUE)}
              strokeWidth={2.4}
            />
            <line
              x1={slips ? cx + 12 : cx}
              y1={cy + out}
              x2={slips ? left + 1 : nx}
              y2={slips ? cy + out : ny + out}
              stroke="currentColor"
              strokeWidth={1.5}
              markerEnd={`url(#${head})`}
            />
            <text x={left} y={mid + 55} fontSize={11} className="fill-current">
              {`${i + 1} ${t(`experiments.bowedstring.trick.${key}`)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
