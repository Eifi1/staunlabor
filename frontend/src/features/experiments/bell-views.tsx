/**
 * The drawings of the bell exhibit's page: `BellView`, `TrickView`.
 *
 * Apart from `bell-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `bell-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { BASIN_M, pipeRadiusM, throwZM, type Bell, type Sheet } from "./simulate/bell";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing, in metres: half its width, how far it reaches above the disc
 *  and below the basin's water; the nozzle's gap under the disc and the disc's
 *  thickness, drawn. */
const VIEW = { half: 0.33, above: 0.08, below: 0.06, gap: 0.006, disc: 0.004 } as const;
/** "The trick"'s drawing: the bell's right half and the thrown water, as far
 *  out as the throw from the page's bell lands. */
const TRICK = { left: -0.04, right: 0.56 } as const;
/** A poke is drawn ten times slower than the water runs: a bell's water is
 *  from the disc to the pipe in a fraction of a second. */
export const SLOW = 10;

/** The water: the palette's cyan; the depth's line beside the width's, and the
 *  water thrown without surface tension, in the palette's blue and ochre. */
export const WATER_HUE = 5;
export const THROWN_HUE = 3;

/** A bell and the sheet stepped for it. */
export interface Made {
  bell: Bell;
  sheet: Sheet;
}

/** Where on the sheet the water is `time` seconds after leaving the disc's edge,
 *  between two of its points; `null` past the sheet's end. */
function along(path: Sheet, time: number): [number, number] | null {
  const ts = path.t_s;
  if (time < 0 || time > ts[ts.length - 1] || ts.length < 2) return null;
  let i = 1;
  while (i < ts.length - 1 && ts[i] < time) i++;
  const f = (time - ts[i - 1]) / (ts[i] - ts[i - 1] || 1);
  return [path.r_m[i - 1] + f * (path.r_m[i] - path.r_m[i - 1]), path.z_m[i - 1] + f * (path.z_m[i] - path.z_m[i - 1])];
}

/** A poke: which side, where on the sheet (the water's time there), and how
 *  long ago in the page's seconds, which run `SLOW` times the water's. */
export interface Poke {
  side: 1 | -1;
  from_s: number;
  age_s: number;
}

/** The bell in a section through its axis, to scale: the pipe and its nozzle,
 *  the disc, the sheet as a glassy shell, the basin under it. A click on the
 *  sheet pokes it there. */
export function BellView({
  made,
  poke,
  onPoke,
}: {
  made: Made;
  poke?: Poke | null;
  onPoke?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const svg = useRef<SVGSVGElement>(null);
  const { bell, sheet: path } = made;
  const disc = bell.disc_m / 2;
  const pipe = pipeRadiusM(bell);
  const bore = bell.nozzle_m / 2;
  // The scale stays while the bell hangs; a sheet that climbs over the disc
  // (an upside-down bell) widens the view upwards, so all of it stays in sight.
  const above = Math.max(VIEW.above, path.top_m + 0.03);
  const top = -above;
  const height = above + BASIN_M + VIEW.below;
  const side = (s: 1 | -1) => path.r_m.map((r, i) => `${s * r},${-path.z_m[i]}`);
  const right = side(1);
  const left = side(-1).reverse();
  const shell = path.ends === "none" ? null : `M ${-disc},0 L ${right.join(" L ")} L ${left.join(" L ")} Z`;
  const n = path.r_m.length;
  const end: [number, number] = [path.end_r_m, -path.end_z_m];
  // The last step's direction, for the drops off a torn rim.
  const dx = n > 1 ? path.r_m[n - 1] - path.r_m[n - 2] : 1;
  const dy = n > 1 ? -(path.z_m[n - 1] - path.z_m[n - 2]) : 0;
  const norm = Math.hypot(dx, dy) || 1;
  const hole = poke ? along(path, poke.from_s + poke.age_s / SLOW) : null;
  const click = (e: MouseEvent<SVGSVGElement>) => {
    if (!onPoke || !svg.current) return;
    const p = svgPoint(svg.current, e.clientX, e.clientY);
    if (p) onPoke(p[0], p[1]);
  };
  return (
    <svg
      ref={svg}
      viewBox={`${-VIEW.half} ${top} ${2 * VIEW.half} ${height}`}
      role="img"
      aria-label={t("experiments.bell.view")}
      className={`${STAGE.wide} ${VIEW_FRAME} ${onPoke ? "cursor-pointer" : ""}`}
      onClick={click}
    >
      <defs>
        <radialGradient id="bell-sheen" cx="0.38" cy="0.3" r="0.75">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
          <stop offset="45%" stopColor={water} stopOpacity={0.18} />
          <stop offset="100%" stopColor={water} stopOpacity={0.42} />
        </radialGradient>
      </defs>
      {/* The basin and its water. */}
      <rect x={-VIEW.half} y={BASIN_M} width={2 * VIEW.half} height={VIEW.below} fill={water} opacity={0.25} />
      <line
        x1={-VIEW.half}
        y1={BASIN_M}
        x2={VIEW.half}
        y2={BASIN_M}
        stroke={water}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {/* The holder over the disc, the pipe under it and the jet in the gap. */}
      <line x1={0} y1={top} x2={0} y2={-VIEW.disc} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <rect
        x={-pipe}
        y={VIEW.gap}
        width={2 * pipe}
        height={BASIN_M + VIEW.below - VIEW.gap}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <rect x={-bore} y={0} width={2 * bore} height={VIEW.gap} fill={water} opacity={0.7} />
      <rect x={-disc} y={-VIEW.disc} width={2 * disc} height={VIEW.disc} className="fill-current" />
      {shell && (
        <>
          <path d={shell} fill="url(#bell-sheen)" />
          {[right, side(-1)].map((points, k) => (
            <polyline
              key={k}
              points={points.join(" ")}
              fill="none"
              stroke={water}
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </>
      )}
      {path.ends === "closed" &&
        [1, -1].map((s) => (
          <line
            key={s}
            x1={s * (pipe + 0.0015)}
            y1={end[1]}
            x2={s * (pipe + 0.0015)}
            y2={BASIN_M}
            stroke={water}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {path.ends === "basin" &&
        [1, -1].map((s) => (
          <ellipse key={s} cx={s * end[0]} cy={BASIN_M} rx={0.025} ry={0.006} fill={water} opacity={0.6} />
        ))}
      {path.ends === "rim" &&
        [1, -1].flatMap((s) =>
          [0.012, 0.026, 0.042].map((d, k) => (
            <circle
              key={`${s}${k}`}
              cx={s * (end[0] + (d * dx) / norm)}
              cy={end[1] + (d * dy) / norm + d * d * 4}
              r={0.0035 - k * 0.0007}
              fill={water}
              opacity={0.8}
            />
          )),
        )}
      {path.ends === "none" &&
        [1, -1].map((s) => (
          <line
            key={s}
            x1={s * disc}
            y1={0}
            x2={s * disc}
            y2={BASIN_M}
            stroke={water}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {poke && hole && (
        <g>
          <circle cx={poke.side * hole[0]} cy={-hole[1]} r={0.008} fill="var(--bg-surface-2)" />
          {[0.012, 0.02].map((r, k) => (
            <circle
              key={k}
              cx={poke.side * hole[0]}
              cy={-hole[1]}
              r={r + 0.01 * Math.min(1, poke.age_s)}
              fill="none"
              stroke={water}
              strokeOpacity={Math.max(0, 0.8 - 0.6 * poke.age_s)}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      )}
      {/* A ruler of 10 cm on the basin's floor. */}
      <line
        x1={-VIEW.half + 0.02}
        y1={BASIN_M + VIEW.below - 0.015}
        x2={-VIEW.half + 0.12}
        y2={BASIN_M + VIEW.below - 0.015}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={-VIEW.half + 0.07}
        y={BASIN_M + VIEW.below - 0.025}
        fontSize={0.018}
        textAnchor="middle"
        fill="currentColor"
      >
        10 cm
      </text>
    </svg>
  );
}

/** The bell's right half against the water thrown without surface tension. */
export function TrickView({ made }: { made: Made }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const thrown = hue(THROWN_HUE);
  const { bell, sheet: path } = made;
  const disc = bell.disc_m / 2;
  const pipe = pipeRadiusM(bell);
  const points: string[] = [];
  for (let k = 0; k <= 240; k++) {
    const r = disc + ((TRICK.right - disc) * k) / 240;
    const z = throwZM(bell, r);
    points.push(`${r},${-Math.max(z, -BASIN_M)}`);
    if (z <= -BASIN_M) break;
  }
  const height = VIEW.above + BASIN_M + 0.02;
  return (
    <svg
      viewBox={`${TRICK.left} ${-VIEW.above} ${TRICK.right - TRICK.left} ${height}`}
      role="img"
      aria-label={t("experiments.bell.trick_view")}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      <line
        x1={TRICK.left}
        y1={BASIN_M}
        x2={TRICK.right}
        y2={BASIN_M}
        stroke={water}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <rect x={-disc} y={-VIEW.disc} width={2 * disc} height={VIEW.disc} className="fill-current" />
      <rect
        x={-pipe}
        y={VIEW.gap}
        width={2 * pipe}
        height={BASIN_M - VIEW.gap}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      {/* A ruler of 10 cm in the empty corner over the throw. */}
      <line
        x1={TRICK.right - 0.12}
        y1={0}
        x2={TRICK.right - 0.02}
        y2={0}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <text x={TRICK.right - 0.07} y={-0.01} fontSize={0.018} textAnchor="middle" fill="currentColor">
        10 cm
      </text>
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={thrown}
        strokeWidth={2}
        strokeDasharray="6 4"
        vectorEffect="non-scaling-stroke"
      />
      {path.ends !== "none" && (
        <polyline
          points={path.r_m.map((r, i) => `${r},${-path.z_m[i]}`).join(" ")}
          fill="none"
          stroke={water}
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
