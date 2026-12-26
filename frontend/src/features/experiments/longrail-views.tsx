/**
 * The drawings of the welded rail's page: `TrackView`, `HeatScale`, `BowChart`, and how a force is written.
 *
 * Apart from `longrail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `longrail-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/longrail.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RAIL_C, bow, swing, type LongrailFigures, type Track } from "./simulate/longrail";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** One rail's share of a force in both, N, as the weight of so many tonnes. */
export function tonnesEach(newtons: number): number {
  return newtons / 2 / 9806.65;
}

/** One rail's share of a force in both, whichever way it goes, as the page writes it. */
export function forceText(newtons: number, locale: string): string {
  return `${formatNumber(Math.abs(tonnesEach(newtons)), 0, locale)}${NBSP}t`;
}

type Point = readonly [number, number];
const curveOf = (points: readonly Point[]) =>
  points.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The track from above: 40 m of it, a metre across drawn eight times as large; half the gauge, a sleeper's and the bed's reach. */
const SCENE = { width: 520, height: 345, mid: 165, metre: 12.5, across: 100, long_m: 40 } as const;
const REACH = { rail: 11, sleeper: 19, bed: 32 } as const;
/** Metres from the middle: where the rails' curve is taken, and the sleepers, fewer than a real track has. */
const evenly = (count: number, to: number) => Array.from({ length: count }, (_, k) => to * ((2 * k) / (count - 1) - 1));
const RAIL_AT = evenly(121, SCENE.long_m / 2);
const SLEEPERS_AT = evenly(33, 19.8);

/** An arrow along the track at the drawing's foot, `long` to the right (or to the left, below naught). */
function ForceArrow({ x, long, colour }: { x: number; long: number; colour: string }) {
  if (Math.abs(long) < 3) return null;
  const y = 320;
  const way = Math.sign(long);
  const head = Math.min(11, 0.6 * Math.abs(long));
  const tip = x + long / 2;
  return (
    <g stroke={colour} fill={colour}>
      <path d={`M${tip - long},${y} H${tip - way * head}`} strokeWidth={4} />
      <path d={`M${tip},${y} l${-way * head},${0.5 * head} v${-head} Z`} />
    </g>
  );
}

/** The track pushed `out` metres to each side (naught: straight), its bed, and the force in both rails, N, that it now has. */
export function TrackView({
  track,
  shown,
  out,
  force,
}: {
  track: Track;
  shown: LongrailFigures;
  out: number;
  force: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.longrail.scene.${key}`, values);
  // On this ballast a bow's swing grows as the fourth power of its length.
  const half = shown.least.half_m * (out / shown.least.out_m) ** 0.25;
  const yAt = (metres: number) => SCENE.mid - (out > 0 ? SCENE.across * out * swing(metres / half) : 0);
  const xAt = (metres: number) => SCENE.width / 2 + SCENE.metre * metres;
  const rail = (side: number) => curveOf(RAIL_AT.map((m): Point => [xAt(m), yAt(m) + side * REACH.rail]));
  const pushes = force > 0;
  const colour = hue(pushes ? 1 : 0);
  const arrow = 0.8 * tonnesEach(force);
  const says = force === 0 ? s("calm") : s(pushes ? "pushes" : "pulls", { force: forceText(force, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.longrail.view_track")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={SCENE.mid - REACH.bed}
        width={SCENE.width}
        height={2 * REACH.bed}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <g stroke="currentColor" strokeOpacity={0.55} strokeWidth={5}>
        {SLEEPERS_AT.map((m) => (
          <path key={m} d={`M${xAt(m).toFixed(2)},${(yAt(m) - REACH.sleeper).toFixed(2)} v${2 * REACH.sleeper}`} />
        ))}
      </g>
      <g data-testid={out > 0 ? "track-bent" : "track-straight"} fill="none" stroke={hue(2)} strokeWidth={3.5}>
        <path d={rail(-1)} />
        <path d={rail(1)} />
      </g>
      <ForceArrow x={60} long={arrow} colour={colour} />
      <ForceArrow x={SCENE.width - 60} long={-arrow} colour={colour} />
      <g fontSize={15} textAnchor="middle" className="fill-current">
        <text x={SCENE.width / 2} y={25}>
          {s("heat", {
            rail: `${formatNumber(track.rail_c, 0, locale)}${NBSP}°C`,
            laid: `${formatNumber(track.neutral_c, 0, locale)}${NBSP}°C`,
          })}
        </text>
        <text x={SCENE.width / 2} y={325}>
          {says}
        </text>
      </g>
    </svg>
  );
}

/** The scale in its own units: the bar's ends and height, its legend's first line. */
const SCALE = { width: 360, height: 142, left: 24, right: 336, bar: 34, thick: 18, legend: 92 } as const;

/** The rail's temperature on a bar: where it pulls, where it pushes and stays straight, where it can buckle. */
export function HeatScale({ track, shown }: { track: Track; shown: LongrailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.longrail.scene.${key}`);
  const [from, to] = RAIL_C;
  const x = (celsius: number) => SCALE.left + ((celsius - from) / (to - from)) * (SCALE.right - SCALE.left);
  const limit = Math.min(to, shown.limit_c);
  const zones = [
    { key: "zone_cold", lo: from, hi: track.neutral_c, colour: hue(0) },
    { key: "zone_safe", lo: track.neutral_c, hi: limit, colour: hue(2) },
    { key: "zone_hot", lo: limit, hi: to, colour: hue(1) },
  ];
  const here = x(track.rail_c);
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.longrail.view_scale")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {zones.map(({ key, lo, hi, colour }, k) => (
        <g key={key}>
          <rect x={x(lo)} y={SCALE.bar} width={x(hi) - x(lo)} height={SCALE.thick} fill={colour} fillOpacity={0.75} />
          <rect x={SCALE.left} y={SCALE.legend - 9 + 18 * k} width={16} height={10} fill={colour} fillOpacity={0.75} />
          <text x={SCALE.left + 24} y={SCALE.legend + 18 * k} fontSize={12} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <path d={`M${here},${SCALE.bar + 1} l-6,-10 h12 Z`} className="fill-current" />
      <path d={`M${here},${SCALE.bar} v${SCALE.thick}`} stroke="currentColor" strokeWidth={2} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={here} y={SCALE.bar - 14}>
          {`${formatNumber(track.rail_c, 0, locale)}${NBSP}°C`}
        </text>
        {[-20, 0, 20, 40, 60].map((tick) => (
          <text key={tick} x={x(tick)} y={SCALE.bar + SCALE.thick + 15}>
            {formatNumber(tick, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The chart in its own units, and how far its axes go: centimetres out, kelvins above the laying. */
const CHART = { width: 360, height: 272, left: 40, right: 344, top: 62, base: 222 } as const;
const MOST = { out_cm: 100, rise_k: 80 } as const;
const SAMPLES = 160;

/** Every bent shape this track can rest in: how far out it stands against the warming it needs; dashed the reader's warming. */
export function BowChart({ track, shown }: { track: Track; shown: LongrailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.longrail.chart.${key}`);
  const x = (metres: number) => CHART.left + ((100 * metres) / MOST.out_cm) * (CHART.right - CHART.left);
  const y = (kelvins: number) => CHART.base - (kelvins / MOST.rise_k) * (CHART.base - CHART.top);
  const shapes = Array.from({ length: SAMPLES + 1 }, (_, k) => bow(track, 3 * 8 ** (k / SAMPLES)));
  const curve = shapes.filter((b) => b.rise_k <= MOST.rise_k && 100 * b.out_m <= MOST.out_cm);
  const rows = [
    { text: c("shapes"), colour: hue(2), dash: undefined },
    { text: c("yours"), colour: hue(1), dash: "7 4" },
  ];
  const resting = [shown.near, shown.far].flatMap((b, k) =>
    b && 100 * b.out_m <= MOST.out_cm ? [{ key: k ? "far" : "near", out_m: b.out_m }] : [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.longrail.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {rows.map(({ text, colour, dash }, k) => (
          <g key={text}>
            <path d={`M10,${14 + 18 * k} h22`} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
            <text x={38} y={18 + 18 * k}>
              {text}
            </text>
          </g>
        ))}
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 20, 40, 60, 80].map((level) => (
          <text key={level} x={CHART.left - 6} y={y(level) + 4} textAnchor="end">
            {formatNumber(level, 0, locale)}
          </text>
        ))}
        {[0, 25, 50, 75, 100].map((tick) => (
          <text key={tick} x={x(tick / 100)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(tick, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 38} textAnchor="end">
          {c("out")}
        </text>
      </g>
      <path
        d={curveOf(curve.map((b): Point => [x(b.out_m), y(b.rise_k)]))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
      />
      {shown.rise_k > 0 && (
        <path
          d={`M${CHART.left},${y(shown.rise_k).toFixed(2)} H${CHART.right}`}
          stroke={hue(1)}
          strokeWidth={2}
          strokeDasharray="7 4"
        />
      )}
      {resting.map(({ key, out_m }) => (
        <circle key={key} cx={x(out_m)} cy={y(shown.rise_k)} r={5} fill={hue(1)} stroke="currentColor" />
      ))}
    </svg>
  );
}
