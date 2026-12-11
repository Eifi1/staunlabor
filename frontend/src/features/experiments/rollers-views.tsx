/**
 * The drawings of the rollers exhibit's page: `RollersView`.
 *
 * Apart from `rollers-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rollers-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { CORNERS, boundary, constantWidth, outline, placed, pose, type Pose, type Roller } from "./simulate/rollers";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * The scene from the side: 1.6 m of floor from 5 cm behind the board's start,
 * the floor `ground` px above the drawing's foot. The board, 1 m long, lies
 * on two rollers 45 cm apart, the front one just inside its front end, and is
 * pushed up to 50 cm: the rollers come about half as far, so the rear one
 * still carries the board there, and the two never touch (checked for every
 * shape at 10, 20 and 30 cm: 9 cm between them at the closest, the rear
 * one's top 10 cm inside the board's end).
 */
const SCENE = { width: 720, height: 200, ground: 24, left_m: -0.05, length_m: 1.6 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
const RIGHT_M = SCENE.left_m + SCENE.length_m;
const BOARD = { length_m: 1.0, thick_m: 0.03, gap_m: 0.02, spacing_m: 0.45, grip_m: 0.06 } as const;
export const PUSH_M = 0.5;
const OUTLINE_POINTS = 180;
const ROLLER_HUE = 0;
export const TRACE_HUE = 2;
export const BOARD_HUE = 6;
/** The traces and the trick's chart: points this far apart, m; rows over one turn. */
const TRACE_STEP_M = 0.005;

type Point = readonly [number, number];

const sx = (x: number) => (x - SCENE.left_m) * PX_PER_M;
const sy = (h: number) => SCENE.height - SCENE.ground - h * PX_PER_M;
const px = ([x, h]: Point) => `${sx(x)},${sy(h)}`;

/** Where a roller lies before the push, and how it is turned. */
interface Laid {
  place: number;
  start: number;
}

/**
 * The two rollers, rear and front: the front one with an arc's middle on the
 * floor; the rear one, if of constant width, turned on by π/n, a corner
 * straight down (the circle as the triangle). The ovals lie in step: turned
 * against each other they would tilt the board, which the model cannot.
 */
export function laidOf(roller: Roller): [Laid, Laid] {
  const front = BOARD.length_m - roller.width_m / 2 - BOARD.gap_m;
  const n = roller.shape === "pentagon" ? CORNERS.pentagon : CORNERS.triangle;
  const turned = constantWidth(roller) ? Math.PI / n : 0;
  return [
    { place: front - BOARD.spacing_m, start: turned },
    { place: front, start: 0 },
  ];
}

/** Where a roller's marks are, in its own frame: the Reuleaux polygon's corners; one point of the rim otherwise. */
function marksOf(roller: Roller): Point[] {
  if (roller.shape === "triangle" || roller.shape === "pentagon") {
    const n = CORNERS[roller.shape];
    return Array.from({ length: n }, (_, k) => boundary(roller, Math.PI / 2 + (2 * Math.PI * k) / n));
  }
  return [boundary(roller, Math.PI / 2)];
}

/** The front roller's centre, and the board's underside at its front end, from the start to `to`. */
function tracePoints(roller: Roller, laid: Laid, to: number): { centre: Point[]; board: Point[] } {
  const centre: Point[] = [];
  const board: Point[] = [];
  const at = (push: number) => {
    const p = pose(roller, push, laid.start, laid.place);
    centre.push([p.centre_x_m, p.centre_m]);
    board.push([push + BOARD.length_m, p.board_m]);
  };
  for (let push = 0; push < to; push += TRACE_STEP_M) at(push);
  at(to);
  return { centre, board };
}

function RollerShape({ roller, body, p }: { roller: Roller; body: Point[]; p: Pose }) {
  const hue = useChartHue();
  const drawn = placed(p, body);
  const marks = placed(p, marksOf(roller));
  const centre: Point = [p.centre_x_m, p.centre_m];
  return (
    <g>
      <polygon
        points={drawn.map(px).join(" ")}
        fill={hue(ROLLER_HUE)}
        fillOpacity={0.18}
        stroke={hue(ROLLER_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {marks.map((m, j) => (
        <line key={j} x1={sx(centre[0])} y1={sy(centre[1])} x2={sx(m[0])} y2={sy(m[1])} stroke={hue(ROLLER_HUE)} />
      ))}
      <circle cx={sx(marks[0][0])} cy={sy(marks[0][1])} r={3.5} fill={hue(ROLLER_HUE)} />
      {/* The roller's width straight up: from where it touches the floor to where it touches the board. */}
      <line
        x1={sx(p.contact_x_m)}
        y1={sy(0)}
        x2={sx(p.top_x_m)}
        y2={sy(p.board_m)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <circle cx={sx(centre[0])} cy={sy(centre[1])} r={4} className="fill-current" />
    </g>
  );
}

/**
 * The floor, the two rollers and the board from the side. Given `onMove`, the
 * board is taken by mouse or finger and pushed along; a swipe elsewhere
 * scrolls the page.
 */
export function RollersView({
  roller,
  push,
  trace,
  onGrab,
  onMove,
}: {
  roller: Roller;
  push: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (push: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const body = useMemo(() => outline(roller, OUTLINE_POINTS), [roller]);
  const [rearLaid, frontLaid] = laidOf(roller);
  const rear = pose(roller, push, rearLaid.start, rearLaid.place);
  const front = pose(roller, push, frontLaid.start, frontLaid.place);
  const under = front.board_m;
  const traced = trace ? tracePoints(roller, frontLaid, push) : null;
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? SCENE.left_m + p[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const board: Point[] = [
    [push, under],
    [push + BOARD.length_m, under],
    [push + BOARD.length_m, under + BOARD.thick_m],
    [push, under + BOARD.thick_m],
  ];
  const grip: Point[] = [
    [push + 0.02, under + BOARD.thick_m],
    [push + 0.02, under + BOARD.thick_m + BOARD.grip_m],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rollers.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(Math.min(PUSH_M, Math.max(0, m + grab.current)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <rect x={0} y={sy(0)} width={SCENE.width} height={SCENE.ground} fill="currentColor" fillOpacity={0.12} />
      <line x1={0} x2={SCENE.width} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} />
      {trace && (
        <line
          x1={sx(SCENE.left_m)}
          x2={sx(RIGHT_M)}
          y1={sy(roller.width_m)}
          y2={sy(roller.width_m)}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="6 5"
        />
      )}
      <RollerShape roller={roller} body={body} p={rear} />
      <RollerShape roller={roller} body={body} p={front} />
      {traced && traced.centre.length > 1 && (
        <>
          <polyline points={traced.centre.map(px).join(" ")} fill="none" stroke={hue(TRACE_HUE)} strokeWidth={2.5} />
          <polyline points={traced.board.map(px).join(" ")} fill="none" stroke={hue(BOARD_HUE)} strokeWidth={2.5} />
        </>
      )}
      <g
        ref={onMove ? holdTouch : undefined}
        className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMove || !svg) return;
          const m = metres(svg, e.clientX, e.clientY);
          if (m === null) return;
          svg.setPointerCapture?.(e.pointerId);
          grab.current = push - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A larger, unseen target round the board, for a finger. */}
        <polygon
          points={(
            [
              [push - 0.03, under - 0.03],
              [push + BOARD.length_m + 0.03, under - 0.03],
              [push + BOARD.length_m + 0.03, under + BOARD.thick_m + BOARD.grip_m + 0.03],
              [push - 0.03, under + BOARD.thick_m + BOARD.grip_m + 0.03],
            ] as Point[]
          )
            .map(px)
            .join(" ")}
          fill="transparent"
        />
        <polygon
          points={board.map(px).join(" ")}
          fill={hue(BOARD_HUE)}
          fillOpacity={0.55}
          stroke={hue(BOARD_HUE)}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <polyline
          points={grip.map(px).join(" ")}
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}
