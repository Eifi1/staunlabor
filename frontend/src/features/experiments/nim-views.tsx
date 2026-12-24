/**
 * The drawings of the last match (`experiments.nim`): `HeapsView`, the heaps as rows of matches,
 * laid out in eights, fours, twos and ones when asked; `SafeMap`, which second heap makes a first
 * one safe; and `TrickView`, one good move before and after.
 *
 * Apart from `nim-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the game. Every count drawn is the port's (`simulate/nim.ts`).
 */

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { columns, GROUPS, MOST, partners, type Heaps, type Last, type Move } from "./simulate/nim";
import { STAGE, VIEW_FRAME } from "./stage";

/** The heaps' names, the same in every language. */
export const NAMES = ["A", "B", "C", "D"] as const;

const YOUR_HUE = 0;
const PAGE_HUE = 1;
const ODD_HUE = 4;
const SAFE_HUE = 2;

/** The heaps' drawing in its own units: a match every `pitch`, a gap between the groups. */
const ROWS = { width: 372, x: 40, pitch: 19, gap: 14, top: 26, row: 56, foot: 28, stick: 38 };
/** Where each group begins, eights first. */
const GROUP_X = GROUPS.map((_, k) => {
  const before = GROUPS.slice(0, k).reduce((sum, group) => sum + group, 0);
  return ROWS.x + before * ROWS.pitch + k * ROWS.gap;
});

/** Where a heap's match `index` stands. */
function matchX(held: number, index: number, grouped: boolean): number {
  if (!grouped) return ROWS.x + (index + 0.5) * ROWS.pitch;
  let rest = index;
  for (const [k, group] of GROUPS.entries()) {
    if (!(held & group)) continue;
    if (rest < group) return GROUP_X[k] + (rest + 0.5) * ROWS.pitch;
    rest -= group;
  }
  return ROWS.x;
}

/** What the reader does with the heaps: `pick` marks matches (none to take the mark away), `take` takes them. */
interface Hands {
  pick: (move: Move | null) => void;
  take: () => void;
}

interface HeapsProps {
  heaps: Heaps;
  /** Three rows, or four. */
  rows: number;
  /** The matches marked, and whose mark it is. */
  picked: Move | null;
  by?: "you" | "page";
  /** Laid out in eights, fours, twos and ones. */
  grouped: boolean;
  label: string;
  hands?: Hands;
}

/** How many matches a key marks in a heap of `held`, `now` being marked; null: not a key of ours. */
function keyed(key: string, now: number, held: number): number | null {
  if (key === "ArrowRight" || key === "ArrowUp") return Math.min(held, now + 1);
  if (key === "ArrowLeft" || key === "ArrowDown") return Math.max(0, now - 1);
  if (key === "Home") return 0;
  if (key === "End") return held;
  return null;
}

/** The match under a pointer: the nearest of the row, and with it all to its right. */
function tapped(e: MouseEvent<SVGSVGElement>, heaps: Heaps, rows: number, grouped: boolean): Move | null {
  const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
  if (!p) return null;
  const heap = Math.floor((p[1] - ROWS.top) / ROWS.row);
  if (heap < 0 || heap >= rows || heaps[heap] === 0) return null;
  const away = Array.from({ length: heaps[heap] }, (_, i) => Math.abs(matchX(heaps[heap], i, grouped) - p[0]));
  return [heap, heaps[heap] - away.indexOf(Math.min(...away))];
}

/** The groups' heads, the odd ones' bands, and how many heaps hold each. */
function Groups({ heaps, rows }: { heaps: Heaps; rows: number }) {
  const hue = useChartHue();
  const foot = ROWS.top + rows * ROWS.row;
  return (
    <g fontSize={13} textAnchor="middle" fill="var(--text-primary)">
      {columns(heaps).map((count, k) => {
        const wide = GROUPS[k] * ROWS.pitch;
        const middle = GROUP_X[k] + wide / 2;
        return (
          <g key={GROUPS[k]}>
            {count % 2 === 1 && (
              <rect
                x={GROUP_X[k] - 2}
                y={4}
                width={wide + 4}
                height={foot + ROWS.foot - 8}
                rx={6}
                fill={hue(ODD_HUE)}
                fillOpacity={0.22}
                data-testid="odd"
              />
            )}
            <text x={middle} y={19} fontWeight={600}>
              {GROUPS[k]}
            </text>
            <text x={middle} y={foot + 16}>
              {count}
            </text>
          </g>
        );
      })}
      <path d={`M${ROWS.x},${foot}H${ROWS.width - 5}`} stroke="currentColor" strokeOpacity={0.5} />
    </g>
  );
}

/** One match, its head up. */
function Match({ x, y, colour, raised }: { x: number; y: number; colour: string | null; raised: boolean }) {
  const hue = useChartHue();
  const top = y - ROWS.stick / 2 - (raised ? 6 : 0);
  return (
    <g>
      <rect
        x={x - 2.5}
        y={top}
        width={5}
        height={ROWS.stick}
        rx={1}
        fill={colour ?? "var(--text-muted)"}
        fillOpacity={colour ? 1 : 0.55}
      />
      <ellipse cx={x} cy={top + 1} rx={4.2} ry={5.5} fill={colour ?? hue(3)} />
    </g>
  );
}

/** The heaps as rows of matches. With `hands` the reader marks them: a tap marks a match and all to
 *  its right, the arrow keys one more or one fewer, Enter takes them. */
export function HeapsView({ heaps, rows, picked, by = "you", grouped, label, hands }: HeapsProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState<number | null>(null);
  const height = ROWS.top + rows * ROWS.row + (grouped ? ROWS.foot : 6);
  const marked = (heap: number) => (picked?.[0] === heap ? picked[1] : 0);

  const handle = (heap: number) =>
    hands && {
      role: "slider",
      tabIndex: 0,
      "aria-label": t("experiments.nim.scene.heap", { heap: NAMES[heap], n: String(heaps[heap]) }),
      "aria-valuemin": 0,
      "aria-valuemax": heaps[heap],
      "aria-valuenow": marked(heap),
      "aria-valuetext": t("experiments.nim.scene.marked", { n: String(marked(heap)) }),
      className: "cursor-pointer outline-none",
      onFocus: () => setFocused(heap),
      onBlur: () => setFocused(null),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          hands.take();
          return;
        }
        const next = keyed(e.key, marked(heap), heaps[heap]);
        if (next === null) return;
        e.preventDefault();
        hands.pick(next === 0 ? null : [heap, next]);
      },
    };

  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${height}`}
      role={hands ? "group" : "img"}
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onClick={
        hands &&
        ((e) => {
          const move = tapped(e, heaps, rows, grouped);
          if (move) hands.pick(move);
        })
      }
    >
      {grouped && <Groups heaps={heaps} rows={rows} />}
      {heaps.slice(0, rows).map((held, heap) => {
        const top = ROWS.top + heap * ROWS.row;
        const y = top + ROWS.row / 2 + 3;
        const colour = hue(by === "you" ? YOUR_HUE : PAGE_HUE);
        return (
          <g key={NAMES[heap]} {...handle(heap)}>
            <rect x={2} y={top} width={ROWS.width - 4} height={ROWS.row} fill="transparent" />
            {focused === heap && (
              <rect
                x={3}
                y={top + 1}
                width={ROWS.width - 6}
                height={ROWS.row - 2}
                rx={6}
                fill="none"
                stroke="var(--text-primary)"
                strokeDasharray="4 3"
              />
            )}
            <text x={18} y={y - 5} fontSize={12} textAnchor="middle" className="fill-current">
              {NAMES[heap]}
            </text>
            <text x={18} y={y + 13} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
              {held}
            </text>
            {Array.from({ length: held }, (_, i) => {
              const raised = i >= held - marked(heap);
              return (
                <Match key={i} x={matchX(held, i, grouped)} y={y} colour={raised ? colour : null} raised={raised} />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

const MAP = { width: 330, height: 318, x: 44, y: 10, cell: 17 };
const TICKS = [0, 3, 7, 11, 15];

/** Every first heap from left to right, every second one upwards: filled where the four heaps are
 *  safe, a ring where the game stands. */
export function SafeMap({ heaps, last }: { heaps: Heaps; last: Last }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, cell } = MAP;
  const side = (MOST + 1) * cell;
  const across = (size: number) => x + size * cell;
  const up = (size: number) => y + side - (size + 1) * cell;
  const [a, b, c, d] = heaps;
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.nim.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect x={x} y={y} width={side} height={side} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.5} />
      <g fill={hue(SAFE_HUE)} data-testid="safe">
        {partners(c, d, last).map((second, first) => (
          <rect key={first} x={across(first) + 1} y={up(second) + 1} width={cell - 2} height={cell - 2} rx={2} />
        ))}
      </g>
      <circle
        cx={across(a) + cell / 2}
        cy={up(b) + cell / 2}
        r={cell / 2 + 2}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.5}
      />
      <g fontSize={11} className="fill-current">
        {TICKS.map((size) => (
          <g key={size}>
            <text x={across(size) + cell / 2} y={y + side + 14} textAnchor="middle">
              {size}
            </text>
            <text x={x - 6} y={up(size) + cell / 2 + 4} textAnchor="end">
              {size}
            </text>
          </g>
        ))}
        <text x={x + side / 2} y={y + side + 30} textAnchor="middle">
          {t("experiments.nim.scene.heap_axis", { heap: "A" })}
        </text>
        <text transform={`translate(14,${y + side / 2}) rotate(-90)`} textAnchor="middle">
          {t("experiments.nim.scene.heap_axis", { heap: "B" })}
        </text>
      </g>
    </svg>
  );
}

/** Three, four and five: the twos stand alone, and once two matches are gone every group has its partner. */
export function TrickView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.nim.trick.${key}`);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <figure className="space-y-1">
        <HeapsView heaps={[3, 4, 5, 0]} rows={3} picked={[0, 2]} grouped label={w("view_before")} />
        <figcaption className="text-center text-caption text-muted">{w("before")}</figcaption>
      </figure>
      <figure className="space-y-1">
        <HeapsView heaps={[1, 4, 5, 0]} rows={3} picked={null} grouped label={w("view_after")} />
        <figcaption className="text-center text-caption text-muted">{w("after")}</figcaption>
      </figure>
    </div>
  );
}
