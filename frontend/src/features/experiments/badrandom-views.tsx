/**
 * The drawings of the page of the striped random numbers: `CloudView`, the cube of points, and `SliceView`, a slice through it.
 *
 * Apart from `badrandom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `badrandom-sections.tsx` the text below it. Every point drawn is the port's (`simulate/badrandom.ts`).
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { fractions, TILT_DEG, type MachineName, type Setup } from "./simulate/badrandom";
import { STAGE, VIEW_FRAME } from "./stage";

/** `edge` is the cube's edge in the drawing's units; at any turn and tilt the cube and its three numbers stay inside. */
const CLOUD = { width: 340, height: 300, edge: 150, dot: 1.7, bigDot: 5, label: 12 } as const;
/** How far beyond the cube's corner an axis's number stands, in edges from the cube's middle. */
const TIP = 0.62;
/** How far a drag turns the cube: degrees a pixel. */
const DEGREES_PER_PIXEL = 0.6;

type Point = readonly [number, number, number];
interface Look {
  yaw_deg: number;
  tilt_deg: number;
}

/** The cube's corners about its middle, and its twelve edges: pairs of corners that differ in one place. */
const CORNERS = Array.from({ length: 8 }, (_, i): Point => [(i & 1) - 0.5, ((i >> 1) & 1) - 0.5, ((i >> 2) & 1) - 0.5]);
const EDGES = CORNERS.flatMap((_, i) =>
  [1, 2, 4].filter((bit) => !(i & bit)).map((bit): [number, number] => [i, i | bit]),
);
const AXES: readonly Point[] = [
  [TIP, -0.5, -0.5],
  [-0.5, TIP, -0.5],
  [-0.5, -0.5, TIP],
];

/** A parallel projection: the place in the drawing of a point about the cube's middle. */
function projection({ yaw_deg, tilt_deg }: Look): (p: Point) => [number, number] {
  const yaw = (yaw_deg * Math.PI) / 180;
  const tilt = (tilt_deg * Math.PI) / 180;
  const [cy, sy, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
  return ([a, b, c]) => [
    CLOUD.width / 2 + CLOUD.edge * (b * cy - a * sy),
    CLOUD.height / 2 - CLOUD.edge * (c * ct - (a * cy + b * sy) * st),
  ];
}

/** Dragging turns the cube: sideways on any pointer, up and down with a mouse, since a finger's way up and down is the page's
 *  scrolling. */
function useTurning(look: Look, onTurn?: (next: Look) => void) {
  const drag = useRef<{ x: number; y: number; look: Look; mouse: boolean } | null>(null);
  if (!onTurn) return {};
  const up = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, y: e.clientY, look, mouse: e.pointerType === "mouse" };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const start = drag.current;
      if (!start) return;
      const yaw = start.look.yaw_deg - (e.clientX - start.x) * DEGREES_PER_PIXEL;
      const tilt = start.look.tilt_deg + (start.mouse ? (e.clientY - start.y) * DEGREES_PER_PIXEL : 0);
      onTurn({ yaw_deg: ((yaw % 360) + 360) % 360, tilt_deg: Math.max(TILT_DEG[0], Math.min(TILT_DEG[1], tilt)) });
    },
    onPointerUp: up,
    onPointerCancel: up,
  };
}

/** The points as one path of round dots, each a line of no length: thousands of circles would not turn smoothly. */
const dots = (places: readonly (readonly [number, number])[]) =>
  places.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");

/** The cube with every three numbers in a row as a point, seen from `yaw_deg` and `tilt_deg` without perspective. */
export function CloudView({ setup, onTurn }: { setup: Setup; onTurn?: (next: Look) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { machine, seed, points } = setup;
  const cloud = useMemo(() => {
    const u = fractions(machine, seed, points + 2);
    return Array.from({ length: points }, (_, i): Point => [u[i] - 0.5, u[i + 1] - 0.5, u[i + 2] - 0.5]);
  }, [machine, seed, points]);
  const place = projection(setup);
  const corners = CORNERS.map(place);
  const turning = useTurning(setup, onTurn);
  return (
    <svg
      viewBox={`0 0 ${CLOUD.width} ${CLOUD.height}`}
      role="img"
      aria-label={t("experiments.badrandom.view_cloud")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      {...turning}
    >
      {EDGES.map(([from, to]) => (
        <line
          key={`${from}-${to}`}
          x1={corners[from][0]}
          y1={corners[from][1]}
          x2={corners[to][0]}
          y2={corners[to][1]}
          stroke="currentColor"
          strokeOpacity={from === 0 ? 0.9 : 0.35}
          strokeWidth={from === 0 ? 1.4 : 1}
        />
      ))}
      <path
        d={dots(cloud.map(place))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={machine === "tiny" ? CLOUD.bigDot : CLOUD.dot}
        strokeLinecap="round"
      />
      {AXES.map((tip, i) => {
        const [x, y] = place(tip);
        return (
          <text
            key={i}
            x={x}
            y={y + 4}
            fontSize={CLOUD.label}
            textAnchor="middle"
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {i + 1}
          </text>
        );
      })}
    </svg>
  );
}

const SLICE = { width: 340, height: 186, side: 150, top: 26, lefts: [13, 177], title: 12, dot: 2 } as const;
/** The slice through the cloud: points whose middle number is so near a half, out of so many. */
const CUT = { half: 0.01, of: 30_000 } as const;
const COMPARED: readonly MachineName[] = ["randu", "minstd"];

/** First and third number of every point whose middle number is almost a half. */
function sliceThrough(machine: MachineName, seed: number): [number, number][] {
  const u = fractions(machine, seed, CUT.of + 2);
  const out: [number, number][] = [];
  for (let i = 0; i < CUT.of; i++) if (Math.abs(u[i + 1] - 0.5) <= CUT.half) out.push([u[i], u[i + 2]]);
  return out;
}

/** Of all points only those whose middle number is almost a half: the first number across, the third up, for two machines. */
export function SliceView({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { side, top, lefts } = SLICE;
  const slices = useMemo(() => COMPARED.map((machine) => sliceThrough(machine, seed)), [seed]);
  return (
    <svg
      viewBox={`0 0 ${SLICE.width} ${SLICE.height}`}
      role="img"
      aria-label={t("experiments.badrandom.view_slice")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {COMPARED.map((machine, i) => (
        <g key={machine}>
          <text x={lefts[i] + side / 2} y={17} fontSize={SLICE.title} textAnchor="middle" className="fill-current">
            {t(`experiments.badrandom.play.machine_${machine}`)}
          </text>
          <rect x={lefts[i]} y={top} width={side} height={side} fill="none" stroke="currentColor" strokeOpacity={0.5} />
          <path
            d={dots(slices[i].map(([first, third]) => [lefts[i] + first * side, top + (1 - third) * side]))}
            fill="none"
            stroke={hue(i)}
            strokeWidth={SLICE.dot}
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}
