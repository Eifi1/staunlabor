/**
 * The drawings of the page of the ring round the Sun: `SkyView`, `CrystalView`, `TurnChart`.
 *
 * Apart from `halo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `halo-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/halo.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, onScreen } from "./simulate/colour";
import { figures, indexAt, leaves, place, SEEN_NM, type Glint, type HaloFigures, type Setup } from "./simulate/halo";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

const spectral = (nm: number) => css(onScreen(laserColour(nm)));

/** The sky in the canvas's pixels, the Sun in its middle, dark in both themes so that the colours show; `perDeg` pixels a degree. */
const SKY = { width: 480, height: 320, perDeg: 5, ground: "#0b1f3a", land: "#1f2937", sun: "#fff7d6", dot: 2 } as const;
/** The horizon is drawn so far to either side of the Sun, in steps, degrees. */
const HORIZON = { aside: 90, step: 5 } as const;

const skyX = (right: number) => SKY.width / 2 + right * SKY.perDeg;
const skyY = (up: number) => SKY.height / 2 - up * SKY.perDeg;

function paintLand(ctx: CanvasRenderingContext2D, sunDeg: number): void {
  ctx.fillStyle = SKY.land;
  ctx.beginPath();
  ctx.moveTo(-SKY.width, 2 * SKY.height);
  for (let aside = -HORIZON.aside; aside <= HORIZON.aside; aside += HORIZON.step) {
    const [right, up] = place(sunDeg, 0, aside);
    ctx.lineTo(skyX(right), skyY(up));
  }
  ctx.lineTo(2 * SKY.width, 2 * SKY.height);
  ctx.fill();
}

function paintSky(ctx: CanvasRenderingContext2D, glints: readonly Glint[], sunDeg: number, mine: Glint | null): void {
  ctx.fillStyle = SKY.ground;
  ctx.fillRect(0, 0, SKY.width, SKY.height);
  ctx.globalCompositeOperation = "lighter";
  for (const { right_deg, up_deg, nm } of glints) {
    ctx.fillStyle = spectral(nm);
    ctx.fillRect(skyX(right_deg) - SKY.dot / 2, skyY(up_deg) - SKY.dot / 2, SKY.dot, SKY.dot);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = SKY.sun;
  ctx.beginPath();
  ctx.arc(skyX(0), skyY(0), 8, 0, 2 * Math.PI);
  ctx.fill();
  paintLand(ctx, sunDeg);
  if (!mine) return;
  for (const [colour, wide] of [
    ["#000000", 6],
    ["#ffffff", 2.5],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(skyX(mine.right_deg), skyY(mine.up_deg), 8, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

/** Where the crystal in hand glints: a tumbling one is held so that its light goes to the right, a flat one lies right of the Sun. */
function glintInHand(setup: Setup, shown: HaloFigures): Glint | null {
  if (shown.leaves_deg === null || shown.away_deg === null) return null;
  if (setup.kind === "tumbling") return { right_deg: shown.away_deg, up_deg: 0, nm: setup.nm };
  const [right_deg, up_deg] = place(setup.sun_deg, setup.sun_deg, setup.incidence_deg + shown.leaves_deg - 60);
  return { right_deg, up_deg, nm: setup.nm };
}

/** The sky round the Sun: every dot one crystal that sends its light to the eye; the white ring is the crystal in hand. */
export function SkyView({
  setup,
  shown,
  glints,
}: {
  setup: Setup;
  shown: HaloFigures | null;
  glints: readonly Glint[];
}) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (ctx) paintSky(ctx, glints, setup.sun_deg, shown && glintInHand(setup, shown));
  }, [setup, shown, glints]);
  return (
    <canvas
      ref={canvas}
      width={SKY.width}
      height={SKY.height}
      role="img"
      aria-label={t("experiments.halo.view_sky")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: SKY.ground }}
    />
  );
}

const CUT = { width: 360, height: 280, cx: 135, cy: 105, side: 62, reach: 105, arc: 36 } as const;
type Point = [number, number];

/** So far from a point under an angle, degrees, counted from the right and upwards. */
const from = ([x, y]: Point, deg: number, far: number): Point => [
  x + far * Math.cos((deg * Math.PI) / 180),
  y - far * Math.sin((deg * Math.PI) / 180),
];
const list = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const cosine = (deg: number) => Math.cos((deg * Math.PI) / 180);

/** The crystal's corners and where the band of light enters and leaves it: first the ray nearer the edge the two faces would meet in. */
function crossSection(incidence: number, shown: HaloFigures) {
  const middle: Point = [CUT.cx, CUT.cy];
  const corners = [0, 1, 2, 3, 4, 5].map((k) => from(middle, 90 - incidence + 60 * k, CUT.side));
  // The two faces, drawn on, meet here: seen from it, each face runs from one to two sides away.
  const apex = from(middle, 120 - incidence, Math.sqrt(3) * CUT.side);
  const ratio = cosine(shown.inside_deg) / cosine(shown.onward_deg);
  const ends = [Math.max(1, 1 / ratio), Math.max(1, Math.min(2, 2 / ratio))];
  const enters = ends.map((far) => from(apex, 270 - incidence, far * CUT.side));
  const exits = ends.map((far) => from(apex, -30 - incidence, far * ratio * CUT.side));
  return { corners, enters, exits };
}

const halfway = ([[ax, ay], [bx, by]]: Point[]): Point => [(ax + bx) / 2, (ay + by) / 2];

/** The crystal in hand, cut across: the light comes from the left, and the crystal turns under it. */
export function CrystalView({ setup, shown }: { setup: Setup; shown: HaloFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { corners, enters, exits } = crossSection(setup.incidence_deg, shown);
  const [enter, exit] = [halfway(enters), halfway(exits)];
  const colour = spectral(setup.nm);
  const turned = shown.leaves_deg === null ? null : setup.incidence_deg + shown.leaves_deg - 60;
  // All of it thrown back at the second face: mirrored on that face's upright, 60° - i.
  const back = 300 - setup.incidence_deg - shown.inside_deg;
  const upright = (at: Point, deg: number) => list([from(at, deg, 30), from(at, deg + 180, 30)]);
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.halo.view_crystal")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: SKY.ground, color: "#e2e8f0" }}
    >
      <polygon points={list(corners)} fill="#7dd3fc" fillOpacity={0.22} stroke="#e0f2fe" strokeWidth={1.5} />
      <g fill={colour} fillOpacity={0.35}>
        <polygon points={list([[0, enters[0][1]], enters[0], enters[1], [0, enters[1][1]]])} />
        <polygon points={list([enters[0], exits[0], exits[1], enters[1]])} />
        {turned !== null && (
          <polygon
            points={list([exits[0], from(exits[0], -turned, CUT.reach), from(exits[1], -turned, CUT.reach), exits[1]])}
          />
        )}
      </g>
      <g stroke="currentColor" strokeDasharray="2 4" strokeWidth={1.5}>
        <polyline points={upright(enter, 180 - setup.incidence_deg)} />
        <polyline points={upright(exit, 60 - setup.incidence_deg)} />
      </g>
      <polyline points={list([[0, enter[1]], enter, exit])} fill="none" stroke={colour} strokeWidth={2.5} />
      {turned === null ? (
        <polyline
          data-testid="thrown-back"
          points={list([exit, from(exit, back, 40)])}
          stroke={colour}
          strokeWidth={2.5}
          strokeDasharray="6 4"
        />
      ) : (
        <>
          <polyline points={list([exit, [CUT.width, exit[1]]])} stroke="currentColor" strokeDasharray="6 5" />
          <polyline points={list([exit, from(exit, -turned, CUT.reach)])} stroke={colour} strokeWidth={2.5} />
          <path
            d={`M${list([from(exit, 0, CUT.arc)])} A${CUT.arc},${CUT.arc} 0 0 1 ${list([from(exit, -turned, CUT.arc)])}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        </>
      )}
      <text x={CUT.width - 10} y={24} fontSize={14} textAnchor="end" fill="currentColor">
        {turned === null ? t("experiments.halo.crystal.none") : `Δ = ${formatNumber(turned, 1, locale)}°`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 40, right: 346, top: 30, bottom: 206 } as const;
const RANGE = { from: 15, to: 50 } as const;
const chartX = (deg: number) => CHART.left + (deg / 90) * (CHART.right - CHART.left);
const chartY = (deg: number) =>
  CHART.bottom - ((deg - RANGE.from) / (RANGE.to - RANGE.from)) * (CHART.bottom - CHART.top);
/** The two ends of the visible range, in colours that show on a light and on a dark ground. */
const CURVES = [
  { nm: SEEN_NM[0], ink: "#8b5cf6" },
  { nm: SEEN_NM[1], ink: "#ef4444" },
] as const;

function curveOf(nm: number): string {
  const points: Point[] = [];
  for (let k = 0; k <= 360; k++) {
    const incidence = k / 4;
    const out = leaves(indexAt(nm), incidence);
    if (out !== null) points.push([chartX(incidence), chartY(incidence + out - 60)]);
  }
  return list(points);
}

/** How far a crystal turns the light over the angle it is met at: the flat bottom of the curve is the ring's bright edge. */
export function TurnChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(setup), [setup]);
  const curves = useMemo(() => CURVES.map(({ nm, ink }) => ({ ink, points: curveOf(nm) })), []);
  const [low, high] = shown.little_deg ?? [0, 0];
  const word = (deg: number) => `${formatNumber(deg, 0, locale)}°`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.halo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={chartX(low)}
        y={CHART.top}
        width={chartX(high) - chartX(low)}
        height={CHART.bottom - CHART.top}
        fill="currentColor"
        fillOpacity={0.15}
      />
      {[20, 30, 40, 50].map((deg) => (
        <g key={deg}>
          <path d={`M${CHART.left},${chartY(deg)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.3} />
          <text x={CHART.left - 6} y={chartY(deg) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {word(deg)}
          </text>
        </g>
      ))}
      {[0, 30, 60, 90].map((deg) => (
        <g key={deg}>
          <path d={`M${chartX(deg)},${CHART.bottom} v5`} stroke="currentColor" />
          <text
            x={chartX(deg)}
            y={CHART.bottom + 18}
            fontSize={12}
            textAnchor={deg === 90 ? "end" : "middle"}
            className="fill-current"
          >
            {word(deg)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.bottom} H${CHART.right}`} stroke="currentColor" />
      {curves.map(({ ink, points }) => (
        <polyline key={ink} points={points} fill="none" stroke={ink} strokeWidth={2.5} />
      ))}
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.halo.chart.turned")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.halo.chart.met")}
      </text>
    </svg>
  );
}
