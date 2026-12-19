/**
 * The drawings of the strip of two metals' page: `SceneView`, `CoilView`, `TrickView`.
 *
 * Apart from `bimetal-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bimetal-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/bimetal.ts`); only
 * how thick the layers are drawn and the flame's size are the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bend, figures, point, REF_C, type BimetalFigures, type Metal, type Strip } from "./simulate/bimetal";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the clamp's face and the strip's rest line, the most the strip's length and its bend may take. */
const SCENE = { width: 560, height: 300, x0: 96, y0: 168, along: 400, reach: 118 };
/** The layers' drawn thickness together, and the least each one is drawn. */
const DRAWN = { total: 10, least: 2.5 };
/** The points the strip is drawn through. */
const PIECES = 64;
/** The temperatures the scene's scale is chosen for: the page's slider's ends. */
const RANGE_C = [-40, 200] as const;
const FLAME_HUE = 4;
const COLD_HUE = 2;
const LAMP_HUE = 4;

/** Steel's grey; the others take the chart's hues nearest their metal's look, as the coin sorter's:
 *  copper the palette's copper brown, brass its yellow-green, aluminium a cool blue, invar (iron and
 *  nickel) cupronickel's plum. */
const STEEL = "#7b838c";
const HUE: Record<Exclude<Metal, "steel">, number> = { brass: 7, copper: 3, aluminium: 5, invar: 6 };

/** A metal's colour on the drawings. */
function useMetalColour(): (metal: Metal) => string {
  const hue = useChartHue();
  return (metal) => (metal === "steel" ? STEEL : hue(HUE[metal]));
}

/** How far the strip reaches from its rest line at the slider's ends, m: the scale is chosen for it, so a run keeps it. */
function reachM(s: Strip): number {
  let most = s.gap_m;
  for (const temp_c of RANGE_C) {
    const at = { ...s, temp_c };
    for (let i = 0; i <= PIECES; i += 1) most = Math.max(most, Math.abs(point(at, (s.length_m * i) / PIECES)[1]));
  }
  return most;
}

/** Pixels a metre: the strip's length across the scene, smaller where its bend or the contact would leave it. */
const scaleOf = (s: Strip) => Math.min(SCENE.along / s.length_m, SCENE.reach / reachM(s));

/** The two layers as outlines on screen: the bond along the arc, each layer's far face along its normal. */
function layers(s: Strip, perM: number): { top: string; bottom: string; tip: [number, number] } {
  const k = bend(s)[1];
  const share = s.top_m / (s.top_m + s.bottom_m);
  const topPx = Math.max(DRAWN.least, Math.min(DRAWN.total - DRAWN.least, DRAWN.total * share));
  const bottomPx = DRAWN.total - topPx;
  const bond: [number, number][] = [];
  const up: [number, number][] = [];
  const down: [number, number][] = [];
  for (let i = 0; i <= PIECES; i += 1) {
    const a = (s.length_m * i) / PIECES;
    const [x, y] = point(s, a);
    const [px, py] = [SCENE.x0 + x * perM, SCENE.y0 - y * perM];
    // The normal towards the upper layer, on screen (y grows downwards).
    const [nx, ny] = [-Math.sin(k * a), -Math.cos(k * a)];
    bond.push([px, py]);
    up.push([px + nx * topPx, py + ny * topPx]);
    down.push([px - nx * bottomPx, py - ny * bottomPx]);
  }
  const path = (a: [number, number][], b: [number, number][]) =>
    `M${[...a, ...b.slice().reverse()].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} Z`;
  return { top: path(bond, up), bottom: path(bond, down), tip: bond[PIECES] };
}

/** A flame under the strip's middle, as tall as the warming, or frost on it when cooled. */
function Weather({ x, deltaK }: { x: number; deltaK: number }) {
  const hue = useChartHue();
  if (deltaK > 2) {
    const tall = 18 + 42 * Math.min(1, deltaK / 180);
    const base = SCENE.height - 14;
    return (
      <g aria-hidden>
        <path
          d={`M${x - 12},${base} Q${x - 14},${base - tall * 0.5} ${x},${base - tall} Q${x + 14},${base - tall * 0.5} ${x + 12},${base} Z`}
          fill={hue(FLAME_HUE)}
          fillOpacity={0.75}
        />
        <rect x={x - 16} y={base} width={32} height={8} rx={2} className="fill-current" fillOpacity={0.5} />
      </g>
    );
  }
  if (deltaK < -2) {
    return (
      <g aria-hidden stroke={hue(COLD_HUE)} strokeWidth={1.6}>
        {[-60, -20, 20, 60].map((dx) => (
          <g key={dx} transform={`translate(${x + dx},${SCENE.height - 36})`}>
            <line x1={-6} y1={0} x2={6} y2={0} />
            <line x1={-3} y1={-5.2} x2={3} y2={5.2} />
            <line x1={-3} y1={5.2} x2={3} y2={-5.2} />
          </g>
        ))}
      </g>
    );
  }
  return null;
}

/** The contact's leaf: how far it reaches over the tip, and where its post stands beyond it. */
const LEAF = { over: 30, post: 26 };

/**
 * The contact above the tip: a leaf spring held by a post on the right, its free
 * end over the tip, at the gap's height; once the tip is up against it, the tip
 * lifts the leaf, which then runs from the post through the tip. A wire from the
 * post to a lamp, and from the lamp back to the clamp.
 */
function Contact({ x, rest, tip, closed }: { x: number; rest: number; tip: [number, number]; closed: boolean }) {
  const hue = useChartHue();
  const post = x + LEAF.post;
  const free = x - LEAF.over;
  const top = tip[1] - DRAWN.total / 2;
  // The tip lifts the leaf only where it is under it and up against it.
  const lifted = tip[0] >= free && tip[0] < post && top < rest;
  const endY = lifted ? rest + ((top - rest) * (post - free)) / (post - tip[0]) : rest;
  const lamp = { x: SCENE.x0 + 240, y: 24 };
  return (
    <g>
      <line x1={post} y1={10} x2={post} y2={rest + 4} stroke="currentColor" strokeWidth={3} />
      <line x1={post} y1={rest} x2={free} y2={endY} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      <path d={`M${post},10 L${lamp.x + 10},10 L${lamp.x + 10},${lamp.y}`} fill="none" stroke="currentColor" />
      <circle
        cx={lamp.x}
        cy={lamp.y}
        r={10}
        fill={closed ? hue(LAMP_HUE) : "none"}
        fillOpacity={closed ? 0.85 : 1}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        d={`M${lamp.x - 10},${lamp.y} L${SCENE.x0 - 22},${lamp.y} L${SCENE.x0 - 22},${SCENE.y0 - 22}`}
        fill="none"
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * The exhibit from the side: the strip clamped at its left end, its upper and
 * lower layer in their metals' colours (drawn thicker than they are, their
 * share of the thickness kept), its flat place at 20 °C dashed, bent as the
 * port has it at the reader's temperature in true proportion, a flame under it
 * or frost on it, and over its tip the contact, whose leaf the tip lifts once
 * it touches, lighting the lamp. The scale is chosen for the slider's ends, so
 * the strip keeps its size while it warms and cools.
 */
export function SceneView({ strip, shown }: { strip: Strip; shown: BimetalFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useMetalColour();
  const perM = scaleOf(strip);
  const { top, bottom, tip } = layers(strip, perM);
  const restX = SCENE.x0 + strip.length_m * perM;
  const contactY = SCENE.y0 - strip.gap_m * perM - DRAWN.total / 2;
  const mm = (m: number) => `${formatNumber(1000 * m, Math.abs(m) < 0.01 ? 2 : 1, locale)} mm`;
  const name = (metal: Metal) => t(`experiments.bimetal.play.metals.${metal}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bimetal.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Weather x={SCENE.x0 + (strip.length_m * perM) / 2} deltaK={shown.delta_k} />
      <line
        x1={SCENE.x0}
        y1={SCENE.y0}
        x2={restX}
        y2={SCENE.y0}
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <path d={top} fill={colour(strip.top)} stroke="currentColor" strokeWidth={0.6} />
      <path d={bottom} fill={colour(strip.bottom)} stroke="currentColor" strokeWidth={0.6} />
      <rect
        x={SCENE.x0 - 44}
        y={SCENE.y0 - 22}
        width={44}
        height={44}
        rx={3}
        className="fill-current"
        fillOpacity={0.55}
      />
      <Contact x={restX} rest={contactY} tip={tip} closed={shown.closed} />
      <text x={SCENE.x0 + 6} y={SCENE.y0 - 14} fontSize={13} className="fill-current">
        {name(strip.top)}
      </text>
      <text x={SCENE.x0 + 6} y={SCENE.y0 + 24} fontSize={13} className="fill-current">
        {name(strip.bottom)}
      </text>
      <text x={10} y={SCENE.height - 30} fontSize={16} fontWeight={600} className="fill-current">
        {`${formatNumber(strip.temp_c, 0, locale)} °C`}
      </text>
      <text x={10} y={SCENE.height - 12} fontSize={13} className="fill-current">
        {`${t("experiments.bimetal.play.tip_short")} ${shown.tip_y_m > 0 ? "+" : ""}${mm(shown.tip_y_m)}`}
      </text>
    </svg>
  );
}

/** The dial in its own units: its middle, the face's radius, the spiral's inner and outer radius and its turns. */
const DIAL = { size: 240, c: 120, face: 108, inner: 10, outer: 62, turns: 3.5, pointer: 96 };

/**
 * The same strip wound into a coil, as in a dial thermometer: its outer end
 * fixed to the case, its inner end on the pointer's axle. Warmed, each bit of
 * it curls by the same amount, so the inner end, and the pointer, turn by the
 * strip's curvature times its length, the angle the straight strip's tip has
 * turned (the port's); the coil is drawn turning by a growing share of it
 * from the fixed end inwards.
 */
export function CoilView({ strip, shown }: { strip: Strip; shown: BimetalFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useMetalColour();
  const { c, face, inner, outer, turns, pointer } = DIAL;
  const pieces = 160;
  const points = Array.from({ length: pieces + 1 }, (_, i) => {
    const f = i / pieces;
    const r = outer - (outer - inner) * f;
    const a = -Math.PI / 2 + 2 * Math.PI * turns * f + ((shown.tip_deg * Math.PI) / 180) * f;
    return `${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  const ticks = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  return (
    <svg
      viewBox={`0 0 ${DIAL.size} ${DIAL.size}`}
      role="img"
      aria-label={t("experiments.bimetal.view_coil")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={c} cy={c} r={face} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {ticks.map((a) => (
        <line
          key={a}
          x1={c + (face - 8) * Math.sin(a)}
          y1={c - (face - 8) * Math.cos(a)}
          x2={c + face * Math.sin(a)}
          y2={c - face * Math.cos(a)}
          stroke="currentColor"
        />
      ))}
      <polyline points={points} fill="none" stroke={colour(strip.bottom)} strokeWidth={3.5} />
      <polyline points={points} fill="none" stroke={colour(strip.top)} strokeWidth={1.5} />
      <rect x={c - 5} y={c - outer - 6} width={10} height={8} className="fill-current" />
      <g transform={`rotate(${shown.tip_deg.toFixed(2)} ${c} ${c})`}>
        <line x1={c} y1={c} x2={c} y2={c - pointer} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      </g>
      <circle cx={c} cy={c} r={4} className="fill-current" />
      <text x={c} y={c + face - 14} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.tip_deg, 1, locale)}°`}
      </text>
    </svg>
  );
}

/** The trick's frame in its own units: where the bands stand, and how wide the strain may draw. */
const TRICK = { width: 320, height: 210, left: 22, right: 300, top: 28, depth: 140 };

/**
 * Why the strip must bend, for the reader's strip warmed from 20 to 120 °C:
 * across its thickness (the upper layer above, the lower below, as thick as
 * their share), each layer's own expansion as a bar, a step at the bond, and
 * the one strain the bonded strip can have, straight across the thickness
 * (the port's ``c − κ·z``): it can only follow the step by tilting, and a
 * tilted strain is a bend. Where the line runs past a bar the layer is
 * stretched further than it would go, where it stops short it is squeezed.
 */
export function TrickView({ strip }: { strip: Strip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useMetalColour();
  const warm: Strip = { ...strip, temp_c: REF_C + 100 };
  const f = figures(warm);
  const k = f.curvature_per_m;
  const h = strip.top_m + strip.bottom_m;
  const bondY = TRICK.top + (TRICK.depth * strip.top_m) / h;
  const yOf = (z: number) => bondY - (z / h) * TRICK.depth;
  const ends = [f.bond_strain - k * strip.top_m, f.bond_strain + k * strip.bottom_m];
  const most = 1.15 * Math.max(f.free_top, f.free_bottom, ...ends);
  const xOf = (e: number) => TRICK.left + (Math.max(0, e) / most) * (TRICK.right - TRICK.left);
  const permille = (e: number) => `${formatNumber(1000 * e, 2, locale)} ‰`;
  const bottomY = TRICK.top + TRICK.depth;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bimetal.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={TRICK.left}
        y={TRICK.top}
        width={xOf(f.free_top) - TRICK.left}
        height={bondY - TRICK.top}
        fill={colour(strip.top)}
        fillOpacity={0.55}
      />
      <rect
        x={TRICK.left}
        y={bondY}
        width={xOf(f.free_bottom) - TRICK.left}
        height={bottomY - bondY}
        fill={colour(strip.bottom)}
        fillOpacity={0.55}
      />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={bottomY} stroke="currentColor" />
      <line x1={TRICK.left} y1={bondY} x2={TRICK.right} y2={bondY} stroke="currentColor" strokeDasharray="3 3" />
      <line
        x1={xOf(ends[0])}
        y1={yOf(strip.top_m)}
        x2={xOf(ends[1])}
        y2={yOf(-strip.bottom_m)}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text x={TRICK.left + 4} y={TRICK.top - 8} fontSize={10} className="fill-current">
        {`${t(`experiments.bimetal.play.metals.${strip.top}`)} ${permille(f.free_top)}`}
      </text>
      <text x={TRICK.left + 4} y={bottomY + 14} fontSize={10} className="fill-current">
        {`${t(`experiments.bimetal.play.metals.${strip.bottom}`)} ${permille(f.free_bottom)}`}
      </text>
      <text x={xOf(ends[1]) + 6} y={bottomY - 4} fontSize={10} className="fill-current">
        {t("experiments.bimetal.trick.line")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.bimetal.trick.axis")}
      </text>
    </svg>
  );
}
