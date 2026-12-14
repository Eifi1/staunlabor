/**
 * The drawings of the coloured shadows' page: `WallView` (the wall from the
 * front, its shadows coloured point by point), `PlanView` (the lamps, the
 * object and the wall from above, the lamps and the object dragged there) and
 * `ChartView` (the CIE's chromaticity chart with the lamps' triangle).
 *
 * Apart from `shadows-page.tsx` since the size limits: the page holds the
 * state and the play, `shadows-sections.tsx` the text below it. Every colour
 * is the port's (`simulate/shadows.ts`), the light at that point of the wall.
 */

import { useDeferredValue, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { css, matching } from "./simulate/colour";
import {
  BOXES,
  LAMP_HEIGHT_M,
  LAMPS,
  blocked,
  chromaticity,
  lampsOf,
  light,
  mixtures,
  onScreen,
  penumbraM,
  span,
  type Rgb,
  type Scene,
} from "./simulate/shadows";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wall the front view shows, m: 70 cm wide, 42 cm high round the lamps' height. */
export const WALL = { x0: -0.35, x1: 0.35, z0: 0.99, z1: 1.41 } as const;
const WALL_W = 500;
const WALL_H = 300;
/** The picture's pixels across: the finest, and the coarsest a large lamp's blur allows. */
const PIXELS = { max: 280, min: 120 } as const;
const INK = "currentColor";

/** Where a lamp, the object or the probe is held: a lamp by its index. */
type Held = 0 | 1 | 2 | "object" | "probe";

const toWall = (x: number, z: number): [number, number] => [
  ((x - WALL.x0) / (WALL.x1 - WALL.x0)) * WALL_W,
  ((WALL.z1 - z) / (WALL.z1 - WALL.z0)) * WALL_H,
];
const fromWall = (px: number, py: number): [number, number] => [
  WALL.x0 + (px / WALL_W) * (WALL.x1 - WALL.x0),
  WALL.z1 - (py / WALL_H) * (WALL.z1 - WALL.z0),
];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * How many pixels across the wall's picture has: finer than a quarter of the
 * narrowest half-shadow is detail no one sees, so a large lamp, whose every
 * point needs the disc against the outline, draws a coarser picture in time.
 */
export function wallPixels(scene: Scene): number {
  const blur = Math.min(penumbraM(scene, 0), penumbraM(scene, 1), penumbraM(scene, 2));
  const wanted = (4 * (WALL.x1 - WALL.x0)) / Math.max(blur, 1e-9);
  return Math.round(clamp(wanted, PIXELS.min, PIXELS.max));
}

/**
 * Each lamp's unhidden share, `1 − blocked`, at every pixel's middle, row by
 * row from the top: what the lamps' places, their size and the object decide.
 * Their brightness only scales it (`paint`), so a dimmed lamp recolours the
 * picture without casting a shadow again.
 */
export function wallShares(scene: Scene, width: number): { shares: Float64Array; width: number; height: number } {
  const height = Math.round((width * WALL_H) / WALL_W);
  const shares = new Float64Array(3 * width * height);
  for (let j = 0; j < height; j++) {
    const z = WALL.z1 - ((j + 0.5) / height) * (WALL.z1 - WALL.z0);
    for (let i = 0; i < width; i++) {
      const x = WALL.x0 + ((i + 0.5) / width) * (WALL.x1 - WALL.x0);
      for (let k = 0; k < 3; k++) shares[3 * (j * width + i) + k] = 1 - blocked(scene, k, x, z);
    }
  }
  return { shares, width, height };
}

/** The picture as a PNG: each lamp's brightness times its share, through sRGB's curve; none without a canvas. */
function paint(picture: ReturnType<typeof wallShares>, brightness: Rgb): string | null {
  const { shares, width, height } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);
  for (let p = 0; p < width * height; p++) {
    const c = onScreen([
      brightness[0] * shares[3 * p],
      brightness[1] * shares[3 * p + 1],
      brightness[2] * shares[3 * p + 2],
    ]);
    image.data[4 * p] = Math.round(255 * c[0]);
    image.data[4 * p + 1] = Math.round(255 * c[1]);
    image.data[4 * p + 2] = Math.round(255 * c[2]);
    image.data[4 * p + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** The scene's lamps' brightness, red, green, blue. */
export const brightnessOf = (scene: Scene): Rgb => [
  scene.red.brightness,
  scene.green.brightness,
  scene.blue.brightness,
];

/** A lamp's own colour on the screen, at its brightness. */
export const lampColour = (index: number, brightness = 1): string =>
  css(onScreen([0, 1, 2].map((k) => (k === index ? brightness : 0))));

/**
 * The wall from the front: the coloured shadows, a picture of the port's
 * light, and the point the reader tapped. Tap anywhere to read a patch; the
 * marker is dragged with a finger. `places` is the scene whose shadows are
 * cast (put off while a hand drags, `useDeferredValue`), `scene` the one whose
 * brightness colours them.
 */
export function WallView({
  places,
  brightness,
  probe,
  onProbe,
  width,
}: {
  places: Scene;
  brightness: Rgb;
  probe?: [number, number];
  onProbe?: (point: [number, number]) => void;
  /** The pixels across; by default as the lamps' blur allows. */
  width?: number;
}) {
  const { t } = useTranslation();
  const cast = useDeferredValue(places);
  const across = width ?? wallPixels(cast);
  const picture = useMemo(() => wallShares(cast, across), [cast, across]);
  const [r, g, b] = brightness;
  const url = useMemo(() => paint(picture, [r, g, b]), [picture, r, g, b]);
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onProbe) return;
    const [x, z] = fromWall(clamp(p[0], 0, WALL_W), clamp(p[1], 0, WALL_H));
    onProbe([Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000]);
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const marker = probe ? toWall(probe[0], probe[1]) : null;
  const bar = toWall(WALL.x0 + 0.1, 0)[0];
  return (
    <svg
      viewBox={`0 0 ${WALL_W} ${WALL_H}`}
      role="img"
      aria-label={t("experiments.shadows.wall_view")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onProbe ? "cursor-crosshair" : ""}`}
      style={{ background: "#ffffff" }}
      onPointerDown={(e: PointerEvent<SVGSVGElement>) => place(e.currentTarget, e.clientX, e.clientY)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {url && <image href={url} x={0} y={0} width={WALL_W} height={WALL_H} preserveAspectRatio="none" />}
      <g stroke="#1f2430" strokeWidth={2}>
        <line x1={12} y1={WALL_H - 14} x2={12 + bar} y2={WALL_H - 14} />
        <line x1={12} y1={WALL_H - 19} x2={12} y2={WALL_H - 9} />
        <line x1={12 + bar} y1={WALL_H - 19} x2={12 + bar} y2={WALL_H - 9} />
      </g>
      <text x={12 + bar / 2} y={WALL_H - 22} fontSize={13} fill="#1f2430" textAnchor="middle">
        {t("experiments.shadows.play.ten_cm")}
      </text>
      {marker && (
        <g
          ref={onProbe ? holdTouch : undefined}
          className={onProbe ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!onProbe || !svg) return;
            svg.setPointerCapture?.(e.pointerId);
            holding.current = true;
            setHeld(true);
          }}
        >
          <circle cx={marker[0]} cy={marker[1]} r={11} fill="none" stroke="#ffffff" strokeWidth={4} />
          <circle cx={marker[0]} cy={marker[1]} r={11} fill="none" stroke="#1f2430" strokeWidth={2} />
          <circle cx={marker[0]} cy={marker[1]} r={22} fill="transparent" />
        </g>
      )}
    </svg>
  );
}

/** The view from above: 150 px a metre, the wall along the top, 90 cm either side of its middle and the
 *  lamps up to 2.5 m before it (the engine allows more; a lamp out of the picture could not be taken back). */
const PLAN = { width: 270, height: 420, scale: 150, mid: 135, wall: 26, deepest: 2.5, aside: 0.85 } as const;
const toPlan = (x: number, y: number): [number, number] => [PLAN.mid + PLAN.scale * x, PLAN.wall + PLAN.scale * y];
/** The wall's colours along the lamps' height, every this many metres. */
const STRIP_STEP_M = 0.02;

/** The light along the wall at the lamps' height, as the view from above draws it. */
function strip(scene: Scene): { x: number; fill: string }[] {
  const count = Math.round((2 * PLAN.mid) / PLAN.scale / STRIP_STEP_M);
  return Array.from({ length: count }, (_, k) => {
    const x = -PLAN.mid / PLAN.scale + (k + 0.5) * STRIP_STEP_M;
    return { x, fill: css(onScreen(light(scene, x, LAMP_HEIGHT_M))) };
  });
}

/** One lamp's shadow from above: the rays past the object's sides to the wall, and the wedge between. */
function ShadowWedge({ scene, index }: { scene: Scene; index: number }) {
  const lamp = lampsOf(scene)[index];
  const [uMin, , uMax] = BOXES[scene.shape];
  const d = scene.object_distance_m;
  const [left, right] = span(scene, index);
  const at = (x: number, y: number) => toPlan(x, y).join(",");
  const a = toPlan(scene.object_x_m + uMin, d);
  const b = toPlan(scene.object_x_m + uMax, d);
  const l = toPlan(lamp.x_m, lamp.distance_m);
  return (
    <g>
      <polygon
        points={`${at(scene.object_x_m + uMin, d)} ${at(scene.object_x_m + uMax, d)} ${at(right, 0)} ${at(left, 0)}`}
        fill={INK}
        fillOpacity={0.08}
      />
      {[a, b].map(([px, py], k) => (
        <line
          key={k}
          x1={l[0]}
          y1={l[1]}
          x2={l[0] + ((px - l[0]) * (l[1] - PLAN.wall)) / (l[1] - py)}
          y2={PLAN.wall}
          stroke={lampColour(index)}
          strokeOpacity={0.7}
          strokeDasharray="5 4"
        />
      ))}
    </g>
  );
}

/**
 * The lamps, the object and the wall from above, each lamp's shadow a wedge
 * past the object's sides, the wall's colours along the lamps' height. Given
 * `onScene`, a lamp or the object is taken by mouse or finger and moved, in
 * whole centimetres, the object kept 20 cm before every lamp.
 */
export function PlanView({ scene, onScene }: { scene: Scene; onScene?: (next: Scene) => void }) {
  const { t } = useTranslation();
  const [held, setHeld] = useState<Held | null>(null);
  const holding = useRef<Held | null>(null);
  const colours = useMemo(() => strip(scene), [scene]);
  const lamps = lampsOf(scene);
  const nearest = Math.min(...lamps.map((lamp) => lamp.distance_m));
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    const which = holding.current;
    if (!p || which === null || which === "probe" || !onScene) return;
    const x = Math.round((100 * (p[0] - PLAN.mid)) / PLAN.scale) / 100;
    const y = Math.round((100 * (p[1] - PLAN.wall)) / PLAN.scale) / 100;
    if (which === "object") {
      onScene({ ...scene, object_x_m: clamp(x, -0.5, 0.5), object_distance_m: clamp(y, 0.1, nearest - 0.2) });
      return;
    }
    const lamp = {
      ...lamps[which],
      x_m: clamp(x, -PLAN.aside, PLAN.aside),
      distance_m: clamp(y, scene.object_distance_m + 0.2, PLAN.deepest),
    };
    onScene({ ...scene, [LAMPS[which]]: lamp });
  };
  const hold = (which: Held, e: PointerEvent<SVGElement>) => {
    const svg = (e.currentTarget as SVGElement).ownerSVGElement;
    if (!onScene || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    holding.current = which;
    setHeld(which);
  };
  const release = () => {
    holding.current = null;
    setHeld(null);
  };
  const grab = (which: Held) => (onScene ? (held === which ? "cursor-grabbing" : "cursor-grab") : undefined);
  const [uMin, , uMax] = BOXES[scene.shape];
  const ends = [
    toPlan(scene.object_x_m + uMin, scene.object_distance_m),
    toPlan(scene.object_x_m + uMax, scene.object_distance_m),
  ];
  const [w0, w1] = [toPlan(WALL.x0, 0)[0], toPlan(WALL.x1, 0)[0]];
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${PLAN.height}`}
      role="img"
      aria-label={t("experiments.shadows.plan_view")}
      // Narrower on a phone: docked beside the wall, its place in the column stays as tall as it is.
      className={`${VIEW_FRAME} ${STAGE.wide} mx-auto max-w-[15rem] sm:max-w-none ${onScene ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current !== null) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {colours.map((c) => (
        <rect
          key={c.x}
          x={toPlan(c.x - STRIP_STEP_M / 2, 0)[0]}
          y={PLAN.wall - 10}
          width={PLAN.scale * STRIP_STEP_M + 0.5}
          height={10}
          fill={c.fill}
        />
      ))}
      <line x1={0} y1={PLAN.wall} x2={PLAN.width} y2={PLAN.wall} stroke={INK} strokeWidth={1.5} />
      <path d={`M${w0},${PLAN.wall - 14} v-4 H${w1} v4`} fill="none" stroke={INK} />
      <text x={6} y={PLAN.wall + 14} fontSize={12} fill={INK}>
        {t("experiments.shadows.play.labels.wall")}
      </text>
      {[0, 1, 2].map((k) => (
        <ShadowWedge key={k} scene={scene} index={k} />
      ))}
      <g ref={onScene ? holdTouch : undefined} className={grab("object")} onPointerDown={(e) => hold("object", e)}>
        <line
          x1={ends[0][0]}
          y1={ends[0][1]}
          x2={ends[1][0]}
          y2={ends[1][1]}
          stroke={INK}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <rect
          x={ends[0][0] - 10}
          y={ends[0][1] - 12}
          width={ends[1][0] - ends[0][0] + 20}
          height={24}
          fill="transparent"
        />
        <text x={ends[1][0] + 8} y={ends[1][1] + 4} fontSize={12} fill={INK}>
          {t(`experiments.shadows.play.shapes.${scene.shape}`)}
        </text>
      </g>
      {lamps.map((lamp, k) => {
        const [cx, cy] = toPlan(lamp.x_m, lamp.distance_m);
        return (
          <g
            key={k}
            ref={onScene ? holdTouch : undefined}
            className={grab(k as Held)}
            onPointerDown={(e) => hold(k as Held, e)}
          >
            <circle cx={cx} cy={cy} r={18} fill="transparent" />
            <circle
              cx={cx}
              cy={cy}
              r={9}
              fill={lampColour(k, Math.max(0.15, lamp.brightness))}
              stroke={INK}
              strokeWidth={1.5}
            />
          </g>
        );
      })}
      <text x={PLAN.width - 6} y={PLAN.height - 8} fontSize={12} fill={INK} textAnchor="end">
        {t("experiments.shadows.play.labels.lamps")}
      </text>
    </svg>
  );
}

/** The chart: x from 0 to 0.8, y from 0 to 0.9, 300 px a unit. */
const CHART = { left: 40, bottom: 290, scale: 300, width: 290, height: 310 } as const;
const toChart = (x: number, y: number): [number, number] => [
  CHART.left + CHART.scale * x,
  CHART.bottom - CHART.scale * y,
];
/** The spectral colours' edge, every 5 nm from 380 to 700 nm, and the wavelengths named on it. */
const LOCUS = Array.from({ length: 65 }, (_, k) => 380 + 5 * k).map((nm) => {
  const [x, y, z] = matching(nm);
  return { nm, x: x / (x + y + z), y: y / (x + y + z) };
});
/** The wavelengths named on the edge, nm, and where each name stands from its point, px. */
const NAMED_NM: Record<number, [number, number, "start" | "middle" | "end"]> = {
  460: [8, 6, "start"],
  490: [8, 4, "start"],
  520: [0, -8, "middle"],
  560: [6, 0, "start"],
  600: [6, 4, "start"],
};

/**
 * The CIE's chromaticity chart: the spectral colours' edge, the lamps'
 * triangle (every mixture of them lies inside it, Grassmann), the screen's
 * white, the patches the wall can have at the lamps' brightness, and the one
 * the reader tapped, ringed.
 */
export function ChartView({ scene, tapped }: { scene: Scene; tapped: Rgb | null }) {
  const { t } = useTranslation();
  const corners = [0, 1, 2].map((k) => chromaticity([0, 1, 2].map((j) => (j === k ? 1 : 0))) as [number, number]);
  const patches = mixtures(scene).filter((m) => m.xy !== null);
  const at = tapped ? chromaticity(tapped) : null;
  const locus = LOCUS.map((p) => toChart(p.x, p.y).join(",")).join(" ");
  const ticks = [0, 0.2, 0.4, 0.6, 0.8];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shadows.chart_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke={INK} strokeOpacity={0.35}>
        <line x1={CHART.left} y1={CHART.bottom} x2={toChart(0.8, 0)[0]} y2={CHART.bottom} />
        <line x1={CHART.left} y1={CHART.bottom} x2={CHART.left} y2={toChart(0, 0.9)[1]} />
      </g>
      {ticks.map((v) => (
        <g key={v} fill={INK} fontSize={11}>
          <text x={toChart(v, 0)[0]} y={CHART.bottom + 14} textAnchor="middle">
            {v.toFixed(1)}
          </text>
          <text x={CHART.left - 6} y={toChart(0, v)[1] + 4} textAnchor="end">
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      <text x={toChart(0.8, 0)[0]} y={CHART.bottom - 6} fontSize={13} fill={INK} textAnchor="end" fontStyle="italic">
        x
      </text>
      <text x={CHART.left - 22} y={toChart(0, 0.9)[1] + 4} fontSize={13} fill={INK} fontStyle="italic">
        y
      </text>
      <polygon points={locus} fill="none" stroke={INK} strokeWidth={1.5} />
      {LOCUS.filter((p) => p.nm in NAMED_NM).map((p) => {
        const [px, py] = toChart(p.x, p.y);
        const [dx, dy, anchor] = NAMED_NM[p.nm];
        return (
          <text key={p.nm} x={px + dx} y={py + dy} fontSize={10} fill={INK} textAnchor={anchor}>
            {`${p.nm} nm`}
          </text>
        );
      })}
      <polygon
        points={corners.map(([x, y]) => toChart(x, y).join(",")).join(" ")}
        fill="none"
        stroke={INK}
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      {patches.map((m) => {
        const [px, py] = toChart(m.xy![0], m.xy![1]);
        return <circle key={m.reach.join()} cx={px} cy={py} r={5} fill={css(m.screen)} stroke={INK} strokeWidth={1} />;
      })}
      {at && (
        <circle
          cx={toChart(at[0], at[1])[0]}
          cy={toChart(at[0], at[1])[1]}
          r={9}
          fill="none"
          stroke={INK}
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
