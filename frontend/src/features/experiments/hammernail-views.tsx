/**
 * The drawings of the page about striking and pressing a nail: `SceneView`, `ForceChart`, `TrickView`.
 *
 * Apart from `hammernail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hammernail-sections.tsx` the text below it, and this file the drawings. Every depth and force is the port's
 * (`simulate/hammernail.ts`), the depths to scale; the swing's height only follows its length, and its pace is the drawing's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BODY_KG,
  figures,
  GOAL_MM,
  resistance,
  strike,
  type HammernailFigures,
  type Swing,
} from "./simulate/hammernail";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the wood's force and the nail struck, the hand's push, a whole weight. */
const HUES = { wood: 1, hand: 2, weight: 3 } as const;
const f1 = (v: number) => v.toFixed(1);

/** The scene: the names above, the wood's face and its foot, the depths under it, the count of the blows. */
const SCENE = { width: 440, height: 344, left: 36, right: 436, face: 217, foot: 302, lanes: [140, 285, 385] } as const;
const PX_PER_MM = 1.5;
const NAIL_MM = 65;
/** The hammer turns about the hand, so far from the head's middle; half the head's height. */
const HANDLE = 95;
const HALF_HEAD = 13;
/** When in a blow the head is up, when it lands, when the nail stands. */
const UP = 0.45;
const DOWN = 0.7;
const DRIVEN = 0.85;

/** How high the head stands at a moment of the blow, as a share of the whole lift. */
function lifted(phase: number): number {
  if (phase < UP) return Math.sin((Math.PI / 2) * (phase / UP)) ** 2;
  return phase < DOWN ? 1 - ((phase - UP) / (DOWN - UP)) ** 2 : 0;
}

/** How deep the nail stands after so many blows and a part of the next. */
function depthAt(swing: Swing, shown: HammernailFigures, struck: number): number {
  const done = Math.min(Math.floor(struck), shown.blows);
  const from = done === 0 ? 0 : strike(swing, done).to_mm;
  if (done === shown.blows) return from;
  const part = Math.min(1, Math.max(0, (struck - done - DOWN) / (DRIVEN - DOWN)));
  return from + (strike(swing, done + 1).to_mm - from) * (1 - (1 - part) ** 2);
}

const headTop = (depth: number) => SCENE.face - (NAIL_MM - depth) * PX_PER_MM;

function Nail({ x, depth }: { x: number; depth: number }) {
  const top = headTop(depth);
  const tip = SCENE.face + depth * PX_PER_MM;
  return (
    <path
      d={`M${x - 8},${f1(top)} h16 v4 h-5.5 V${f1(tip - 9)} L${x},${f1(tip)} L${x - 2.5},${f1(tip - 9)} V${f1(top + 4)} h-5.5 Z`}
      fill="currentColor"
    />
  );
}

/** A lane: what is done to its nail above, how deep it stands below. */
function Lane({ x, name, with: how, depth, children }: LaneProps) {
  const locale = useLocale();
  return (
    <g>
      <Nail x={x} depth={depth} />
      {children}
      <g textAnchor="middle" fontSize={13} className="fill-current">
        <text x={x} y={16} fontWeight={600}>
          {name}
        </text>
        <text x={x} y={32}>
          {how}
        </text>
        <text x={x} y={SCENE.foot + 16} fontWeight={600}>
          {`${formatNumber(depth, 1, locale)}\u00a0mm`}
        </text>
      </g>
    </g>
  );
}

interface LaneProps {
  x: number;
  name: string;
  with: string;
  depth: number;
  children: ReactNode;
}

/** A flat palm on the nail's head and the arrow of what it presses with. */
function Palm({ x, depth, stroke }: { x: number; depth: number; stroke: string }) {
  const y = headTop(depth);
  return (
    <g fill={stroke} stroke={stroke}>
      <rect x={x - 20} y={y - 9} width={40} height={9} rx={4} stroke="none" />
      <line x1={x} x2={x} y1={y - 44} y2={y - 21} strokeWidth={3} />
      <polygon points={`${x},${y - 12} ${x - 5},${y - 22} ${x + 5},${y - 22}`} stroke="none" />
    </g>
  );
}

/** Three equal nails in one block of wood: struck, pressed with the same push, and pressed with a whole person's weight. */
export function SceneView({ swing, shown, struck }: { swing: Swing; shown: HammernailFigures; struck: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hammernail.scene.${key}`, values);
  const [x, pressed, leaned] = SCENE.lanes;
  const depth = depthAt(swing, shown, struck);
  const done = Math.min(Math.floor(struck), shown.blows);
  const lift = done < shown.blows ? lifted(struck - done) * (14 + 30 * swing.path_m) : 0;
  const angle = (Math.asin(lift / HANDLE) * 180) / Math.PI;
  const goal = SCENE.face + GOAL_MM * PX_PER_MM;
  const push = `${formatNumber(swing.push_n, Number.isInteger(swing.push_n) ? 0 : 1, locale)}\u00a0N`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hammernail.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.face}
        width={SCENE.right - SCENE.left}
        height={SCENE.foot - SCENE.face}
        fill={hue(HUES.wood)}
        fillOpacity={0.18}
      />
      <line x1={SCENE.left} x2={SCENE.right} y1={SCENE.face} y2={SCENE.face} stroke="currentColor" />
      <line
        x1={SCENE.left}
        x2={SCENE.right}
        y1={goal}
        y2={goal}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <text x={SCENE.left + 4} y={goal - 5} fontSize={13} className="fill-current">
        {`${formatNumber(GOAL_MM, 0, locale)}\u00a0mm`}
      </text>
      <Lane
        x={x}
        name={s("struck")}
        with={s("swing", { push, path: formatNumber(100 * swing.path_m, 0, locale) })}
        depth={depth}
      >
        <g transform={`translate(${x - HANDLE} ${f1(headTop(depth) - HALF_HEAD)}) rotate(${f1(-angle)})`}>
          <line x1={0} x2={HANDLE} y1={0} y2={0} stroke="currentColor" strokeOpacity={0.6} strokeWidth={6} />
          <rect x={HANDLE - 13} y={-HALF_HEAD} width={26} height={2 * HALF_HEAD} rx={3} fill={hue(HUES.wood)} />
          <circle r={8} fill={hue(HUES.hand)} />
        </g>
      </Lane>
      <Lane x={pressed} name={s("pressed")} with={push} depth={shown.pressed_mm}>
        <Palm x={pressed} depth={shown.pressed_mm} stroke={hue(HUES.hand)} />
      </Lane>
      <Lane x={leaned} name={s("leaned")} with={`${formatNumber(BODY_KG, 0, locale)}\u00a0kg`} depth={shown.leaned_mm}>
        <Palm x={leaned} depth={shown.leaned_mm} stroke={hue(HUES.weight)} />
      </Lane>
      <text x={SCENE.width / 2} y={337} fontSize={13} textAnchor="middle" className="fill-current">
        {s("count", { n: formatNumber(done, 0, locale), of: formatNumber(shown.blows, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 242, left: 50, right: 308, top: 32, base: 192, most: 2500 } as const;

/** The wood's force over the depth, and under it each blow's work: all of one area, so ever narrower. */
export function ForceChart({ swing, shown, done }: { swing: Swing; shown: HammernailFigures; done: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most } = CHART;
  const x = (mm: number) => left + (mm / GOAL_MM) * (right - left);
  const y = (n: number) => base - (n / most) * (base - top);
  const at = (mm: number) => `${f1(x(mm))},${f1(y(resistance(mm)))}`;
  /** Under the force between two depths; the line bends at 10 mm, so that corner is one of its points. */
  const corners = (from: number, to: number) => [from, ...(from < 10 && to > 10 ? [10] : []), to].map(at).join(" ");
  const blows = Array.from({ length: Math.min(done, shown.blows) }, (_, i) => strike(swing, i + 1));
  const weight = resistance(shown.leaned_mm);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hammernail.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 500, 1000, 1500, 2000, 2500].map((n) => (
        <g key={n}>
          <line x1={left} x2={right} y1={y(n)} y2={y(n)} stroke="currentColor" strokeOpacity={n === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(n) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        </g>
      ))}
      {blows.map(({ from_mm, to_mm }, i) => (
        <polygon
          key={i}
          points={`${f1(x(from_mm))},${base} ${corners(from_mm, to_mm)} ${f1(x(to_mm))},${base}`}
          fill={hue(HUES.wood)}
          fillOpacity={i === blows.length - 1 ? 0.75 : 0.25 + 0.15 * (i % 2)}
        />
      ))}
      <polyline points={corners(0, GOAL_MM)} fill="none" stroke={hue(HUES.wood)} strokeWidth={2.4} />
      <line
        x1={left}
        x2={right}
        y1={y(weight)}
        y2={y(weight)}
        stroke={hue(HUES.weight)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <line x1={left} x2={right} y1={y(swing.push_n)} y2={y(swing.push_n)} stroke={hue(HUES.hand)} strokeWidth={2} />
      <g fontSize={12} className="fill-current">
        <text x={left + 5} y={y(weight) - 6}>
          {`${formatNumber(BODY_KG, 0, locale)}\u00a0kg`}
        </text>
        <text x={10} y={18}>
          {t("experiments.hammernail.chart.axis")}
        </text>
        {[0, 10, 20, 30, 40, 50].map((mm) => (
          <text key={mm} x={x(mm)} y={base + 17} textAnchor="middle">
            {formatNumber(mm, 0, locale)}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 38} textAnchor="middle">
          {t("experiments.hammernail.chart.foot")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's swing and blow, whatever the reader has set: the page's start, its fourth blow. */
const SAMPLE: Swing = { push_n: 25, path_m: 0.5, hammer_kg: 0.5 };
const SAMPLE_BLOW = 4;
const TRICK = { width: 320, height: 282, left: 50, right: 310, base: 232, mm: 0.5, n: 0.095 } as const;

/** One work twice, to scale: the hand's small force over its long way, the wood's large one over a short way. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, mm, n } = TRICK;
  const blow = strike(SAMPLE, SAMPLE_BLOW);
  const way = { hand: 1000 * SAMPLE.path_m, wood: blow.to_mm - blow.from_mm };
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hammernail.trick.${key}`, values);
  const words = (key: "hand" | "wood", force: number, digits: number) =>
    s(key, { force: formatNumber(force, 0, locale), way: formatNumber(way[key], digits, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.hammernail.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1000, 2000].map((force) => (
        <g key={force}>
          <line
            x1={left}
            x2={right}
            y1={base - n * force}
            y2={base - n * force}
            stroke="currentColor"
            strokeOpacity={force === 0 ? 1 : 0.2}
          />
          <text x={left - 6} y={base - n * force + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(force, 0, locale)}
          </text>
        </g>
      ))}
      <rect
        x={left}
        y={base - n * SAMPLE.push_n}
        width={mm * way.hand}
        height={n * SAMPLE.push_n}
        fill={hue(HUES.hand)}
      />
      <rect x={left} y={base - n * blow.mean_n} width={mm * way.wood} height={n * blow.mean_n} fill={hue(HUES.wood)} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {t("experiments.hammernail.chart.axis")}
        </text>
        <text x={left + 12} y={70}>
          {words("wood", blow.mean_n, 1)}
        </text>
        <text x={right} y={base - 12} textAnchor="end">
          {words("hand", SAMPLE.push_n, 0)}
        </text>
        {[0, 250, 500].map((far) => (
          <text key={far} x={left + mm * far} y={base + 17} textAnchor="middle">
            {formatNumber(far, 0, locale)}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 38} textAnchor="middle">
          {s("foot")}
        </text>
      </g>
    </svg>
  );
}
