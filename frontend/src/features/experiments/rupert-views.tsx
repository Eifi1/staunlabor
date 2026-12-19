/**
 * The drawings of the cube-through-the-cube page: `PassageView` (the solid with
 * its tunnel and the copy sliding through, from the side), `ShadowView` (both
 * shadows, looked at along the tunnel) and `MapView` (the trick's map of the
 * cube's tunnels).
 *
 * Apart from `rupert-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rupert-sections.tsx`
 * the text below it, and this file the drawings. Every place drawn is the
 * port's (`simulate/rupert.ts`): the corners in the tunnel's frame, the faces'
 * normals, the tunnel's edges, the shadows and the map. What is only the
 * drawing's own is the camera the side view looks from and which edges it
 * dashes as hidden.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DEG,
  edges as edgesOf,
  faces,
  frame,
  hull,
  vertices,
  type Passage,
  type Scene,
  type Solid,
  type Vec2,
  type Vec3,
} from "./simulate/rupert";
import { STAGE, VIEW_FRAME } from "./stage";

const COPY_HUE = 1;
const MAP_HUE = 2;
const MARK_HUE = 3;
/** The side view: its size, and the camera turned 32° from square to the tunnel and 22° from above,
 *  so the tunnel runs left to right and its mouth is seen. */
const SIDE_VIEW = { width: 360, height: 220, yaw: 32 * (Math.PI / 180), pitch: 22 * (Math.PI / 180) };
/** The view along the tunnel: a square. */
const ALONG = 260;
/** A label's halo in the frame's colour, so it reads over the lines under it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;
const fixed = (x: number) => x.toFixed(1);
const pathOf = (points: Vec2[]) => `M${points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join("L")}Z`;

/** The camera's right, up and towards-the-reader directions in the tunnel's frame (across, across, along). */
const RIGHT: Vec3 = [Math.sin(SIDE_VIEW.yaw), 0, Math.cos(SIDE_VIEW.yaw)];
const UP: Vec3 = [
  -Math.sin(SIDE_VIEW.pitch) * Math.cos(SIDE_VIEW.yaw),
  Math.cos(SIDE_VIEW.pitch),
  Math.sin(SIDE_VIEW.pitch) * Math.sin(SIDE_VIEW.yaw),
];
const TOWARDS: Vec3 = [
  Math.cos(SIDE_VIEW.pitch) * Math.cos(SIDE_VIEW.yaw),
  Math.sin(SIDE_VIEW.pitch),
  -Math.cos(SIDE_VIEW.pitch) * Math.sin(SIDE_VIEW.yaw),
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** For each edge, the two faces it joins: the faces whose planes hold both its ends. */
function edgeFaces(solid: Solid): { edge: [number, number]; faces: number[] }[] {
  const corners = vertices(solid);
  const planes = faces(solid);
  const on = (f: number, i: number) => Math.abs(dot(planes[f][0], corners[i]) - planes[f][1]) < 1e-9;
  return edgesOf(solid).map((edge) => ({
    edge,
    faces: planes.map((_, f) => f).filter((f) => on(f, edge[0]) && on(f, edge[1])),
  }));
}

/** Where the copy slides along the tunnel: from just before the solid, its front a hair from the
 *  solid's back, to just past it. */
export function slideRange(scene: Scene): [number, number] {
  const deep = (points: Vec3[]) => Math.max(...points.map((p) => Math.abs(p[2])));
  const reach = deep(scene.solid) + deep(scene.copy);
  const gap = 0.06 * reach;
  return [-reach - gap, reach + gap];
}

/** The scene's projection on the camera, before scaling. */
const seen = (p: Vec3): Vec2 => [dot(RIGHT, p), dot(UP, p)];

/** The scale and middle that keep the solid and the copy in the frame at both ends of its slide,
 *  so the drawing stands still while the copy moves. */
function fitted(scene: Scene): (p: Vec3) => Vec2 {
  const [from, to] = slideRange(scene);
  const all = [
    ...scene.solid,
    ...scene.copy.map((p): Vec3 => [p[0], p[1], p[2] + from]),
    ...scene.copy.map((p): Vec3 => [p[0], p[1], p[2] + to]),
  ].map(seen);
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((SIDE_VIEW.width - 24) / (x1 - x0), (SIDE_VIEW.height - 30) / (y1 - y0));
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return (p) => {
    const [x, y] = seen(p);
    return [SIDE_VIEW.width / 2 + k * (x - mx), SIDE_VIEW.height / 2 - 4 - k * (y - my)];
  };
}

/** One solid's edges, those the reader would not see dashed. */
function Wire({
  corners,
  normals,
  links,
  at,
  className,
  stroke,
}: {
  corners: Vec3[];
  normals: Vec3[];
  links: { edge: [number, number]; faces: number[] }[];
  at: (p: Vec3) => Vec2;
  className?: string;
  stroke?: string;
}) {
  return (
    <g className={className} stroke={stroke ?? "currentColor"} strokeLinecap="round">
      {links.map(({ edge: [i, j], faces: by }) => {
        const seen = by.some((f) => dot(normals[f], TOWARDS) > 0);
        const [a, b] = [at(corners[i]), at(corners[j])];
        return (
          <line
            key={`${i}-${j}`}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            strokeWidth={seen ? 1.6 : 0.9}
            strokeOpacity={seen ? 1 : 0.45}
            strokeDasharray={seen ? undefined : "3 3"}
          />
        );
      })}
    </g>
  );
}

/** The solid from the side with its tunnel's edges and their mouths, and the copy slid `slide` along the tunnel. */
export function PassageView({
  solid,
  scene,
  inner,
  slide,
  passes,
}: {
  solid: Solid;
  scene: Scene;
  inner: Vec2[];
  slide: number;
  passes: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const links = useMemo(() => edgeFaces(solid), [solid]);
  const at = fitted(scene);
  const outline = (points: Vec3[]) => pathOf(hull(points.map(at)));
  const moved = scene.copy.map((p): Vec3 => [p[0], p[1], p[2] + slide]);
  const spans = scene.tunnel;
  const whole = spans.every((s) => s !== null);
  const mouth = (end: 0 | 1) => inner.map((c, i): Vec2 => at([c[0], c[1], spans[i]![end]]));
  const copyColour = passes ? hue(COPY_HUE) : undefined;
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={t("experiments.rupert.view_passage")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="text-primary">
        <path d={outline(scene.solid)} fill="currentColor" fillOpacity={0.07} stroke="none" />
        <Wire corners={scene.solid} normals={scene.solid_normals} links={links} at={at} />
      </g>
      <g stroke={hue(COPY_HUE)} fill="none" strokeWidth={1}>
        {spans.map((s, i) =>
          s === null ? null : (
            <line
              key={i}
              x1={at([inner[i][0], inner[i][1], s[0]])[0]}
              y1={at([inner[i][0], inner[i][1], s[0]])[1]}
              x2={at([inner[i][0], inner[i][1], s[1]])[0]}
              y2={at([inner[i][0], inner[i][1], s[1]])[1]}
              strokeDasharray="2 3"
            />
          ),
        )}
        {whole && <path d={pathOf(mouth(0))} strokeWidth={1.3} />}
        {whole && <path d={pathOf(mouth(1))} strokeWidth={1.3} strokeOpacity={0.6} />}
      </g>
      <g className={passes ? undefined : "text-danger"}>
        <path d={outline(moved)} fill={copyColour ?? "currentColor"} fillOpacity={0.12} stroke="none" />
      </g>
      <Wire
        corners={moved}
        normals={scene.copy_normals}
        links={links}
        at={at}
        className={passes ? undefined : "text-danger"}
        stroke={copyColour}
      />
      <text x={12} y={SIDE_VIEW.height - 10} fontSize={10} className="fill-current" {...HALO}>
        {t(passes ? "experiments.rupert.scene.through" : "experiments.rupert.scene.blocked")}
      </text>
    </svg>
  );
}

/** Both shadows looked at along the tunnel: the solid's, the copy's at full size (green where it
 *  passes, red where not), and dashed the largest copy this turn lets through. */
export function ShadowView({
  outer,
  inner,
  scale,
  passes,
}: {
  outer: Vec2[];
  inner: Vec2[];
  scale: number;
  passes: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const far = Math.max(...[...outer, ...inner].map((p) => Math.hypot(p[0], p[1])));
  const k = (ALONG / 2 - 14) / far;
  const at = ([x, y]: Vec2): Vec2 => [ALONG / 2 + k * x, ALONG / 2 - k * y];
  const largest = inner.map(([x, y]): Vec2 => [x * scale, y * scale]);
  return (
    <svg
      viewBox={`0 0 ${ALONG} ${ALONG}`}
      role="img"
      aria-label={t("experiments.rupert.view_shadow")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <path d={pathOf(outer.map(at))} className="fill-surface" stroke="currentColor" strokeWidth={1.4} />
      {scale > 0 && (
        <path d={pathOf(largest.map(at))} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="4 3" />
      )}
      <g className={passes ? "text-success" : "text-danger"}>
        <path
          d={pathOf(inner.map(at))}
          fill="currentColor"
          fillOpacity={0.18}
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </g>
      <circle cx={ALONG / 2} cy={ALONG / 2} r={2} fill={hue(COPY_HUE)} />
    </svg>
  );
}

/** Where a tunnel lies on the map: its direction folded into the first eighth, degrees. */
export function folded(p: Passage): Vec2 {
  const [x, y, z] = frame(p.theta_deg, p.phi_deg)[2].map(Math.abs);
  return [Math.atan2(y, x) * DEG, Math.acos(Math.min(1, z)) * DEG];
}

/** The trick's map, a cell a step: θ across, φ down, its marks labelled. */
const MAP = { size: 280, pad: 30 };

/** The largest cube that passes face first, over every tunnel's θ and φ from 0° to 90°: the
 *  palest where only an equal cube passes, the strongest at Nieuwland's; Wallis's diagonal and
 *  Nieuwland's three ringed, the reader's tunnel a cross. */
export function MapView({
  cells,
  marks,
  here,
}: {
  cells: number[][];
  marks: { at: Vec2; label: string }[];
  here: Vec2;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = cells.length;
  const span = MAP.size - 2 * MAP.pad;
  const cell = span / n;
  const most = Math.max(...cells.flat());
  const x = (theta: number) => MAP.pad + ((theta / 90) * (n - 1) + 0.5) * cell;
  const y = (phi: number) => MAP.pad + ((phi / 90) * (n - 1) + 0.5) * cell;
  return (
    <svg
      viewBox={`0 0 ${MAP.size} ${MAP.size}`}
      role="img"
      aria-label={t("experiments.rupert.view_map")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      {cells.map((row, i) =>
        row.map((v, j) => (
          <rect
            key={`${i}-${j}`}
            x={MAP.pad + j * cell}
            y={MAP.pad + i * cell}
            width={cell + 0.3}
            height={cell + 0.3}
            fill={hue(MAP_HUE)}
            fillOpacity={0.06 + (0.9 * Math.max(0, v - 1)) / (most - 1)}
          />
        )),
      )}
      {marks.map(({ at: [th, ph], label }) => (
        <g key={label}>
          <circle cx={x(th)} cy={y(ph)} r={5} fill="none" stroke={hue(MARK_HUE)} strokeWidth={1.8} />
          <text x={x(th) + 7} y={y(ph) + 3} fontSize={9} className="fill-current" {...HALO}>
            {label}
          </text>
        </g>
      ))}
      <path
        d={`M${fixed(x(here[0]) - 5)},${fixed(y(here[1]))}h10M${fixed(x(here[0]))},${fixed(y(here[1]) - 5)}v10`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={MAP.size / 2} y={MAP.pad - 10} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.rupert.map.theta")}
      </text>
      <text
        x={MAP.pad - 12}
        y={MAP.size / 2}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
        transform={`rotate(-90 ${MAP.pad - 12} ${MAP.size / 2})`}
      >
        {t("experiments.rupert.map.phi")}
      </text>
      {[0, 45, 90].map((deg) => (
        <g key={deg} fontSize={9} className="fill-current">
          <text x={x(deg)} y={MAP.size - MAP.pad + 12} textAnchor="middle">{`${deg}°`}</text>
          <text x={MAP.size - MAP.pad + 4} y={y(deg) + 3}>{`${deg}°`}</text>
        </g>
      ))}
    </svg>
  );
}
