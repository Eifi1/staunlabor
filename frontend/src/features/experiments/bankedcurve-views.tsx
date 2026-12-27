/**
 * The drawings of the page on the banked curve: `RoadView`, `BendView`, `GripChart`, `TrickView`. The page holds the state and
 * the play, `bankedcurve-sections.tsx` the text below it. Every number is the port's (`simulate/bankedcurve.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type CurveFigures, type Setup } from "./simulate/bankedcurve";
import { STAGE, VIEW_FRAME } from "./stage";

/** The load; what the grip holds. */
const LOAD_HUE = 0;
const GRIP_HUE = 2;

const radians = (deg: number) => (deg * Math.PI) / 180;

type Point = readonly [number, number];
const at = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Half the road's width and the height at which the load is drawn to start, m. */
const HALF_ROAD_M = 3.5;
const LOAD_FROM_M = 0.55;

/** The car from behind, standing on the road at the origin, `k` units a metre. */
function CarBehind({ k }: { k: number }) {
  const hue = useChartHue()(LOAD_HUE);
  const p = (x: number, up: number) => at([x * k, -up * k]);
  const box = (x: number, up: number, wide: number, high: number) => ({
    x: x * k,
    y: -(up + high) * k,
    width: wide * k,
    height: high * k,
  });
  return (
    <g stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <rect {...box(-0.88, 0, 0.26, 0.4)} rx={2} fill="currentColor" />
      <rect {...box(0.62, 0, 0.26, 0.4)} rx={2} fill="currentColor" />
      <polygon
        points={[p(-0.76, 0.85), p(-0.56, 1.45), p(0.56, 1.45), p(0.76, 0.85)].join(" ")}
        fill="var(--bg-surface-2)"
      />
      <rect {...box(-0.9, 0.24, 1.8, 0.63)} rx={5} fill="var(--bg-surface-2)" />
      <rect {...box(-0.8, 0.58, 0.28, 0.14)} rx={2} fill={hue} stroke="none" />
      <rect {...box(0.52, 0.58, 0.28, 0.14)} rx={2} fill={hue} stroke="none" />
    </g>
  );
}

const ROAD = { width: 360, height: 318, below: 250, middle: [180, 128], scale: 34, ray: 72 } as const;

/** An arrow from `from` to `to`, its head at `to`. */
function Arrow({ from, to, stroke }: { from: Point; to: Point; stroke: string }) {
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const barb = (side: number): Point => [
    to[0] - 12 * Math.cos(turn + side * 0.42),
    to[1] - 12 * Math.sin(turn + side * 0.42),
  ];
  return (
    <g>
      <path d={`M${at(from)}L${at(to)}`} stroke={stroke} strokeWidth={3.5} />
      <polygon points={`${at(to)} ${at(barb(1))} ${at(barb(-1))}`} fill={stroke} />
    </g>
  );
}

/** The road cut across, seen from behind the car, the bend's middle on the left: the load, and how far aside the grip holds.
 *  `slip` metres outwards. */
export function RoadView({ setup, shown, slip }: { setup: Setup; shown: CurveFigures; slip: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, below, middle, scale, ray } = ROAD;
  const bank = radians(setup.bank_deg);
  const limit = (Math.atan(setup.grip) * 180) / Math.PI;
  /** A point `aside` metres outwards along the road and `up` metres off it. */
  const onRoad = (aside: number, up: number): Point => [
    middle[0] + scale * (aside * Math.cos(bank) - up * Math.sin(bank)),
    middle[1] - scale * (aside * Math.sin(bank) + up * Math.cos(bank)),
  ];
  const [inner, outer] = [onRoad(-HALF_ROAD_M, 0), onRoad(HALF_ROAD_M, 0)];
  const foot = onRoad(slip, 0);
  const centre = onRoad(slip, LOAD_FROM_M);
  /** The end of a ray from the car, `deg` outwards of straight down. */
  const down = (deg: number): Point => [
    centre[0] + ray * Math.sin(radians(deg)),
    centre[1] + ray * Math.cos(radians(deg)),
  ];
  const dam = Math.min(below, outer[1] + (width - outer[0]) * Math.min(0.7, setup.bank_deg / 20));
  const n = (deg: number) => formatNumber(deg, 1, locale);
  const rows = [
    { key: "load", stroke: hue(LOAD_HUE), values: { deg: n(shown.lean_deg) } },
    { key: "limit", stroke: hue(GRIP_HUE), values: { deg: n(limit) } },
    { key: "square", stroke: "currentColor", dash: "5 4", values: { deg: n(setup.bank_deg) } },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bankedcurve.view_road")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${at([0, inner[1]])} ${at(inner)} ${at(outer)} ${at([width, dam])} ${width},${below} 0,${below}`}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <path d={`M${at(inner)}L${at(outer)}`} stroke="currentColor" strokeWidth={5} />
      <g transform={`translate(${at(foot)}) rotate(${-setup.bank_deg})`}>
        <CarBehind k={scale} />
      </g>
      <path
        d={`M${at(centre)}L${at(down(setup.bank_deg - limit))}A${ray} ${ray} 0 0 0 ${at(down(setup.bank_deg + limit))}Z`}
        fill={hue(GRIP_HUE)}
        fillOpacity={0.3}
        stroke={hue(GRIP_HUE)}
        strokeWidth={1.5}
      />
      <path
        d={`M${at(centre)}L${at(down(setup.bank_deg))}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <Arrow from={centre} to={down(shown.lean_deg)} stroke={hue(LOAD_HUE)} />
      <text x={12} y={22} fontSize={13} className="fill-current">
        {t("experiments.bankedcurve.legend.middle")}
      </text>
      {rows.map((row, i) => (
        <g key={row.key}>
          <path d={`M12,${below + 17 + 20 * i}H36`} stroke={row.stroke} strokeWidth={3} strokeDasharray={row.dash} />
          <text x={44} y={below + 21 + 20 * i} fontSize={13} className="fill-current">
            {t(`experiments.bankedcurve.legend.${row.key}`, row.values)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The drawing's size, units a metre, where the car stands in it, and how far of the road is drawn before and behind it, m. */
const BEND = { width: 360, height: 180, scale: 5, car: [230, 108], reach: 60, dash: 3, gap: 9 } as const;
const ARC_STEPS = 60;

/** The bend from above, to scale, the car held still and the road running past: `way` metres driven, `slip` metres outwards. */
export function BendView({ setup, way, slip }: { setup: Setup; way: number; slip: number }) {
  const { t } = useTranslation();
  const hue = useChartHue()(LOAD_HUE);
  const { width, height, scale, car, reach, dash, gap } = BEND;
  const radius = setup.radius_m;
  /** `ahead` metres along the road's middle line, `out` metres outwards of it. */
  const p = (ahead: number, out: number): Point => {
    const turned = ahead / radius;
    return [
      car[0] + scale * ((radius + out) * Math.cos(turned) - radius),
      car[1] - scale * (radius + out) * Math.sin(turned),
    ];
  };
  const drawn = Math.min(reach, Math.PI * radius);
  const edge = (out: number) =>
    Array.from({ length: ARC_STEPS + 1 }, (_, i) => p(drawn * ((2 * i) / ARC_STEPS - 1), out));
  const [inner, outer] = [edge(-HALF_ROAD_M), edge(HALF_ROAD_M)];
  // A whole number of dashes round the circle, so that a small one closes.
  const circle = 2 * Math.PI * radius;
  const period = circle / Math.round(circle / gap);
  const most = Math.ceil(drawn / period);
  const dashes = Array.from({ length: 2 * most + 1 }, (_, i) => (i - most) * period - (way % period));
  const line = (points: Point[]) => points.map(at).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bankedcurve.view_bend")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={line([...inner, ...[...outer].reverse()])} fill="currentColor" fillOpacity={0.14} />
      <g fill="none" stroke="currentColor">
        <polyline points={line(inner)} strokeWidth={2} />
        <polyline points={line(outer)} strokeWidth={2} />
        {dashes.map((from, i) => (
          <polyline key={i} points={line([p(from, 0), p(from + dash / 2, 0), p(from + dash, 0)])} strokeWidth={1.5} />
        ))}
      </g>
      <g transform={`translate(${at([car[0] + scale * slip, car[1]])})`} stroke="currentColor" strokeWidth={1.5}>
        <rect x={-4.5} y={-11} width={9} height={22} rx={3} fill={hue} />
        <path d="M-3,-4H3M-3,6H3" />
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 34, right: 348, top: 14, base: 174 } as const;
const SAMPLES = 80;
/** The chart's fastest speed, the engine's limit the last, with its marks' distance, km/h. */
const SPANS = [
  { fastest: 80, mark: 20 },
  { fastest: 160, mark: 40 },
  { fastest: 250, mark: 50 },
] as const;

/** The grip needed over the speed, up to where it leaves the chart at 1. */
function needCurve(setup: Setup, neutral: number, fastest: number): [number, number][] {
  const speeds = Array.from({ length: SAMPLES + 1 }, (_, i) => (i * fastest) / SAMPLES);
  // The very foot of the V, which the even steps would miss.
  if (neutral < fastest) speeds.push(neutral);
  const curve: [number, number][] = [];
  for (const kmh of speeds.sort((a, b) => a - b)) {
    const need = Math.abs(figures({ ...setup, speed_kmh: kmh }).grip_needed);
    const last = curve.at(-1);
    if (need > 1 && last && last[1] < need) {
      curve.push([last[0] + ((1 - last[1]) / (need - last[1])) * (kmh - last[0]), 1]);
      break;
    }
    curve.push([kmh, Math.min(1, need)]);
  }
  return curve;
}

/** How much grip each speed needs on this bend, and how much there is. */
export function GripChart({ setup, shown }: { setup: Setup; shown: CurveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const wanted = 1.2 * Math.max(setup.speed_kmh, shown.neutral_kmh);
  const { fastest, mark } = SPANS.find((span) => span.fastest >= wanted) ?? SPANS[2];
  const x = (kmh: number) => left + ((right - left) * Math.min(kmh, fastest)) / fastest;
  const y = (grip: number) => base - (base - top) * Math.min(1, grip);
  const marks = Array.from({ length: Math.floor(fastest / mark) + 1 }, (_, i) => i * mark);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bankedcurve.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="currentColor" fillOpacity={0.14}>
        <rect x={left} y={top} width={x(shown.slowest_kmh) - left} height={base - top} />
        <rect x={x(shown.fastest_kmh)} y={top} width={right - x(shown.fastest_kmh)} height={base - top} />
      </g>
      <g fontSize={12} className="fill-current">
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((grip) => (
          <g key={grip}>
            <path d={`M${left},${y(grip)}H${right}`} stroke="currentColor" strokeOpacity={grip === 0 ? 0.8 : 0.2} />
            <text x={left - 5} y={y(grip) + 4} textAnchor="end">
              {formatNumber(grip, 1, locale)}
            </text>
          </g>
        ))}
        {marks.map((kmh) => (
          <text key={kmh} x={x(kmh)} y={base + 17} textAnchor="middle">
            {kmh}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 35} textAnchor="middle">
          {t("experiments.bankedcurve.chart.axis")}
        </text>
        <text x={44} y={base + 58}>
          {t("experiments.bankedcurve.chart.needed")}
        </text>
        <text x={44} y={base + 77}>
          {t("experiments.bankedcurve.chart.there", { grip: formatNumber(setup.grip, 2, locale) })}
        </text>
      </g>
      <g fill="none" strokeWidth={2.5}>
        <path d={`M12,${base + 54}H36`} stroke={hue(LOAD_HUE)} />
        <path
          d={`M12,${base + 73}H36M${left},${y(setup.grip)}H${right}`}
          stroke={hue(GRIP_HUE)}
          strokeDasharray="7 5"
        />
        <polyline
          points={needCurve(setup, shown.neutral_kmh, fastest)
            .map(([kmh, need]) => at([x(kmh), y(need)]))
            .join(" ")}
          stroke={hue(LOAD_HUE)}
        />
      </g>
      <circle
        cx={x(setup.speed_kmh)}
        cy={y(Math.abs(shown.grip_needed))}
        r={6}
        fill={hue(LOAD_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

const TRICK = { width: 360, height: 160, cell: 180, road: 100, scale: 58, string: 0.75 } as const;

/** A car cut open, a plumb line hanging in it, on a flat road and on the start's, at the speed that fits the start's. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(LOAD_HUE);
  const { width, height, cell, road, scale, string } = TRICK;
  const speed_kmh = figures(start).neutral_kmh;
  const roads = [
    { key: "flat", bank_deg: 0 },
    { key: "tilted", bank_deg: start.bank_deg },
  ] as const;
  const p = (x: number, up: number) => at([x * scale, -up * scale]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bankedcurve.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {roads.map(({ key, bank_deg }, i) => {
        const there = figures({ ...start, bank_deg, speed_kmh });
        // In the car's own frame the line hangs aside by what the load leans more than the road.
        const aside = radians(there.lean_deg - bank_deg);
        const bob: Point = [scale * string * Math.sin(aside), scale * (string * Math.cos(aside) - 1.34)];
        return (
          <g key={key}>
            <g transform={`translate(${cell * (i + 0.5)},${road}) rotate(${-bank_deg})`}>
              <path d={`M${p(-1.35, 0)}L${p(1.35, 0)}`} stroke="currentColor" strokeWidth={4} />
              <rect x={-0.88 * scale} y={-0.4 * scale} width={0.26 * scale} height={0.4 * scale} fill="currentColor" />
              <rect x={0.62 * scale} y={-0.4 * scale} width={0.26 * scale} height={0.4 * scale} fill="currentColor" />
              <polygon
                points={[p(-0.9, 0.24), p(-0.9, 0.85), p(-0.62, 1.4), p(0.62, 1.4), p(0.9, 0.85), p(0.9, 0.24)].join(
                  " ",
                )}
                fill="var(--bg-surface-2)"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <path d={`M0,${-1.34 * scale}L${at(bob)}`} stroke={hue} strokeWidth={2.5} />
              <circle cx={bob[0]} cy={bob[1]} r={6} fill={hue} />
            </g>
            <g textAnchor="middle" className="fill-current">
              <text x={cell * (i + 0.5)} y={134} fontSize={14} fontWeight={700}>
                {t(`experiments.bankedcurve.sweet.${key}`)}
              </text>
              <text x={cell * (i + 0.5)} y={151} fontSize={12}>
                {t("experiments.bankedcurve.sweet.needs", {
                  grip: formatNumber(Math.abs(there.grip_needed), 2, locale),
                })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
