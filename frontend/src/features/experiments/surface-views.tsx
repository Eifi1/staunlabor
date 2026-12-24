/**
 * The drawings of the flour's page: `BurnView`, `TimeChart`, and how a time is written (`timeText`).
 *
 * Apart from `surface-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `surface-sections.tsx` the text below it, and this file the drawings. Every
 * width and time drawn is the port's (`simulate/surface.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CELLULOSE,
  COAL,
  COAL_LEAST_MM,
  STRAW,
  burnS,
  coalS,
  massLeft,
  type Setup,
  type SurfaceFigures,
} from "./simulate/surface";
import { STAGE, VIEW_FRAME } from "./stage";

/** Fire, the same in both themes. */
const FIRE = "rgb(255 140 40)";

/** A number to two figures, as rough as the model behind it. */
export const rough = (value: number) => Number(value.toPrecision(2));

/** Seconds in the unit that suits them, the number with its digits: milliseconds to hours. */
export function timeParts(seconds: number): { value: number; digits: number; unit: string } {
  const [value, unit] =
    seconds < 1
      ? [seconds * 1000, "ms"]
      : seconds < 120
        ? [seconds, "s"]
        : seconds < 7200
          ? [seconds / 60, "min"]
          : [seconds / 3600, "h"];
  return { value, digits: value === 0 ? 0 : value < 1 ? 2 : value < 10 ? 1 : 0, unit };
}

export function timeText(seconds: number, locale: string): string {
  const { value, digits, unit } = timeParts(seconds);
  return `${formatNumber(value, digits, locale)} ${unit}`;
}

/** How many digits a grain's width needs: thousandths under a tenth of a millimetre. */
export const widthDigits = (mm: number) => (mm < 0.1 ? 3 : mm < 10 ? 2 : 1);

/** How far the drawn clock is: the seconds passed, and how many times slower (or, under one, faster) than real. */
export interface Clock {
  seconds: number;
  slower: number;
}

/** The scene in its own units: the ball on the left, the grains in a round cloud on the right. */
const SCENE = { width: 560, height: 288, ball: 130, cloud: 410, middle: 134, ballR: 40, cloudR: 98 } as const;
/** The least a grain is drawn, how many are drawn at most, and how much of the cloud they may fill. */
const LEAST_R = 1.7;
const MOST = 220;
const FILLED = 0.4;
/** The golden angle, which strews dots evenly over a disc. */
const GOLDEN = 2.399963229728653;

/** The grains drawn: their places in the cloud and their radius, the ball's scale as far as they can be seen. */
function cloudOf(shown: SurfaceFigures): { r: number; places: [number, number][] } {
  const r = Math.max(LEAST_R, SCENE.ballR / shown.more);
  const room = Math.floor((FILLED * SCENE.cloudR ** 2) / r ** 2);
  const count = Math.max(1, Math.min(Math.round(shown.grains), MOST, room));
  const reach = count === 1 ? 0 : SCENE.cloudR - r;
  const places = Array.from({ length: count }, (_, k): [number, number] => {
    const away = reach * Math.sqrt((k + 0.5) / count);
    return [SCENE.cloud + away * Math.cos(k * GOLDEN), SCENE.middle + away * Math.sin(k * GOLDEN)];
  });
  return { r, places };
}

/** One piece of flour, with fire round it while it burns. */
function Piece({ x, y, r, left, lit }: { x: number; y: number; r: number; left: number; lit: boolean }) {
  if (left <= 0) return null;
  const now = r * Math.cbrt(left);
  return (
    <g>
      {lit && <circle cx={x} cy={y} r={now + Math.min(9, 1 + 0.5 * r)} fill={FIRE} fillOpacity={0.55} />}
      <circle cx={x} cy={y} r={now} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={r > 5 ? 1.5 : 0.8} />
    </g>
  );
}

/** The same flour twice, lit at the same moment: as one ball, and as grains; under them the clock. */
export function BurnView({ setup, shown, clock }: { setup: Setup; shown: SurfaceFigures; clock: Clock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.surface.scene.${key}`, values);
  const lit = clock.seconds > 0;
  const ballLeft = massLeft(shown.lump_mm, clock.seconds);
  const grainsLeft = massLeft(setup.grain_mm, clock.seconds);
  const { r, places } = cloudOf(shown);
  const share = (left: number) =>
    left <= 0 ? s("gone") : s("left", { share: formatNumber(100 * left, left < 0.1 ? 1 : 0, locale) });
  const pace =
    clock.slower >= 1.05
      ? s("slower", { times: formatNumber(rough(clock.slower), clock.slower < 10 ? 1 : 0, locale) })
      : clock.slower <= 0.95
        ? s("faster", { times: formatNumber(rough(1 / clock.slower), clock.slower > 0.1 ? 1 : 0, locale) })
        : s("real");
  const captions = [
    { x: SCENE.ball, y: 20, text: s("ball", { cm: formatNumber(shown.lump_mm / 10, 1, locale) }) },
    {
      x: SCENE.cloud,
      y: 20,
      text: s("grains", { mm: formatNumber(setup.grain_mm, widthDigits(setup.grain_mm), locale) }),
    },
    { x: SCENE.ball, y: 252, text: share(ballLeft) },
    { x: SCENE.cloud, y: 252, text: share(grainsLeft) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.surface.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Piece x={SCENE.ball} y={SCENE.middle} r={SCENE.ballR} left={ballLeft} lit={lit} />
      <g data-testid="grains">
        {grainsLeft > 0 && places.map(([x, y], k) => <Piece key={k} x={x} y={y} r={r} left={grainsLeft} lit={lit} />)}
      </g>
      {captions.map(({ x, y, text }) => (
        <text key={`${x} ${y}`} x={x} y={y} fontSize={14} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text
        x={SCENE.width / 2}
        y={278}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        data-testid="clock"
      >
        {`${s("clock", { time: timeText(clock.seconds, locale) })} · ${pace}`}
      </text>
    </svg>
  );
}

/** The chart in its own units; both its scales go by powers of ten: millimetres and seconds. */
const CHART = { width: 320, height: 214, left: 44, right: 308, top: 26, base: 170 } as const;
const MM = [0.01, 1000] as const;
const S = [1e-4, 1e6] as const;
const along = (value: number, [low, high]: readonly [number, number]) => Math.log(value / low) / Math.log(high / low);
const chartX = (mm: number) => CHART.left + along(mm, MM) * (CHART.right - CHART.left);
const chartY = (s: number) => CHART.base - along(s, S) * (CHART.base - CHART.top);
/** The times written at the side. */
const TIMES = [
  [0.001, "1 ms"],
  [1, "1 s"],
  [60, "1 min"],
  [3600, "1 h"],
] as const;

/** How long a piece burns over its width: the law for flour and for charcoal, what was measured, and the two pieces
 *  now shown. */
export function TimeChart({ setup, shown }: { setup: Setup; shown: SurfaceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.surface.chart.${key}`);
  const line = (time: (mm: number) => number, from: number, to: number) => ({
    x1: chartX(from),
    y1: chartY(time(from)),
    x2: chartX(to),
    y2: chartY(time(to)),
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.surface.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("time")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line {...line(burnS, MM[0], MM[1])} stroke={hue(0)} strokeWidth={2.5} />
      <line {...line(coalS, COAL_LEAST_MM, 400)} stroke={hue(2)} strokeWidth={1.8} strokeDasharray="5 3" />
      {[...CELLULOSE, ...STRAW].map(([mm, s]) => (
        <circle
          key={`${mm} ${s}`}
          cx={chartX(mm)}
          cy={chartY(s)}
          r={3}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      ))}
      {COAL.map(([mm, s]) => (
        <rect
          key={mm}
          x={chartX(mm) - 3}
          y={chartY(s) - 3}
          width={6}
          height={6}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      ))}
      {[setup.grain_mm, shown.lump_mm].map((mm, k) => (
        <circle key={k} cx={chartX(mm)} cy={chartY(burnS(mm))} r={4.5} fill={FIRE} stroke="currentColor" />
      ))}
      <text x={chartX(1.4)} y={chartY(0.25)} fontSize={11} className="fill-current">
        {c("flour")}
      </text>
      <text x={chartX(6)} y={chartY(6000)} fontSize={11} textAnchor="end" className="fill-current">
        {c("coal")}
      </text>
      {TIMES.map(([s, text]) => (
        <text key={s} x={CHART.left - 5} y={chartY(s) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {text}
        </text>
      ))}
      {[0.01, 0.1, 1, 10, 100].map((mm) => (
        <text key={mm} x={chartX(mm)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(mm, mm < 0.1 ? 2 : mm < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 32} fontSize={11} textAnchor="end" className="fill-current">
        {c("width")}
      </text>
    </svg>
  );
}
