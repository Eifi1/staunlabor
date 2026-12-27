/**
 * The drawings of a bag full of gas: `BagView` (the tablets, the bag and the driver), `FillChart` (the bag's litres over the
 * milliseconds) and `SizeChart` (when the bag is full, over the tablets' size).
 *
 * Apart from `gasgenerator-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `gasgenerator-sections.tsx` the text below it. Every number drawn is the port's (`simulate/gasgenerator.ts`); only the
 * driver's way is a sketch, made so that he meets the page's own bag at `DRIVER_MS`.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DRIVER_MS,
  END_MS,
  figures,
  FUELS,
  LIT_MS,
  moment,
  TABLET_MM,
  type FuelName,
  type Generator,
} from "./simulate/gasgenerator";
import { STAGE, VIEW_FRAME } from "./stage";

/** The tablets and their glow as they are drawn, the same by day and night. */
const TABLET = "#e9e4d8";
const GLOW = "#e8730c";
const INK = "#222022";

type Point = readonly [number, number];

/** The scene in its own units, and how many of them a metre of bag and wheel is. */
const SCENE = { width: 360, height: 292 } as const;
const METRE = 255;
const HUB = { x: 100, y: 148 } as const;
const WHEEL_R = 0.19 * METRE;
/** The bag's half depth for each unit of its radius. */
const FLAT = 0.55;
const CAN = { x: 34, y: 120, width: 62, height: 56 } as const;
const TABLETS = Array.from({ length: 12 }, (_, k): Point => [44 + 14 * (k % 4), 130 + 18 * Math.floor(k / 4)]);

/** The bag's radius in the scene: a flattened ball of so many litres, 4/3·π·a²·(FLAT·a). */
const radiusOf = (litres: number) => METRE * Math.cbrt(litres / 1000 / ((4 / 3) * Math.PI * FLAT));
const faceOf = (litres: number) => HUB.x + 2 * FLAT * radiusOf(litres);

/** The driver's front: 35 units from the page's bag at the impact, at it after 50 ms, and still before the wheel at the end. */
const DRIVER_WAY = 35;
const STOPS_MS = 75;
const DRIVER_FROM = faceOf(60) + DRIVER_WAY;
const freeFront = (ms: number) => DRIVER_FROM - DRIVER_WAY * (Math.min(ms, STOPS_MS) / DRIVER_MS) ** 2;
/** A bag larger than the page's keeps him off until 50 ms; from then on he sinks into it. */
const frontOf = (ms: number, face: number) =>
  Math.max(freeFront(Math.min(ms, DRIVER_MS)), face) - Math.max(0, freeFront(DRIVER_MS) - freeFront(ms));

function Driver({ front }: { front: number }) {
  return (
    <g fill="currentColor">
      <path d="M322,112V256" stroke="currentColor" strokeWidth={5} strokeLinecap="round" opacity={0.5} />
      <ellipse cx={front + 46} cy={190} rx={34} ry={62} />
      <rect x={front + 22} y={112} width={18} height={30} rx={6} />
      <circle cx={front + 24} cy={98} r={24} />
    </g>
  );
}

/** The can with its tablets, which burn smaller from every side. */
function Can({ burnt, tabletMm }: { burnt: number; tabletMm: number }) {
  const side = (4 + 0.8 * tabletMm) * Math.cbrt(1 - burnt);
  return (
    <g>
      <rect {...CAN} rx={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
      {burnt > 0 && burnt < 1 && <rect {...CAN} rx={5} fill={GLOW} fillOpacity={0.45} />}
      {side > 0 &&
        TABLETS.map(([x, y]) => (
          <rect
            key={`${x},${y}`}
            x={x - side / 2}
            y={y - side / 2}
            width={side}
            height={side}
            rx={side / 5}
            fill={TABLET}
            stroke={INK}
            strokeWidth={0.8}
          />
        ))}
    </g>
  );
}

/** The wheel, its can and its bag from the side, and the driver, so many milliseconds after the impact. */
export function BagView({ generator, ms }: { generator: Generator; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.gasgenerator.drawn.${key}`, o);
  const now = moment(generator, ms);
  const radius = radiusOf(now.blown_l);
  const phase = ms < LIT_MS ? d("waits") : d("burnt", { share: formatNumber(100 * now.burnt, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gasgenerator.view_bag")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {radius > 0 && (
        <ellipse
          cx={HUB.x + FLAT * radius}
          cy={HUB.y}
          rx={FLAT * radius}
          ry={radius}
          fill={hue(0)}
          fillOpacity={0.35}
          stroke={hue(0)}
          strokeWidth={2.5}
        />
      )}
      <Driver front={frontOf(ms, faceOf(now.blown_l))} />
      <path
        d={`M${HUB.x},${HUB.y - WHEEL_R}V${HUB.y + WHEEL_R}`}
        stroke="currentColor"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Can burnt={now.burnt} tabletMm={generator.tablet_mm} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={SCENE.width / 2} y={18} fontWeight={600}>
          {d("clock", { ms: formatNumber(ms, 0, locale) })}
        </text>
        <text x={SCENE.width / 2} y={35}>
          {phase}
        </text>
        <text x={CAN.x + CAN.width / 2 - 2} y={193}>
          {d("tablets")}
        </text>
        <text x={95} y={279}>
          {d("bag", { litres: formatNumber(now.blown_l, 0, locale) })}
        </text>
        <text x={265} y={279}>
          {d("pressure", { atm: formatNumber(now.atm, 2, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** A chart's frame in its own units; what it spans, with its ticks. */
const FRAME = { width: 340, height: 214, left: 36, right: 324, top: 26, base: 170 } as const;
const UP = [0, 50, 100, 150] as const;
const TIME = [0, 25, 50, 75, 100] as const;
const SIZES = [0, 2, 4, 6, 8, 10] as const;

const yOf = (v: number) => FRAME.base - (v / UP[UP.length - 1]) * (FRAME.base - FRAME.top);
const xOf = (across: readonly number[], v: number) =>
  FRAME.left + (v / across[across.length - 1]) * (FRAME.right - FRAME.left);
const line = (across: readonly number[], points: readonly Point[]) =>
  points.map(([x, y]) => `${xOf(across, x).toFixed(1)},${yOf(y).toFixed(1)}`).join(" ");

/** A chart with its axes and their names. */
function Chart({
  across,
  label,
  names,
  children,
}: {
  across: readonly number[];
  label: string;
  names: readonly [string, string];
  children: ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base, width, height } = FRAME;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        {UP.map((v) => (
          <text key={v} x={left - 5} y={yOf(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {across.map((v) => (
          <g key={v}>
            <path d={`M${xOf(across, v)},${base}v4`} stroke="currentColor" />
            <text x={xOf(across, v)} y={base + 16} textAnchor="middle">
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {names[1]}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {names[0]}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** A dashed line up a chart at a moment. */
function At({ ms, dash }: { ms: number; dash: string }) {
  return (
    <path
      d={`M${xOf(TIME, ms)},${FRAME.top}V${FRAME.base}`}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeDasharray={dash}
    />
  );
}

/** The bag's litres over the milliseconds, the lighting, the driver, the full bag, and the moment the clock shows. */
export function FillChart({ generator, ms }: { generator: Generator; ms: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gasgenerator.chart.${key}`);
  const points = Array.from({ length: END_MS + 1 }, (_, k): Point => [k, moment(generator, k).blown_l]);
  return (
    <>
      <Chart across={TIME} label={t("experiments.gasgenerator.view_fill")} names={[c("time"), c("litres")]}>
        <At ms={LIT_MS} dash="2 4" />
        <At ms={DRIVER_MS} dash="8 4" />
        <path
          d={`M${FRAME.left},${yOf(generator.bag_l)}H${FRAME.right}`}
          stroke={hue(1)}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
        <polyline points={line(TIME, points)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <circle cx={xOf(TIME, ms)} cy={yOf(moment(generator, ms).blown_l)} r={5} fill={hue(0)} />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)}>{c("blown")}</Key>
        <Key stroke={hue(1)} dash="5 4">
          {c("full")}
        </Key>
        <Key stroke="currentColor" dash="2 4">
          {c("lit")}
        </Key>
        <Key stroke="currentColor" dash="8 4">
          {c("driver")}
        </Key>
      </p>
    </>
  );
}

/** When the bag is full over the tablets' size, as far as the chart reaches: straight lines, so its ends would do. */
function fullAt(start: Generator, fuel: FuelName): Point[] {
  const { usual_g: grams } = FUELS[fuel];
  return Array.from({ length: 96 }, (_, k): Point => {
    const tablet_mm = TABLET_MM[0] + k / 10;
    return [tablet_mm, figures({ ...start, fuel, grams, tablet_mm }).full_at_ms ?? Infinity];
  }).filter(([, at]) => at <= UP[UP.length - 1]);
}

/** The smaller the tablets, the sooner the bag is full: both solids, each with the page's own grams of it. */
export function SizeChart({ start }: { start: Generator }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gasgenerator.chart.${key}`);
  return (
    <>
      <Chart across={SIZES} label={t("experiments.gasgenerator.view_size")} names={[c("size"), c("full_at")]}>
        <path
          d={`M${FRAME.left},${yOf(DRIVER_MS)}H${FRAME.right}`}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="8 4"
        />
        <polyline points={line(SIZES, fullAt(start, "azide"))} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <polyline
          points={line(SIZES, fullAt(start, "guanidine"))}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2.4}
          strokeDasharray="9 3"
        />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)}>{c("azide")}</Key>
        <Key stroke={hue(1)} dash="9 3">
          {c("guanidine")}
        </Key>
        <Key stroke="currentColor" dash="8 4">
          {c("driver")}
        </Key>
      </p>
    </>
  );
}
