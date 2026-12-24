/**
 * The drawing of the maze on the page of the hand on the wall (`experiments.maze`): `MazeView`,
 * the maze from above with whoever walks it, the way behind him, the islands in another colour
 * and the water. The chart and the trick's drawing are in `maze-charts.tsx`.
 *
 * Apart from `maze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 * Every wall and every step drawn is the port's (`simulate/maze.ts`).
 */

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { beside, isOpen, postsOf, wallGroups, wallsOf, type Maze, type Way } from "./simulate/maze";
import { STAGE, VIEW_FRAME } from "./stage";

const WAY_HUE = 0;
const WATER_HUE = 0;
/** An island's walls, here and in the trick's drawing. */
export const ISLAND_HUE = 4;

/** The scene in its own units: the maze's corner and side, some room for the doors above and below. */
const SCENE = { width: 364, height: 372, x: 12, y: 16, side: 340 };
const KEYS = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const WAYS_OUT = [0, 1, 2, 3];

const f = (v: number) => v.toFixed(1);

/** What is drawn over the maze. */
interface Shown {
  /** The cells walked so far, the last one where the walker stands. */
  cells: readonly number[];
  /** Which way the walker faces: 0 north, then clockwise. */
  heading: number;
  start: number;
  goal: number;
  way: Way;
  /** How far the water is, in steps from the start; null: no water. */
  front: number | null;
  /** The cells seen from inside; null: the plan lies open. */
  seen: ReadonlySet<number> | null;
}

/** The way from one cell to the one beside it. */
export function headingOf(side: number, from: number, to: number): number {
  return WAYS_OUT.find((way) => beside(side, from, way) === to) ?? 0;
}

/** Every cell one can see from the cells walked: straight on through the open sides. */
export function seenFrom(m: Maze, cells: readonly number[]): Set<number> {
  const seen = new Set(cells);
  for (const from of new Set(cells)) {
    for (const way of WAYS_OUT) {
      let at = from;
      while (isOpen(m, at, way)) {
        at = beside(m.side, at, way);
        seen.add(at);
      }
    }
  }
  return seen;
}

/** The cells between the walker and a cell he can walk to straight on; none where a wall is between. */
function straightTo(m: Maze, from: number, to: number): number[] {
  for (const way of WAYS_OUT) {
    const run: number[] = [];
    let at = from;
    while (isOpen(m, at, way)) {
      at = beside(m.side, at, way);
      run.push(at);
      if (at === to) return run;
    }
  }
  return [];
}

/** The passages walked, as one path for those walked once, twice and more often. */
function trails(side: number, cells: readonly number[]): [string, string, string] {
  const times = new Map<number, number>();
  for (let i = 1; i < cells.length; i++) {
    const low = Math.min(cells[i - 1], cells[i]);
    const key = 2 * low + (Math.abs(cells[i - 1] - cells[i]) === 1 ? 0 : 1);
    times.set(key, (times.get(key) ?? 0) + 1);
  }
  const paths: [string, string, string] = ["", "", ""];
  for (const [key, n] of times) {
    const cell = Math.floor(key / 2);
    const line = `M${(cell % side) + 0.5},${Math.floor(cell / side) + 0.5}${key % 2 ? "v1" : "h1"}`;
    paths[Math.min(n, 3) - 1] += line;
  }
  return paths;
}

/** The walls inside, those of the outer wall and those of the islands, and none nobody has seen. */
function wallPaths(m: Maze, seen: ReadonlySet<number> | null): { outer: string; islands: string } {
  const wide = m.side + 1;
  const group = wallGroups(m);
  const paths = { outer: "", islands: "" };
  for (const wall of wallsOf(m.side, m.open)) {
    const cell = Math.floor(wall / 4);
    if (seen && !seen.has(cell) && !seen.has(beside(m.side, cell, wall % 4))) continue;
    const [from, to] = postsOf(m.side, wall);
    const line = `M${from % wide},${Math.floor(from / wide)}L${to % wide},${Math.floor(to / wide)}`;
    if (group[from] === 0) paths.outer += line;
    else paths.islands += line;
  }
  return paths;
}

/** The outer wall with its door below and, for the way through, the one above. */
function outerWall(m: Maze, way: Way): string {
  const { side, door, far_door } = m;
  const top = way === "through" ? `H${far_door}M${far_door + 1},0H${side}` : `H${side}`;
  return `M0,0${top}V${side}H${door + 1}M${door},${side}H0V0`;
}

/** A flag, its foot in the middle of the goal's cell. */
function Flag({ at: [x, y], size }: { at: [number, number]; size: number }) {
  const hue = useChartHue();
  const h = 0.36 * size;
  return (
    <g pointerEvents="none" data-testid="flag">
      <path d={`M${f(x - h / 2)},${f(y - h)}l${f(1.5 * h)},${f(h / 2)}l${f(-1.5 * h)},${f(h / 2)}z`} fill={hue(2)} />
      <path d={`M${f(x - h / 2)},${f(y + h)}V${f(y - h)}`} stroke="var(--text-primary)" strokeWidth={2} />
    </g>
  );
}

/** Whoever walks: a round body, a nose that way, and at the right the hand. */
function Walker({ heading, size, hand }: { heading: number; size: number; hand: boolean }) {
  const r = Math.min(9, 0.3 * size);
  return (
    <g transform={`rotate(${90 * heading})`} fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth={1}>
      {hand && <path d={`M0,0H${f(0.44 * size)}`} stroke="var(--text-primary)" strokeWidth={0.3 * r} />}
      <path d={`M${f(-0.6 * r)},${f(-0.7 * r)}L0,${f(-1.6 * r)}L${f(0.6 * r)},${f(-0.7 * r)}z`} />
      <circle r={f(r)} />
    </g>
  );
}

/** What the reader does with the walker: drags him, taps a cell, or presses the arrow keys. */
function useSteering(m: Maze, at: number, onWalk: ((cells: number[]) => void) | undefined) {
  const holding = useRef(false);
  const scale = SCENE.side / m.side;
  const walkTo = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onWalk) return;
    const column = Math.floor((p[0] - SCENE.x) / scale);
    const row = Math.floor((p[1] - SCENE.y) / scale);
    if (column < 0 || row < 0 || column >= m.side || row >= m.side) return;
    const run = straightTo(m, at, row * m.side + column);
    if (run.length > 0) onWalk(run);
  };
  const release = () => {
    holding.current = false;
  };
  return {
    drawing: {
      onClick: (e: { currentTarget: SVGSVGElement; clientX: number; clientY: number }) =>
        walkTo(e.currentTarget, e.clientX, e.clientY),
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) walkTo(e.currentTarget, e.clientX, e.clientY);
      },
      onPointerUp: release,
      onPointerCancel: release,
    },
    walker: {
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
        holding.current = true;
      },
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        const way = KEYS.indexOf(e.key);
        if (way < 0) return;
        e.preventDefault();
        if (isOpen(m, at, way)) onWalk?.([beside(m.side, at, way)]);
      },
    },
  };
}

/** The maze from above. With `onWalk` the reader walks himself; `hand` draws the hand on the wall. */
export function MazeView({
  m,
  shown,
  far,
  hand = false,
  onWalk,
}: {
  m: Maze;
  shown: Shown;
  /** How many steps every cell is from the start (the port's `flood`), for the water. */
  far: readonly number[];
  hand?: boolean;
  onWalk?: (cells: number[]) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const { cells, seen, front, goal, start } = shown;
  const { side } = m;
  const at = cells[cells.length - 1];
  const steer = useSteering(m, at, onWalk);
  const walls = useMemo(() => wallPaths(m, seen), [m, seen]);
  const trail = useMemo(() => trails(side, cells), [side, cells]);
  const size = SCENE.side / side;
  const middle = (cell: number): [number, number] => [
    SCENE.x + ((cell % side) + 0.5) * size,
    SCENE.y + (Math.floor(cell / side) + 0.5) * size,
  ];
  const square = (cell: number) => `M${cell % side},${Math.floor(cell / side)}h1v1h-1z`;
  const wet = front === null ? "" : far.map((d, cell) => (d <= front ? square(cell) : "")).join("");
  const hidden = seen ? far.map((_, cell) => (seen.has(cell) ? "" : square(cell))).join("") : "";
  const [x, y] = middle(at);
  const [sx, sy] = middle(start);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role={onWalk ? "group" : "img"}
      aria-label={t("experiments.maze.view_maze")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      {...(onWalk && steer.drawing)}
    >
      <g transform={`translate(${SCENE.x},${SCENE.y}) scale(${size})`} fill="none">
        <rect width={side} height={side} fill="var(--bg-surface)" />
        {wet && <path d={wet} fill={hue(WATER_HUE)} fillOpacity={0.28} data-testid="water" />}
        <g stroke={hue(WAY_HUE)} strokeLinecap="round">
          <path d={trail[2]} strokeWidth={0.44} strokeOpacity={0.22} />
          <path d={trail[1]} strokeWidth={0.3} strokeOpacity={0.45} />
          <path d={trail[0]} strokeWidth={0.2} />
        </g>
        {hidden && <path d={hidden} fill="var(--bg-surface-2)" shapeRendering="crispEdges" />}
        <g strokeLinecap="round" strokeWidth={2.4 / size}>
          <path d={walls.outer + outerWall(m, shown.way)} stroke="var(--text-primary)" />
          <path d={walls.islands} stroke={hue(ISLAND_HUE)} strokeWidth={3.4 / size} data-testid="islands" />
        </g>
      </g>
      <circle cx={sx} cy={sy} r={0.4 * size} fill="none" stroke="var(--text-primary)" strokeWidth={1.6} />
      {(!seen || seen.has(goal)) && <Flag at={middle(goal)} size={size} />}
      <g
        ref={onWalk ? holdTouch : undefined}
        transform={`translate(${f(x)},${f(y)})`}
        {...(onWalk && {
          ...steer.walker,
          role: "button",
          tabIndex: 0,
          "aria-label": t("experiments.maze.scene.you"),
          className: "cursor-grab outline-none",
          onFocus: () => setFocused(true),
          onBlur: () => setFocused(false),
        })}
      >
        {onWalk && <circle r={Math.max(22, size)} fill="transparent" />}
        {onWalk && focused && (
          <circle r={0.6 * size + 3} fill="none" stroke="var(--text-primary)" strokeDasharray="4 3" />
        )}
        <Walker heading={shown.heading} size={size} hand={hand} />
      </g>
    </svg>
  );
}
