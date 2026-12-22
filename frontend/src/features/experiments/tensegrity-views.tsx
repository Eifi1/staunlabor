/**
 * The drawings of the tensegrity prism's page: `PrismView`, `TorqueChart`, `TrickView`, `ModesChart`.
 *
 * Apart from `tensegrity-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `tensegrity-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the
 * port's (`simulate/tensegrity.ts`).
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DOWEL_M,
  MEMBERS,
  corners,
  figures,
  freeRangeDeg,
  radiusM,
  restSideM,
  shape,
  sideM,
  type Corner,
  type Prism,
  type Shape,
} from "./simulate/tensegrity";
import { STAGE, VIEW_FRAME } from "./stage";

/** How the prism is seen: from the side, a little from above, or straight down. */
export type View = "side" | "top";

/** The scene in its own units: its middle, the table's line, how tall the prism is drawn. */
const SCENE = { width: 320, height: 300, cx: 160, base: 266, tall: 232, wide: 112, middle: 150 };
/** The side view: the prism turned so no stick hides another, seen 18° from above. */
const AZIMUTH = (-28 * Math.PI) / 180;
const ELEVATION = (18 * Math.PI) / 180;
/** The members' hues: the sticks push, the strings pull, the hand turns. */
const STICK_HUE = 4;
const STRING_HUE = 2;
const HAND_HUE = 0;
/** The pull a string is drawn thickest at, N. */
const FULL_PULL_N = 12;
/** The hand's twists the page lets a reader hold, °. */
export const HAND_DEG = { lowest: 100, highest: 165 } as const;

interface Placed {
  x: number;
  y: number;
  depth: number;
}

/** A corner on the screen, and how far back it lies. */
function place(c: Corner, view: View, scale: number): Placed {
  const [x, y, z] = c;
  const across = x * Math.cos(AZIMUTH) - y * Math.sin(AZIMUTH);
  const back = x * Math.sin(AZIMUTH) + y * Math.cos(AZIMUTH);
  if (view === "top") return { x: SCENE.cx + across * scale, y: SCENE.middle - back * scale, depth: -z };
  const up = z * Math.cos(ELEVATION) + back * Math.sin(ELEVATION);
  return { x: SCENE.cx + across * scale, y: SCENE.base - up * scale, depth: back * Math.cos(ELEVATION) - z };
}

/** Pixels a metre: the side view fits the sticks' length, the top view the triangles' circle. */
const scaleOf = (prism: Prism, view: View) =>
  view === "top" ? SCENE.wide / radiusM(prism) : SCENE.tall / prism.strut_m;

/** One member as drawn: a stick `stick` thick in its hue, a string as thick as its pull, a slack one dashed. */
function Member({ a, b, kind, force, stick }: { a: Placed; b: Placed; kind: string; force: number; stick: number }) {
  const hue = useChartHue();
  if (kind === "strut") {
    const width = stick;
    // A stick that pushes on nothing (the strings slack) drawn paler.
    return (
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={hue(STICK_HUE)}
        strokeOpacity={force > 0 ? 1 : 0.55}
        strokeWidth={width}
        strokeLinecap="round"
      />
    );
  }
  const slack = force <= 0;
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={slack ? "currentColor" : hue(STRING_HUE)}
      strokeOpacity={slack ? 0.45 : 0.95}
      strokeWidth={slack ? 1.2 : 1.2 + 2.6 * Math.min(1, force / FULL_PULL_N)}
      strokeDasharray={slack ? "4 3" : undefined}
    />
  );
}

/** The hand's push on the top: an arc round the top's middle, its head the way the hand turns. */
function HandArrow({ shown, scale, view }: { shown: Shape; scale: number; view: View }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sign = Math.sign(shown.torque_nm);
  if (sign === 0) return null;
  const ring = 1.45 * shown.radius_m;
  // On the side nearest the reader, whatever the twist: behind the top the arc ran into its strings.
  const front = -Math.PI / 2 - AZIMUTH;
  const arc = Array.from({ length: 13 }, (_, k) => {
    const a = front + sign * ((k - 6) / 6) * 0.7;
    return place([ring * Math.cos(a), ring * Math.sin(a), shown.height_m], view, scale);
  });
  const path = arc.map((p, k) => `${k === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return (
    <g>
      <path d={path} fill="none" stroke={hue(HAND_HUE)} strokeWidth={2.4} markerEnd="url(#tensegrity-hand)" />
      {/* In the corner, clear of every member. */}
      <text x={SCENE.width - 8} y={18} fontSize={13} textAnchor="end" fill={hue(HAND_HUE)}>
        {t("experiments.tensegrity.scene.hand", { torque: formatNumber(Math.abs(shown.torque_nm) * 1000, 1, locale) })}
      </text>
    </g>
  );
}

/**
 * The prism from the side, a little from above, or straight down: the two
 * triangles of end strings, the three side strings and the three sticks, far
 * members first; the sticks in the hue of their push, the strings as thick as
 * their pull, slack ones dashed; the hand's push as an arc over the top. A
 * drag on the top turns it.
 */
export function PrismView({
  prism,
  shown,
  view,
  onTurn,
}: {
  prism: Prism;
  shown: Shape;
  view: View;
  onTurn?: (twistDeg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const grab = useRef<{ x: number; twist: number } | null>(null);
  const [holding, setHolding] = useState(false);
  const scale = scaleOf(prism, view);
  // A dowel as thick as drawn to scale, within what still reads as a stick: seen from
  // above the triangles fill the frame and a dowel to scale would be a bar.
  const stick = Math.min(view === "top" ? 6 : 10, Math.max(3, DOWEL_M * scale * 0.8));
  const placed = corners(shown).map((c) => place(c, view, scale));
  const forces = { strut: shown.strut_n, side: shown.side_n, end: shown.end_n };
  const order = [...MEMBERS].sort(
    ([i, j], [k, l]) => placed[k].depth + placed[l].depth - placed[i].depth - placed[j].depth,
  );
  const top = placed.slice(3);
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tensegrity.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (!grab.current || !onTurn || !at) return;
        const turned = grab.current.twist + ((at[0] - grab.current.x) / (scale * shown.radius_m)) * (180 / Math.PI);
        onTurn(Math.min(HAND_DEG.highest, Math.max(HAND_DEG.lowest, turned)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <marker id="tensegrity-hand" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(HAND_HUE)} />
        </marker>
      </defs>
      {view === "side" && (
        <ellipse
          cx={SCENE.cx}
          cy={SCENE.base + 6}
          rx={SCENE.width * 0.38}
          ry={14}
          className="fill-current"
          fillOpacity={0.08}
        />
      )}
      {order.map(([i, j, kind]) => (
        <Member key={`${i}-${j}`} a={placed[i]} b={placed[j]} kind={kind} force={forces[kind]} stick={stick} />
      ))}
      {placed.map((p, k) => (
        <circle key={k} cx={p.x} cy={p.y} r={2.6} className="fill-current" />
      ))}
      <HandArrow shown={shown} scale={scale} view={view} />
      {onTurn && (
        // The top's triangle, wide enough for a finger, is the handle a drag turns.
        <polygon
          ref={holdTouch}
          points={top.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
          fill="transparent"
          stroke="transparent"
          strokeWidth={36}
          strokeLinejoin="round"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGPolygonElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            const at = svg ? svgPoint(svg, e.clientX, e.clientY) : null;
            if (!svg || !at) return;
            svg.setPointerCapture?.(e.pointerId);
            grab.current = { x: at[0], twist: shown.twist_deg };
            setHolding(true);
          }}
        />
      )}
      <text x={8} y={18} fontSize={13} className="fill-current">
        {t("experiments.tensegrity.scene.twist", { deg: formatNumber(shown.twist_deg, 1, locale) })}
      </text>
    </svg>
  );
}

/** The twists the torque chart's scale is taken at. */
const NEAR_DEG = { low: 135, high: 165 } as const;
/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 42, right: 308, base: 146, top: 18 };

/** A line of points on a chart. */
const line = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/**
 * The torque a hand needs to hold the top, over the twist it holds it at:
 * naught at 150°, the steeper there the harder the strings are tied; where
 * every string hangs slack, naught over a range (shaded). The twist now as a
 * dot. The curve stops at the frame, the dot stands at its edge: drawn along
 * the edge, a torque past it looked like a slack range.
 */
export function TorqueChart({ prism, shown }: { prism: Prism; shown: Shape }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const twists = Array.from({ length: 66 }, (_, k) => HAND_DEG.lowest + k);
  const torques = twists.map((d) => shape(prism, d).torque_nm * 1000);
  // Scaled to the torques 15° either side of 150°, where a hand turns it: further
  // off they climb past the frame, and near 150° the slope would be lost under them.
  const near = [NEAR_DEG.low, NEAR_DEG.high].map((d) => Math.abs(shape(prism, d).torque_nm * 1000));
  const most = Math.max(20, ...near) * 1.1;
  const x = (d: number) =>
    CHART.left + ((d - HAND_DEG.lowest) / (HAND_DEG.highest - HAND_DEG.lowest)) * (CHART.right - CHART.left);
  const mid = (CHART.top + CHART.base) / 2;
  const y = (m: number) => mid - (Math.max(-most, Math.min(most, m)) / most) * (mid - CHART.top);
  const inside = twists.flatMap((d, k): [number, number][] =>
    Math.abs(torques[k]) <= most ? [[x(d), y(torques[k])]] : [],
  );
  const free = freeRangeDeg(prism);
  const clip = (d: number) => Math.min(HAND_DEG.highest, Math.max(HAND_DEG.lowest, d));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tensegrity.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {free && (
        <rect
          x={x(clip(free[0]))}
          y={CHART.top}
          width={x(clip(free[1])) - x(clip(free[0]))}
          height={CHART.base - CHART.top}
          className="fill-current"
          fillOpacity={0.08}
        />
      )}
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(150)} y1={CHART.top} x2={x(150)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <polyline points={line(inside)} fill="none" stroke={hue(HAND_HUE)} strokeWidth={2} />
      <circle cx={x(clip(shown.twist_deg))} cy={y(shown.torque_nm * 1000)} r={4.5} fill={hue(HAND_HUE)} />
      <text x={CHART.left - 4} y={CHART.top + 8} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-most, 0, locale)}
      </text>
      {[100, 150, 165].map((d) => (
        <text key={d} x={x(d)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(d, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tensegrity.chart.axis_twist")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.tensegrity.chart.axis_torque")}
      </text>
    </svg>
  );
}

/**
 * The trick: the side string's length over the twist with the end strings
 * just taut, shortest at 150°; dashed, the length it is tied to. Where the
 * curve lies below the dashed line the string hangs slack and the top turns
 * freely; tied shorter than the curve's bottom, it is stretched at every twist.
 */
export function TrickView({ prism }: { prism: Prism }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r0 = radiusM(prism);
  const twists = Array.from({ length: 81 }, (_, k) => 90 + k);
  const lengths = twists.map((d) => sideM(prism, r0, (d * Math.PI) / 180) * 1000);
  const tied = restSideM(prism) * 1000;
  const low = Math.min(tied, ...lengths) - 0.5;
  const high = Math.max(...lengths, tied + 0.5);
  const x = (d: number) => CHART.left + ((d - 90) / 80) * (CHART.right - CHART.left);
  const y = (mm: number) => CHART.base - ((mm - low) / (high - low)) * (CHART.base - CHART.top);
  const mm = (v: number) => `${formatNumber(v, 2, locale)} mm`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tensegrity.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(tied)} x2={CHART.right} y2={y(tied)} stroke={hue(HAND_HUE)} strokeDasharray="4 3" />
      <polyline
        points={line(twists.map((d, k) => [x(d), y(lengths[k])]))}
        fill="none"
        stroke={hue(STRING_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(150)} cy={y(lengths[60])} r={4} fill={hue(STRING_HUE)} />
      <text x={x(150)} y={y(lengths[60]) - 9} fontSize={9} textAnchor="middle" className="fill-current">
        {`150° · ${mm(lengths[60])}`}
      </text>
      {/* At the left, where the curve stands high above both lines. */}
      <text x={CHART.left + 4} y={y(tied) - 4} fontSize={9} fill={hue(HAND_HUE)}>
        {`${t("experiments.tensegrity.trick.tied")} ${mm(tied)}`}
      </text>
      {[90, 120, 150, 170].map((d) => (
        <text key={d} x={x(d)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(d, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tensegrity.trick.axis_twist")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.tensegrity.trick.axis_length")}
      </text>
    </svg>
  );
}

/** The spectrum's frame: three rows, a lane for the naught ones, powers of ten from 1 to 10⁷ N/m. */
const MODES = { width: 320, height: 150, left: 128, zero: 106, right: 308, first: 34, row: 34, decades: 7 };
/** The axis's powers of ten, as written: the same in every language. */
const POWERS = ["1", "10", "10²", "10³", "10⁴", "10⁵", "10⁶", "10⁷"];
/** The rows: a millimetre too long, just fitting, a millimetre short. */
const ROWS = [
  { key: "loose", tighten_m: -0.001 },
  { key: "fits", tighten_m: 0 },
  { key: "tight", tighten_m: 0.001 },
] as const;

/**
 * The stiffness matrix's 18 eigenvalues for the reader's sticks with the side
 * strings tied a millimetre too long, just to fit and a millimetre short: the
 * naught ones counted in a lane of their own, the others on powers of ten;
 * the seventh, the twist's, marked.
 */
export function ModesChart({ prism }: { prism: Prism }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (v: number) => MODES.left + (Math.log10(v) / MODES.decades) * (MODES.right - MODES.left);
  return (
    <svg
      viewBox={`0 0 ${MODES.width} ${MODES.height}`}
      role="img"
      aria-label={t("experiments.tensegrity.view_modes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map((row, k) => {
        const values = figures({ ...prism, tighten_m: row.tighten_m }).modes;
        const naught = values.filter((v) => v === 0).length;
        const yRow = MODES.first + k * MODES.row;
        return (
          <g key={row.key}>
            <text x={4} y={yRow + 3} fontSize={9} className="fill-current">
              {t(`experiments.tensegrity.modes.${row.key}`)}
            </text>
            <text x={MODES.zero} y={yRow + 3} fontSize={10} textAnchor="middle" className="fill-current">
              {`0 ×${naught}`}
            </text>
            <line x1={MODES.left} y1={yRow} x2={MODES.right} y2={yRow} stroke="currentColor" strokeOpacity={0.2} />
            {values.map((v, i) =>
              v > 0 ? (
                <circle
                  key={i}
                  cx={x(Math.max(1, v))}
                  cy={yRow}
                  r={i === 6 ? 5 : 3.5}
                  fill={hue(i === 6 ? HAND_HUE : STRING_HUE)}
                  fillOpacity={0.85}
                />
              ) : null,
            )}
          </g>
        );
      })}
      {Array.from({ length: MODES.decades + 1 }, (_, p) => (
        <text
          key={p}
          x={MODES.left + (p / MODES.decades) * (MODES.right - MODES.left)}
          y={MODES.height - 18}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {POWERS[p]}
        </text>
      ))}
      <text x={MODES.right} y={MODES.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tensegrity.modes.axis")}
      </text>
    </svg>
  );
}
