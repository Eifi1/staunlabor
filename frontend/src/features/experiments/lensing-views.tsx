/**
 * The drawings of the page of the star that shifts: `SkyView`, `ShiftChart`,
 * `RaysView`.
 *
 * Apart from `lensing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lensing-sections.tsx`
 * the text below it, and this file the drawings. Every place drawn is the
 * port's (`simulate/lensing.ts`), in the sun's radii; only from the earth are
 * the shifts drawn 500 times too large, and the drawing says so.
 */

import { useId, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_X,
  MOST_Y,
  SOURCE,
  figures,
  images,
  ray,
  rimArcsec,
  stars,
  type LensingFigures,
  type Setup,
} from "./simulate/lensing";
import { STAGE, VIEW_FRAME } from "./stage";

/** The sky is dark in both themes: at an eclipse, and far outside. */
const NIGHT = { sky: "#10162b", moon: "#04060d", ink: "#e8ecf7", faint: "#8e9cc4", sun: "#ffd75e", mine: "#ffb066" };
/** The palette's red for Einstein, blue for Newton, purple for the reader's star on the light ground. */
const EINSTEIN_HUE = 4;
const NEWTON_HUE = 2;
const MINE_HUE = 1;

/** The sky in its own units: the sun's middle and units per sun's radius. */
const SKY = { width: 360, height: 320, cx: 180, cy: 160, k: 26 } as const;
/** How much too large the shifts are drawn from the earth. */
const ENLARGED = 500;
/** Points round the faraway thing's edge. */
const EDGE = 240;

const skyX = (x: number) => SKY.cx + SKY.k * x;
const skyY = (y: number) => SKY.cy - SKY.k * y;
const clamp = (v: number, most: number) => Math.min(most, Math.max(-most, v));

/** A star where it would stand (a dashed ring), where it is seen (a dot), and the line between them. */
function Shifted({
  x,
  y,
  by,
  color,
  size,
  hidden = false,
}: {
  x: number;
  y: number;
  /** How far out it is drawn from its place, sun's radii. */
  by: number;
  color: string;
  size: number;
  hidden?: boolean;
}) {
  const r = Math.hypot(x, y) || 1;
  const out = [skyX(x * (1 + by / r)), skyY(y * (1 + by / r))] as const;
  return (
    <g>
      <circle cx={skyX(x)} cy={skyY(y)} r={size + 1} fill="none" stroke={color} strokeDasharray="2 1.5" />
      {!hidden && (
        <>
          <line x1={skyX(x)} y1={skyY(y)} x2={out[0]} y2={out[1]} stroke={color} strokeWidth={1.2} />
          <circle cx={out[0]} cy={out[1]} r={size} fill={color} />
        </>
      )}
    </g>
  );
}

/** The eclipse of 1919: the seven stars of the lens at Sobral round the hidden sun, and the reader's. */
function EclipseSky({ setup, shown }: { setup: Setup; shown: LensingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const glow = useId().replace(/:/g, "");
  const inRadii = (arcsec: number) => (ENLARGED * arcsec) / shown.sun_arcsec;
  return (
    <>
      <radialGradient id={glow}>
        <stop offset="45%" stopColor="#dfe6ff" stopOpacity={0.75} />
        <stop offset="100%" stopColor="#dfe6ff" stopOpacity={0} />
      </radialGradient>
      <circle cx={SKY.cx} cy={SKY.cy} r={2 * SKY.k} fill={`url(#${glow})`} />
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.k} fill={NIGHT.moon} />
      {stars().map((star) => {
        const by = inRadii(shown.rim_arcsec / star.r);
        const out = 1 + by / star.r;
        // No. 2 moves to the left: on its right the number would stand on its own line.
        const left = star.number === 2 || star.number === 3;
        return (
          <g key={star.number}>
            <Shifted x={star.x} y={star.y} by={by} color={NIGHT.ink} size={2.6} />
            <text
              x={skyX(star.x * out) + (left ? -6 : 6)}
              y={skyY(star.y * out) + 3.5}
              fontSize={10}
              textAnchor={left ? "end" : "start"}
              fill={NIGHT.faint}
            >
              {star.number}
            </text>
          </g>
        );
      })}
      <Shifted
        x={setup.x}
        y={setup.y}
        by={inRadii(shown.shift_arcsec)}
        color={NIGHT.mine}
        size={4}
        hidden={shown.seen === "hidden"}
      />
      <text x={8} y={16} fontSize={12} fill={NIGHT.ink}>
        {t("experiments.lensing.scene.date")}
      </text>
      <text x={8} y={SKY.height - 9} fontSize={11} fill={NIGHT.ink}>
        {t("experiments.lensing.scene.enlarged", { n: formatNumber(ENLARGED, 0, locale) })}
      </text>
    </>
  );
}

/**
 * The two pictures of a disc round `(x, y)`, as one path: where it covers the sun's middle, a ring. The
 * points stand closest where the edge comes nearest to the middle: there a hair's breadth of edge is
 * drawn out to half a ring, and even steps would jump across it and fill the arc. For the same reason an
 * edge that runs exactly through the middle is drawn just beside it.
 */
function picturePath(x: number, y: number, pull: number): string {
  const r = Math.hypot(x, y);
  const beside = Math.abs(r - SOURCE) < 0.002 ? (SOURCE + 0.002) / r : 1;
  const inwards = Math.atan2(-y, -x);
  const edge = Array.from({ length: EDGE }, (_, i) => {
    const a = inwards + Math.PI * ((2 * i + 1) / EDGE - 1) ** 3;
    return images(x * beside + SOURCE * Math.cos(a), y * beside + SOURCE * Math.sin(a), pull);
  });
  const loop = (points: [number, number][]) =>
    `M${points.map(([px, py]) => `${skyX(px).toFixed(2)},${skyY(py).toFixed(2)}`).join(" L")} Z`;
  return `${loop(edge.map(([ox, oy]) => [ox, oy]))} ${loop(edge.map(([, , ix, iy]) => [ix, iy]))}`;
}

/** The sun from far outside, always drawn as large, and something behind it, bent round its rim. */
function FarSky({ setup, shown }: { setup: Setup; shown: LensingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <path d={picturePath(setup.x, setup.y, shown.pull)} fill={NIGHT.mine} fillRule="evenodd" />
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.k} fill={NIGHT.sun} />
      {shown.ring > 1 && (
        <circle
          cx={SKY.cx}
          cy={SKY.cy}
          r={shown.ring * SKY.k}
          fill="none"
          stroke={NIGHT.ink}
          strokeOpacity={0.7}
          strokeDasharray="1.5 3"
        />
      )}
      <circle
        cx={skyX(setup.x)}
        cy={skyY(setup.y)}
        r={SOURCE * SKY.k}
        fill="none"
        stroke={shown.r < 1 ? NIGHT.moon : NIGHT.ink}
        strokeDasharray="2 2"
      />
      <text x={8} y={16} fontSize={12} fill={NIGHT.ink}>
        {t("experiments.lensing.scene.from", { n: formatNumber(shown.from_au, 0, locale) })}
      </text>
    </>
  );
}

/**
 * The sky round the sun, north up. Given `onMove`, the reader's star is taken
 * by mouse or finger, by the place where it would stand without the sun.
 */
export function SkyView({
  setup,
  shown,
  onMove,
}: {
  setup: Setup;
  shown: LensingFigures;
  onMove?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const [holding, setHolding] = useState(false);
  const grabbed = useRef(false);
  const release = () => {
    grabbed.current = false;
    setHolding(false);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!grabbed.current || !onMove) return;
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (p) onMove(clamp((p[0] - SKY.cx) / SKY.k, MOST_X), clamp((SKY.cy - p[1]) / SKY.k, MOST_Y));
  };
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t(`experiments.lensing.view_${setup.sky}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      style={{ backgroundColor: NIGHT.sky }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {setup.sky === "eclipse" ? <EclipseSky setup={setup} shown={shown} /> : <FarSky setup={setup} shown={shown} />}
      {onMove && (
        <circle
          ref={holdTouch}
          cx={skyX(setup.x)}
          cy={skyY(setup.y)}
          r={20}
          fill="transparent"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            grabbed.current = true;
            setHolding(true);
          }}
        />
      )}
    </svg>
  );
}

/** The chart's frame, in its own units, and the distances it spans, sun's radii. */
const CHART = { width: 320, height: 200, left: 30, right: 312, top: 22, base: 170, from: 1, to: 6.5 } as const;
/** The highest shift the axis reaches, by the sun's mass, arcseconds. */
const TOPS = [2, 4, 6] as const;

/** Where a star's number stands beside its dot, if not to the right above it: nos. 2 and 3 stand close
 *  together, and over no. 11 runs Einstein's curve. */
const LABELS: Partial<Record<number, { dx: number; dy: number }>> = { 3: { dx: -2.5, dy: -6 }, 11: { dx: 4, dy: 11 } };

/** The two reckonings by colour and dash, top right, where the curves are low. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <>
      {(["einstein", "newton"] as const).map((law, i) => (
        <g key={law}>
          <line
            x1={206}
            y1={CHART.top + 10 + 14 * i}
            x2={228}
            y2={CHART.top + 10 + 14 * i}
            stroke={hue(law === "einstein" ? EINSTEIN_HUE : NEWTON_HUE)}
            strokeWidth={2}
            strokeDasharray={law === "einstein" ? undefined : "5 3"}
          />
          <text x={233} y={CHART.top + 13.5 + 14 * i} fontSize={10} className="fill-current">
            {t(`experiments.lensing.play.law_${law}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/**
 * How far a star seems shifted, by its distance from the sun's middle: the
 * two reckonings as curves for the sun's mass set, the seven stars as they
 * were measured in 1919, and the reader's star.
 */
export function ShiftChart({ setup, shown }: { setup: Setup; shown: LensingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = TOPS.find((v) => v >= rimArcsec(setup.mass, "einstein")) ?? TOPS[TOPS.length - 1];
  const x = (r: number) => CHART.left + ((r - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
  const y = (arcsec: number) => CHART.base - (arcsec / top) * (CHART.base - CHART.top);
  const curve = (law: Setup["law"]) =>
    Array.from({ length: 56 }, (_, i) => CHART.from + i / 10)
      .map((r) => `${x(r).toFixed(1)},${y(rimArcsec(setup.mass, law) / r).toFixed(1)}`)
      .join(" ");
  const mine = shown.seen !== "hidden" && shown.outer <= CHART.to;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lensing.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line
            x1={CHART.left}
            y1={y((top * i) / 4)}
            x2={CHART.right}
            y2={y((top * i) / 4)}
            stroke="currentColor"
            strokeOpacity={i === 0 ? 0.6 : 0.15}
          />
          <text x={CHART.left - 4} y={y((top * i) / 4) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber((top * i) / 4, 1, locale)}
          </text>
        </g>
      ))}
      {[1, 2, 3, 4, 5, 6].map((r) => (
        <text key={r} x={x(r)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(r, 0, locale)}
        </text>
      ))}
      <polyline points={curve("einstein")} fill="none" stroke={hue(EINSTEIN_HUE)} strokeWidth={2} />
      <polyline points={curve("newton")} fill="none" stroke={hue(NEWTON_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      {stars().map((star) => (
        <g key={star.number}>
          <circle cx={x(star.r)} cy={y(star.measured)} r={3} fill="currentColor" />
          <text
            x={x(star.r) + (LABELS[star.number]?.dx ?? 5)}
            y={y(star.measured) + (LABELS[star.number]?.dy ?? -4)}
            fontSize={9}
            className="fill-current"
          >
            {star.number}
          </text>
        </g>
      ))}
      {mine && (
        <circle
          cx={x(shown.outer)}
          cy={y(shown.shift_arcsec)}
          r={5}
          fill="none"
          stroke={hue(MINE_HUE)}
          strokeWidth={2.5}
        />
      )}
      <Legend />
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.lensing.chart.up")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.lensing.chart.across")}
      </text>
    </svg>
  );
}

/** The rays' frame: the sun's place, units per AU and per sun's radius, how far the picture reaches, AU. */
const RAYS = { width: 360, height: 178, sun: 60, cy: 78, au: 0.145, k: 34, reach: 2070 } as const;
/** How far out the rays pass, sun's radii, on both sides. */
const PASSES = [1, 1.25, 1.5] as const;

/**
 * The rays of a star endlessly far to the left, passing the sun at three
 * distances on both sides, and where they cross behind it: lengthwise in AU,
 * upwards in the sun's radii, thousands of times too high. `away` marks where
 * the reader looks from.
 */
export function RaysView({ setup, away = null, label }: { setup: Setup; away?: number | null; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const focus = figures(setup).focus_au;
  const x = (au: number) => RAYS.sun + RAYS.au * au;
  const y = (r: number) => RAYS.cy - RAYS.k * r;
  const foot = 2 * RAYS.cy;
  return (
    <svg
      viewBox={`0 0 ${RAYS.width} ${RAYS.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <clipPath id={clip}>
        <rect x={0} y={4} width={RAYS.width} height={foot - 8} />
      </clipPath>
      <line x1={0} y1={RAYS.cy} x2={RAYS.width} y2={RAYS.cy} stroke="currentColor" strokeOpacity={0.3} />
      <g clipPath={`url(#${clip})`} stroke={hue(EINSTEIN_HUE)} strokeWidth={1.3} fill="none">
        {PASSES.flatMap((b) => [b, -b]).map((b) => (
          <path
            key={b}
            d={`M0,${y(b)} L${RAYS.sun},${y(b)} L${x(RAYS.reach)},${y(ray(b, RAYS.reach, focus)).toFixed(1)}`}
          />
        ))}
      </g>
      <ellipse cx={RAYS.sun} cy={RAYS.cy} rx={5} ry={RAYS.k} fill={NIGHT.sun} stroke="currentColor" />
      {focus !== null && x(focus) < RAYS.width && (
        <circle cx={x(focus)} cy={RAYS.cy} r={4} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      )}
      {away !== null && (
        <path d={`M${x(away)},${RAYS.cy + 7} l-5,9 h10 Z`} fill={hue(MINE_HUE)} stroke="var(--bg-surface)" />
      )}
      {[0, 500, 1000, 1500, 2000].map((au) => (
        <g key={au}>
          <line x1={x(au)} y1={foot} x2={x(au)} y2={foot + 4} stroke="currentColor" />
          <text
            x={x(au)}
            y={foot + 14}
            fontSize={9}
            textAnchor={au === 2000 ? "end" : "middle"}
            className="fill-current"
          >
            {au === 0 ? t("experiments.lensing.scene.sun") : formatNumber(au, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={foot} x2={x(2000)} y2={foot} stroke="currentColor" />
      <text x={(x(500) + x(1000)) / 2} y={foot + 14} fontSize={9} textAnchor="middle" className="fill-current">
        au
      </text>
    </svg>
  );
}
