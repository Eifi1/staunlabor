/**
 * The drawings of the satnav's page (`experiments.routefinder`): `PlanView`, the town from above with the
 * crossings a search has looked at, the route, and the two ends the reader drags; `AimChart`, how much an aim
 * saves at each speed of the through roads.
 *
 * Apart from `routefinder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 * Everything drawn is the port's (`simulate/routefinder.ts`).
 */

import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  averagePercent,
  COLUMNS,
  FAST_COLUMNS,
  FAST_KMH,
  FAST_ROWS,
  RIVER_ROW,
  ROWS,
  streetS,
  type Setup,
} from "./simulate/routefinder";
import { STAGE, VIEW_FRAME } from "./stage";

// Blue, as the caption names it.
const INK_HUE = 2;
const ROUTE_HUE = 4;

/** The plan in its own units: the first crossing's place and the length of a block. */
const PLAN = { width: 380, height: 316, x: 20, y: 22, step: 17 };
/** The ink pales from the first crossings looked at to the last. */
const SHADES = [0.5, 0.42, 0.34, 0.26];
const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
};

type End = "start" | "goal";

const place = (cell: number): [number, number] => [
  PLAN.x + (cell % COLUMNS) * PLAN.step,
  PLAN.y + Math.floor(cell / COLUMNS) * PLAN.step,
];

/** The street's line, from its first crossing right or down. */
function lineOf(number: number): string {
  const [x, y] = place(Math.floor(number / 2));
  return `M${x},${y}${number % 2 ? "v" : "h"}${PLAN.step}`;
}

/** The side streets and the through roads; without the closed ones' marks. */
function streetPaths(river: boolean): { side: string; through: string } {
  const plan: Setup = { start: 0, goal: 1, fast_kmh: 30, river, method: "even", closed: [] };
  const paths = { side: "", through: "" };
  for (let number = 0; number < 2 * COLUMNS * ROWS; number++) {
    if (streetS(number, plan) === Infinity) continue;
    const cell = Math.floor(number / 2);
    const wide = number % 2 ? FAST_COLUMNS.includes(cell % COLUMNS) : FAST_ROWS.includes(Math.floor(cell / COLUMNS));
    paths[wide ? "through" : "side"] += lineOf(number);
  }
  return paths;
}

/** The crossings looked at as squares of a block's size, in as many paths as there are shades. */
function inkPaths(looked: readonly number[], shown: number): string[] {
  const paths = SHADES.map(() => "");
  const half = PLAN.step / 2;
  looked.slice(0, shown).forEach((cell, k) => {
    const [x, y] = place(cell);
    const shade = Math.floor((k * SHADES.length) / looked.length);
    paths[shade] += `M${x - half},${y - half}h${PLAN.step}v${PLAN.step}h${-PLAN.step}z`;
  });
  return paths;
}

function riverPath(): string {
  const y = PLAN.y + (RIVER_ROW + 0.5) * PLAN.step;
  let path = `M0,${y}`;
  for (let x = 0; x < PLAN.width; x += 76) path += `q19,-5 38,0t38,0`;
  return path;
}

const between = (value: number, most: number) => Math.min(most, Math.max(0, value));

/** The crossing nearest to a point of the drawing. */
function crossingAt([x, y]: readonly [number, number]): number {
  const column = between(Math.round((x - PLAN.x) / PLAN.step), COLUMNS - 1);
  const row = between(Math.round((y - PLAN.y) / PLAN.step), ROWS - 1);
  return row * COLUMNS + column;
}

/** The street nearest to a point of the drawing, or null off the plan. */
function streetAt([x, y]: readonly [number, number]): number | null {
  const [u, v] = [(x - PLAN.x) / PLAN.step, (y - PLAN.y) / PLAN.step];
  const down = Math.abs(u - Math.round(u)) < Math.abs(v - Math.round(v));
  const column = down ? Math.round(u) : Math.floor(u);
  const row = down ? Math.floor(v) : Math.round(v);
  const inside = column >= 0 && row >= 0 && column < COLUMNS - (down ? 0 : 1) && row < ROWS - (down ? 1 : 0);
  return inside ? 2 * (row * COLUMNS + column) + (down ? 1 : 0) : null;
}

interface Hands {
  /** An end is moved to a crossing. */
  onMove: (end: End, cell: number) => void;
  /** A street is tapped: closed, or open again. */
  onStreet: (number: number) => void;
}

/** What the reader does on the plan: drags an end, moves it with the arrow keys, taps a street. */
function useHands(setup: Setup, hands: Hands | undefined) {
  const held = useRef<End | null>(null);
  // The press that took an end also ends in a click, which is not one on a street.
  const took = useRef(false);
  const move = (end: End, cell: number) => {
    const other = end === "start" ? setup.goal : setup.start;
    if (cell !== other && cell !== setup[end]) hands?.onMove(end, cell);
  };
  const release = () => {
    held.current = null;
  };
  return {
    drawing: {
      onPointerDownCapture: () => {
        took.current = false;
      },
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const p = held.current && svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (held.current && p) move(held.current, crossingAt([p[0], p[1]]));
      },
      onPointerUp: release,
      onPointerCancel: release,
      onClick: (e: MouseEvent<SVGSVGElement>) => {
        if (took.current) return;
        const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
        const number = p && streetAt([p[0], p[1]]);
        if (number === null) return;
        // Where the river runs there is no street to close.
        if (streetS(number, { ...setup, closed: [] }) < Infinity) hands?.onStreet(number);
      },
    },
    grab: (end: End, e: PointerEvent<SVGGElement>) => {
      e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
      held.current = end;
      took.current = true;
    },
    press: (end: End, e: KeyboardEvent<SVGGElement>) => {
      const step = ARROWS[e.key];
      if (!step) return;
      e.preventDefault();
      const column = (setup[end] % COLUMNS) + step[0];
      const row = Math.floor(setup[end] / COLUMNS) + step[1];
      if (column >= 0 && row >= 0 && column < COLUMNS && row < ROWS) move(end, row * COLUMNS + column);
    },
  };
}

function EndMark({ letter, focused }: { letter: string; focused: boolean }) {
  return (
    <>
      {focused && <circle r={13} fill="none" stroke="var(--text-primary)" strokeDasharray="4 3" />}
      <circle r={9} fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth={1.5} />
      <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--bg-surface)">
        {letter}
      </text>
    </>
  );
}

/** The town with the first `shown` crossings a search looked at and, where it is found, the route. */
export function PlanView({
  setup,
  looked,
  shown,
  route,
  hands,
}: {
  setup: Setup;
  looked: readonly number[];
  shown: number;
  route: readonly number[];
  hands?: Hands;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState<End | null>(null);
  const streets = useMemo(() => streetPaths(setup.river), [setup.river]);
  const ink = useMemo(() => inkPaths(looked, shown), [looked, shown]);
  const steer = useHands(setup, hands);
  const way = route.map((cell, k) => `${k ? "L" : "M"}${place(cell).join(",")}`).join("");
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${PLAN.height}`}
      role={hands ? "group" : "img"}
      aria-label={t("experiments.routefinder.view_plan")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      {...(hands && steer.drawing)}
    >
      <rect width={PLAN.width} height={PLAN.height} fill="var(--bg-surface)" />
      {ink.map((path, k) => (
        <path key={SHADES[k]} d={path} fill={hue(INK_HUE)} fillOpacity={SHADES[k]} shapeRendering="crispEdges" />
      ))}
      {setup.river && (
        <path
          d={riverPath()}
          fill="none"
          stroke="currentColor"
          strokeWidth={7}
          strokeOpacity={0.45}
          data-testid="river"
        />
      )}
      <path d={streets.side} stroke="currentColor" strokeOpacity={0.55} strokeWidth={1} />
      <path d={streets.through} stroke="currentColor" strokeWidth={4.5} strokeLinecap="square" />
      {way && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={way} stroke="var(--bg-surface)" strokeWidth={6.5} />
          <path d={way} stroke={hue(ROUTE_HUE)} strokeWidth={4} data-testid="route" />
        </g>
      )}
      {setup.closed.map((number) => {
        const [x, y] = place(Math.floor(number / 2));
        const half = PLAN.step / 2;
        return (
          <g key={number} transform={`translate(${number % 2 ? x : x + half},${number % 2 ? y + half : y})`}>
            <circle r={5.5} fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth={1.2} />
            <path d="M-2.5,-2.5l5,5M2.5,-2.5l-5,5" stroke="var(--text-primary)" strokeWidth={1.8} />
          </g>
        );
      })}
      {(["start", "goal"] as const).map((end) => (
        <g
          key={end}
          ref={hands ? holdTouch : undefined}
          transform={`translate(${place(setup[end]).join(",")})`}
          {...(hands && {
            onPointerDown: (e: PointerEvent<SVGGElement>) => steer.grab(end, e),
            onKeyDown: (e: KeyboardEvent<SVGGElement>) => steer.press(end, e),
            role: "button",
            tabIndex: 0,
            "aria-label": t(`experiments.routefinder.scene.${end}`),
            className: "cursor-grab outline-none",
            onFocus: () => setFocused(end),
            onBlur: () => setFocused(null),
          })}
        >
          {hands && <circle r={17} fill="transparent" />}
          <EndMark letter={end === "start" ? "A" : "B"} focused={focused === end} />
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 204, left: 12, right: 328, base: 162, top: 48, most: 50 };

/** The share of all crossings looked at, on average over many trips, without and with an aim. */
export function AimChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.routefinder.chart.${key}`);
  const groups = useMemo(
    () => FAST_KMH.map((v) => ({ v, shares: [averagePercent("even", v), averagePercent("aimed", v)] })),
    [],
  );
  const { left, right, base, top, most } = CHART;
  const slot = (right - left) / groups.length;
  const height = (share: number) => (share / most) * (base - top);
  const shade = [0.4, 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.routefinder.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        {["even", "aimed"].map((key, k) => (
          <g key={key} transform={`translate(${left + 8 + k * 160},14)`}>
            <rect y={-8} width={10} height={10} fill={hue(INK_HUE)} fillOpacity={shade[k]} />
            <text x={15} y={1}>
              {c(key)}
            </text>
          </g>
        ))}
      </g>
      {groups.map(({ v, shares }, g) => (
        <g key={v} fontSize={11} textAnchor="middle" className="fill-current">
          {shares.map((share, k) => {
            const x = left + (g + 0.12 + 0.38 * k) * slot;
            return (
              <g key={shade[k]}>
                <rect
                  x={x}
                  y={base - height(share)}
                  width={0.36 * slot}
                  height={height(share)}
                  fill={hue(INK_HUE)}
                  fillOpacity={shade[k]}
                />
                <text x={x + 0.18 * slot} y={base - height(share) - 5}>
                  {`${formatNumber(share, 0, locale)}\u00a0%`}
                </text>
              </g>
            );
          })}
          <text x={left + (g + 0.49) * slot} y={base + 15}>
            {v}
          </text>
        </g>
      ))}
      <path d={`M${left},${base}H${right}`} stroke="currentColor" />
      <text x={(left + right) / 2} y={base + 33} fontSize={11} textAnchor="middle" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}
