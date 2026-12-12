/**
 * The drawings of the whisper exhibit's page: `DishesView`.
 *
 * Apart from `whisper-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `whisper-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  SOUNDS,
  beam,
  farX,
  focalM,
  nearX,
  radiusM,
  reachM,
  rimX,
  wavelengthM,
  type Dishes,
  type Mouth,
  type Ray,
  type SoundName,
} from "./simulate/whisper";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing: each dish's panel this tall, the shortened stretch between
 *  them this wide, in the view box's units; the panels reach this far above
 *  and below the axis, behind the vertex and in front of the mouth's reach,
 *  in the dish's radius. */
const VIEW = { height: 200, gap: 110, span: 1.15, behind: 0.08, front: 0.3 } as const;
/** The beam's half-power width is drawn no wider than this half-angle, rad:
 *  for a wave longer than the dish the formula means "everywhere". */
const WIDEST_RAD = 1.2;
/** The mouth moves by this much a key press, m. */
const KEY_STEP_M = 0.001;
export const RAY_HUE = 0;
export const BAND_HUE = 3;
export const OPEN_HUE = 4;

/** Where the drawing puts a point: each dish's panel at true scale, the
 *  stretch between them shortened to `VIEW.gap`. */
function layoutOf(d: Dishes) {
  const f = focalM(d);
  const r = radiusM(d);
  const x0 = -f - VIEW.behind * r;
  const x1 = Math.max(rimX(d), reachM(d)) + VIEW.front * r;
  const scale = VIEW.height / (2 * VIEW.span * r);
  const panel = (x1 - x0) * scale;
  const far0 = d.distance_m - x1;
  const px = (x: number) =>
    x <= x1
      ? (x - x0) * scale
      : x >= far0
        ? panel + VIEW.gap + (x - far0) * scale
        : panel + ((x - x1) / (far0 - x1)) * VIEW.gap;
  const py = (y: number) => (VIEW.span * r - y) * scale;
  /** A path in metres as drawn: broken where it enters or leaves the shortened stretch. */
  const path = (points: [number, number][]) => {
    const out: [number, number][] = [];
    points.forEach(([x, y], i) => {
      if (i > 0) {
        const [ax, ay] = points[i - 1];
        for (const edge of ax < x ? [x1, far0] : [far0, x1]) {
          if ((ax - edge) * (x - edge) < 0) out.push([edge, ay + ((y - ay) * (edge - ax)) / (x - ax)]);
        }
      }
      out.push([x, y]);
    });
    return out.map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  };
  return { f, r, x0, x1, far0, scale, panel, width: 2 * panel + VIEW.gap, px, py, path };
}

/** The two dishes in section through their axis: the near one with the mouth,
 *  the far one with the ear, the rays between them and the beam's width. */
/** The mouth, the handle the hand drags: a slider for the keyboard across the
 *  dishes' axis when it can be moved. */
function MouthHandle({
  mx,
  my,
  aside,
  reach,
  readout,
  held,
  movable,
  onKeyDown,
  onGrab,
}: {
  /** Where the mouth is drawn, in the drawing's units. */
  mx: number;
  my: number;
  /** How far it sits off the axis, and the most either way, metres. */
  aside: number;
  reach: number;
  readout: string;
  held: boolean;
  movable: boolean;
  onKeyDown: (e: KeyboardEvent<SVGGElement>) => void;
  onGrab: (e: PointerEvent<SVGGElement>) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g
      role={movable ? "slider" : undefined}
      tabIndex={movable ? 0 : undefined}
      aria-label={movable ? t("experiments.whisper.mouth") : undefined}
      aria-valuetext={movable ? readout : undefined}
      aria-valuenow={movable ? Math.round(aside * 1000) : undefined}
      aria-valuemin={movable ? Math.round(-reach * 1000) : undefined}
      aria-valuemax={movable ? Math.round(reach * 1000) : undefined}
      className={movable && !held ? "cursor-grab outline-none" : "outline-none"}
      ref={movable ? holdTouch : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onGrab}
    >
      <circle cx={mx} cy={my} r={16} fill="transparent" />
      <circle cx={mx} cy={my} r={5} fill={hue(RAY_HUE)} stroke="currentColor" strokeWidth={1} />
      <text x={mx} y={my - 10} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.whisper.play.mouth_label")}
      </text>
    </g>
  );
}

export function DishesView({
  dishes: d,
  mouth,
  name,
  rays,
  standing,
  readout,
  onMouth,
}: {
  dishes: Dishes;
  mouth: Mouth;
  name: SoundName;
  rays: Ray[];
  standing: boolean;
  readout: string;
  onMouth?: (next: Mouth) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const holding = useRef(false);
  const [held, setHeld] = useState(false);
  const L = layoutOf(d);
  const { r, px, py, path } = L;
  const height = VIEW.height;
  const reach = reachM(d);
  const steps = 40;
  const dish = (x: (y: number) => number) =>
    path(Array.from({ length: steps + 1 }, (_, i) => [x(-r + (2 * r * i) / steps), -r + (2 * r * i) / steps]));
  const ear = d.distance_m;
  const shown = useMemo(() => beam(rays, d), [rays, d]);
  const band = (() => {
    if (!shown) return null;
    const near = rimX(d);
    const far = d.distance_m - near;
    const run = far - near;
    const spread = Math.tan(Math.min(wavelengthM(SOUNDS[name][0]) / (2 * d.diameter_m), WIDEST_RAD));
    const end = shown.y_m + Math.tan(shown.tilt_rad) * run;
    const upper = path([
      [near, shown.y_m + r],
      [far, end + r + run * spread],
    ]);
    const lower = path([
      [far, end - r - run * spread],
      [near, shown.y_m - r],
    ]);
    return `${upper} ${lower}`;
  })();
  const rayPath = (ray: Ray): [number, number][] => {
    const points = ray.xs.map((x, i): [number, number] => [x, ray.ys[i]]);
    if (ray.end === "ear") {
      const [hx, hy] = points[points.length - 1];
      const [ux, uy] = ray.out;
      const toward = L.far0 + 0.02 * r;
      const t = ux < 0 ? (toward - hx) / ux : r;
      points.push([hx + t * ux, hy + t * uy]);
    }
    return points;
  };
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onMouth) return;
    onMouth({ forward_m: L.x0 + p[0] / L.scale, aside_m: VIEW.span * r - p[1] / L.scale });
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 * KEY_STEP_M : KEY_STEP_M;
    const along = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
    const across = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
    if ((!along && !across) || !onMouth) return;
    e.preventDefault();
    const round = (v: number) => Math.round(v * 1e4) / 1e4;
    onMouth({ forward_m: round(mouth.forward_m + along), aside_m: round(mouth.aside_m + across) });
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onMouth || !svg) return;
    e.stopPropagation();
    svg.setPointerCapture?.(e.pointerId);
    holding.current = true;
    setHeld(true);
  };
  const mx = px(mouth.forward_m);
  const my = py(mouth.aside_m);
  const gapMiddle = L.panel + VIEW.gap / 2;
  return (
    <svg
      viewBox={`0 0 ${L.width} ${height}`}
      // A group while the mouth in it is a slider: an image's parts are hidden from a screen reader.
      role={onMouth ? "group" : "img"}
      aria-label={t("experiments.whisper.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${held ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="whisper-field">
          <rect width={L.width} height={height} />
        </clipPath>
      </defs>
      <g clipPath="url(#whisper-field)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* The shortened stretch between the dishes. */}
        <rect x={L.panel} y={0} width={VIEW.gap} height={height} className="fill-current" fillOpacity={0.06} />
        <polyline
          points={path([
            [L.x0, 0],
            [d.distance_m - L.x0, 0],
          ])}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="4 4"
        />
        {standing && band && <polygon points={band} fill={hue(BAND_HUE)} fillOpacity={0.14} stroke="none" />}
        {standing &&
          rays.map((ray) => (
            <polyline
              key={ray.angle_rad}
              points={path(rayPath(ray))}
              stroke={ray.end === "ear" ? hue(RAY_HUE) : "currentColor"}
              strokeOpacity={ray.end === "ear" ? 0.75 : 0.35}
              strokeWidth={1}
            />
          ))}
        {!standing && (
          <polyline
            points={path([
              [mouth.forward_m, mouth.aside_m],
              [ear, 0],
            ])}
            stroke={hue(OPEN_HUE)}
            strokeDasharray="3 3"
          />
        )}
        <polyline
          points={dish((y) => nearX(d, y))}
          stroke="currentColor"
          strokeWidth={3}
          strokeOpacity={standing ? 1 : 0.25}
          strokeDasharray={standing ? undefined : "4 3"}
        />
        <polyline
          points={dish((y) => farX(d, y))}
          stroke="currentColor"
          strokeWidth={3}
          strokeOpacity={standing ? 1 : 0.25}
          strokeDasharray={standing ? undefined : "4 3"}
        />
        {/* The rings at the foci. */}
        <circle cx={px(0)} cy={py(0)} r={8} stroke="currentColor" strokeDasharray="2 2" />
        <circle cx={px(ear)} cy={py(0)} r={8} stroke="currentColor" strokeDasharray="2 2" />
        <circle cx={px(ear)} cy={py(0)} r={3.5} className="fill-current" />
        <text x={px(ear)} y={py(0) - 13} fontSize={9} textAnchor="middle" className="fill-current">
          {t("experiments.whisper.play.ear_label")}
        </text>
        <text x={gapMiddle} y={py(0) - 8} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(d.distance_m, 0, locale)} m`}
        </text>
        <text x={gapMiddle} y={height - 8} fontSize={8} textAnchor="middle" className="fill-current">
          {t("experiments.whisper.play.shortened")}
        </text>
      </g>
      {/* The mouth, the handle the hand drags. */}
      <MouthHandle
        mx={mx}
        my={my}
        aside={mouth.aside_m}
        reach={reach}
        readout={readout}
        held={held}
        movable={onMouth !== undefined}
        onKeyDown={keys}
        onGrab={grab}
      />
    </svg>
  );
}
