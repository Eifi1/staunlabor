/**
 * The drawings of the page of one drawer too many: `SceneView` (the chest from the side with its drawers, the child as a weight and the
 * strap, above it what holds the chest and what pulls it) and `LadderChart` (hold less pull against the number of open drawers, with
 * clothes and without); and on which side the chest falls (`verdictOf`).
 *
 * Apart from `drawers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `drawers-sections.tsx` the text. Every number drawn is the port's (`simulate/drawers.ts`); how the chest falls is not, only that it does.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DRAWERS, ladder, pullM, STRAP_M, type ChestFigures, type Setup } from "./simulate/drawers";
import { STAGE, VIEW_FRAME } from "./stage";

/** What holds the chest, the drawers that pull it, the child: the same in both themes. */
const HOLD = "rgb(120 134 150)";
const PULL = "rgb(222 98 48)";
const CHILD = "rgb(58 134 202)";
const WOOD = "rgb(196 160 116)";

/** The page's words and the language numbers are written in. */
export function useChestWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.drawers.${key}`, values);
  return { say, locale };
}

/** Whether the chest stands or tips by itself; even where both sides read the same on the page. */
export function verdictOf(f: ChestFigures): "stands" | "tips" | "even" {
  if (f.hold_nm.toFixed(1) === f.pull_nm.toFixed(1)) return "even";
  return f.spare_nm > 0 ? "stands" : "tips";
}

/** The scene in its own units: the wall, the chest's back, the floor, and units a metre. */
const SCENE = { width: 400, height: 330, wall: 40, back: 64, floor: 300, perM: 190 } as const;
/** The chest's height, the plinth under the lowest drawer and a drawer's height, m: for the eye, they turn nothing. */
const CHEST = { high: 1.1, plinth: 0.05, drawer: 0.2 } as const;
const MOST_CLOTHES_KG = 12;
/** The furthest the falling chest is drawn, degrees: it stops earlier where its lowest open drawer meets the floor. */
const LEAN_DEG = 14;

const heightAt = (m: number) => SCENE.floor - m * SCENE.perM;

/** What holds and what pulls, as bars to one scale. */
function Bars({ f }: { f: ChestFigures }) {
  const { say, locale } = useChestWords();
  const start = 190;
  const scale = 202 / Math.max(f.hold_nm, f.pull_nm);
  const drawn = f.pull_nm - f.child_nm;
  const row = (key: "hold" | "pull", nm: number, y: number) => (
    <text x={8} y={y} fontSize={12} fontWeight={600} className="fill-current">
      {say(`scene.${key}`, { nm: formatNumber(nm, 1, locale) })}
    </text>
  );
  return (
    <g>
      {row("hold", f.hold_nm, 21)}
      <rect x={start} y={10} width={f.hold_nm * scale} height={14} fill={HOLD} />
      {row("pull", f.pull_nm, 43)}
      <rect x={start} y={32} width={drawn * scale} height={14} fill={PULL} />
      <rect x={start + drawn * scale} y={32} width={f.child_nm * scale} height={14} fill={CHILD} />
    </g>
  );
}

/** One drawer with its clothes, shut or pulled out; it takes the pulling colour once its middle is before the edge. */
function Drawer({ index, setup }: { index: number; setup: Setup }) {
  const open = index < setup.open;
  const top = heightAt(CHEST.plinth + (index + 1) * CHEST.drawer) + 3;
  const high = CHEST.drawer * SCENE.perM - 6;
  const wide = setup.depth_m * SCENE.perM - 5;
  const clothes = ((high - 6) * setup.clothes_kg) / MOST_CLOTHES_KG;
  const pulls = open && setup.reach_m > setup.depth_m / 2;
  return (
    <g
      data-testid={open ? "drawer-open" : "drawer-shut"}
      className="motion-safe:transition-transform motion-safe:duration-300"
      style={{ transform: `translateX(${(open ? setup.reach_m * SCENE.perM : 0).toFixed(1)}px)` }}
    >
      <rect x={SCENE.back + 5} y={top} width={wide} height={high} fill={WOOD} stroke="currentColor" />
      <rect
        x={SCENE.back + 9}
        y={top + high - 3 - clothes}
        width={wide - 8}
        height={clothes}
        fill={pulls ? PULL : HOLD}
      />
    </g>
  );
}

/** The child, as a weight: on the front of the highest open drawer, or, climbing, as far out as its pull makes it count. */
function ChildWeight({ setup, front }: { setup: Setup; front: number }) {
  const { say, locale } = useChestWords();
  const radius = 5 + 2.4 * Math.cbrt(setup.child_kg);
  const rim = heightAt(CHEST.plinth + setup.open * CHEST.drawer) + 3;
  const edge = front + setup.reach_m * SCENE.perM;
  const x = front + pullM(setup.reach_m, setup.child) * SCENE.perM;
  const y = setup.child === "climbs" ? rim + radius + 4 : rim - radius;
  return (
    <g data-testid="child">
      {setup.child === "climbs" && (
        <line x1={edge} y1={rim + 2} x2={x} y2={y} stroke={CHILD} strokeWidth={2} strokeDasharray="3 3" />
      )}
      <circle cx={x} cy={y} r={radius} fill={CHILD} stroke="currentColor" />
      <text x={x + radius + 4} y={y + 4} fontSize={12} fontWeight={600} className="fill-current">
        {say("scene.child", { kg: formatNumber(setup.child_kg, 1, locale) })}
      </text>
    </g>
  );
}

/** The chest from the side: the wall on its left, the drawers opening to the right. */
export function SceneView({ setup, f, strap }: { setup: Setup; f: ChestFigures; strap: boolean }) {
  const { say } = useChestWords();
  const front = SCENE.back + setup.depth_m * SCENE.perM;
  const meets = (Math.atan2(CHEST.plinth, setup.reach_m) * 180) / Math.PI;
  const falls = !strap && verdictOf(f) === "tips";
  const centre = { x: front - f.centre_m * SCENE.perM, y: heightAt(CHEST.high / 2) };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bars f={f} />
      <rect x={0} y={60} width={SCENE.wall} height={SCENE.floor - 60} fill={HOLD} opacity={0.35} />
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      {strap && (
        <line
          data-testid="strap"
          x1={SCENE.wall}
          y1={heightAt(STRAP_M)}
          x2={SCENE.back}
          y2={heightAt(STRAP_M)}
          stroke={CHILD}
          strokeWidth={5}
        />
      )}
      <g
        data-testid={falls ? "chest-falls" : "chest-stands"}
        className="motion-safe:transition-transform motion-safe:duration-700"
        style={{
          transform: `rotate(${(falls ? Math.min(LEAN_DEG, meets) : 0).toFixed(2)}deg)`,
          transformOrigin: `${front}px ${SCENE.floor}px`,
        }}
      >
        <rect
          x={SCENE.back}
          y={heightAt(CHEST.high)}
          width={front - SCENE.back}
          height={CHEST.high * SCENE.perM}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
        />
        {Array.from({ length: DRAWERS }, (_, index) => (
          <Drawer key={index} index={index} setup={setup} />
        ))}
        {setup.open > 0 && setup.child_kg > 0 && <ChildWeight setup={setup} front={front} />}
        <g data-testid="centre" stroke="black" strokeWidth={1.5}>
          <circle cx={centre.x} cy={centre.y} r={7} fill="white" />
          <path d={`M${centre.x - 7} ${centre.y}h14M${centre.x} ${centre.y - 7}v14`} />
        </g>
      </g>
      <line x1={front} y1={62} x2={front} y2={SCENE.floor} stroke="currentColor" strokeDasharray="4 4" />
      <path d={`M${front} ${SCENE.floor}l6 10h-12z`} fill="currentColor" />
      <text x={front} y={SCENE.floor + 23} fontSize={12} textAnchor="middle" className="fill-current">
        {say("scene.edge")}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 330, height: 236, left: 46, right: 312, top: 78, base: 192 } as const;
const across = (count: number) => CHART.left + 10 + (count / DRAWERS) * (CHART.right - CHART.left - 20);

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 12 + 15 * row;
  return (
    <g>
      <line x1={10} y1={y} x2={30} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={36} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** What is left to hold the chest, without a child, for none to all drawers open: with the clothes set, and all empty. */
export function LadderChart({ setup }: { setup: Setup }) {
  const { say, locale } = useChestWords();
  const hue = useChartHue();
  const rows = ladder(setup);
  const highest = Math.max(...rows.flat());
  const lowest = Math.min(0, ...rows.flat());
  const up = (nm: number) => CHART.base - ((nm - lowest) / (highest - lowest)) * (CHART.base - CHART.top);
  // The lowest figure is left out where it would run into the naught.
  const ticks = up(lowest) - up(0) > 13 ? [highest, 0, lowest] : [highest, 0];
  const line = (side: 0 | 1) => rows.map((row, count) => `${across(count)},${up(row[side]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("chart.full")} colour={hue(0)} />
      <Key row={1} name={say("chart.empty")} colour={hue(1)} dash="6 3" />
      <Key row={2} name={say("chart.naught")} colour={PULL} dash="2 3" />
      <g className="fill-current" fontSize={11}>
        <text x={8} y={64}>
          {say("chart.up")}
        </text>
        <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
        <line x1={CHART.left} y1={up(0)} x2={CHART.right} y2={up(0)} stroke={PULL} strokeDasharray="2 3" />
        {ticks.map((nm) => (
          <text key={nm} x={CHART.left - 5} y={up(nm) + 4} textAnchor="end">
            {formatNumber(nm, 0, locale)}
          </text>
        ))}
        {rows.map((_, count) => (
          <text key={count} x={across(count)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(count, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 35} textAnchor="middle">
          {say("chart.open")}
        </text>
      </g>
      <polyline points={line(1)} fill="none" stroke={hue(1)} strokeWidth={2.5} strokeDasharray="6 3" />
      <polyline points={line(0)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {rows.map((row, count) => (
        <g key={count}>
          <circle cx={across(count)} cy={up(row[1])} r={3.5} fill={hue(1)} />
          <circle cx={across(count)} cy={up(row[0])} r={3.5} fill={hue(0)} />
        </g>
      ))}
      <circle
        cx={across(setup.open)}
        cy={up(rows[setup.open][0])}
        r={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
