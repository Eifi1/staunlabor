/**
 * The drawings of the page of the stairs on chocolate: `ClimbView` and `PaceView`.
 *
 * Apart from `stairclimb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stairclimb-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/stairclimb.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GOALS, PACE_MIN, SQUARES, type ClimbFigures, type Goal, type Setup } from "./simulate/stairclimb";
import { STAGE, VIEW_FRAME } from "./stage";

const CHOCOLATE = "#8a5632";
const WORK_HUE = 0;
const HEAT_HUE = 1;
const REST_HUE = 2;

const VIEW = { width: 460, height: 330 } as const;
/** The bar in squares, and under it where its energy went. */
const BAR = { cx: 104, top: 36, cell: 25, columns: 4 } as const;
const ENERGY = { left: 12, width: 184, y: 218, height: 14 } as const;
/** The height's axis from the ground to the goal, what stands beside it, and the stairs' two sides. */
const WAY = { axis: 240, ground: 300, goal: 76, landmark: 320, left: 396, right: 432 } as const;
const RISE = WAY.ground - WAY.goal;
/** A flight of stairs is so high in the drawing, whatever the scale. */
const FLIGHT = 16;
/** The Eiffel Tower to its tip, m (330 since 2022: Wikipedia, "Eiffel Tower"). */
const EIFFEL_TIP_M = 330;

/** A number with a decimal while it is small. */
const shortNumber = (value: number, locale: string) => formatNumber(value, value > 0 && value < 10 ? 1 : 0, locale);

/** The chocolate, square by square, one bar after another, and what its energy became. */
function Chocolate({ shown, progress }: { shown: ClimbFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stairclimb.scene.${key}`, values);
  const eaten = shown.squares * progress;
  const bars = Math.ceil(shown.squares / SQUARES);
  const bar = Math.min(bars, Math.floor(eaten / SQUARES) + 1);
  const ofBar = eaten - SQUARES * (bar - 1);
  const { cx, top, cell, columns } = BAR;
  const parts = [
    { key: "work", kj: shown.work_kj * progress, colour: hue(WORK_HUE) },
    { key: "heat", kj: shown.heat_kj * progress, colour: hue(HEAT_HUE) },
    { key: "rest", kj: shown.rest_kj * progress, colour: hue(REST_HUE) },
  ];
  const wide = (kj: number) => (ENERGY.width * kj) / shown.food_kj;
  const before = (i: number) => parts.slice(0, i).reduce((sum, { kj }) => sum + wide(kj), 0);
  return (
    <g>
      <text x={cx} y={22} fontSize={14} textAnchor="middle" className="fill-current">
        {bars > 1 ? s("bar_of", { bar: String(bar), bars: String(bars) }) : s("bar")}
      </text>
      {Array.from({ length: SQUARES }, (_, k) => {
        const left = 1 - Math.min(1, Math.max(0, ofBar - k));
        const x = cx - (columns * cell) / 2 + (k % columns) * cell + 1;
        const y = top + Math.floor(k / columns) * cell + 1;
        return (
          <g key={k}>
            <rect
              x={x}
              y={y}
              width={cell - 2}
              height={cell - 2}
              rx={3}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeDasharray={left < 1 ? "3 3" : undefined}
            />
            <rect x={x} y={y} width={(cell - 2) * left} height={cell - 2} rx={3} fill={CHOCOLATE} />
          </g>
        );
      })}
      <text x={ENERGY.left} y={ENERGY.y - 9} fontSize={13} className="fill-current">
        {s("became")}
      </text>
      {parts.map(({ key, kj, colour }, i) => (
        <g key={key}>
          <rect x={ENERGY.left + before(i)} y={ENERGY.y} width={wide(kj)} height={ENERGY.height} fill={colour} />
          <rect x={ENERGY.left} y={ENERGY.y + 27 + 22 * i} width={12} height={12} fill={colour} />
          <text x={ENERGY.left + 18} y={ENERGY.y + 38 + 22 * i} fontSize={13} className="fill-current">
            {`${s(key)}: ${shortNumber(kj, locale)}\u00a0kJ`}
          </text>
        </g>
      ))}
      <rect
        x={ENERGY.left}
        y={ENERGY.y}
        width={ENERGY.width}
        height={ENERGY.height}
        fill="none"
        stroke="currentColor"
      />
    </g>
  );
}

/** What is climbed, to the axis' scale: a room with its door of 2 m, a house of nine storeys, the tower, the mountain. */
function Landmark({ goal }: { goal: Goal }) {
  const { landmark: x, ground, goal: top } = WAY;
  const plain = { fill: "currentColor", fillOpacity: 0.3 };
  if (goal === "everest") {
    return (
      <g>
        <path
          d={`M${x - 52},${ground} L${x - 22},${top + 90} L${x},${top} L${x + 25},${top + 104} L${x + 52},${ground} Z`}
          {...plain}
        />
        <path
          d={`M${x - 11},${top + 45} L${x},${top} L${x + 11},${top + 45} l-6,-8 l-5,9 l-5,-9 Z`}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      </g>
    );
  }
  if (goal === "eiffel") {
    const tall = (RISE * EIFFEL_TIP_M) / GOALS.eiffel;
    const peak = ground - tall;
    return (
      <g>
        <path
          d={
            `M${x - 0.19 * tall},${ground} Q${x - 0.03 * tall},${ground - 0.4 * tall} ${x},${peak} ` +
            `Q${x + 0.03 * tall},${ground - 0.4 * tall} ${x + 0.19 * tall},${ground} h${-0.1 * tall} ` +
            `Q${x},${ground - 0.22 * tall} ${x - 0.09 * tall},${ground} Z`
          }
          {...plain}
        />
        <line x1={x - 8} y1={top} x2={x + 8} y2={top} stroke="currentColor" strokeWidth={4} />
      </g>
    );
  }
  const door = (RISE * 2) / GOALS.storey;
  return (
    <g>
      <rect x={x - 28} y={top} width={56} height={RISE} {...plain} />
      {goal === "storey" ? (
        <rect
          x={x - 18}
          y={ground - door}
          width={36}
          height={door}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ) : (
        Array.from({ length: 27 }, (_, k) => (
          <rect
            key={k}
            x={x - 22 + 17 * (k % 3)}
            y={top + 6 + (RISE / 9) * Math.floor(k / 3)}
            width={10}
            height={12}
            fill="var(--bg-surface-2)"
          />
        ))
      )}
    </g>
  );
}

/** The climber on stairs that wind up to the goal. */
function Climber({ y, colour }: { y: number; colour: string }) {
  const { left, right, ground } = WAY;
  const side = (n: number) => (n % 2 === 0 ? left : right);
  const stairs = Array.from({ length: RISE / FLIGHT + 1 }, (_, n) => `${side(n)},${ground - n * FLIGHT}`).join(" ");
  const climbed = (ground - y) / FLIGHT;
  const flight = Math.floor(climbed);
  const x = side(flight) + (climbed - flight) * (side(flight + 1) - side(flight));
  return (
    <g>
      <polyline points={stairs} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
      <circle cx={x} cy={y - 23} r={5} fill={colour} />
      <path
        d={`M${x},${y - 18} v9 l-4,8 M${x},${y - 9} l4,8 M${x - 6},${y - 12} L${x},${y - 16} L${x + 6},${y - 12}`}
        fill="none"
        stroke={colour}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The chocolate used up on the left, on the right how far up its energy has brought the climber. */
export function ClimbView({ setup, shown, progress }: { setup: Setup; shown: ClimbFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = WAY.ground - RISE * progress;
  const half = (WAY.ground + WAY.goal) / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.stairclimb.view_climb")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chocolate shown={shown} progress={progress} />
      <Landmark goal={setup.goal} />
      <line x1={WAY.axis} y1={WAY.ground} x2={VIEW.width - 12} y2={WAY.ground} stroke="currentColor" />
      <line x1={WAY.axis} y1={WAY.ground} x2={WAY.axis} y2={WAY.goal} stroke="currentColor" />
      <line
        x1={WAY.axis}
        y1={WAY.goal}
        x2={WAY.right}
        y2={WAY.goal}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 4"
      />
      {[
        { at: half, metres: shown.height_m / 2 },
        { at: WAY.goal, metres: shown.height_m },
      ].map(({ at, metres }) => (
        <g key={at}>
          <line x1={WAY.axis - 4} y1={at} x2={WAY.axis} y2={at} stroke="currentColor" />
          <text x={WAY.axis + 5} y={at - 5} fontSize={13} className="fill-current">
            {`${formatNumber(metres, metres < 100 && !Number.isInteger(metres) ? 1 : 0, locale)}\u00a0m`}
          </text>
        </g>
      ))}
      <Climber y={y} colour={hue(WORK_HUE)} />
      <text x={WAY.landmark - 6} y={WAY.ground + 19} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.stairclimb.goals.${setup.goal}`)}
      </text>
      <text x={420} y={WAY.ground + 19} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${shortNumber(shown.height_m * progress, locale)}\u00a0m`}
      </text>
    </svg>
  );
}

const PACE = { width: 440, height: 312, left: 44, right: 424 } as const;
/** The two panels: the chocolate, g, above; the power of the climbing, W, below. */
const GRAMS = { top: 36, foot: 146, most: 60 } as const;
const WATTS = { top: 194, foot: 266, most: 400 } as const;
/** The curves are drawn every so many steps a minute. */
const PACE_STEP = 5;

type Panel = typeof GRAMS | typeof WATTS;
const paceX = (pace: number) =>
  PACE.left + ((PACE.right - PACE.left) * (pace - PACE_MIN[0])) / (PACE_MIN[1] - PACE_MIN[0]);
const panelY = (panel: Panel, value: number) => panel.foot - ((panel.foot - panel.top) * value) / panel.most;

/** A panel's title, its two axes and its lines of equal height. */
function PanelFrame({ panel, title }: { panel: Panel; title: string }) {
  const locale = useLocale();
  return (
    <g>
      <text x={8} y={panel.top - 17} fontSize={12.5} className="fill-current">
        {title}
      </text>
      {[0, panel.most / 2, panel.most].map((value) => (
        <g key={value}>
          <line
            x1={PACE.left}
            y1={panelY(panel, value)}
            x2={PACE.right}
            y2={panelY(panel, value)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text x={PACE.left - 6} y={panelY(panel, value) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(value, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The chocolate and the power over the pace: the page's pace and twice it marked on both. */
export function PaceView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.stairclimb.pace.${key}`);
  const at = (pace: number) => ({ pace, shown: figures({ ...start, pace_min: pace }) });
  const count = (PACE_MIN[1] - PACE_MIN[0]) / PACE_STEP;
  const curve = Array.from({ length: count + 1 }, (_, i) => at(PACE_MIN[0] + PACE_STEP * i));
  /** The muscles' part of the chocolate, g: the same at every pace. */
  const muscles = curve[0].shown.chocolate_g * (1 - curve[0].shown.rest_kj / curve[0].shown.food_kj);
  const line = (panel: Panel, value: (f: ClimbFigures) => number) =>
    curve.map(({ pace, shown }) => `${paceX(pace)},${panelY(panel, value(shown))}`).join(" ");
  const flat = panelY(GRAMS, muscles);
  const marks = [at(start.pace_min), at(2 * start.pace_min)];
  const keys = [
    { key: "muscles", x: 210, colour: hue(HEAT_HUE) },
    { key: "rest", x: 306, colour: hue(REST_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PACE.width} ${PACE.height}`}
      role="img"
      aria-label={t("experiments.stairclimb.view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PACE.left}
        y={flat}
        width={PACE.right - PACE.left}
        height={GRAMS.foot - flat}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.55}
      />
      <polygon
        points={`${PACE.left},${flat} ${line(GRAMS, (f) => f.chocolate_g)} ${PACE.right},${flat}`}
        fill={hue(REST_HUE)}
        fillOpacity={0.75}
      />
      <PanelFrame panel={GRAMS} title={p("grams")} />
      <PanelFrame panel={WATTS} title={p("watts")} />
      {keys.map(({ key, x, colour }) => (
        <g key={key}>
          <rect x={x} y={GRAMS.top - 27} width={11} height={11} fill={colour} />
          <text x={x + 16} y={GRAMS.top - 17} fontSize={12} className="fill-current">
            {p(key)}
          </text>
        </g>
      ))}
      <polyline points={line(WATTS, (f) => f.work_w)} fill="none" stroke={hue(WORK_HUE)} strokeWidth={3} />
      {marks.map(({ pace, shown }) => {
        const x = paceX(pace);
        const grams = panelY(GRAMS, shown.chocolate_g);
        const watts = panelY(WATTS, shown.work_w);
        return (
          <g key={pace}>
            <circle cx={x} cy={grams} r={4.5} className="fill-current" />
            <text x={x} y={grams - 9} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {`${formatNumber(shown.chocolate_g, 0, locale)}\u00a0g`}
            </text>
            <circle cx={x} cy={watts} r={4.5} className="fill-current" />
            <text x={x - 8} y={watts - 8} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
              {`${formatNumber(shown.work_w, 0, locale)}\u00a0W`}
            </text>
          </g>
        );
      })}
      {[60, 120, 180].map((pace) => (
        <text key={pace} x={paceX(pace)} y={WATTS.foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {pace}
        </text>
      ))}
      <text
        x={(PACE.left + PACE.right) / 2}
        y={WATTS.foot + 35}
        fontSize={12.5}
        textAnchor="middle"
        className="fill-current"
      >
        {p("axis")}
      </text>
    </svg>
  );
}
