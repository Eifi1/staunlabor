/**
 * The drawings of the jet exhibit's page: `SceneView`, `CloseView`.
 *
 * Apart from `jet-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `jet-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { BINS, axisNormal, axisY, landingM, reflectance, type Beam, type Jet, type Ray } from "./simulate/jet";

/** The dark of the room the light exhibits are drawn in, both themes alike. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const WATER = "#7fb4e6";
/** The laser: a green one, 532 nm, as bright as the screen shows its colour. */
const LASER_NM = 532;
/** The whole exhibit's drawing, its width in the picture's units; the tank's
 *  width, its bottom below the hole, and the basin's depth, all in metres. */
const SCENE = { width: 400, tank: 0.25, below: 0.2, basin: 0.08, past: 0.12 } as const;
/** The close-up of the hole: as wide as this many hole widths, 3:5. */
const CLOSE = { width: 400, height: 240, holes: 24, before: 0.12 } as const;
/** How far a ray's light leaving the jet is drawn, in the close-up's width. */
const OUT_LENGTH = 0.18;
/** The level slider's top, and the hole slider's ends, m. */
export const LEVEL_MAX = 0.5;

function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const LASER = spectral(LASER_NM);

/** The light still in the jet at the start of each bin of its way, and at its end. */
export function stillIn(b: Beam): number[] {
  const out = [1];
  let inside = 1;
  for (const left of b.left) {
    inside -= left;
    out.push(Math.max(0, inside));
  }
  return out;
}

/** The whole exhibit: the tank and its laser, the jet glowing as far as its
 *  light goes, the light leaving it on the way, and the basin lit by the rest. */
export function SceneView({ jet, tilt, light }: { jet: Jet; tilt: number; light: Beam }) {
  const { t } = useTranslation();
  // The scale is the build's, not the level's: the drawing stays put while the level moves.
  const reach = landingM({ ...jet, level_m: LEVEL_MAX }) + SCENE.past;
  const scale = SCENE.width / (SCENE.tank + 0.07 + reach);
  const top = LEVEL_MAX + 0.05;
  const height = scale * (top + jet.drop_m + SCENE.basin + 0.02);
  const at = (x: number, y: number): [number, number] => [scale * (x + SCENE.tank + 0.07), scale * (top - y)];
  const land = landingM(jet);
  const inside = stillIn(light);
  const steps = 8;
  const segments = Array.from({ length: BINS }, (_, j) => {
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const x = (land * (j + i / steps)) / BINS;
      return at(x, axisY(jet, x)).join(",");
    });
    return { j, points: points.join(" "), light: inside[j] };
  });
  const jetWidth = Math.max(3, scale * jet.hole_m);
  const [hx, hy] = at(0, 0);
  const [tx0, ty0] = at(-SCENE.tank, top - 0.05);
  const [tx1, ty1] = at(0, -SCENE.below);
  const [, level] = at(0, jet.level_m);
  const [bx0, by0] = at(0.05, -jet.drop_m);
  const [bx1, by1] = at(reach, -jet.drop_m - SCENE.basin);
  const [lx, ly] = at(land, -jet.drop_m);
  const rad = (tilt * Math.PI) / 180;
  const beamFrom = at(-0.17 * Math.cos(rad), -0.17 * Math.sin(rad));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${height}`}
      role="img"
      aria-label={t("experiments.jet.scene_view")}
      className="w-full rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      <defs>
        <radialGradient id="jet-basin-glow">
          <stop offset="0%" stopColor={LASER} stopOpacity={0.9} />
          <stop offset="100%" stopColor={LASER} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* The tank, its water up to the level, and the laser behind the hole. */}
      <rect x={tx0} y={level} width={tx1 - tx0} height={ty1 - level} fill={WATER} fillOpacity={0.25} />
      <rect
        x={tx0}
        y={ty0}
        width={tx1 - tx0}
        height={ty1 - ty0}
        fill="none"
        stroke={INK}
        strokeOpacity={0.7}
        strokeWidth={1.5}
      />
      <line x1={beamFrom[0]} y1={beamFrom[1]} x2={hx} y2={hy} stroke={LASER} strokeWidth={2} strokeOpacity={0.9} />
      <circle cx={beamFrom[0]} cy={beamFrom[1]} r={5} fill="#444b57" stroke={INK} strokeWidth={1} />
      {/* The basin and its water, lit by the light the jet brings. */}
      <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill={WATER} fillOpacity={0.2} />
      <polyline
        points={`${bx0},${by0 - 6} ${bx0},${by1} ${bx1},${by1} ${bx1},${by0 - 6}`}
        fill="none"
        stroke={INK}
        strokeOpacity={0.7}
        strokeWidth={1.5}
      />
      {light.arrives > 0 && (
        <ellipse
          cx={lx}
          cy={ly + 4}
          rx={40}
          ry={14}
          fill="url(#jet-basin-glow)"
          opacity={Math.min(1, 0.15 + light.arrives)}
        />
      )}
      {/* The jet: water, and the laser's light in it as far as it goes. */}
      {segments.map((s) => (
        <polyline
          key={`w${s.j}`}
          points={s.points}
          fill="none"
          stroke={WATER}
          strokeOpacity={0.45}
          strokeWidth={jetWidth}
        />
      ))}
      {segments.map((s) => (
        <polyline
          key={`l${s.j}`}
          points={s.points}
          fill="none"
          stroke={LASER}
          strokeOpacity={0.9 * s.light}
          strokeWidth={Math.max(1.5, jetWidth * 0.6)}
        />
      ))}
      {light.left.map((left, j) => {
        if (left < 1e-3) return null;
        const x = (land * (j + 0.5)) / BINS;
        const [cx, cy] = at(x, axisY(jet, x));
        return (
          <circle
            key={`o${j}`}
            cx={cx}
            cy={cy}
            r={4 + 14 * Math.sqrt(left)}
            fill={LASER}
            fillOpacity={0.15 + 0.6 * Math.sqrt(left)}
          />
        );
      })}
    </svg>
  );
}

/** The light along a ray between its hits: its share before each hit, less what left at it. */
function rayLight(jet: Jet, ray: Ray): number[] {
  const out: number[] = [];
  let light = 1;
  for (let i = 0; i < ray.xs.length - 1; i++) {
    out.push(light);
    if (i < ray.hits_cos.length) {
      const r = reflectance(jet.index, ray.hits_cos[i]);
      if (r < 1) light *= r;
    }
  }
  return out;
}

/** The hole, much enlarged: the tank's wall, the jet's edges as it bends away,
 *  the beam's rays reflected inside it and the light that gets out. */
export function CloseView({ jet, tilt, light }: { jet: Jet; tilt: number; light: Beam }) {
  const { t } = useTranslation();
  const a = jet.hole_m / 2;
  const span = CLOSE.holes * jet.hole_m;
  const scale = CLOSE.width / span;
  const at = (x: number, y: number): [number, number] => [scale * (x + CLOSE.before * span), scale * (0.18 * span - y)];
  const land = landingM(jet);
  const edgeTo = Math.min(land, span);
  const edges = [1, -1].map((side) =>
    Array.from({ length: 121 }, (_, i) => {
      const u = (edgeTo * i) / 120;
      const [nx, ny] = axisNormal(jet, u);
      return at(u + side * a * nx, axisY(jet, u) + side * a * ny);
    }),
  );
  const water = [...edges[0], ...[...edges[1]].reverse()].map((p) => p.join(",")).join(" ");
  const [wx, wy] = at(0, a);
  const [, wb] = at(0, -a);
  const wall = scale * 0.02 * span;
  const rad = (tilt * Math.PI) / 180;
  const back = CLOSE.before * span * 1.2;
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.jet.close_view")}
      className="w-full rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      <defs>
        <clipPath id="jet-close-room">
          <rect width={CLOSE.width} height={CLOSE.height} />
        </clipPath>
      </defs>
      <g clipPath="url(#jet-close-room)" fill="none" strokeLinejoin="round">
        <rect x={0} y={0} width={wx} height={CLOSE.height} fill={WATER} fillOpacity={0.18} />
        <polygon points={water} fill={WATER} fillOpacity={0.22} />
        {edges.map((edge, k) => (
          <polyline
            key={k}
            points={edge.map((p) => p.join(",")).join(" ")}
            stroke={INK}
            strokeOpacity={0.6}
            strokeWidth={1}
          />
        ))}
        {/* The tank's front wall, the hole in it. */}
        <rect x={wx - wall} y={0} width={wall} height={wy} fill={INK} fillOpacity={0.5} />
        <rect x={wx - wall} y={wb} width={wall} height={CLOSE.height - wb} fill={INK} fillOpacity={0.5} />
        {light.rays.map((ray) => {
          const shares = rayLight(jet, ray);
          const [sx, sy] = at(ray.xs[0], ray.ys[0]);
          const [fx, fy] = at(ray.xs[0] - back * Math.cos(rad), ray.ys[0] - back * Math.sin(rad));
          return (
            <g key={ray.start}>
              <line x1={fx} y1={fy} x2={sx} y2={sy} stroke={LASER} strokeOpacity={0.5} strokeWidth={1} />
              {shares.map((share, i) => {
                const [x1, y1] = at(ray.xs[i], ray.ys[i]);
                const [x2, y2] = at(ray.xs[i + 1], ray.ys[i + 1]);
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={LASER}
                    strokeOpacity={0.15 + 0.7 * share}
                    strokeWidth={1}
                  />
                );
              })}
              {ray.escapes.map((e, i) => {
                const [x1, y1] = at(e.x, e.y);
                const [x2, y2] = at(e.x + OUT_LENGTH * span * e.out[0], e.y + OUT_LENGTH * span * e.out[1]);
                return (
                  <line
                    key={`e${i}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={LASER}
                    strokeOpacity={Math.min(1, 0.2 + e.light)}
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                );
              })}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
