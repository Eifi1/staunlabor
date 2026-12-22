/**
 * The drawings of the chain falling on a scale: `SceneView` (the chain hung
 * over the scale's pan, the pile it makes, a ball let go with its top and the
 * scale's display, beside the reading over the clock) and `TrickView` (the
 * reading split into the pile's weight and the push that stops the arriving
 * links, over the share of the chain on the pan).
 *
 * Apart from `scale-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `scale-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/scale.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { type Chain, type ChainScaleFigures, type Moment, type Samples } from "./simulate/scale";
import { G } from "./simulate/constants";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the stand and the scale on the left, the chart's frame on the right. */
const SCENE = { width: 400, height: 300, top: 34, pan: 228, hook: 78, ball: 146, left: 214, right: 382, foot: 262 };
const READING_HUE = 0;
const PILE_HUE = 1;
const CHAIN_HUE = 2;
/** The display's glass and its digits, the same in light and dark. */
const DISPLAY = { glass: "#0f172a", digits: "#4ade80" };
/** The chart's window: the free fall's time and a quarter more, so the drop shows. */
const WINDOW_SHARE = 1.25;

/** The chart's top in the chain's weights: room above 3 for the ideal chain, more for a real one. */
const topWeights = (shown: ChainScaleFigures) => (shown.end_weights > 3.01 ? 6 : 3.5);

/** The pile as a mound on the pan: as wide and as high as the root of what lies there. */
function Pile({ share, color }: { share: number; color: string }) {
  if (share <= 0) return null;
  const width = 16 + 60 * Math.sqrt(share);
  const height = 30 * Math.sqrt(share);
  const x = SCENE.hook;
  const d = `M${x - width / 2},${SCENE.pan} Q${x},${SCENE.pan - 2 * height} ${x + width / 2},${SCENE.pan} Z`;
  return <path d={d} fill={color} fillOpacity={0.55} stroke={color} />;
}

/** The scale under the pan, with its display in grams. */
function Scale({ grams, locale }: { grams: number; locale: string }) {
  const x = SCENE.hook;
  return (
    <g>
      <line x1={x - 48} y1={SCENE.pan} x2={x + 48} y2={SCENE.pan} stroke="currentColor" strokeWidth={3} />
      <line x1={x} y1={SCENE.pan} x2={x} y2={SCENE.pan + 8} stroke="currentColor" strokeWidth={3} />
      <rect x={x - 52} y={SCENE.pan + 8} width={104} height={30} rx={4} className="fill-current" fillOpacity={0.3} />
      <rect x={x - 36} y={SCENE.pan + 13} width={72} height={20} rx={2} fill={DISPLAY.glass} />
      <text x={x + 32} y={SCENE.pan + 28} fontSize={13} textAnchor="end" fill={DISPLAY.digits} fontFamily="monospace">
        {`${formatNumber(grams, grams < 100 ? 1 : 0, locale)} g`}
      </text>
    </g>
  );
}

/** The left column: the stand, the chain from its top to the pile, a ball let go with it, the scale. */
function Column({ chain, now }: { chain: Chain; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const yOf = (m: number) => SCENE.pan - (m / chain.length_m) * (SCENE.pan - SCENE.top);
  const share = now.landed ? 1 : 1 - now.hanging_m / chain.length_m;
  const pileTop = SCENE.pan - (share > 0 ? 30 * Math.sqrt(share) : 0);
  return (
    <g>
      <rect x={20} y={SCENE.top - 12} width={140} height={7} className="fill-current" fillOpacity={0.55} />
      <line x1={36} y1={SCENE.top} x2={36} y2={SCENE.pan} stroke="currentColor" strokeOpacity={0.5} />
      <text
        x={30}
        y={(SCENE.top + SCENE.pan) / 2}
        fontSize={9}
        textAnchor="middle"
        className="fill-current"
        transform={`rotate(-90 30 ${(SCENE.top + SCENE.pan) / 2})`}
      >
        {`L = ${formatNumber(chain.length_m, 2, locale)} m`}
      </text>
      {!now.landed && (
        <line
          x1={SCENE.hook}
          y1={yOf(now.hanging_m)}
          x2={SCENE.hook}
          y2={pileTop}
          stroke={hue(CHAIN_HUE)}
          strokeWidth={3}
          strokeDasharray="4 2"
        />
      )}
      <Pile share={share} color={hue(CHAIN_HUE)} />
      <circle cx={SCENE.ball} cy={yOf(now.ball_m) - 5} r={5} className="fill-current" />
      <text x={SCENE.ball + 9} y={yOf(now.ball_m) - 2} fontSize={9} className="fill-current">
        {t("experiments.scale.scene.ball")}
      </text>
      <Scale grams={(now.reading_n / G) * 1000} locale={locale} />
    </g>
  );
}

/** Time ticks every 0.1 s, or 0.2 s on a long window. */
function timeTicks(window: number): number[] {
  const step = window > 0.8 ? 0.2 : 0.1;
  return Array.from({ length: Math.floor(window / step + 1e-9) + 1 }, (_, i) => i * step);
}

/** The reading, three times the pile and the pile, in the chain's weights over the clock, the moment now. */
function Chart({
  shown,
  course,
  now,
  clock,
}: {
  shown: ChainScaleFigures;
  course: Samples;
  now: Moment;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const window = WINDOW_SHARE * shown.free_s;
  const top = topWeights(shown);
  const xOf = (s: number) => SCENE.left + (Math.min(s, window) / window) * (SCENE.right - SCENE.left);
  const yOf = (w: number) => SCENE.foot - (Math.min(w, top) / top) * (SCENE.foot - SCENE.top);
  const line = (values: number[]) =>
    course.t_s.map((s, i) => `${xOf(s).toFixed(1)},${yOf(values[i]).toFixed(1)}`).join(" ");
  const land = xOf(shown.fall_s);
  const after = ` ${land.toFixed(1)},${yOf(1).toFixed(1)} ${SCENE.right},${yOf(1).toFixed(1)}`;
  const nowY = yOf(now.reading_n / shown.weight_n);
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      {Array.from({ length: Math.floor(top) + 1 }, (_, w) => (
        <text key={w} x={SCENE.left - 3} y={yOf(w) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(w, 0, locale)}
        </text>
      ))}
      {timeTicks(window).map((s) => (
        <text key={s} x={xOf(s)} y={SCENE.foot + 11} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.scale.chart.axis_t")}
      </text>
      <text x={SCENE.left - 18} y={SCENE.top - 12} fontSize={9} className="fill-current">
        {t("experiments.scale.chart.axis_w")}
      </text>
      <polyline points={line(course.pile.map((p) => 3 * p))} fill="none" stroke={hue(PILE_HUE)} strokeDasharray="2 3" />
      <polyline points={line(course.pile) + after} fill="none" stroke={hue(CHAIN_HUE)} strokeDasharray="5 3" />
      <polyline
        points={`${line(course.reading)} ${land.toFixed(1)},${yOf(1).toFixed(1)}${after}`}
        fill="none"
        stroke={hue(READING_HUE)}
        strokeWidth={1.8}
      />
      <text x={SCENE.left + 4} y={SCENE.top + 2} fontSize={9} fill={hue(READING_HUE)}>
        {t("experiments.scale.chart.reading")}
      </text>
      <text x={SCENE.left + 4} y={SCENE.top + 13} fontSize={9} fill={hue(PILE_HUE)}>
        {t("experiments.scale.chart.three")}
      </text>
      <text x={SCENE.left + 4} y={SCENE.top + 24} fontSize={9} fill={hue(CHAIN_HUE)}>
        {t("experiments.scale.chart.pile")}
      </text>
      {shown.end_weights > top && (
        <text x={land - 3} y={SCENE.top + 36} fontSize={9} textAnchor="end" fill={hue(READING_HUE)}>
          {t("experiments.scale.chart.beyond", { n: formatNumber(shown.end_weights, 1, locale) })}
        </text>
      )}
      <circle cx={xOf(clock)} cy={nowY} r={3.5} fill={hue(READING_HUE)} />
    </g>
  );
}

/**
 * The chain hung over the scale's pan, its top falling, the pile on the pan, a
 * ball let go with the chain's top, the scale's display in grams; beside it the
 * reading, three times the pile and the pile, in the chain's weights over the
 * clock, a quarter past a free fall's end.
 */
export function SceneView({
  chain,
  shown,
  course,
  now,
  clock,
}: {
  chain: Chain;
  shown: ChainScaleFigures;
  course: Samples;
  now: Moment;
  clock: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.scale.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column chain={chain} now={now} />
      <Chart shown={shown} course={course} now={now} clock={clock} />
    </svg>
  );
}

/** The trick's frame in its own units. */
const TRICK = { width: 320, height: 220, left: 36, right: 300, top: 18, base: 186 };

/**
 * The trick: what the scale reads, in the chain's weights, over the share of
 * the chain on the pan, split into the pile's weight and the push that stops
 * the arriving links; three times the pile dotted.
 */
export function TrickView({ shown, course }: { shown: ChainScaleFigures; course: Samples }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = topWeights(shown);
  const xOf = (share: number) => TRICK.left + share * (TRICK.right - TRICK.left);
  const yOf = (w: number) => TRICK.base - (Math.min(w, top) / top) * (TRICK.base - TRICK.top);
  const at = (values: number[]) => course.pile.map((p, i) => `${xOf(p).toFixed(1)},${yOf(values[i]).toFixed(1)}`);
  const pileBand = `${at(course.pile).join(" ")} ${xOf(1)},${TRICK.base} ${xOf(0)},${TRICK.base}`;
  const pushBand = `${at(course.reading).join(" ")} ${[...at(course.pile)].reverse().join(" ")}`;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.scale.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={pileBand} fill={hue(CHAIN_HUE)} fillOpacity={0.45} />
      <polygon points={pushBand} fill={hue(READING_HUE)} fillOpacity={0.3} />
      <polyline points={at(course.reading).join(" ")} fill="none" stroke={hue(READING_HUE)} strokeWidth={2} />
      <line x1={xOf(0)} y1={yOf(0)} x2={xOf(1)} y2={yOf(3)} stroke={hue(PILE_HUE)} strokeDasharray="2 3" />
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {Array.from({ length: Math.floor(top) + 1 }, (_, w) => (
        <text key={w} x={TRICK.left - 4} y={yOf(w) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(w, 0, locale)}
        </text>
      ))}
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={xOf(s)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(100 * s, 0, locale)} %`}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.scale.trick.axis_x")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.scale.trick.axis_w")}
      </text>
      <text x={xOf(0.62)} y={yOf(0.3)} fontSize={9} textAnchor="middle" fill={hue(CHAIN_HUE)}>
        {t("experiments.scale.trick.pile")}
      </text>
      <text x={xOf(0.66)} y={yOf(1.25)} fontSize={9} textAnchor="middle" fill={hue(READING_HUE)}>
        {t("experiments.scale.trick.push")}
      </text>
      <text x={xOf(1) - 2} y={yOf(3) + 14} fontSize={9} textAnchor="end" fill={hue(PILE_HUE)}>
        {t("experiments.scale.trick.three")}
      </text>
    </svg>
  );
}
