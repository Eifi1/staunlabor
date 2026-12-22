/**
 * The drawings of the tower of Hanoi's page: `SceneView`, `CounterView`, `TimeChart`, `TrickView`.
 *
 * Apart from `hanoi-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hanoi-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/hanoi.ts`).
 */

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { leastMoves, topOf, type HanoiCount, type HanoiFigures, type Mark, type Pegs } from "./simulate/hanoi";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the base, the pegs' tops and places, a disc's
 *  widths and its thickest, where a lifted disc hovers. */
const SCENE = { width: 560, height: 250, base: 222, top: 64, pegs: [100, 280, 460], narrow: 40, wide: 170 };
const THICKEST = 20;
const LIFT_Y = 36;
/** The pegs' letters, as the sources name them. */
export const PEG_NAMES = ["A", "B", "C"] as const;
const MARK_HUE = 1;

/** A disc's width and thickness for `k` of `n` discs. */
function discSize(k: number, n: number): { w: number; h: number } {
  const w = SCENE.narrow + ((SCENE.wide - SCENE.narrow) * (k - 1)) / Math.max(1, n - 1);
  return { w, h: Math.min(THICKEST, (SCENE.base - SCENE.top - 12) / n) };
}

/** The peg nearest a point across the drawing: each takes a third of it. */
function pegAt(x: number): number {
  return Math.max(0, Math.min(2, Math.floor((x / SCENE.width) * 3)));
}

/** Whether a peg took the focus from the keyboard rather than a click: only
 *  then is its dashed ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** Where each disc is drawn: on its peg's stack, or lifted over it, or under the finger. */
function placesOf(pegs: Pegs, lifted: number | null, drag: { x: number; y: number } | null) {
  const n = pegs.length;
  const liftedDisc = lifted === null ? null : topOf(pegs, lifted);
  const heights = [0, 0, 0];
  const out: { k: number; x: number; y: number }[] = [];
  for (let k = n; k >= 1; k--) {
    const peg = pegs[k - 1];
    const { h } = discSize(k, n);
    if (k === liftedDisc) {
      out.push({ k, x: drag ? drag.x : SCENE.pegs[peg], y: drag ? drag.y : LIFT_Y });
      continue;
    }
    heights[peg] += h;
    out.push({ k, x: SCENE.pegs[peg], y: SCENE.base - heights[peg] + h / 2 });
  }
  return out;
}

/**
 * The exhibit from the front: a board with three pegs, A, B and C, and the
 * discs on them, the smallest on top; a lifted disc hovers over its peg or
 * follows the finger. A tap on a peg lifts its top disc, a tap on another sets
 * it down there; a drag does both. Each peg is a button for the keyboard. Over
 * it the moves made against the least.
 */
export function SceneView({
  pegs,
  lifted,
  made,
  least,
  onTap,
}: {
  pegs: Pegs;
  lifted: number | null;
  made: number;
  least: number;
  onTap?: (peg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [drag, setDrag] = useState<{ x: number; y: number; from: number } | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const n = pegs.length;
  const at = (e: PointerEvent<SVGSVGElement>) => svgPoint(e.currentTarget, e.clientX, e.clientY);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    const p = at(e);
    if (!p || !onTap) return;
    const peg = pegAt(p[0]);
    const lifting = lifted === null && topOf(pegs, peg) !== null;
    onTap(peg);
    if (!lifting) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: p[0], y: p[1], from: peg });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const p = drag ? at(e) : null;
    if (drag && p) setDrag({ ...drag, x: p[0], y: Math.min(SCENE.base - 8, p[1]) });
  };
  const up = (e: PointerEvent<SVGSVGElement>) => {
    const p = drag ? at(e) : null;
    const from = drag?.from;
    setDrag(null);
    if (p && from !== undefined && pegAt(p[0]) !== from) onTap?.(pegAt(p[0]));
  };
  const key = (peg: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTap?.(peg);
  };
  const count = (peg: number) => pegs.filter((p) => p === peg).length;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role={onTap ? "group" : "img"}
      aria-label={t("experiments.hanoi.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onTap ? "cursor-pointer" : ""}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setDrag(null)}
    >
      <rect x={20} y={SCENE.base} width={SCENE.width - 40} height={10} rx={3} className="fill-current" />
      {SCENE.pegs.map((x, peg) => (
        <g
          key={peg}
          role={onTap ? "button" : undefined}
          tabIndex={onTap ? 0 : undefined}
          aria-label={t("experiments.hanoi.peg", { peg: PEG_NAMES[peg], discs: count(peg) })}
          className="outline-none"
          onKeyDown={onTap ? key(peg) : undefined}
          onFocus={(e) => setFocused(keyboardFocus(e.currentTarget) ? peg : null)}
          onBlur={() => setFocused(null)}
        >
          <rect x={x - 90} y={0} width={180} height={SCENE.height} fill="transparent" />
          <rect x={x - 3} y={SCENE.top} width={6} height={SCENE.base - SCENE.top} rx={3} className="fill-current" />
          <text x={x} y={SCENE.height - 6} fontSize={15} textAnchor="middle" className="fill-current">
            {PEG_NAMES[peg]}
          </text>
          {focused === peg && (
            <rect
              x={x - 88}
              y={SCENE.top - 40}
              width={176}
              height={SCENE.base - SCENE.top + 52}
              rx={6}
              fill="none"
              stroke="currentColor"
              strokeDasharray="4 3"
            />
          )}
        </g>
      ))}
      {placesOf(pegs, lifted, drag).map(({ k, x, y }) => {
        const { w, h } = discSize(k, n);
        const top = topOf(pegs, pegs[k - 1]) === k;
        return (
          <rect
            key={k}
            ref={top && onTap ? holdTouch : undefined}
            x={x - w / 2}
            y={y - h / 2}
            width={w}
            height={h - 2}
            rx={(h - 2) / 2}
            fill={hue(k - 1)}
            stroke="currentColor"
            strokeOpacity={0.35}
          />
        );
      })}
      <text x={12} y={24} fontSize={16} className="fill-current">
        {t("experiments.hanoi.play.counter", {
          made: formatNumber(made, 0, locale),
          least: formatNumber(least, 0, locale),
        })}
      </text>
    </svg>
  );
}

/** The counter's frame, in its own units. */
const COUNTER = { width: 400, height: 96, left: 68, right: 394, binary: 22, gray: 56, box: 32 };

/**
 * The shortest way as a counter: the step it has come to in binary and in the
 * Gray code, one box a disc, the largest on the left, a box filled in its
 * disc's colour where the bit is 1. The disc the next move of the way moves is
 * ringed: in binary the lowest 0 turns 1, in the Gray code its one bit flips.
 * Off the way, the boxes stand empty and dashed.
 */
export function CounterView({ shown }: { shown: HanoiFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = shown.discs;
  const size = Math.min(COUNTER.box, (COUNTER.right - COUNTER.left) / n - 4);
  const x = (k: number) => COUNTER.left + (n - k) * (size + 4);
  const next = shown.counted?.disc ?? null;
  const row = (value: number | null, y: number) =>
    Array.from({ length: n }, (_, i) => {
      const k = i + 1;
      const on = value !== null && ((value >> (k - 1)) & 1) === 1;
      return (
        <g key={k}>
          <rect
            x={x(k)}
            y={y}
            width={size}
            height={size * 0.8}
            rx={3}
            fill={on ? hue(k - 1) : "none"}
            stroke="currentColor"
            strokeOpacity={value === null ? 0.35 : 0.8}
            strokeDasharray={value === null ? "3 3" : undefined}
          />
          <text
            x={x(k) + size / 2}
            y={y + size * 0.55}
            fontSize={12}
            fontWeight={on ? 700 : 400}
            textAnchor="middle"
            fill={on ? "white" : undefined}
            className={on ? undefined : "fill-current"}
          >
            {value === null ? "" : on ? "1" : "0"}
          </text>
          {next === k && (
            <rect
              x={x(k) - 3}
              y={y - 3}
              width={size + 6}
              height={size * 0.8 + 6}
              rx={5}
              fill="none"
              stroke={hue(MARK_HUE)}
              strokeWidth={2}
            />
          )}
        </g>
      );
    });
  return (
    <svg
      viewBox={`0 0 ${COUNTER.width} ${COUNTER.height}`}
      role="img"
      aria-label={t("experiments.hanoi.view_counter")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={COUNTER.binary + size * 0.55} fontSize={12} className="fill-current">
        {t("experiments.hanoi.counter.binary")}
      </text>
      <text x={8} y={COUNTER.gray + size * 0.55} fontSize={12} className="fill-current">
        {t("experiments.hanoi.counter.gray")}
      </text>
      {row(shown.step, COUNTER.binary)}
      {row(shown.gray, COUNTER.gray)}
      <text x={COUNTER.left} y={14} fontSize={11} className="fill-current">
        {shown.step === null
          ? t("experiments.hanoi.counter.off")
          : t("experiments.hanoi.counter.step", {
              step: formatNumber(shown.step, 0, locale),
              least: formatNumber(shown.least, 0, locale),
            })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units: the axes and the decades of seconds it spans. */
const CHART = { width: 320, height: 214, left: 36, right: 300, base: 182, top: 24, decades: 20 };
/** The seconds the chart's scale names. */
const DECADES = [
  [0, "1 s"],
  [5, "10⁵"],
  [10, "10¹⁰"],
  [15, "10¹⁵"],
  [20, "10²⁰"],
] as const;

/**
 * How long the fewest moves take at one a second, over the discs from one to
 * sixty-four, the seconds on a scale of tens: a straight line, each disc more
 * doubling the time. Dashed, a minute, an hour, a day, a year and the age of
 * the universe, each with the first tower that takes longer; a dot at the
 * tower counted.
 */
export function TimeChart({ counted }: { counted: HanoiCount }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + ((n - 1) / 63) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.base - (Math.log10(Math.max(1, s)) / CHART.decades) * (CHART.base - CHART.top);
  const points = Array.from(
    { length: 64 },
    (_, i) => `${x(i + 1).toFixed(1)},${y(Number(leastMoves(i + 1))).toFixed(1)}`,
  );
  const label = (m: Mark) =>
    t(`experiments.hanoi.chart.${m.name}`, { discs: m.discs === null ? "–" : formatNumber(m.discs, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hanoi.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {DECADES.map(([d, label]) => (
        <text key={d} x={CHART.left - 4} y={y(10 ** d) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {label}
        </text>
      ))}
      {counted.marks.map((m) => (
        <g key={m.name}>
          <line
            x1={CHART.left}
            y1={y(m.seconds)}
            x2={CHART.right}
            y2={y(m.seconds)}
            stroke={hue(MARK_HUE)}
            strokeDasharray="4 3"
          />
          {/* At the right, where the line has long passed them, but the universe's at the
              left, under the line's end. */}
          <text
            x={m.name === "universe" ? CHART.left + 4 : CHART.right - 2}
            y={y(m.seconds) - 3}
            fontSize={8.5}
            textAnchor={m.name === "universe" ? "start" : "end"}
            className="fill-current"
          >
            {label(m)}
          </text>
        </g>
      ))}
      <polyline points={points.join(" ")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <circle cx={x(counted.discs)} cy={y(counted.seconds)} r={4.5} fill={hue(0)} />
      {[1, 16, 32, 48, 64].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.hanoi.chart.axis_discs")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.hanoi.chart.axis_time")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: three small boards side by side. */
const TRICK = { width: 480, height: 150, panel: 160, base: 96, pegs: [-50, 0, 50] };

/** One small board of the trick: the tower of the smaller discs as one block on
 *  `block`'s peg, the largest disc on `large`'s, the move made shown by an arrow. */
function TrickPanel({
  at,
  block,
  large,
  arrow,
}: {
  at: number;
  block: number;
  large: number;
  arrow: [number, number];
}) {
  const hue = useChartHue();
  const cx = at + TRICK.panel / 2;
  const px = (peg: number) => cx + TRICK.pegs[peg];
  const largeY = TRICK.base - 10;
  const blockBottom = block === large ? largeY : TRICK.base;
  return (
    <g>
      <line
        x1={at + 12}
        y1={TRICK.base}
        x2={at + TRICK.panel - 12}
        y2={TRICK.base}
        stroke="currentColor"
        strokeWidth={3}
      />
      {TRICK.pegs.map((_, peg) => (
        <line key={peg} x1={px(peg)} y1={TRICK.base} x2={px(peg)} y2={40} stroke="currentColor" strokeWidth={2} />
      ))}
      <rect x={px(large) - 22} y={largeY} width={44} height={9} rx={4} fill={hue(4)} />
      <path
        d={`M${px(block) - 17},${blockBottom} L${px(block) - 8},${blockBottom - 30} L${px(block) + 8},${blockBottom - 30} L${px(block) + 17},${blockBottom} Z`}
        fill={hue(0)}
        fillOpacity={0.8}
      />
      <path
        d={`M${px(arrow[0])},30 Q${(px(arrow[0]) + px(arrow[1])) / 2},14 ${px(arrow[1])},30`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        markerEnd="url(#hanoi-trick)"
      />
    </g>
  );
}

/**
 * Why each disc more doubles the moves: to move the largest disc, every
 * smaller one must stand on the third peg; so the tower above it moves away,
 * the largest moves once, and the tower moves back onto it. Under each board
 * its moves, for the tower played.
 */
export function TrickView({ discs }: { discs: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const below = discs > 1 ? Number(leastMoves(discs - 1)) : 0;
  const n = (v: number) => formatNumber(v, 0, locale);
  const captions = [
    t("experiments.hanoi.trick.away", { n: n(discs - 1), moves: n(below) }),
    t("experiments.hanoi.trick.largest"),
    t("experiments.hanoi.trick.back", { n: n(discs - 1), moves: n(below) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.hanoi.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="hanoi-trick" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <TrickPanel at={0} block={1} large={0} arrow={[0, 1]} />
      <TrickPanel at={TRICK.panel} block={1} large={2} arrow={[0, 2]} />
      <TrickPanel at={2 * TRICK.panel} block={2} large={2} arrow={[1, 2]} />
      {captions.map((text, i) => (
        <text
          key={i}
          x={i * TRICK.panel + TRICK.panel / 2}
          y={TRICK.base + 22}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {text}
        </text>
      ))}
      <text x={TRICK.width / 2} y={TRICK.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.hanoi.trick.sum", {
          below: n(below),
          least: n(Number(leastMoves(discs))),
          n: n(discs),
        })}
      </text>
    </svg>
  );
}
