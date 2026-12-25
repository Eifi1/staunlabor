/**
 * The drawings of the page of the match and its strip: `StrokeView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `matchstick-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `matchstick-sections.tsx` the text below it. Every number drawn is the port's (`simulate/matchstick.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANYWHERE_C,
  HEAD_C,
  PAIRS,
  SPEEDS_M_S,
  figures,
  type Pair,
  type Stroke,
  type StrokeFigures,
} from "./simulate/matchstick";
import { STAGE, VIEW_FRAME } from "./stage";

const CURVE_HUE = 0;
const PAIR_HUES: Record<Pair, number> = { strip: 1, sandpaper: 4, anywhere: 2 };
const FLAME = "#f08a24";
const FLAME_CORE = "#ffd35c";
const GLOW = "#ff5a1f";
const WOOD = "#c99a5b";

/** Thermometer and chart end here, °C; beyond it they stop and the number runs on (the captions say so). */
const TOP_C = 300;
/** From here along the stroke the head burns, if it does. */
const LIT_FROM = 0.3;

/** The scene: the surface with the head's way over it, the look at the head from below, the thermometer. */
const SCENE = { width: 560, height: 246, ground: 196, from: 44, to: 316, head: 13 };
const BELOW = { x: 60, y: 54, r: 40, headUm: 1250, larger: 2 };
const METER = { x: 452, width: 22, top: 24, foot: 204 };

/** The spots spread evenly over the head, as a sunflower's seeds, each at its size. */
function SpotsBelow({ stroke, shown }: { stroke: Stroke; shown: StrokeFigures }) {
  const { x, y, r, headUm, larger } = BELOW;
  const size = (larger * shown.radius_um * r) / headUm;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={0.1} stroke="currentColor" />
      {Array.from({ length: stroke.spots }, (_, i) => {
        const out = stroke.spots === 1 ? 0 : 0.8 * r * Math.sqrt((i + 0.5) / stroke.spots);
        const angle = 2.4 * i;
        return <circle key={i} cx={x + out * Math.cos(angle)} cy={y + out * Math.sin(angle)} r={size} fill={GLOW} />;
      })}
    </g>
  );
}

/** The thermometer: how hot the hottest place is (left) and what is needed (right). */
function Meter({ shown }: { shown: StrokeFigures }) {
  const locale = useLocale();
  const { x, width, top, foot } = METER;
  const y = (celsius: number) => foot - (Math.min(TOP_C, celsius) / TOP_C) * (foot - top);
  const degrees = (celsius: number) => `${formatNumber(celsius, 0, locale)} °C`;
  return (
    <g>
      <rect x={x} y={top} width={width} height={foot - top} rx={4} fill="none" stroke="currentColor" />
      <rect
        x={x + 3}
        y={y(shown.hottest_c)}
        width={width - 6}
        height={foot - 2 - y(shown.hottest_c)}
        fill={GLOW}
        fillOpacity={0.8}
      />
      <line
        x1={x - 5}
        y1={y(shown.needed_c)}
        x2={x + width + 5}
        y2={y(shown.needed_c)}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <g fontSize={15} className="fill-current">
        <text x={x - 8} y={y(shown.hottest_c) + 5} textAnchor="end">
          {degrees(shown.hottest_c)}
        </text>
        <text x={x + width + 9} y={y(shown.needed_c) + 5}>
          {degrees(shown.needed_c)}
        </text>
      </g>
    </g>
  );
}

/** The match being drawn over the surface, `along` from naught to one. */
export function StrokeView({ stroke, shown, along }: { stroke: Stroke; shown: StrokeFigures; along: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { ground, from, to, head } = SCENE;
  const x = from + along * (to - from);
  const y = ground - head;
  const surface = stroke.pair === "strip" ? "strip" : "sandpaper";
  const strip = stroke.pair === "strip";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.matchstick.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={24}
        y={ground}
        width={348}
        height={16}
        fill={strip ? hue(PAIR_HUES.strip) : "currentColor"}
        fillOpacity={strip ? 0.6 : 0.3}
      />
      <line x1={from} y1={ground} x2={x} y2={ground} stroke="currentColor" strokeWidth={3} />
      <line x1={x + 8} y1={y - 10} x2={x + 62} y2={y - 88} stroke={WOOD} strokeWidth={8} strokeLinecap="round" />
      <circle cx={x} cy={y} r={head} fill={hue(PAIR_HUES[stroke.pair === "anywhere" ? "anywhere" : "sandpaper"])} />
      {shown.lights && along >= LIT_FROM && (
        <g>
          <path d={`M${x},${y - 86} q32,44 20,76 q-20,20 -40,0 q-12,-28 20,-76 Z`} fill={FLAME} fillOpacity={0.85} />
          <path d={`M${x},${y - 46} q14,22 9,38 q-9,9 -18,0 q-6,-16 9,-38 Z`} fill={FLAME_CORE} />
        </g>
      )}
      <circle cx={x} cy={ground} r={4} fill={GLOW} opacity={along > 0 ? 1 : 0} />
      <SpotsBelow stroke={stroke} shown={shown} />
      <Meter shown={shown} />
      <text x={198} y={ground + 36} textAnchor="middle" fontSize={15} className="fill-current">
        {t(`experiments.matchstick.play.surface_${surface}`)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; the speed on a logarithmic axis. */
const CHART = { width: 320, height: 208, left: 38, right: 302, base: 180, top: 44 };
const CURVE_POINTS = 80;

/** The hottest place over the speed of the stroke, and the three temperatures to reach. */
export function SpeedChart({ stroke, shown }: { stroke: Stroke; shown: StrokeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [slow, fast] = SPEEDS_M_S;
  const x = (speed: number) =>
    CHART.left + (Math.log(speed / slow) / Math.log(fast / slow)) * (CHART.right - CHART.left);
  const y = (celsius: number) => CHART.base - (Math.min(TOP_C, celsius) / TOP_C) * (CHART.base - CHART.top);
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const speed = Math.min(fast, slow * (fast / slow) ** (i / CURVE_POINTS));
    return { speed, celsius: figures({ ...stroke, speed_m_s: speed }).hottest_c };
  })
    .filter(({ celsius }) => celsius <= TOP_C)
    .map(({ speed, celsius }) => `${x(speed).toFixed(1)},${y(celsius).toFixed(1)}`)
    .join(" ");
  const limits: { key: Pair; celsius: number; dash: string }[] = [
    { key: "strip", celsius: stroke.strip_c, dash: "6 3" },
    { key: "sandpaper", celsius: HEAD_C, dash: "2 2.5" },
    { key: "anywhere", celsius: ANYWHERE_C, dash: "8 2 2 2" },
  ];
  const right = CHART.left + 130;
  const legend = [
    { key: "curve", at: CHART.left, row: 12, colour: hue(CURVE_HUE), dash: undefined, width: 3 },
    { key: "sandpaper", at: right, row: 12, colour: hue(PAIR_HUES.sandpaper), dash: limits[1].dash, width: 2 },
    { key: "strip", at: CHART.left, row: 27, colour: hue(PAIR_HUES.strip), dash: limits[0].dash, width: 2 },
    { key: "anywhere", at: right, row: 27, colour: hue(PAIR_HUES.anywhere), dash: limits[2].dash, width: 2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.matchstick.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {limits.map(({ key, celsius, dash }) => (
        <line
          key={key}
          x1={CHART.left}
          y1={y(celsius)}
          x2={CHART.right}
          y2={y(celsius)}
          stroke={hue(PAIR_HUES[key])}
          strokeWidth={key === stroke.pair ? 2.6 : 1.4}
          strokeDasharray={dash}
        />
      ))}
      <polyline points={curve} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={x(stroke.speed_m_s)} cy={y(shown.hottest_c)} r={4.5} fill={hue(CURVE_HUE)} />
      {legend.map((entry) => (
        <g key={entry.key}>
          <line
            x1={entry.at}
            y1={entry.row}
            x2={entry.at + 16}
            y2={entry.row}
            stroke={entry.colour}
            strokeWidth={entry.width}
            strokeDasharray={entry.dash}
          />
          <text x={entry.at + 20} y={entry.row + 3} fontSize={9} className="fill-current">
            {t(`experiments.matchstick.chart.${entry.key}`)}
          </text>
        </g>
      ))}
      {[0, 100, 200, 300].map((celsius) => (
        <text
          key={celsius}
          x={CHART.left - 5}
          y={y(celsius) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {`${celsius}${celsius === TOP_C ? " °C" : ""}`}
        </text>
      ))}
      {[0.05, 0.1, 0.5, 1, 5].map((speed) => (
        <text key={speed} x={x(speed)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(speed, speed < 0.1 ? 2 : speed < 1 ? 1 : 0, locale)}${speed === fast ? " m/s" : ""}`}
        </text>
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units. */
const TRICK = { width: 330, height: 146, left: 12, perSpeed: 135, tall: 14 };

/** How fast each of the three has to be struck, with the page's first force and spots. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const start = { force_n: 1, speed_m_s: 1, spots: 10, strip_c: 100 };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.matchstick.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PAIRS.map((pair, i) => {
        const { needed_c, needed_m_s } = figures({ ...start, pair });
        const top = 10 + 45 * i;
        const long = needed_m_s * TRICK.perSpeed;
        return (
          <g key={pair} fontSize={10} className="fill-current">
            <text x={TRICK.left} y={top + 9}>
              {`${t(`experiments.matchstick.play.pair_${pair}`)}: ${formatNumber(needed_c, 0, locale)} °C`}
            </text>
            <rect x={TRICK.left} y={top + 15} width={long} height={TRICK.tall} fill={hue(PAIR_HUES[pair])} />
            <text x={TRICK.left + long + 6} y={top + 26}>
              {`${formatNumber(needed_m_s, 2, locale)} m/s`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
