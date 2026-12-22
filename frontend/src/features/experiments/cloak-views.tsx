/**
 * The drawings of the glass that vanishes in oil: `TankView`, `RaysView`, `ReflectanceChart`.
 *
 * Apart from `cloak-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cloak-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every ray, shift and share of light drawn is the port's
 * (`simulate/cloak.ts`); this file only paints them.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  C_NM,
  F_NM,
  GLASSES,
  LIQUIDS,
  SODIUM_D_NM,
  indexAt,
  liquid,
  matchedIndex,
  normalReflectance,
  reflectance,
  trace,
  type Glass,
  type Light,
  type Tank,
} from "./simulate/cloak";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three colours white light is drawn in: red (C), green (mercury's e) and blue (F), nm. */
const WHITE_NM = [C_NM, 546.07, F_NM] as const;
/** The tank in its own units: 4 px a millimetre, 120 mm wide, the liquid's surface 20 mm below its rim. */
const TANK = { width: 560, height: 300, x0: 40, top: 24, bottom: 284, surface: 104, px: 4 };
/** The rods' axes along the tank, mm from its left wall; the fourth is window glass. */
const RODS: ReadonlyArray<{ at: number; glass: Glass }> = [15, 33, 51, 69, 87, 105].map((at, k) => ({
  at,
  glass: k === 3 ? "soda" : "boro",
}));
const ROD_TOP = 32;
const ROD_FOOT = 276;
/** Slices across a rod's width; the stripes on the wall, mm; their dark and light, and the room's light, linear. */
const SLICES = 48;
const STRIPE_MM = 3;
const DARK = 0.05;
const LIGHT = 0.9;
const ROOM = 0.92;
/** How close to the rod's edge the outermost slice's ray passes, as a share of its radius. */
const EDGE = 1 - 1e-9;

/** A linear brightness (0 to 1) on the screen's curve, 0 to 255. */
function srgb(y: number): number {
  const c = Math.min(1, Math.max(0, y));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
}

/** About the colour of light of `nm` on a screen, 0 to 1 a channel (a drawing's, not a measure). */
function waveRgb(nm: number): [number, number, number] {
  const [r, g, b] =
    nm < 440
      ? [(440 - nm) / 60, 0, 1]
      : nm < 490
        ? [0, (nm - 440) / 50, 1]
        : nm < 510
          ? [0, 1, (510 - nm) / 20]
          : nm < 580
            ? [(nm - 510) / 70, 1, 0]
            : nm < 645
              ? [1, (645 - nm) / 65, 0]
              : [1, 0, 0];
  const fade = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
  return [r * fade, g * fade, b * fade];
}

/** How much of the stretch from 0 to `y` on the wall is light stripe, mm. */
function lightUpTo(y: number): number {
  const turns = Math.floor(y / STRIPE_MM);
  return turns * (STRIPE_MM / 2) + Math.min(y - turns * STRIPE_MM, STRIPE_MM / 2);
}

/** The wall's mean brightness between `a` and `b`, mm along it. */
function wallBetween(a: number, b: number): number {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const share =
    hi - lo < 1e-9 ? (lightUpTo(lo + 1e-9) > lightUpTo(lo) ? 1 : 0) : (lightUpTo(hi) - lightUpTo(lo)) / (hi - lo);
  return DARK + (LIGHT - DARK) * share;
}

/** One slice of a rod seen in one colour: where its two edges' rays meet the wall (null: they never
 *  do), and what its face throws back of the room at its middle's angle. */
interface Slice {
  from: number | null;
  to: number | null;
  mirror: number;
}

/** A rod's slices in one medium and one colour, the rod's axis at naught on the wall. */
function slicesOf(glass: Glass, around: number, nm: number, tank: Tank): Slice[] {
  const ng = indexAt(GLASSES[glass], nm);
  const nl = indexAt(liquid(around), nm);
  const r = tank.radius_mm;
  const edge = (k: number) => r * EDGE * (2 * (k / SLICES) - 1);
  const wallAt = (b: number) => {
    const s = trace(ng / nl, b, r, tank.wall_mm).shift;
    return s === null ? null : b + s;
  };
  const edges = Array.from({ length: SLICES + 1 }, (_, k) => wallAt(edge(k)));
  return Array.from({ length: SLICES }, (_, k) => {
    const middle = (edge(k) + edge(k + 1)) / 2;
    const [rs, rp] = reflectance(nl, ng, Math.asin(Math.abs(middle) / r));
    return { from: edges[k], to: edges[k + 1], mirror: (rs + rp) / 2 };
  });
}

/** What a slice looks like at `at` mm along the wall: the wall through it and the room in its face. */
function seen(slice: Slice, at: number): number {
  if (slice.from === null || slice.to === null) return ROOM;
  const through = (1 - slice.mirror) ** 2;
  return through * wallBetween(at + slice.from, at + slice.to) + slice.mirror * ROOM;
}

/** Each rod of one stretch of the tank (in air above the surface, or in the liquid below) as runs
 *  of slices of one colour: [left, width, colour] in the drawing's units. */
function rodRuns(around: number, tank: Tank, light: Light): Array<[number, number, string]> {
  const colours: readonly number[] = light === "white" ? WHITE_NM : [tank.wavelength_nm];
  const tint = light === "white" ? null : waveRgb(tank.wavelength_nm);
  const cache = new Map<string, Slice[]>();
  const sliced = (glass: Glass, nm: number) => {
    const key = `${glass}${nm}`;
    const found = cache.get(key) ?? slicesOf(glass, around, nm, tank);
    cache.set(key, found);
    return found;
  };
  const width = (2 * tank.radius_mm * TANK.px) / SLICES;
  const runs: Array<[number, number, string]> = [];
  for (const rod of RODS) {
    const left = TANK.x0 + (rod.at - tank.radius_mm) * TANK.px;
    for (let k = 0; k < SLICES; k++) {
      const values = colours.map((nm) => seen(sliced(rod.glass, nm)[k], rod.at));
      const rgb = tint ? tint.map((c) => Math.round(srgb(values[0]) * c)) : values.map(srgb);
      const colour = `rgb(${rgb.join(",")})`;
      const last = runs[runs.length - 1];
      if (k > 0 && last[2] === colour) last[1] += width;
      else runs.push([left + k * width, width, colour]);
    }
  }
  return runs;
}

/** The wall's stripes across the whole tank, in the light's colour. */
function Stripes({ light, nm }: { light: Light; nm: number }) {
  const tint = light === "white" ? [1, 1, 1] : waveRgb(nm);
  const shade = (y: number) => `rgb(${tint.map((c) => Math.round(srgb(y) * c)).join(",")})`;
  const count = Math.round((TANK.width - 2 * TANK.x0) / TANK.px / STRIPE_MM);
  return (
    <g>
      <rect
        x={TANK.x0}
        y={TANK.top}
        width={TANK.width - 2 * TANK.x0}
        height={TANK.bottom - TANK.top}
        fill={shade(DARK)}
      />
      {Array.from({ length: count }, (_, k) => (
        <rect
          key={k}
          x={TANK.x0 + k * STRIPE_MM * TANK.px}
          y={TANK.top}
          width={(STRIPE_MM / 2) * TANK.px}
          height={TANK.bottom - TANK.top}
          fill={shade(LIGHT)}
        />
      ))}
    </g>
  );
}

/**
 * The exhibit from the front: the striped back wall of the tank, six rods
 * standing in it, above the surface in air and below it in the liquid. Each
 * rod is drawn slice by slice as the eye sees it: the stripes where the ray
 * through that slice meets the wall, dimmed by what its two faces throw back,
 * and the room's light in the face. In white light each slice is worked out
 * in red, green and blue apart, so a liquid matched in yellow leaves coloured
 * edges. Five rods are borosilicate glass, the fourth window glass.
 */
export function TankView({ tank, light }: { tank: Tank; light: Light }) {
  const { t } = useTranslation();
  const above = rodRuns(LIQUIDS.air, tank, light);
  const below = rodRuns(tank.liquid_n, tank, light);
  const wet = tank.liquid_n > 1.01;
  const clip = `cloak-tank-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const inner = TANK.width - 2 * TANK.x0;
  return (
    <svg
      viewBox={`0 0 ${TANK.width} ${TANK.height}`}
      role="img"
      aria-label={t("experiments.cloak.view_tank")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${clip}-air`}>
          <rect x={TANK.x0} y={ROD_TOP} width={inner} height={TANK.surface - ROD_TOP} />
        </clipPath>
        <clipPath id={`${clip}-wet`}>
          <rect x={TANK.x0} y={TANK.surface} width={inner} height={ROD_FOOT - TANK.surface} />
        </clipPath>
      </defs>
      <Stripes light={light} nm={tank.wavelength_nm} />
      <g clipPath={`url(#${clip}-air)`}>
        {above.map(([x, w, fill]) => (
          <rect key={`a${x}`} x={x} y={ROD_TOP} width={w + 0.3} height={TANK.surface - ROD_TOP} fill={fill} />
        ))}
      </g>
      <g clipPath={`url(#${clip}-wet)`}>
        {below.map(([x, w, fill]) => (
          <rect key={`w${x}`} x={x} y={TANK.surface} width={w + 0.3} height={ROD_FOOT - TANK.surface} fill={fill} />
        ))}
      </g>
      {wet && (
        <>
          <rect
            x={TANK.x0}
            y={TANK.surface}
            width={inner}
            height={TANK.bottom - TANK.surface}
            fill="#38bdf8"
            fillOpacity={0.1}
          />
          <line x1={TANK.x0} y1={TANK.surface} x2={TANK.x0 + inner} y2={TANK.surface} stroke="#7dd3fc" />
        </>
      )}
      <rect
        x={TANK.x0}
        y={TANK.top}
        width={inner}
        height={TANK.bottom - TANK.top}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {/* Upright along the tank's left side: a long word ("Flüssigkeit", "folyadék") fits there. */}
      <text
        transform={`translate(${TANK.x0 - 10} ${(TANK.top + TANK.surface) / 2}) rotate(-90)`}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.cloak.tank.air")}
      </text>
      {wet && (
        <text
          transform={`translate(${TANK.x0 - 10} ${(TANK.surface + TANK.bottom) / 2}) rotate(-90)`}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.cloak.tank.liquid")}
        </text>
      )}
    </svg>
  );
}

/** The rays' view in its own units: 3 px a millimetre, a panel for each glass. */
const RAYS = { width: 360, height: 268, panel: 180, axis: 196, px: 3, from: 22, stub: 20 };
const RAY_HEIGHTS = [-0.99, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 0.99];

/** One ray's way as points in the view: from the eye's side to the rod, through it, and on to the
 *  wall, or a stub where it never gets there. */
function rayPoints(ratio: number, b: number, tank: Tank, cx: number): string {
  const ray = trace(ratio, b, tank.radius_mm, tank.wall_mm);
  const at = (x: number, y: number) => `${(cx + y * RAYS.px).toFixed(1)},${(RAYS.axis - x * RAYS.px).toFixed(1)}`;
  const points = [at(-RAYS.from, b), at(ray.entry_x, ray.entry_y)];
  const [x0, y0] = ray.exit_x === null || ray.exit_y === null ? [ray.entry_x, ray.entry_y] : [ray.exit_x, ray.exit_y];
  if (ray.exit_x !== null && ray.exit_y !== null) points.push(at(x0, y0));
  if (ray.shift !== null) points.push(at(tank.wall_mm, b + ray.shift));
  else points.push(at(x0 + RAYS.stub * Math.cos(ray.heading), y0 + RAYS.stub * Math.sin(ray.heading)));
  return points.join(" ");
}

/**
 * Seen from above: parallel rays from the eye (below) through a rod of each
 * glass to the striped wall (above), the rod as a circle. Through a step in
 * the index they bend at both faces and cross; in a liquid of the glass's own
 * index they go straight on. In white light each ray is drawn in red and
 * blue under its yellow, which part only where the liquid matches the glass in
 * one colour.
 */
export function RaysView({ tank, light }: { tank: Tank; light: Light }) {
  const { t } = useTranslation();
  const clip = `cloak-rays-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // White light: red and blue first, then yellow over them in the ink's colour, so red and blue
  // show only where the colours part. One colour: its own, darkened to read on the frame.
  const colours: readonly number[] = light === "white" ? [C_NM, F_NM, SODIUM_D_NM] : [tank.wavelength_nm];
  const wallY = RAYS.axis - tank.wall_mm * RAYS.px;
  const stroke = (nm: number) =>
    light === "white" && nm === SODIUM_D_NM
      ? "currentColor"
      : `rgb(${waveRgb(nm)
          .map((c) => Math.round(200 * c))
          .join(",")})`;
  return (
    <svg
      viewBox={`0 0 ${RAYS.width} ${RAYS.height}`}
      role="img"
      aria-label={t("experiments.cloak.view_rays")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["boro", "soda"] as const).map((glass, k) => {
        const cx = RAYS.panel * k + RAYS.panel / 2;
        return (
          <g key={glass}>
            <clipPath id={`${clip}-${glass}`}>
              <rect x={RAYS.panel * k + 4} y={wallY} width={RAYS.panel - 8} height={RAYS.height - wallY - 18} />
            </clipPath>
            <line
              x1={RAYS.panel * k + 8}
              y1={wallY}
              x2={RAYS.panel * (k + 1) - 8}
              y2={wallY}
              stroke="currentColor"
              strokeWidth={3}
            />
            <circle
              cx={cx}
              cy={RAYS.axis}
              r={tank.radius_mm * RAYS.px}
              fill="#bae6fd"
              fillOpacity={0.35}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            <g clipPath={`url(#${clip}-${glass})`}>
              {colours.map((nm) => {
                const ratio = indexAt(GLASSES[glass], nm) / indexAt(liquid(tank.liquid_n), nm);
                return RAY_HEIGHTS.map((h) => (
                  <polyline
                    key={`${nm}${h}`}
                    points={rayPoints(ratio, h * tank.radius_mm, tank, cx)}
                    fill="none"
                    stroke={stroke(nm)}
                    strokeOpacity={0.9}
                    strokeWidth={1.1}
                  />
                ));
              })}
            </g>
            <text x={cx} y={RAYS.height - 5} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.cloak.rays.${glass}`)}
            </text>
          </g>
        );
      })}
      <text x={RAYS.width / 2} y={wallY - 6} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.cloak.rays.wall")}
      </text>
      <text x={RAYS.width / 2} y={RAYS.height - 20} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.cloak.rays.eye")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the liquid's index 1.30 to 1.60, R₀ from 10⁻⁸ to 10⁻¹. */
const CHART = { width: 360, height: 214, left: 44, right: 344, top: 28, base: 174, lo: 1.3, hi: 1.6, floor: 1e-8 };
/** The legend's place: under the axis on the left, where the liquid's line never crosses it. */
const LEGEND = { x: 4, y: 205, second: 112 };

/**
 * What one face of each glass throws back head on, over the liquid's index,
 * on a logarithmic scale: the curve dives where the liquid reaches the glass's
 * own index and comes up again beyond it; water and vegetable oil marked, the
 * liquid now a line.
 */
export function ReflectanceChart({ tank, light }: { tank: Tank; light: Light }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const nm = light === "white" ? SODIUM_D_NM : tank.wavelength_nm;
  const decades = Math.log10(1e-1 / CHART.floor);
  const xAt = (n: number) => CHART.left + ((n - CHART.lo) / (CHART.hi - CHART.lo)) * (CHART.right - CHART.left);
  const yAt = (r: number) =>
    CHART.base - (Math.log10(Math.max(r, CHART.floor) / CHART.floor) / decades) * (CHART.base - CHART.top);
  const curve = (glass: Glass) => {
    const ng = indexAt(GLASSES[glass], nm);
    // The liquid that matches the glass in this light, so the dive reaches the floor.
    const xs = [
      ...Array.from({ length: 301 }, (_, i) => CHART.lo + ((CHART.hi - CHART.lo) * i) / 300),
      matchedIndex(GLASSES[glass], nm),
    ].sort((a, b) => a - b);
    return xs
      .map((n) => `${xAt(n).toFixed(1)},${yAt(normalReflectance(ng, indexAt(liquid(n), nm))).toFixed(1)}`)
      .join(" ");
  };
  const marks = [
    { n: LIQUIDS.water, key: "water" },
    { n: LIQUIDS.oil, key: "oil" },
  ];
  const now = tank.liquid_n;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cloak.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[1e-1, 1e-3, 1e-5, 1e-7].map((r) => (
        <text key={r} x={CHART.left - 4} y={yAt(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`10${["⁻¹", "⁻³", "⁻⁵", "⁻⁷"][[1e-1, 1e-3, 1e-5, 1e-7].indexOf(r)]}`}
        </text>
      ))}
      {[1.3, 1.4, 1.5, 1.6].map((n) => (
        <text key={n} x={xAt(n)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {n.toFixed(1)}
        </text>
      ))}
      {marks.map(({ n, key }) => (
        <g key={key}>
          <line x1={xAt(n)} y1={CHART.top} x2={xAt(n)} y2={CHART.top - 5} stroke="currentColor" />
          <text x={xAt(n)} y={CHART.top - 8} fontSize={9} textAnchor="middle" className="fill-current">
            {t(`experiments.cloak.trick.${key}`)}
          </text>
        </g>
      ))}
      <polyline points={curve("boro")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <polyline points={curve("soda")} fill="none" stroke={hue(2)} strokeWidth={1.6} strokeDasharray="5 3" />
      {now >= CHART.lo && now <= CHART.hi && (
        <line x1={xAt(now)} y1={CHART.top} x2={xAt(now)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} />
      )}
      <line x1={LEGEND.x} y1={LEGEND.y} x2={LEGEND.x + 16} y2={LEGEND.y} stroke={hue(0)} strokeWidth={2} />
      <text x={LEGEND.x + 20} y={LEGEND.y + 3} fontSize={9} className="fill-current">
        {t("experiments.cloak.rays.boro")}
      </text>
      <line
        x1={LEGEND.second}
        y1={LEGEND.y}
        x2={LEGEND.second + 16}
        y2={LEGEND.y}
        stroke={hue(2)}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      <text x={LEGEND.second + 20} y={LEGEND.y + 3} fontSize={9} className="fill-current">
        {t("experiments.cloak.rays.soda")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.cloak.trick.axis_n")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.cloak.trick.axis_r")}
      </text>
    </svg>
  );
}
