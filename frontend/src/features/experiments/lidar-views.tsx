/**
 * The drawings of the room felt out with light: `RoomView`, `TimesChart`, `TripChart`, `ReachChart`.
 *
 * The page (`lidar-page.tsx`) holds the state and the play, `lidar-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/lidar.ts`).
 */

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLACK,
  SEGMENTS,
  WHITE,
  X_M,
  Y_M,
  flightNs,
  reachM,
  type Echo,
  type Pane,
  type Point,
  type Setup,
} from "./simulate/lidar";
import { STAGE, VIEW_FRAME } from "./stage";

const DOT_HUE = 0;
const GHOST_HUE = 1;
const BEAM_HUE = 2;

/** The room from above: units a metre, the margin, its 5 m from back to front, and how far to the right it is drawn: a mirror's
 *  dots stand up to 10.1 m out. */
const ROOM = { m: 56, pad: 14, deep: 5, right: 10.4 };
const ROOM_WIDTH = ROOM.right * ROOM.m + 2 * ROOM.pad;
const ROOM_HEIGHT = ROOM.deep * ROOM.m + 2 * ROOM.pad;
/** How far an arrow key moves the scanner, and with Shift, m. */
const KEY_M = 0.1;
const KEY_FAR_M = 0.5;

const at = (m: number) => ROOM.pad + m * ROOM.m;
const tenth = (v: number, [lowest, highest]: readonly [number, number]) =>
  Math.min(highest, Math.max(lowest, Math.round(10 * v) / 10));

/** `dots` as one path: round points, or small crosses. One path, since there may be two thousand of them. */
function dotsPath(dots: readonly Point[], cross: boolean): string {
  return dots
    .map(([x, y]) => {
      const [px, py] = [at(x).toFixed(1), at(y).toFixed(1)];
      return cross ? `M${px} ${py}m-3-3l6 6m0-6l-6 6` : `M${px} ${py}h0`;
    })
    .join("");
}

/** The partition as what it is made of: a wall, a black one, two thin lines for glass, a line with strokes behind it for a mirror. */
function Partition({ pane }: { pane: Pane }) {
  const [[mx, my], [, end]] = SEGMENTS[0];
  const [x, top, foot] = [at(mx), at(my), at(end)];
  if (pane === "white" || pane === "black") {
    const black = pane === "black";
    return <line x1={x} y1={top} x2={x} y2={foot} stroke="currentColor" strokeWidth={black ? 9 : 4} />;
  }
  const strokes = Array.from({ length: 13 }, (_, k) => `M${x - 5} ${top + 5 + 11.5 * k}l10 6`).join("");
  return (
    <g stroke="currentColor" fill="none">
      {pane === "glass" ? (
        <rect x={x - 3} y={top} width={6} height={foot - top} strokeWidth={1.2} />
      ) : (
        <>
          <line x1={x} y1={top} x2={x} y2={foot} strokeWidth={2} />
          <path d={strokes} strokeWidth={1.2} />
        </>
      )}
    </g>
  );
}

/** The walls and the two cupboards. */
function Walls({ pane }: { pane: Pane }) {
  return (
    <g opacity={0.6}>
      {SEGMENTS.slice(1).map(([[x1, y1], [x2, y2]], k) => (
        <line key={k} x1={at(x1)} y1={at(y1)} x2={at(x2)} y2={at(y2)} stroke="currentColor" strokeWidth={4} />
      ))}
      <Partition pane={pane} />
    </g>
  );
}

/** One flash: the light's way, and dashed from there the straight way on which the scanner believes a mirrored echo to lie. */
function Beam({ echo }: { echo: Echo }) {
  const hue = useChartHue();
  const points = echo.way.map(([x, y]) => `${at(x)},${at(y)}`).join(" ");
  const turn = echo.way[1];
  return (
    <g fill="none" stroke={hue(BEAM_HUE)} strokeWidth={2.5}>
      <polyline points={points} strokeOpacity={echo.dot ? 1 : 0.45} />
      {echo.kind === "ghost" && echo.dot && (
        <line
          x1={at(turn[0])}
          y1={at(turn[1])}
          x2={at(echo.dot[0])}
          y2={at(echo.dot[1])}
          strokeDasharray="5 5"
          strokeWidth={1.5}
        />
      )}
    </g>
  );
}

/** The scanner, a disc that is dragged or moved by the arrow keys. */
function Scanner({ place, onMove, onGrab }: { place: Point; onMove?: (to: Point) => void; onGrab: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [x, y] = place;
  const n = (v: number) => formatNumber(v, 1, locale);
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? KEY_FAR_M : KEY_M;
    const dx = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
    const dy = e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    onMove?.([x + dx, y + dy]);
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
    onGrab();
  };
  const handle = onMove && {
    role: "slider",
    tabIndex: 0,
    "aria-label": t("experiments.lidar.scene.scanner"),
    "aria-valuenow": x,
    "aria-valuemin": X_M[0],
    "aria-valuemax": X_M[1],
    "aria-valuetext": `${n(x)} m, ${n(y)} m`,
    className: "cursor-grab",
    ref: holdTouch,
    onKeyDown: keys,
    onPointerDown: grab,
  };
  return (
    <g {...handle}>
      <circle cx={at(x)} cy={at(y)} r={26} fill="transparent" />
      <circle cx={at(x)} cy={at(y)} r={10} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={3} />
      <circle cx={at(x)} cy={at(y)} r={3} fill="currentColor" />
    </g>
  );
}

/**
 * The room from above, the scanner in it, the flash on its way and every dot set so far, those that stand where nothing is as crosses.
 * Without `walls` one sees what the scanner has: the dots alone. Small rings are the places it has scanned from.
 */
export function RoomView({
  setup,
  echo,
  dots,
  ghosts,
  from,
  walls,
  onPlace,
}: {
  setup: Setup;
  echo: Echo | null;
  dots: readonly Point[];
  ghosts: readonly Point[];
  from: readonly Point[];
  walls: boolean;
  onPlace?: (x_m: number, y_m: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);
  const move = ([x, y]: Point) => onPlace?.(tenth(x, X_M), tenth(y, Y_M));
  const toPointer = (e: MouseEvent<SVGSVGElement>) => {
    const spot = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (spot) move([(spot[0] - ROOM.pad) / ROOM.m, (spot[1] - ROOM.pad) / ROOM.m]);
  };
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (!held) return;
    dragged.current = true;
    toPointer(e);
  };
  /** A tap in the room brings the scanner there; a drag's own click does not count. */
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    if (!dragged.current) toPointer(e);
    dragged.current = false;
  };
  const release = () => setHeld(false);
  const hands = onPlace && { onPointerMove: drag, onPointerUp: release, onPointerCancel: release, onClick: tap };
  return (
    <svg
      viewBox={`0 0 ${ROOM_WIDTH} ${ROOM_HEIGHT}`}
      role={onPlace ? "group" : "img"}
      aria-label={t("experiments.lidar.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${held ? "cursor-grabbing" : ""}`}
      {...hands}
    >
      {walls && <Walls pane={setup.pane} />}
      {echo && <Beam echo={echo} />}
      <path d={dotsPath(dots, false)} stroke={hue(DOT_HUE)} strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d={dotsPath(ghosts, true)} stroke={hue(GHOST_HUE)} strokeWidth={1.8} fill="none" />
      {from.map(([x, y], k) => (
        <circle key={k} cx={at(x)} cy={at(y)} r={5} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      <Scanner
        place={[setup.x_m, setup.y_m]}
        onMove={onPlace && move}
        onGrab={() => {
          dragged.current = false;
          setHeld(true);
        }}
      />
    </svg>
  );
}

/** The charts' frame, in their own units; what is measured upwards stands above it. */
const CHART = { width: 320, height: 200, left: 38, right: 306, top: 28, base: 164 };

interface Mark {
  at: number;
  text: string;
}

/** A chart's two axes with their marks, and what is written along them. */
function Axes({
  up,
  along,
  upName,
  name,
}: {
  up: readonly Mark[];
  along: readonly Mark[];
  upName: string;
  name: string;
}) {
  return (
    <g>
      <text x={4} y={13} fontSize={10.5} className="fill-current">
        {upName}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {up.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {along.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** A chart's scales, from naught to `along` and to `up`. */
const scales = (along: number, up: number) => ({
  x: (v: number) => CHART.left + (v / along) * (CHART.right - CHART.left),
  y: (v: number) => CHART.base - (v / up) * (CHART.base - CHART.top),
});

/** All the scanner has: for every direction the time until its echo came. Where none came there is a gap. */
export function TimesChart({ echoes, from }: { echoes: readonly Echo[]; from: Point }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const read = echoes.flatMap(({ angle_deg: angle, dot }) =>
    dot ? [{ angle, ns: flightNs(Math.hypot(dot[0] - from[0], dot[1] - from[1])) }] : [],
  );
  const top = 20 * Math.ceil(Math.max(40, ...read.map(({ ns }) => ns)) / 20);
  const { x, y } = scales(360, top);
  const mark = (v: number, place: (v: number) => number) => ({ at: place(v), text: formatNumber(v, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lidar.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={Array.from({ length: top / 20 + 1 }, (_, k) => mark(20 * k, y))}
        along={[0, 90, 180, 270, 360].map((v) => mark(v, x))}
        upName={t("experiments.lidar.chart.time")}
        name={t("experiments.lidar.chart.direction")}
      />
      <path
        d={read.map(({ angle, ns }) => `M${x(angle).toFixed(1)} ${y(ns).toFixed(1)}h0`).join("")}
        stroke={hue(DOT_HUE)}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** The trick: where a flash is, moment by moment, on its way to a wall 1.5, 3 or 4.5 m away and back. */
const TRIPS_M = [1.5, 3, 4.5];
export function TripChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y } = scales(34, 5);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lidar.view_trip")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={[0, ...TRIPS_M].map((m) => ({ at: y(m), text: formatNumber(m, 1, locale) }))}
        along={[0, 10, 20, 30].map((ns) => ({ at: x(ns), text: formatNumber(ns, 0, locale) }))}
        upName={t("experiments.lidar.chart.away")}
        name={t("experiments.lidar.chart.since")}
      />
      {TRIPS_M.map((m, k) => {
        const back = flightNs(m);
        return (
          <g key={m} stroke={hue(k)} fill="none">
            <line
              x1={x(back / 2) - 12}
              y1={y(m)}
              x2={x(back / 2) + 12}
              y2={y(m)}
              stroke="currentColor"
              strokeWidth={4}
            />
            <polyline
              points={`${x(0)},${y(0)} ${x(back / 2)},${y(m)} ${x(back)},${y(0)}`}
              strokeWidth={2.2}
              strokeDasharray={[undefined, "7 3", "2 3"][k]}
            />
          </g>
        );
      })}
    </svg>
  );
}

const REACH_STEPS = 90;
/** From how far away a surface is still seen, by how much light it throws back: met straight on, and dashed at a slant of 60 degrees. */
export function ReachChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y } = scales(1, 1.06 * setup.reach_m);
  const line = (cosine: number) =>
    Array.from({ length: REACH_STEPS + 1 }, (_, k) => {
      const share = (k / REACH_STEPS) * WHITE;
      return `${x(share).toFixed(1)},${y(reachM(setup.reach_m, share, cosine)).toFixed(1)}`;
    }).join(" ");
  const both = [BLACK, WHITE].map((share) => ({ share, m: reachM(setup.reach_m, share) }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lidar.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={[0, ...both.map(({ m }) => m)].map((m) => ({ at: y(m), text: formatNumber(m, 1, locale) }))}
        along={[0, 0.1, 0.5, 0.9].map((share) => ({ at: x(share), text: formatNumber(100 * share, 0, locale) }))}
        upName={t("experiments.lidar.chart.reach")}
        name={t("experiments.lidar.chart.share")}
      />
      <polyline points={line(1)} fill="none" stroke={hue(DOT_HUE)} strokeWidth={2.5} />
      <polyline points={line(0.5)} fill="none" stroke={hue(GHOST_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      {both.map(({ share, m }) => (
        <circle key={share} cx={x(share)} cy={y(m)} r={4.5} fill="currentColor" />
      ))}
    </svg>
  );
}
