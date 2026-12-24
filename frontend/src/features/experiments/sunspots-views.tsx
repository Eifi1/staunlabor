/**
 * The drawings of the sunspots' page: `SunView`, `RoundChart`, `AboveView`.
 *
 * Apart from `sunspots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `sunspots-sections.tsx` the text below it, and this file the
 * drawings. Every place drawn is the port's (`simulate/sunspots.ts`); only the spots are far too
 * large.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { place, rate, type SeenFrom, type SunspotsFigures, type Watch } from "./simulate/sunspots";
import { STAGE, VIEW_FRAME } from "./stage";

const SUN_HUE = 1;
const EQUATOR_HUE = 0;
const SPOT_HUE = 4;

/** The highest latitude the page's slider reaches, where the line drawn on the sun ends too. */
export const PAGE_HIGHEST_DEG = 40;

type Point = readonly [number, number];
const points = (at: readonly Point[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the sun's middle and radius, a spot's radius, the legend's column. */
const SCENE = { width: 560, height: 290, cx: 280, cy: 145, radius: 130, spot: 9, legend: 432 };
/** The line on the sun is drawn in steps of so many degrees of latitude, fine enough for 600 days' windings. */
const LINE_STEP_DEG = 0.25;
/** A spot leaves a dot for each day of its last way over the disc, about half a round. */
const TRAIL_DAYS = 14;

const onDisc = (latitude: number, turned: number): { x: number; y: number; front: number } => {
  const [right, up, front] = place(Math.abs(latitude), turned);
  return { x: SCENE.cx + SCENE.radius * right, y: SCENE.cy - Math.sign(latitude) * SCENE.radius * up, front };
};

/** The line that ran straight from south to north on day naught, as far as it is on the side we see. */
function lineOnSun(day: number, seenFrom: SeenFrom): Point[][] {
  const parts: Point[][] = [];
  let part: Point[] = [];
  for (let k = -PAGE_HIGHEST_DEG / LINE_STEP_DEG; k <= PAGE_HIGHEST_DEG / LINE_STEP_DEG; k += 1) {
    const latitude = k * LINE_STEP_DEG;
    const at = onDisc(latitude, rate(Math.abs(latitude), seenFrom) * day);
    if (at.front >= 0) part.push([at.x, at.y]);
    else if (part.length > 0) {
      parts.push(part);
      part = [];
    }
  }
  if (part.length > 0) parts.push(part);
  return parts.filter((p) => p.length > 1);
}

/** A spot, narrower the nearer it is to the edge, with a dot for each day of its way; a ring while it is behind. */
function Spot({ latitude, watch, ink }: { latitude: number; watch: Watch; ink: string }) {
  const daily = rate(latitude, watch.seen_from);
  const now = onDisc(latitude, daily * watch.day);
  const lean = (Math.atan2(now.y - SCENE.cy, now.x - SCENE.cx) * 180) / Math.PI;
  const last = Math.floor(watch.day);
  const trail = Array.from({ length: TRAIL_DAYS }, (_, k) => last - k)
    .filter((day) => day >= 0)
    .map((day) => ({ day, ...onDisc(latitude, daily * day) }))
    .filter(({ front }) => front >= 0);
  return (
    <g>
      {trail.map(({ day, x, y }) => (
        <circle key={day} cx={x} cy={y} r={2.2} fill={ink} />
      ))}
      <ellipse
        cx={now.x}
        cy={now.y}
        rx={now.front >= 0 ? Math.max(1.5, SCENE.spot * now.front) : SCENE.spot * -now.front}
        ry={SCENE.spot}
        transform={`rotate(${lean.toFixed(1)} ${now.x.toFixed(1)} ${now.y.toFixed(1)})`}
        fill={now.front >= 0 ? ink : "none"}
        stroke={ink}
        strokeWidth={1.5}
        strokeDasharray={now.front >= 0 ? undefined : "3 3"}
      />
    </g>
  );
}

/**
 * The sun's disc, north up: the equator's spot and the reader's with their last days' places, dashed
 * while they are behind the sun, and the line that ran straight through both on day naught.
 */
export function SunView({ watch }: { watch: Watch }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.sunspots.view.${key}`, o);
  const legend = [
    { key: "equator", ink: hue(EQUATOR_HUE), words: v("equator") },
    { key: "spot", ink: hue(SPOT_HUE), words: `${formatNumber(watch.latitude_deg, 0, locale)}°` },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sunspots.view_sun")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.radius} fill={hue(SUN_HUE)} fillOpacity={0.22} />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.radius} fill="none" stroke={hue(SUN_HUE)} strokeWidth={2} />
      <line
        x1={SCENE.cx - SCENE.radius}
        y1={SCENE.cy}
        x2={SCENE.cx + SCENE.radius}
        y2={SCENE.cy}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      {lineOnSun(watch.day, watch.seen_from).map((part, k) => (
        <polyline key={k} points={points(part)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      ))}
      <Spot latitude={0} watch={watch} ink={hue(EQUATOR_HUE)} />
      <Spot latitude={watch.latitude_deg} watch={watch} ink={hue(SPOT_HUE)} />
      <g fontSize={15} className="fill-current">
        <text x={12} y={24} fontWeight={600}>
          {v("day", { n: formatNumber(watch.day, 0, locale) })}
        </text>
        <text x={SCENE.cx - SCENE.radius - 10} y={SCENE.cy + 5} textAnchor="end">
          {v("east")}
        </text>
        <text x={SCENE.cx + SCENE.radius + 10} y={SCENE.cy + 5}>
          {v("west")}
        </text>
        {legend.map(({ key, ink, words }, k) => (
          <g key={key}>
            <circle cx={SCENE.legend} cy={19 + 22 * k} r={6} fill={ink} />
            <text x={SCENE.legend + 12} y={24 + 22 * k}>
              {words}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units, and the days up its side. */
const CHART = { width: 320, height: 190, left: 30, right: 308, base: 158, top: 24 };
const ROUND = { least: 24, most: 30 };
const chartX = (latitude: number) => CHART.left + (latitude / PAGE_HIGHEST_DEG) * (CHART.right - CHART.left);
const chartY = (days: number) =>
  CHART.base - ((days - ROUND.least) / (ROUND.most - ROUND.least)) * (CHART.base - CHART.top);
const roundCurve = (seenFrom: SeenFrom): Point[] =>
  Array.from({ length: PAGE_HIGHEST_DEG + 1 }, (_, latitude) => [
    chartX(latitude),
    chartY(360 / rate(latitude, seenFrom)),
  ]);

/** How long one round takes over the latitude, seen from the earth and from the stars; the way the page looks is the
 *  thick curve, the two spots are its dots. */
export function RoundChart({ watch, shown }: { watch: Watch; shown: SunspotsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.sunspots.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sunspots.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {(["earth", "stars"] as const).map((from) => (
        <polyline
          key={from}
          points={points(roundCurve(from))}
          fill="none"
          stroke={hue(SUN_HUE)}
          strokeWidth={from === watch.seen_from ? 2.5 : 1}
          strokeDasharray={from === watch.seen_from ? undefined : "4 3"}
        />
      ))}
      <circle cx={chartX(0)} cy={chartY(shown.equator_days)} r={4.5} fill={hue(EQUATOR_HUE)} />
      <circle cx={chartX(watch.latitude_deg)} cy={chartY(shown.spot_days)} r={4.5} fill={hue(SPOT_HUE)} />
      <g fontSize={9} className="fill-current">
        <text x={4} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.left + 10} y={chartY(26.6) - 20}>
          {c("earth")}
        </text>
        <text x={CHART.left + 10} y={chartY(24.8) + 13}>
          {c("stars")}
        </text>
        {[0, 10, 20, 30, 40].map((latitude) => (
          <text key={latitude} x={chartX(latitude)} y={CHART.base + 11} textAnchor="middle">
            {`${formatNumber(latitude, 0, locale)}°`}
          </text>
        ))}
        {[24, 26, 28, 30].map((days) => (
          <text key={days} x={CHART.left - 4} y={chartY(days) + 3} textAnchor="end">
            {formatNumber(days, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The sun from above its north pole, the one who looks below it; the line under it is the disc as he sees it. */
const ABOVE = { width: 320, height: 176, cx: 160, cy: 26, radius: 104, disc: 148 };
/** The spot's places at the same hour from six days before the middle to six days after it. */
const ABOVE_DAYS = Array.from({ length: 13 }, (_, k) => k - 6);

/** Equal turns, unequal steps: a spot's daily places on the ball from above, and under them on the disc. */
export function AboveView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const daily = rate(0, "earth");
  const places = ABOVE_DAYS.map((day) => {
    const [right, , front] = place(0, daily * day);
    return { day, x: ABOVE.cx + ABOVE.radius * right, y: ABOVE.cy + ABOVE.radius * front };
  });
  const half = `M${ABOVE.cx - ABOVE.radius},${ABOVE.cy}A${ABOVE.radius},${ABOVE.radius} 0 0 0 ${ABOVE.cx + ABOVE.radius},${ABOVE.cy}Z`;
  return (
    <svg
      viewBox={`0 0 ${ABOVE.width} ${ABOVE.height}`}
      role="img"
      aria-label={t("experiments.sunspots.view_above")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={half} fill={hue(SUN_HUE)} fillOpacity={0.22} stroke={hue(SUN_HUE)} strokeWidth={1.5} />
      {places.map(({ day, x, y }) => (
        <g key={day}>
          <line x1={ABOVE.cx} y1={ABOVE.cy} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.25} />
          <line x1={x} y1={y} x2={x} y2={ABOVE.disc} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 3" />
          <circle cx={x} cy={y} r={3} fill={hue(EQUATOR_HUE)} />
          <circle cx={x} cy={ABOVE.disc} r={3} fill={hue(EQUATOR_HUE)} />
        </g>
      ))}
      <line
        x1={ABOVE.cx - ABOVE.radius}
        y1={ABOVE.disc}
        x2={ABOVE.cx + ABOVE.radius}
        y2={ABOVE.disc}
        stroke="currentColor"
      />
      <g fontSize={10} className="fill-current" textAnchor="middle">
        <text x={ABOVE.cx} y={16}>
          {t("experiments.sunspots.above.ball")}
        </text>
        <text x={ABOVE.cx} y={ABOVE.disc + 18}>
          {t("experiments.sunspots.above.disc")}
        </text>
      </g>
    </svg>
  );
}
