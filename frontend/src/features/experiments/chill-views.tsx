/**
 * The drawings of the felt temperature's page: `FaceView`, a face in profile
 * in the wind with a thermometer beside it, and `PathView`, the heat's way
 * from inside the face to the air.
 *
 * Apart from `chill-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `chill-sections.tsx` the
 * text below it, and this file the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  COLDEST_AIR_C,
  CORE_C,
  WALK_M_S,
  WARMEST_AIR_C,
  beaufort,
  convectionWM2K,
  radiationWM2K,
  type Face,
} from "./simulate/chill";
import { VIEW_FRAME } from "./stage";

/** The face's drawing: the head's middle, the circle the air parts round, px. */
const FACE = { width: 400, height: 260, cx: 252, cy: 118, flow: 64 } as const;
/** The streamlines, by how far above (−) or below (+) the middle they start, px. */
const LINES = [-112, -84, -58, -34, 34, 58, 84, 112] as const;
/** Each line's points from the left edge to the right, every this many px. */
const LINE_STEP = 6;
/** The heat arrows: where they leave the face and which way, relative to the
 *  head's middle (the face looks left, into the wind). */
const ARROWS = [
  { x: -42, y: -34, nx: -0.75, ny: -0.66 },
  { x: -51, y: -12, nx: -1, ny: -0.1 },
  { x: -61, y: 6, nx: -1, ny: 0.1 },
  { x: -51, y: 25, nx: -1, ny: 0.15 },
  { x: -36, y: 44, nx: -0.7, ny: 0.72 },
] as const;
/** An arrow's length: a stub, and as much again for every 450 W/m². */
const ARROW_STUB = 8;
const ARROW_PER_W_M2 = 34 / 450;
/** The thermometer: its tube from `top` to `bottom`, its bulb below. */
const THERMOMETER = { x: 46, top: 34, bottom: 168, bulb: 11 } as const;
const HEAT = "#e8590c";
const MERCURY = "#d6336c";
/** The face's colour from a warm skin to a cold one. */
const WARM_SKIN = [242, 196, 164] as const;
const COLD_SKIN = [184, 206, 232] as const;
const WARM_SKIN_C = 34;
const COLD_SKIN_C = -10;

/** The head in profile, looking left, about its middle: forehead, nose, lips,
 *  chin, the neck down out of the picture, and the back of the head. */
const HEAD =
  "M 8 -52 C -28 -54 -50 -36 -50 -12 L -61 6 L -50 11 L -52 19 L -48 23 L -51 28 " +
  "C -50 37 -44 43 -34 45 C -22 47 -14 46 -10 54 L -12 150 L 40 150 L 24 50 " +
  "C 48 38 58 6 50 -20 C 42 -42 28 -52 8 -52 Z";

/** The height of a streamline above (−) or below (+) the middle at `x`
 *  (both from the middle, px): the potential flow past a circle,
 *  `y·(1 − a²/r²) = c`, found by halving between `c` and `c + 2a`. */
function streamY(x: number, c: number): number {
  const a = FACE.flow;
  const sign = Math.sign(c);
  const level = Math.abs(c);
  let lo = level;
  let hi = level + 2 * a;
  for (let i = 0; i < 40; i++) {
    const y = (lo + hi) / 2;
    if (y * (1 - (a * a) / (x * x + y * y)) < level) lo = y;
    else hi = y;
  }
  return sign * ((lo + hi) / 2);
}

function streamPath(c: number): string {
  const points: string[] = [];
  for (let x = 0; x <= FACE.width; x += LINE_STEP) {
    points.push(`${x} ${(FACE.cy + streamY(x - FACE.cx, c)).toFixed(1)}`);
  }
  return `M ${points.join(" L ")}`;
}

function skinColour(skinC: number): string {
  const s = Math.min(1, Math.max(0, (skinC - COLD_SKIN_C) / (WARM_SKIN_C - COLD_SKIN_C)));
  const mix = WARM_SKIN.map((w, i) => Math.round(COLD_SKIN[i] + s * (w - COLD_SKIN[i])));
  return `rgb(${mix.join(" ")})`;
}

/** The thermometer in the wind: its scale from the page's coldest air to its
 *  warmest, the column at the air's temperature, its reading held as "?". */
function Thermometer({ airC, shown }: { airC: number; shown: boolean }) {
  const locale = useLocale();
  const { x, top, bottom, bulb } = THERMOMETER;
  const level = bottom - ((airC - COLDEST_AIR_C) / (WARMEST_AIR_C - COLDEST_AIR_C)) * (bottom - top);
  return (
    <g>
      <line x1={x} y1={4} x2={x} y2={top - 6} stroke="currentColor" strokeOpacity={0.5} />
      <rect x={x - 5} y={top - 6} width={10} height={bottom - top + 8} rx={5} fill="none" stroke="currentColor" />
      <rect x={x - 2} y={level} width={4} height={bottom - level + 4} fill={MERCURY} />
      <circle cx={x} cy={bottom + bulb} r={bulb} fill={MERCURY} stroke="currentColor" />
      {[COLDEST_AIR_C, -30, -10, WARMEST_AIR_C].map((c) => {
        const y = bottom - ((c - COLDEST_AIR_C) / (WARMEST_AIR_C - COLDEST_AIR_C)) * (bottom - top);
        return (
          <g key={c} fontSize={9} fill="currentColor">
            <line x1={x + 5} y1={y} x2={x + 10} y2={y} stroke="currentColor" />
            <text x={x + 12} y={y + 3}>
              {formatNumber(c, 0, locale)}
            </text>
          </g>
        );
      })}
      <text x={x} y={bottom + 2 * bulb + 16} fontSize={14} fontWeight={600} textAnchor="middle" fill="currentColor">
        {shown ? `${formatNumber(airC, 0, locale)} °C` : "?"}
      </text>
    </g>
  );
}

/**
 * The face in the wind: the air parting round the head (the potential flow
 * past a circle, the lines behind the head passing it at the sides), the
 * face coloured by its skin's temperature, the heat leaving it as arrows as
 * long as the loss, and a thermometer hung in the same wind, its reading held
 * until the reader has tried the wind.
 */
export function FaceView({
  airC,
  windKmh,
  face,
  shown,
}: {
  airC: number;
  windKmh: number;
  face: Face;
  shown: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const lines = useMemo(() => LINES.map(streamPath), []);
  const length = ARROW_STUB + ARROW_PER_W_M2 * face.loss_w_m2;
  const c0 = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${FACE.width} ${FACE.height}`}
      role="img"
      aria-label={t("experiments.chill.play.face_view", {
        air: c0(airC),
        wind: c0(windKmh),
        skin: formatNumber(face.skin_c, 1, locale),
        loss: c0(face.loss_w_m2),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <defs>
        <marker id="chill-heat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={HEAT} />
        </marker>
      </defs>
      <g fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.2}>
        {lines.map((d, i) => (
          <path key={LINES[i]} d={d} />
        ))}
      </g>
      <g transform={`translate(${FACE.cx} ${FACE.cy})`}>
        <path d={HEAD} fill={skinColour(face.skin_c)} stroke="currentColor" strokeWidth={1.5} />
        <ellipse cx={-34} cy={-8} rx={3} ry={2} fill="currentColor" />
        <ellipse cx={18} cy={2} rx={7} ry={11} fill="none" stroke="currentColor" />
        <g stroke={HEAT} strokeWidth={2.5} markerEnd="url(#chill-heat)">
          {ARROWS.map((a) => (
            <line key={`${a.x} ${a.y}`} x1={a.x} y1={a.y} x2={a.x + a.nx * length} y2={a.y + a.ny * length} />
          ))}
        </g>
      </g>
      <Thermometer airC={airC} shown={shown} />
      {/* A halo of the frame's own ground, so the streamlines pass behind the words. */}
      <g fontSize={12} fill="currentColor" stroke="var(--bg-surface-2)" strokeWidth={4} paintOrder="stroke">
        <text x={92} y={22}>
          {t("experiments.chill.play.air_at", { air: c0(airC) })}
        </text>
        <text x={92} y={38}>
          {t("experiments.chill.play.wind_at", { wind: c0(windKmh), force: beaufort(windKmh) })}
        </text>
      </g>
    </svg>
  );
}

/** The path's drawing: inside at `inside`, the skin at `skin`, the air's
 *  temperature line from there, px; the temperatures from `top` to `bottom`. */
const PATH = { width: 400, height: 220, inside: 70, skin: 170, right: 390, top: 30, bottom: 190, film: 170 } as const;

/**
 * The heat's way, as temperatures: from 38 °C inside through the tissue to
 * the skin, then across the air's warm layer to the air. Solid in the wind,
 * dashed walking through still air at this model's felt temperature: the
 * same skin, the same loss, a thicker layer. The layers' widths go as one
 * over the skin's coefficients, convection and radiation together; a sketch,
 * not a length.
 */
export function PathView({ airC, face }: { airC: number; face: Face }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c1 = (v: number) => formatNumber(v, 1, locale);
  const still = convectionWM2K(WALK_M_S) + radiationWM2K(face.skin_c, face.felt_c);
  const wind = face.convection_w_m2k + face.radiation_w_m2k;
  const lowest = Math.floor(Math.min(airC, face.felt_c) / 10) * 10;
  const y = (c: number) => PATH.top + ((CORE_C - c) / (CORE_C - lowest)) * (PATH.bottom - PATH.top);
  const windEnd = PATH.skin + (PATH.film * still) / wind / 2;
  const stillEnd = PATH.skin + PATH.film / 2;
  return (
    <svg
      viewBox={`0 0 ${PATH.width} ${PATH.height}`}
      role="img"
      aria-label={t("experiments.chill.play.path_view", {
        skin: c1(face.skin_c),
        air: c1(airC),
        felt: c1(face.felt_c),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <rect
        x={PATH.inside}
        y={PATH.top - 10}
        width={PATH.skin - PATH.inside}
        height={PATH.bottom - PATH.top + 20}
        fill={skinColour(face.skin_c)}
        opacity={0.6}
      />
      <g fontSize={11} fill="currentColor">
        <text x={(PATH.inside + PATH.skin) / 2} y={PATH.height - 6} textAnchor="middle">
          {t("experiments.chill.play.tissue")}
        </text>
        <text x={(PATH.skin + PATH.right) / 2} y={PATH.height - 6} textAnchor="middle">
          {t("experiments.chill.play.air_layer")}
        </text>
        <text x={PATH.inside - 6} y={y(CORE_C) + 4} textAnchor="end">
          {`${formatNumber(CORE_C, 0, locale)} °C`}
        </text>
        <text x={PATH.skin + 4} y={y(face.skin_c) - 6}>
          {t("experiments.chill.play.skin_at", { skin: c1(face.skin_c) })}
        </text>
        <text x={PATH.right} y={y(airC) - 6} textAnchor="end">
          {t("experiments.chill.play.air_at", { air: c1(airC) })}
        </text>
        <text x={PATH.right} y={y(face.felt_c) + 14} textAnchor="end">
          {t("experiments.chill.play.still_at", { felt: c1(face.felt_c) })}
        </text>
      </g>
      <polyline
        points={`${PATH.inside},${y(CORE_C)} ${PATH.skin},${y(face.skin_c)} ${stillEnd},${y(face.felt_c)} ${PATH.right},${y(face.felt_c)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline
        points={`${PATH.inside},${y(CORE_C)} ${PATH.skin},${y(face.skin_c)} ${windEnd},${y(airC)} ${PATH.right},${y(airC)}`}
        fill="none"
        stroke={HEAT}
        strokeWidth={2.5}
      />
      <line x1={PATH.skin} y1={PATH.top - 10} x2={PATH.skin} y2={PATH.bottom + 10} stroke="currentColor" />
    </svg>
  );
}
