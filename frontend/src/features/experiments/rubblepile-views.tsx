/**
 * The drawings of the page of the asteroid that flies apart: `SceneView`, `PullView`, `SpinChart`.
 *
 * Apart from `rubblepile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `rubblepile-sections.tsx` the text below it. Every number drawn is the port's (`simulate/rubblepile.ts`); the
 * heap's pebbles and the size of its loose stones are drawn freely, as the caption says.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ASTEROIDS, fastestH, LUNAR_PA, stone, type Asteroid, type SpinFigures } from "./simulate/rubblepile";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's red for what pulls off, blue for what holds, purple for the stone that is followed. */
const NEEDED_HUE = 4;
const GRAVITY_HUE = 2;
const STONE_HUE = 1;

/** The scene: the middle, a radius of the asteroid as drawn, a loose stone's, the heap's own. */
const SCENE = { width: 640, height: 336, cx: 320, cy: 168, radius: 56, stone: 6, heap: 50 };
const STONES = 8;
/** The pebbles in the heap, and the points of a drawn orbit and how many barrier turns of it are shown at most. */
const PEBBLES = 64;
const PATH = { points: 140, turns: 6 };

/** The pebbles' places and sizes in the heap, by the golden angle; one size after another, so that none is random. */
const HEAP = Array.from({ length: PEBBLES }, (_, k) => {
  const r = SCENE.heap * Math.sqrt((k + 0.5) / PEBBLES);
  const a = k * 2.399963229728653;
  return { x: r * Math.cos(a), y: r * Math.sin(a), size: 5 + ((k * 7) % 5) * 0.9 };
});

/** Words over whatever flies by behind them. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

/** The orbit of the followed stone from its start: once round, or as far as the drawing needs. */
function pathOf(asteroid: Asteroid, shown: SpinFigures): string {
  const most = PATH.turns * shown.barrier_h;
  const end = Math.min(shown.back_h ?? most, most);
  return Array.from({ length: PATH.points + 1 }, (_, i) => {
    // Closer together at the start, where the stone is fastest and nearest.
    const at = stone(asteroid, end * (shown.back_h ? i / PATH.points : (i / PATH.points) ** 2));
    return `${(SCENE.radius * at.x).toFixed(1)},${(-SCENE.radius * at.y).toFixed(1)}`;
  }).join(" ");
}

/** The asteroid from above its pole `hours` after its loose stones were let go, which began turned by `base` radians. */
export function SceneView({
  asteroid,
  shown,
  hours,
  base,
}: {
  asteroid: Asteroid;
  shown: SpinFigures;
  hours: number;
  base: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lifts = shown.needed > shown.gravity;
  const path = useMemo(() => (lifts ? pathOf(asteroid, shown) : ""), [lifts, asteroid, shown]);
  const at = stone(asteroid, hours);
  const degrees = (radians: number) => (-180 * radians) / Math.PI;
  const turned = base + (2 * Math.PI * hours) / asteroid.period_h;
  const word = (key: string, value: number, digits: number) =>
    t(`experiments.rubblepile.scene.${key}`, { hours: formatNumber(value, digits, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rubblepile.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${SCENE.cx} ${SCENE.cy})`}>
        <g transform={`rotate(${degrees(base).toFixed(2)})`}>
          {lifts ? (
            <polyline
              points={path}
              fill="none"
              stroke={hue(STONE_HUE)}
              strokeOpacity={0.6}
              strokeWidth={2}
              strokeDasharray="4 5"
            />
          ) : null}
        </g>
        <g transform={`rotate(${degrees(turned).toFixed(2)})`}>
          {HEAP.map(({ x, y, size }) => (
            <circle
              key={`${x}`}
              cx={x}
              cy={y}
              r={size}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
              strokeWidth={1.5}
            />
          ))}
        </g>
        {Array.from({ length: STONES }, (_, k) => (
          <g key={k} transform={`rotate(${(degrees(base) - (360 * k) / STONES).toFixed(2)})`}>
            <circle
              cx={SCENE.radius * at.x}
              cy={-SCENE.radius * at.y}
              r={SCENE.stone}
              fill={k === 0 ? hue(STONE_HUE) : "currentColor"}
            />
          </g>
        ))}
      </g>
      <text x={14} y={28} fontSize={18} className="fill-current" style={HALO}>
        {word("turn", asteroid.period_h, 2)}
      </text>
      <text x={14} y={SCENE.height - 14} fontSize={18} className="fill-current" style={HALO}>
        {word("since", hours, 1)}
      </text>
    </svg>
  );
}

const PULL = { width: 340, height: 88, left: 12, right: 328, first: 18, row: 38, bar: 10 };

/** At the equator: what gravity gives, and what a stone needs to go round with the ground, as two bars. */
export function PullView({ shown }: { shown: SpinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(shown.gravity, shown.needed);
  const rows = [
    { key: "gravity", value: shown.gravity, colour: hue(GRAVITY_HUE) },
    { key: "needed", value: shown.needed, colour: hue(NEEDED_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PULL.width} ${PULL.height}`}
      role="img"
      aria-label={t("experiments.rubblepile.view_pull")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value, colour }, i) => (
        <g key={key}>
          <text x={PULL.left} y={PULL.first + PULL.row * i} fontSize={10} className="fill-current">
            {t(`experiments.rubblepile.pull.${key}`)}
          </text>
          <text
            x={PULL.right}
            y={PULL.first + PULL.row * i}
            fontSize={10}
            fontWeight={600}
            textAnchor="end"
            className="fill-current"
          >
            {`${formatNumber(1000 * value, 3, locale)} mm/s²`}
          </text>
          <rect
            x={PULL.left}
            y={PULL.first + PULL.row * i + 6}
            width={((PULL.right - PULL.left) * value) / most}
            height={PULL.bar}
            rx={2}
            fill={colour}
          />
        </g>
      ))}
    </svg>
  );
}

/** The chart: its frame, the diameters, m, and turns, h, at its edges, and the points its curve is drawn through. */
const CHART = { width: 340, height: 232, left: 46, right: 328, top: 26, base: 196, points: 60 };
const SIZES = [1, 1e6] as const;
const TURNS = [0.004, 24] as const;
/** Which side of its dot a name stands on. */
const NAME_LEFT: readonly string[] = ["Vesta", "Itokawa", "Bennu"];
/** The size, m, at which the dashed line has its name, left of it where no asteroid stands. */
const GLUED_AT_M = 30;
const LABEL_HALO = { ...HALO, strokeWidth: 2.5 };

const chartX = (metres: number) =>
  CHART.left + (Math.log(metres / SIZES[0]) / Math.log(SIZES[1] / SIZES[0])) * (CHART.right - CHART.left);
const chartY = (hours: number) =>
  CHART.top + (Math.log(hours / TURNS[0]) / Math.log(TURNS[1] / TURNS[0])) * (CHART.base - CHART.top);

function ChartAxes() {
  const { t } = useTranslation();
  const { left, right, base, top } = CHART;
  const word = (key: string) => t(`experiments.rubblepile.chart.${key}`);
  return (
    <g fontSize={9} className="fill-current">
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {[
        { says: "1 min", at: 1 / 60 },
        { says: "10 min", at: 1 / 6 },
        { says: "1 h", at: 1 },
        { says: "10 h", at: 10 },
      ].map(({ says, at }) => (
        <g key={says}>
          <line x1={left - 3} y1={chartY(at)} x2={left} y2={chartY(at)} stroke="currentColor" />
          <text x={left - 6} y={chartY(at) + 3} textAnchor="end">
            {says}
          </text>
        </g>
      ))}
      {[
        { says: "1 m", at: 1 },
        { says: "100 m", at: 100 },
        { says: "10 km", at: 1e4 },
        { says: "1000 km", at: 1e6 },
      ].map(({ says, at }, i) => (
        <g key={says}>
          <line x1={chartX(at)} y1={base} x2={chartX(at)} y2={base + 3} stroke="currentColor" />
          <text x={chartX(at)} y={base + 14} textAnchor={i === 3 ? "end" : "middle"}>
            {says}
          </text>
        </g>
      ))}
      <text x={6} y={14}>
        {word("up")}
      </text>
      <text x={right} y={CHART.height - 8} textAnchor="end">
        {word("along")}
      </text>
    </g>
  );
}

/** One turn over the size: real asteroids, the reader's own as a ring, the barrier, and what a little glue allows. */
export function SpinChart({ asteroid, shown }: { asteroid: Asteroid; shown: SpinFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top } = CHART;
  const limit = chartY(shown.barrier_h);
  const curve = Array.from({ length: CHART.points + 1 }, (_, i) => {
    const metres = SIZES[0] * (SIZES[1] / SIZES[0]) ** (i / CHART.points);
    return [chartX(metres), chartY(fastestH(asteroid.density, metres, LUNAR_PA))];
  }).filter(([, y]) => y >= top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rubblepile.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartAxes />
      <polyline
        points={curve.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(GRAVITY_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <line x1={left} y1={limit} x2={right} y2={limit} stroke={hue(NEEDED_HUE)} strokeWidth={2} />
      <text x={left + 4} y={limit - 4} fontSize={9} className="fill-current" style={LABEL_HALO}>
        {t("experiments.rubblepile.chart.loose")}
      </text>
      <text
        x={chartX(GLUED_AT_M) - 8}
        y={chartY(fastestH(asteroid.density, GLUED_AT_M, LUNAR_PA)) + 4}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
        style={LABEL_HALO}
      >
        {t("experiments.rubblepile.chart.glued")}
      </text>
      {Object.entries(ASTEROIDS).map(([name, [metres, hours]]) => {
        const before = NAME_LEFT.includes(name);
        // 1950 DA lies at both lines: its name stands on the side where they are not.
        const lift = name === "1950 DA" ? (limit > chartY(hours) + 2 ? -6 : 13) : 3;
        return (
          <g key={name}>
            <circle cx={chartX(metres)} cy={chartY(hours)} r={3} className="fill-current" />
            <text
              x={chartX(metres) + (before ? -7 : 7)}
              y={chartY(hours) + lift}
              fontSize={9}
              textAnchor={before ? "end" : "start"}
              className="fill-current"
              style={LABEL_HALO}
            >
              {name}
            </text>
          </g>
        );
      })}
      <circle
        cx={chartX(asteroid.diameter_m)}
        cy={chartY(asteroid.period_h)}
        r={6}
        fill="none"
        stroke={hue(STONE_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
