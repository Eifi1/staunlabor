/**
 * The drawings of the page on the year's warmth sinking into the ground:
 * `GroundView` (the ground cut open beside its temperature at every depth),
 * `YearChart` (the year outside and at the thermometer) and `TrickView` (what is
 * left of the swing against how late it comes, with two old series of buried
 * thermometers).
 *
 * Apart from `cellar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cellar-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/cellar.ts`).
 */

import { useId, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DEEPEST_M,
  figures,
  leftAfter,
  readings,
  skinDepthM,
  temperatureC,
  WARMEST_DAY,
  YEAR_DAYS,
  type Ground,
} from "./simulate/cellar";
import { STAGE, VIEW_FRAME } from "./stage";

/** Blue and red, as the caption names them. */
const COOL_HUE = 2;
const WARM_HUE = 4;
/** The tree's leaves and the air's curve. */
const LEAF_HUE = 0;
/** What a thermometer in the ground reads: the page's own, and Edinburgh's. */
const READ_HUE = 1;
const JAPAN_HUE = 3;
/** Under this swing, K, the thermometer is said, and drawn, to stand still. */
export const STILL_K = 0.05;
/** Words over a colour stay readable: the frame's colour round the letters. */
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 3.5,
  paintOrder: "stroke",
  strokeLinejoin: "round",
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A moment of the model's year as the reader's language writes its date: day 0 is the first of January. */
export function dateText(day: number, locale: string): string {
  // 2001 has no leap day, and the year's last quarter of a day is still 31 December.
  const at = Date.UTC(2001, 0, 1 + Math.min(364, Math.floor(day)));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(at);
}

/** The scene in its own units: the air, the ground cut open on the left, its temperatures on the right. */
const SCENE = { width: 420, height: 332, ground: 78, foot: 300, west: 34, east: 178, hole: 92, left: 206, right: 408 };
const yOf = (depth: number) => SCENE.ground + (depth / DEEPEST_M) * (SCENE.foot - SCENE.ground);
/** The depths at which the ground's colour is set, every 25 cm; between them it runs on. */
const DEPTHS = Array.from({ length: 61 }, (_, i) => i / 4);

/** Round temperatures between the year's coldest and warmest: every 5 degrees, or every 2 in a narrow year. */
function ticksOf(ground: Ground): number[] {
  const [least, most] = [ground.mean_c - ground.swing_k, ground.mean_c + ground.swing_k];
  const step = ground.swing_k > 6 ? 5 : 2;
  const first = Math.ceil(least / step - 1e-9);
  const count = Math.floor(most / step + 1e-9) - first + 1;
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}

/** A tree on the ground: in leaf as long as the air is warm. */
function Tree({ air }: { air: number }) {
  const hue = useChartHue();
  const y = SCENE.ground;
  return (
    <g stroke="currentColor" strokeWidth={2} fill="none">
      <path
        d={`M150,${y} V${y - 26} M150,${y - 14} L142,${y - 24} M150,${y - 18} L158,${y - 29} M150,${y - 26} L146,${y - 34} M150,${y - 26} L154,${y - 35}`}
      />
      <circle
        cx={150}
        cy={y - 29}
        r={15}
        fill={hue(LEAF_HUE)}
        fillOpacity={0.75 * clamp((air - 5) / 6, 0, 1)}
        stroke="none"
      />
    </g>
  );
}

/** The ground's colour: warmer or cooler than the year's mean there, and roughly by how much. */
function Layers({ ground, day }: { ground: Ground; day: number }) {
  const hue = useChartHue();
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {DEPTHS.map((depth) => {
            const off = (temperatureC(ground, depth, day) - ground.mean_c) / ground.swing_k;
            return (
              <stop
                key={depth}
                offset={depth / DEEPEST_M}
                stopColor={hue(off > 0 ? WARM_HUE : COOL_HUE)}
                // The root lets the little that is left far down still be seen; the caption says so.
                stopOpacity={0.85 * Math.abs(off) ** 0.45}
              />
            );
          })}
        </linearGradient>
      </defs>
      <rect
        x={SCENE.west}
        y={SCENE.ground}
        width={SCENE.east - SCENE.west}
        height={SCENE.foot - SCENE.ground}
        fill={`url(#${id})`}
      />
    </g>
  );
}

/** Beside the ground, at the same depths, how warm it is now and between which bounds it stays all year. */
function Profile({ ground, day }: { ground: Ground; day: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, foot } = SCENE;
  const middle = (left + right) / 2;
  const x = (c: number) => middle + ((c - ground.mean_c) / ground.swing_k) * (right - left - 24) * 0.5;
  const skin = skinDepthM(ground.diffusivity_m2_s);
  const bound = (side: number) =>
    DEPTHS.map((z) => [x(ground.mean_c + side * ground.swing_k * Math.exp(-z / skin)), yOf(z)] as const);
  const here = temperatureC(ground, ground.depth_m, day);
  return (
    <g>
      {ticksOf(ground).map((c) => (
        <g key={c}>
          <line
            x1={x(c)}
            y1={SCENE.ground}
            x2={x(c)}
            y2={foot}
            stroke={c === 0 ? hue(COOL_HUE) : "currentColor"}
            strokeOpacity={c === 0 ? 0.9 : 0.15}
          />
          <text x={x(c)} y={foot + 14} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(c, 0, locale)}
          </text>
        </g>
      ))}
      <polygon
        points={points([...bound(-1), ...bound(1).reverse()])}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <polyline
        points={points(DEPTHS.map((z) => [x(temperatureC(ground, z, day)), yOf(z)] as const))}
        fill="none"
        stroke={hue(READ_HUE)}
        strokeWidth={2.5}
      />
      <line x1={left} y1={SCENE.ground} x2={right} y2={SCENE.ground} stroke="currentColor" />
      <line
        x1={SCENE.east}
        y1={yOf(ground.depth_m)}
        x2={x(here)}
        y2={yOf(ground.depth_m)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="2 3"
      />
      <circle cx={x(here)} cy={yOf(ground.depth_m)} r={4.5} fill={hue(READ_HUE)} stroke="currentColor" />
    </g>
  );
}

/**
 * The ground cut open, fifteen metres of it, under a tree and a year of air: warm
 * and cool layers sink through it, and a thermometer hangs in a hole. Beside it, at
 * the same depths, the temperature now and the bounds it keeps to all year. A drag
 * of the bulb hangs the thermometer deeper.
 */
export function GroundView({
  ground,
  day,
  onDepth,
}: {
  ground: Ground;
  day: number;
  onDepth?: (depth: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef(false);
  const air = temperatureC(ground, 0, day);
  const here = temperatureC(ground, ground.depth_m, day);
  const { west, east, hole, foot } = SCENE;
  const bulb = yOf(ground.depth_m);
  const degrees = (c: number) => `${formatNumber(c, 1, locale)} °C`;

  const depthAt = (svg: SVGSVGElement, event: PointerEvent) => {
    const p = svgPoint(svg, event.clientX, event.clientY);
    if (!p) return;
    const depth = ((p[1] - SCENE.ground) / (foot - SCENE.ground)) * DEEPEST_M;
    onDepth?.(clamp(Math.round(depth * 10) / 10, 0, DEEPEST_M));
  };
  const grab = (event: PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    svg.setPointerCapture?.(event.pointerId);
    held.current = true;
  };
  const release = () => {
    held.current = false;
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cellar.view_ground")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={onDepth ? (event) => held.current && depthAt(event.currentTarget, event) : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <text x={west} y={24} fontSize={15} fontWeight={600} className="fill-current">
        {dateText(day, locale)}
      </text>
      <text x={west} y={43} fontSize={12} className="fill-current">
        {t("experiments.cellar.scene.air", { t: degrees(air) })}
      </text>
      <text x={SCENE.right} y={24} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.cellar.scene.depth_temp")}
      </text>
      <Tree air={air} />
      <Layers ground={ground} day={day} />
      <line x1={west} y1={SCENE.ground} x2={east + 12} y2={SCENE.ground} stroke="currentColor" strokeWidth={2} />
      {[0, 5, 10, 15].map((m) => (
        <text key={m} x={west - 5} y={yOf(m) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {m === 0 ? `0 m` : formatNumber(m, 0, locale)}
        </text>
      ))}
      <Profile ground={ground} day={day} />
      <line x1={hole} y1={SCENE.ground - 8} x2={hole} y2={bulb} stroke="var(--bg-surface-2)" strokeWidth={7} />
      <line x1={hole} y1={SCENE.ground - 8} x2={hole} y2={bulb} stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={hole}
        cy={bulb}
        r={8}
        fill={hue(here > ground.mean_c ? WARM_HUE : COOL_HUE)}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={hole + 14} y={bulb + 5} fontSize={14} fontWeight={600} className="fill-current" {...HALO}>
        {degrees(here)}
      </text>
      {onDepth && (
        <g ref={holdTouch} className="cursor-grab" onPointerDown={grab}>
          <circle cx={hole} cy={bulb} r={24} fill="transparent" />
        </g>
      )}
    </svg>
  );
}

/** The year's two panels in their own units: the air above, the thermometer below. */
const YEAR = { width: 320, height: 214, left: 12, right: 268, air: 50, here: 142, half: 27 };
const xOfDay = (day: number) => YEAR.left + (day / YEAR_DAYS) * (YEAR.right - YEAR.left);
const DAYS = Array.from({ length: 122 }, (_, i) => (i / 121) * YEAR_DAYS);

/** One panel: a year's swing about its mean, drawn on a scale of its own, its warmest moment marked. */
function Panel({
  y,
  mean,
  swing,
  warmest,
  day,
  name,
  colour,
}: {
  y: number;
  mean: number;
  swing: number;
  /** The day of the year at which it is warmest. */
  warmest: number;
  day: number;
  name: string;
  colour: string;
}) {
  const locale = useLocale();
  const still = swing < STILL_K;
  const at = (d: number) => y - (still ? 0 : YEAR.half * Math.cos((2 * Math.PI * (d - warmest)) / YEAR_DAYS));
  const digits = swing < 1 ? 2 : 1;
  const degrees = (c: number) => `${formatNumber(c, digits, locale)} °C`;
  return (
    <g>
      <text x={YEAR.left} y={y - YEAR.half - 9} fontSize={10} fontWeight={600} className="fill-current">
        {name}
      </text>
      <line x1={YEAR.left} y1={y} x2={YEAR.right} y2={y} stroke="currentColor" strokeOpacity={0.3} />
      <polyline
        points={points(DAYS.map((d) => [xOfDay(d), at(d)] as const))}
        fill="none"
        stroke={colour}
        strokeWidth={2.5}
      />
      {!still && (
        <line
          x1={xOfDay(warmest)}
          y1={y - YEAR.half}
          x2={xOfDay(warmest)}
          y2={y + YEAR.half}
          stroke={colour}
          strokeDasharray="3 3"
        />
      )}
      {(still ? [0] : [1, -1]).map((side) => (
        <text key={side} x={YEAR.right + 5} y={y - side * YEAR.half + 3} fontSize={9} className="fill-current">
          {degrees(mean + side * swing)}
        </text>
      ))}
      <circle cx={xOfDay(day)} cy={at(day)} r={3.5} fill={colour} stroke="currentColor" />
    </g>
  );
}

/** The year outside and at the thermometer, one under the other: when each is warmest, and between which temperatures. */
export function YearChart({ ground, day }: { ground: Ground; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(ground);
  const month = (m: number) =>
    new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(Date.UTC(2001, m, 1));
  const foot = YEAR.here + YEAR.half + 8;
  return (
    <svg
      viewBox={`0 0 ${YEAR.width} ${YEAR.height}`}
      role="img"
      aria-label={t("experiments.cellar.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Panel
        y={YEAR.air}
        mean={ground.mean_c}
        swing={ground.swing_k}
        warmest={WARMEST_DAY}
        day={day}
        name={t("experiments.cellar.year.air")}
        colour={hue(LEAF_HUE)}
      />
      <Panel
        y={YEAR.here}
        mean={ground.mean_c}
        swing={f.swing_k}
        warmest={f.warmest_day}
        day={day}
        name={t("experiments.cellar.year.here", { depth: formatNumber(ground.depth_m, 1, locale) })}
        colour={hue(READ_HUE)}
      />
      <line x1={YEAR.left} y1={foot} x2={YEAR.right} y2={foot} stroke="currentColor" />
      {[0, 3, 6, 9].map((m) => (
        <g key={m}>
          <line
            x1={xOfDay((m / 12) * YEAR_DAYS)}
            y1={foot}
            x2={xOfDay((m / 12) * YEAR_DAYS)}
            y2={foot + 4}
            stroke="currentColor"
          />
          <text x={xOfDay((m / 12) * YEAR_DAYS) + 2} y={foot + 14} fontSize={9} className="fill-current">
            {month(m)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's frame in its own units, and the most days late it shows. */
const TRICK = { width: 320, height: 220, left: 34, right: 308, top: 26, base: 182, days: 280 };

/**
 * The trick: what is left of the year's swing against how many days late it
 * comes. One curve for every ground, on it the thermometers of Edinburgh and of
 * Japan as they were read, and the reader's own.
 */
export function TrickView({ ground }: { ground: Ground }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(ground);
  const x = (days: number) => TRICK.left + (days / TRICK.days) * (TRICK.right - TRICK.left);
  const y = (left: number) => TRICK.base - left * (TRICK.base - TRICK.top);
  const curve = Array.from({ length: 71 }, (_, i) => i * 4).map((d) => [x(d), y(leftAfter(d))] as const);
  const half = YEAR_DAYS / 2;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.cellar.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((left) => (
        <g key={left}>
          <line x1={TRICK.left} y1={y(left)} x2={TRICK.right} y2={y(left)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={TRICK.left - 4} y={y(left) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * left, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[0, 50, 100, 150, 200, 250].map((d) => (
        <text key={d} x={x(d)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.cellar.trick.axis_left")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.cellar.trick.axis_late")}
      </text>
      <line x1={x(half)} y1={y(0.36)} x2={x(half)} y2={TRICK.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={x(half)} y={y(0.36) - 5} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.cellar.trick.half", { left: formatNumber(100 * leftAfter(half), 0, locale) })}
      </text>
      <polyline points={points(curve)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {readings().map((r) =>
        r.ground === "edinburgh" ? (
          <circle key={`e${r.depth_m}`} cx={x(r.late_days)} cy={y(r.left)} r={4} fill={hue(READ_HUE)} />
        ) : (
          <rect
            key={`j${r.depth_m}`}
            x={x(r.late_days) - 3.5}
            y={y(r.left) - 3.5}
            width={7}
            height={7}
            fill={hue(JAPAN_HUE)}
          />
        ),
      )}
      {f.lag_days <= TRICK.days && (
        <circle cx={x(f.lag_days)} cy={y(f.share)} r={6.5} fill="none" stroke="currentColor" strokeWidth={2} />
      )}
      <g fontSize={9}>
        <circle cx={TRICK.right - 118} cy={TRICK.top + 4} r={4} fill={hue(READ_HUE)} />
        <rect x={TRICK.right - 121.5} y={TRICK.top + 15.5} width={7} height={7} fill={hue(JAPAN_HUE)} />
        <circle cx={TRICK.right - 118} cy={TRICK.top + 34} r={5} fill="none" stroke="currentColor" strokeWidth={2} />
        {(["edinburgh", "japan", "yours"] as const).map((key, i) => (
          <text key={key} x={TRICK.right - 108} y={TRICK.top + 7 + 15 * i} className="fill-current">
            {t(`experiments.cellar.trick.${key}`)}
          </text>
        ))}
      </g>
    </svg>
  );
}
