/**
 * The drawings of the size-weight page: `BoxesView`, `BalanceChart`, `PullChart`. The page (`sizeweight-page.tsx`) holds the
 * state and the play, `sizeweight-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/sizeweight.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { densityPull, feltG, LARGE_G, type Boxes, type WeightFigures } from "./simulate/sizeweight";
import { STAGE, VIEW_FRAME } from "./stage";

const FELT_HUE = 2;

/** The page calls two weights alike from this difference down, g: a gram's step in the box is felt by up to twice that. */
export const LIKE_G = 1.5;

/** The scene in its own units: the hands at the left, the scale at the right; the boxes' edges to one scale. */
const SCENE = { width: 560, height: 300, perCm: 8, depth: 10, title: 20, name: 272, result: 291 };
const HANDS = { small: 80, large: 200, middle: 140, y: 195 };
const PANS = { small: 358, large: 482, middle: 420, y: 205, foot: 250 };
/** How far hand and pan move for a gram, and the most they do. */
const SHIFT = { perG: 0.2, most: 40 };

/** How far the large box stands lower, and the small one higher, for this difference. */
const shiftOf = (differenceG: number) => Math.min(SHIFT.most, Math.max(-SHIFT.most, differenceG * SHIFT.perG));

/** A cube of this volume standing at (x, y), its front to scale, with what stands on it. */
function Cube({ x, y, cm3, words }: { x: number; y: number; cm3: number; words?: string }) {
  const edge = Math.cbrt(cm3) * SCENE.perCm;
  const [left, right, top] = [x - edge / 2, x + edge / 2, y - edge];
  const d = SCENE.depth;
  return (
    <g stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round">
      <rect x={left} y={top} width={edge} height={edge} fill="currentColor" fillOpacity={0.16} />
      <path d={`M${left},${top} l${d},${-d} h${edge} l${-d},${d} z`} fill="currentColor" fillOpacity={0.3} />
      <path d={`M${right},${top} l${d},${-d} v${edge} l${-d},${d} z`} fill="currentColor" fillOpacity={0.42} />
      {words && (
        <text x={x} y={y - edge / 2 + 5} fontSize={14} textAnchor="middle" stroke="none" className="fill-current">
          {words}
        </text>
      )}
    </g>
  );
}

/** An open hand under a box, its arm to the outside (`side` −1 left, 1 right). */
function Hand({ x, y, side }: { x: number; y: number; side: -1 | 1 }) {
  const hue = useChartHue();
  return (
    <g stroke={hue(FELT_HUE)} strokeLinecap="round" fill="none">
      <line x1={x - 34} y1={y + 6} x2={x + 34} y2={y + 6} strokeWidth={11} />
      <line x1={x + side * 34} y1={y + 6} x2={x + side * 62} y2={y + 13} strokeWidth={11} />
    </g>
  );
}

/** A scale with two pans, the heavier one lower. */
function Scale({ shift }: { shift: number }) {
  const pan = (x: number, y: number) => (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + 10} strokeWidth={3} />
      <line x1={x - 42} y1={y} x2={x + 42} y2={y} strokeWidth={4} />
    </g>
  );
  return (
    <g stroke="currentColor" strokeLinecap="round">
      <line x1={PANS.middle} y1={PANS.y + 10} x2={PANS.middle} y2={PANS.foot} strokeWidth={5} />
      <line x1={PANS.middle - 24} y1={PANS.foot} x2={PANS.middle + 24} y2={PANS.foot} strokeWidth={5} />
      <line x1={PANS.small} y1={PANS.y + 10 - shift} x2={PANS.large} y2={PANS.y + 10 + shift} strokeWidth={4} />
      {pan(PANS.small, PANS.y - shift)}
      {pan(PANS.large, PANS.y + shift)}
    </g>
  );
}

/** Which box a difference (large less small) names as the heavier one. */
export function heavierKey(differenceG: number, likeG: number): "alike" | "small" | "large" {
  if (Math.abs(differenceG) < likeG) return "alike";
  return differenceG < 0 ? "small" : "large";
}

/** The same two boxes twice: in the hands, as heavy as the model says they feel, and on a scale, as heavy as they are. */
export function BoxesView({ boxes, now }: { boxes: Boxes; now: WeightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.sizeweight.scene.${key}`, o);
  const grams = (value: number) => formatNumber(value, 0, locale);
  const felt = shiftOf(now.felt_g);
  const weighed = shiftOf(now.true_g);
  const halves = [
    { key: "hands", at: HANDS, difference: now.felt_g, like: LIKE_G },
    { key: "scale", at: PANS, difference: now.true_g, like: 0.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sizeweight.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.width / 2}
        y1={12}
        x2={SCENE.width / 2}
        y2={SCENE.height - 12}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <Hand x={HANDS.small} y={HANDS.y - felt} side={-1} />
      <Hand x={HANDS.large} y={HANDS.y + felt} side={1} />
      <Cube x={HANDS.small} y={HANDS.y - felt} cm3={boxes.small_cm3} />
      <Cube x={HANDS.large} y={HANDS.y + felt} cm3={boxes.large_cm3} />
      <Scale shift={weighed} />
      <Cube
        x={PANS.small}
        y={PANS.y - weighed - 2}
        cm3={boxes.small_cm3}
        words={s("grams", { g: grams(boxes.small_g) })}
      />
      <Cube
        x={PANS.large}
        y={PANS.y + weighed - 2}
        cm3={boxes.large_cm3}
        words={s("grams", { g: grams(boxes.large_g) })}
      />
      {halves.map(({ key, at, difference, like }) => (
        <g key={key} fontSize={14} textAnchor="middle" className="fill-current">
          <text x={at.middle} y={SCENE.title} fontWeight={600}>
            {s(key)}
          </text>
          <text x={at.small} y={SCENE.name} fontSize={13}>
            {s("small")}
          </text>
          <text x={at.large} y={SCENE.name} fontSize={13}>
            {s("large")}
          </text>
          <text x={at.middle} y={SCENE.result} fontWeight={600}>
            {s(`more_${heavierKey(difference, like)}`, { g: grams(Math.abs(difference)) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 200, left: 40, right: 306, top: 24, base: 160 };
const AXIS_TITLE_Y = CHART.height - 7;

/** The steps of the large box's weight in the chart, g. */
const WEIGHTS = Array.from({ length: (LARGE_G[1] - LARGE_G[0]) / 10 + 1 }, (_, k) => LARGE_G[0] + 10 * k);

/** What stands for what in the balance chart. */
function BalanceLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = 206;
  return (
    <g fontSize={9} className="fill-current">
      <line x1={x} y1={134} x2={x + 16} y2={134} stroke={hue(FELT_HUE)} strokeWidth={2} />
      <text x={x + 21} y={137}>
        {t("experiments.sizeweight.chart.felt")}
      </text>
      <line x1={x} y1={148} x2={x + 16} y2={148} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x + 21} y={151}>
        {t("experiments.sizeweight.chart.scale")}
      </text>
    </g>
  );
}

/** How much heavier the large box feels and is, over its weight; where the felt line crosses naught both feel alike. */
export function BalanceChart({ boxes, now }: { boxes: Boxes; now: WeightFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const felt = WEIGHTS.map((grams) => feltG(boxes, grams));
  // Both ends the same, in full hundreds, so that naught stays in the middle.
  const most = 100 * Math.ceil(Math.max(...felt.map(Math.abs)) / 100);
  const x = (grams: number) =>
    CHART.left + ((grams - LARGE_G[0]) / (LARGE_G[1] - LARGE_G[0])) * (CHART.right - CHART.left);
  const y = (difference: number) => (CHART.top + CHART.base) / 2 - (difference / most) * ((CHART.base - CHART.top) / 2);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sizeweight.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      {[-most, 0, most].map((value) => (
        <text key={value} x={CHART.left - 5} y={y(value) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {value > 0 ? `+${value}` : String(value).replace("-", "−")}
        </text>
      ))}
      {[200, 300, 400, 500].map((grams) => (
        <g key={grams}>
          <line x1={x(grams)} y1={CHART.base} x2={x(grams)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(grams)} y={CHART.base + 15} fontSize={9} textAnchor="middle" className="fill-current">
            {grams}
          </text>
        </g>
      ))}
      <line
        x1={x(LARGE_G[0])}
        y1={y(LARGE_G[0] - boxes.small_g)}
        x2={x(LARGE_G[1])}
        y2={y(LARGE_G[1] - boxes.small_g)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline
        points={WEIGHTS.map((grams, k) => `${x(grams).toFixed(1)},${y(felt[k]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(FELT_HUE)}
        strokeWidth={2}
      />
      <circle
        cx={x(now.balance_g)}
        cy={y(0)}
        r={3.6}
        fill="var(--bg-surface-2)"
        stroke={hue(FELT_HUE)}
        strokeWidth={1.6}
      />
      <circle cx={x(boxes.large_g)} cy={y(now.felt_g)} r={4.5} fill={hue(FELT_HUE)} />
      <BalanceLegend />
      <text x={4} y={13} fontSize={9} className="fill-current">
        {t("experiments.sizeweight.chart.difference")}
      </text>
      <text x={CHART.right} y={AXIS_TITLE_Y} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sizeweight.chart.weight")}
      </text>
    </svg>
  );
}

/** The trick's chart: the difference in weight either way, g, and the most on its height, g for each 0.1 g/cm³. */
const PULL = { span: 300, step: 5, most: 40 };

/** How many grams 0.1 g/cm³ more feels like, over the difference in weight: a hill where both weigh the same. */
export function PullChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (difference: number) =>
    CHART.left + ((difference + PULL.span) / (2 * PULL.span)) * (CHART.right - CHART.left);
  const y = (grams: number) => CHART.base - (grams / PULL.most) * (CHART.base - CHART.top);
  const curve = useMemo(
    () =>
      Array.from({ length: (2 * PULL.span) / PULL.step + 1 }, (_, k) => {
        const difference = -PULL.span + k * PULL.step;
        return [difference, densityPull(difference) / 10] as const;
      }),
    [],
  );
  const [top, far] = [densityPull(0) / 10, densityPull(PULL.span) / 10];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sizeweight.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[top, far].map((grams) => (
        <g key={grams}>
          <line
            x1={CHART.left}
            y1={y(grams)}
            x2={CHART.right}
            y2={y(grams)}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="3 4"
          />
          <text x={CHART.left - 5} y={y(grams) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(grams, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 5} y={CHART.base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[-200, 0, 200].map((difference) => (
        <g key={difference}>
          <line x1={x(difference)} y1={CHART.base} x2={x(difference)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(difference)} y={CHART.base + 15} fontSize={9} textAnchor="middle" className="fill-current">
            {difference > 0 ? `+${difference}` : String(difference).replace("-", "−")}
          </text>
        </g>
      ))}
      <polyline
        points={curve.map(([difference, grams]) => `${x(difference).toFixed(1)},${y(grams).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(FELT_HUE)}
        strokeWidth={2}
      />
      <text x={4} y={13} fontSize={9} className="fill-current">
        {t("experiments.sizeweight.chart.pull")}
      </text>
      <text x={CHART.right} y={AXIS_TITLE_Y} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sizeweight.chart.apart")}
      </text>
    </svg>
  );
}
