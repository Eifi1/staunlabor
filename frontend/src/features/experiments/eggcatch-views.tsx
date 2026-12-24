/**
 * The drawings of the page of the egg in the sheet: `SceneView`, `ForceChart`, `TrickView`.
 *
 * Apart from `eggcatch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `eggcatch-sections.tsx` the text below it. Every number drawn is the port's (`simulate/eggcatch.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, figures, forceFor, GIVE_M, type Catcher, type Setup } from "./simulate/eggcatch";
import { STAGE, VIEW_FRAME } from "./stage";

const YOLK_HUE = 4;
const SHEET_HUE = 0;
const HANDS_HUE = 2;
const LIMIT_HUE = 3;

/** The scene in its own units: where the egg meets the catcher, its flight's height, and a metre's length. */
const SCENE = { width: 560, height: 236, touch: 236, y: 104, metre: 260, top: 18, foot: 172 } as const;
/** The part of the flight that is drawn, in the scene's units, and the egg, drawn larger than life. */
const FLIGHT = 180;
export const FLIGHT_M = FLIGHT / SCENE.metre;
const EGG = { rx: 20, ry: 15 } as const;
/** The bar of the force on the shell: full where the shell breaks. */
const BAR = { left: 20, right: 206, y: 196, height: 9 } as const;

/** The wall, the sheet or the hands, with `x` where the egg's tip touches them. */
function CatcherShape({ catcher, x }: { catcher: Catcher; x: number }) {
  const { touch, top, foot, y } = SCENE;
  if (catcher === "wall") {
    return (
      <g>
        <rect x={touch} y={top - 6} width={22} height={foot - top + 12} className="fill-current" fillOpacity={0.25} />
        <line x1={touch} y1={top - 6} x2={touch} y2={foot + 6} stroke="currentColor" strokeWidth={3} />
      </g>
    );
  }
  if (catcher === "sheet") {
    const near = touch + 0.15 * (x - touch);
    return (
      <g>
        <path
          d={`M${touch},${top} C${near},60 ${x},${y - 26} ${x},${y} C${x},${y + 26} ${near},148 ${touch},${foot}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
        />
        {[top, foot].map((end) => (
          <circle key={end} cx={touch} cy={end} r={6} className="fill-current" />
        ))}
      </g>
    );
  }
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path d={`M${x + 8},${y - 14} L${SCENE.width + 10},${y - 24}`} strokeWidth={15} strokeOpacity={0.35} />
      <path d={`M${x + 8},${y + 14} L${SCENE.width + 10},${y + 24}`} strokeWidth={15} strokeOpacity={0.35} />
      <path
        d={`M${x - 14},${y - 25} Q${x + 8},${y - 23} ${x + 4},${y} Q${x + 8},${y + 23} ${x - 14},${y + 25}`}
        strokeWidth={8}
      />
    </g>
  );
}

/** The egg with its tip at `x`, whole or broken there. */
function EggShape({ x, broken }: { x: number; broken: boolean }) {
  const hue = useChartHue();
  const { y } = SCENE;
  if (!broken) {
    return (
      <ellipse
        cx={x - EGG.rx}
        cy={y}
        rx={EGG.rx}
        ry={EGG.ry}
        fill={hue(YOLK_HUE)}
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={2}
      />
    );
  }
  return (
    <g>
      <path
        d={`M${x - 2},${y - 26} Q${x - 20},${y - 20} ${x - 13},${y - 6} Q${x - 34},${y} ${x - 16},${y + 9} Q${x - 24},${y + 24} ${x - 11},${y + 22} L${x - 9},${y + 42} Q${x - 5},${y + 48} ${x - 3},${y + 40} Z`}
        fill={hue(YOLK_HUE)}
        fillOpacity={0.3}
      />
      <circle cx={x - 13} cy={y + 2} r={8} fill={hue(YOLK_HUE)} />
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
        <path d={`M${x - 40},${y - 22} l7,-9 l6,5 l5,-4 l3,10`} />
        <path d={`M${x - 46},${y + 22} l4,9 l7,-3 l5,5 l5,-9`} />
      </g>
    </g>
  );
}

/** The force on the shell as a bar that is full where the shell breaks. */
function ForceBar({ force, limit }: { force: number; limit: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const long = BAR.right - BAR.left;
  const n = (value: number) => formatNumber(value, 1, locale);
  return (
    <g>
      <rect
        x={BAR.left}
        y={BAR.y}
        width={long * Math.min(1, force / limit)}
        height={BAR.height}
        fill={hue(LIMIT_HUE)}
      />
      <rect x={BAR.left} y={BAR.y} width={long} height={BAR.height} fill="none" stroke="currentColor" />
      <text x={BAR.left} y={BAR.y - 6} fontSize={14} className="fill-current">
        {t("experiments.eggcatch.scene.force", { n: n(force) })}
      </text>
      <text x={BAR.right} y={BAR.y + BAR.height + 16} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.eggcatch.scene.limit", { n: n(limit) })}
      </text>
    </g>
  );
}

/**
 * The throw from the side: the egg comes from the left and meets the wall, the sheet or the hands, which give to the
 * right in the scale of the way below them. `flown` is the share of the drawn flight done, `sinceTouch` the seconds since
 * the egg touched.
 */
export function SceneView({ setup, flown, sinceTouch }: { setup: Setup; flown: number; sinceTouch: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const [force, way] = at(setup, Math.min(sinceTouch, shown.end_s));
  const broken = !shown.holds && sinceTouch >= shown.end_s;
  const { touch, foot } = SCENE;
  const x = touch + way * SCENE.metre;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.eggcatch.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.catcher !== "wall" && (
        <line
          x1={touch}
          y1={SCENE.top}
          x2={touch}
          y2={foot}
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="3 4"
        />
      )}
      <CatcherShape catcher={setup.catcher} x={x} />
      <EggShape x={x - FLIGHT * (1 - flown)} broken={broken} />
      <g stroke="currentColor" strokeWidth={1.5}>
        <line x1={touch} y1={BAR.y} x2={x} y2={BAR.y} />
        <line x1={touch} y1={BAR.y - 5} x2={touch} y2={BAR.y + 5} />
        <line x1={x} y1={BAR.y - 5} x2={x} y2={BAR.y + 5} />
      </g>
      <text x={touch} y={BAR.y + BAR.height + 16} fontSize={14} className="fill-current">
        {t("experiments.eggcatch.scene.way", { n: formatNumber(100 * way, 1, locale) })}
      </text>
      <ForceBar force={force} limit={setup.break_n} />
    </svg>
  );
}

/** A chart's frame, in its own units. */
const CHART = { width: 320, height: 186, left: 34, right: 308, base: 152, top: 24 } as const;

/** Keeps a word readable where a fast throw's curve runs behind it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** The axes with their titles and marks, and the line at which the egg breaks, shared by both charts. */
function Axes({
  title,
  foot,
  span,
  marks,
  most,
  limit,
}: {
  title: string;
  foot: string;
  span: number;
  marks: readonly number[];
  most: number;
  limit: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = CHART.base - (limit / most) * (CHART.base - CHART.top);
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <text x={4} y={12} fontSize={9} className="fill-current">
        {title}
      </text>
      <text x={CHART.left - 9} y={CHART.top + 6} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      <text x={CHART.left - 9} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      {marks.map((mark) => {
        const x = CHART.left + (mark / span) * (CHART.right - CHART.left);
        return (
          <g key={mark}>
            <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 4} stroke="currentColor" />
            <text x={x} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
              {formatNumber(mark, 0, locale)}
            </text>
          </g>
        );
      })}
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {foot}
      </text>
      <line
        x1={CHART.left}
        y1={line}
        x2={CHART.right}
        y2={line}
        stroke={hue(LIMIT_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <text x={CHART.right} y={line - 4} fontSize={9} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.eggcatch.chart.limit", { n: formatNumber(limit, 1, locale) })}
      </text>
    </g>
  );
}

const SAMPLES = 200;
/** Where the chart's legend stands, and the space between its lines. */
const LEGEND = { x: 196, y: 32, line: 14 } as const;

/** The highest force over the way at the reader's throw, for the sheet and for the hands, and where the catcher is now:
 *  a dot, or an arrowhead at the top where the force is beyond the chart. */
export function ForceChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = 2 * setup.break_n;
  const x = (way: number) => CHART.left + (way / GIVE_M[1]) * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (force / most) * (CHART.base - CHART.top);
  const curve = (catcher: Catcher) =>
    Array.from({ length: SAMPLES + 1 }, (_, k) => (k * GIVE_M[1]) / SAMPLES)
      .map((way) => [way, forceFor(setup, way, catcher)] as const)
      .filter(([, force]) => force <= most)
      .map(([way, force]) => `${x(way).toFixed(1)},${y(force).toFixed(1)}`)
      .join(" ");
  const force = figures(setup).force_n;
  const here = x(setup.catcher === "wall" ? 0 : setup.give_m);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eggcatch.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["sheet", "hands"] as const).map((catcher) => (
        <polyline
          key={catcher}
          points={curve(catcher)}
          fill="none"
          stroke={hue(catcher === "sheet" ? SHEET_HUE : HANDS_HUE)}
          strokeWidth={2}
        />
      ))}
      <Axes
        title={t("experiments.eggcatch.chart.axis")}
        foot={t("experiments.eggcatch.chart.foot")}
        span={100}
        marks={[0, 20, 40, 60, 80, 100]}
        most={most}
        limit={setup.break_n}
      />
      {(["sheet", "hands"] as const).map((catcher, k) => {
        const colour = hue(catcher === "sheet" ? SHEET_HUE : HANDS_HUE);
        const line = LEGEND.y + LEGEND.line * k;
        return (
          <g key={catcher}>
            <line x1={LEGEND.x - 20} y1={line} x2={LEGEND.x - 5} y2={line} stroke={colour} strokeWidth={2.5} />
            <text x={LEGEND.x} y={line + 3} fontSize={10} className="fill-current" {...HALO}>
              {t(`experiments.eggcatch.play.${catcher}`)}
            </text>
          </g>
        );
      })}
      {force > most ? (
        <path
          d={`M${here - 6},${CHART.top + 9} L${here},${CHART.top - 3} L${here + 6},${CHART.top + 9} Z`}
          fill={hue(YOLK_HUE)}
        />
      ) : (
        <circle cx={here} cy={y(force)} r={5} fill={hue(YOLK_HUE)} />
      )}
    </svg>
  );
}

/** The trick's chart: its time in milliseconds, its top in newtons, the short way it shows, and its legend. */
const TRICK = { span: 90, marks: [0, 30, 60, 90], most: 60, give_m: 0.14, x: 150, y: 74 } as const;

/** Three stops of the same throw: a sheet that gives a little, one that gives more, and the hands. The areas under the
 *  three curves are the egg's momentum, and equal. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (seconds: number) => CHART.left + ((1000 * seconds) / TRICK.span) * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (force / TRICK.most) * (CHART.base - CHART.top);
  const stops = [
    { key: "short", setup: { ...start, catcher: "sheet" as const, give_m: TRICK.give_m }, colour: hue(YOLK_HUE) },
    { key: "sheet", setup: { ...start, catcher: "sheet" as const }, colour: hue(SHEET_HUE) },
    { key: "hands", setup: { ...start, catcher: "hands" as const }, colour: hue(HANDS_HUE) },
  ].map((stop) => ({ ...stop, shown: figures(stop.setup) }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eggcatch.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        title={t("experiments.eggcatch.trick.axis")}
        foot={t("experiments.eggcatch.trick.foot")}
        span={TRICK.span}
        marks={TRICK.marks}
        most={TRICK.most}
        limit={start.break_n}
      />
      {stops.map(({ key, setup, colour, shown }, k) => {
        const points = Array.from({ length: SAMPLES + 1 }, (_, i) => (i * shown.stop_s) / SAMPLES)
          .map((s) => `${x(s).toFixed(1)},${y(at(setup, s)[0]).toFixed(1)}`)
          .join(" ");
        const line = TRICK.y + LEGEND.line * k;
        return (
          <g key={key}>
            <polygon
              points={`${points} ${x(shown.stop_s).toFixed(1)},${CHART.base}`}
              fill={colour}
              fillOpacity={0.18}
              stroke={colour}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <line x1={TRICK.x - 20} y1={line} x2={TRICK.x - 5} y2={line} stroke={colour} strokeWidth={2.5} />
            <text x={TRICK.x} y={line + 3} fontSize={10} className="fill-current">
              {t(`experiments.eggcatch.trick.${key}`, {
                cm: formatNumber(100 * setup.give_m, 0, locale),
                n: formatNumber(shown.force_n, 1, locale),
              })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
