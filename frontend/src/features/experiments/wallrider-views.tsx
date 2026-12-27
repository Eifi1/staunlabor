/**
 * The drawings of the page on the rider on the wall: `BarrelView`, `WallView`, `LoadChart`, `TrickView`. The page holds the
 * state and the play, `wallrider-sections.tsx` the text below it. Every number is the port's (`simulate/wallrider.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, WAY_M, type Setup, type WallFigures } from "./simulate/wallrider";
import { STAGE, VIEW_FRAME } from "./stage";

/** The bike and its lean; what the grip still holds. */
const BIKE_HUE = 0;
const GRIP_HUE = 2;

const radians = (deg: number) => (deg * Math.PI) / 180;

type Point = readonly [number, number];
const at = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The wall from the slope to the rim, the slope's way inwards (and down), and the tyres' way from the rim, m. */
const DRUM = { wall: 4, slope: 1.2, below: 4 - WAY_M } as const;
/** The drawing's size, how flat a circle looks from above, and the scale's bounds, units and units a metre. */
const BARREL = { width: 360, height: 262, tilt: 0.28, widest: 300, largest: 30 } as const;

/** The drum's back half between two levels: from the outer arc above to the inner arc below. */
function backHalf(cx: number, upper: number, outer: number, lower: number, inner: number): string {
  const { tilt } = BARREL;
  return [
    `M${at([cx - outer, upper])}`,
    `A${outer} ${tilt * outer} 0 0 1 ${at([cx + outer, upper])}`,
    `L${at([cx + inner, lower])}`,
    `A${inner} ${tilt * inner} 0 0 0 ${at([cx - inner, lower])}Z`,
  ].join(" ");
}

/** The whole drum at an angle from above, cut open in front, the rider on his lap: `turns` round, `drop` metres down. */
export function BarrelView({
  setup,
  shown,
  turns,
  drop,
}: {
  setup: Setup;
  shown: WallFigures;
  turns: number;
  drop: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue()(BIKE_HUE);
  const { width, height, tilt, widest, largest } = BARREL;
  const radius = setup.diameter_m / 2;
  const scale = Math.min(widest / setup.diameter_m, largest);
  const [cx, outer, inner] = [width / 2, scale * radius, scale * (radius - DRUM.slope)];
  const tall = tilt * outer + scale * (DRUM.wall + DRUM.slope) + tilt * inner;
  const rim = (height - tall) / 2 + tilt * outer;
  const foot = rim + scale * DRUM.wall;
  const floor = foot + scale * DRUM.slope;
  const track = rim + scale * (DRUM.below + drop);
  const angle = 2 * Math.PI * turns;
  const lean = radians(shown.lean_deg);
  /** A point of bike or rider, `out` metres from the wall along the lean and `ahead` metres along the way. */
  const p = (out: number, ahead: number): Point => {
    const from = radius - out * Math.cos(lean);
    const turned = angle + ahead / radius;
    return [
      cx + scale * from * Math.cos(turned),
      track + scale * (tilt * from * Math.sin(turned) - out * Math.sin(lean)),
    ];
  };
  const [headX, headY] = p(1.2, 0);
  const thick = (metres: number) => Math.max(2, metres * scale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.wallrider.view_barrel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={backHalf(cx, rim, outer, foot, outer)} fill="currentColor" fillOpacity={0.14} />
      <path d={backHalf(cx, foot, outer, floor, inner)} fill="currentColor" fillOpacity={0.26} />
      <g fill="none" stroke="currentColor" strokeWidth={1.5}>
        <ellipse cx={cx} cy={rim} rx={outer} ry={tilt * outer} />
        <ellipse cx={cx} cy={foot} rx={outer} ry={tilt * outer} strokeOpacity={0.5} strokeDasharray="4 4" />
        <ellipse cx={cx} cy={floor} rx={inner} ry={tilt * inner} />
        <path d={`M${at([cx - outer, rim])}V${foot}L${at([cx - inner, floor])}`} />
        <path d={`M${at([cx + outer, rim])}V${foot}L${at([cx + inner, floor])}`} />
      </g>
      <ellipse
        cx={cx}
        cy={track}
        rx={outer}
        ry={tilt * outer}
        fill="none"
        stroke={hue}
        strokeWidth={1.5}
        strokeOpacity={0.6}
      />
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d={`M${at(p(0.3, -0.65))}L${at(p(0.3, 0.65))}`} stroke={hue} strokeWidth={thick(0.4)} />
        <path d={`M${at(p(0.6, -0.2))}L${at(p(1, 0.1))}`} strokeWidth={thick(0.28)} />
      </g>
      <circle cx={headX} cy={headY} r={thick(0.15)} fill="currentColor" />
    </svg>
  );
}

/** Bike and rider from behind, standing out from the wall at `foot` with the wall on the right, `scale` units a metre. */
function Machine({ leanDeg, foot, scale }: { leanDeg: number; foot: Point; scale: number }) {
  const hue = useChartHue()(BIKE_HUE);
  // In the bike's own frame: metres to the side of its plane, metres from the wall.
  const p = (aside: number, out: number) => at([scale * aside, -scale * out]);
  const box = (aside: number, near: number, far: number) => ({
    x: -scale * aside,
    y: -scale * far,
    width: 2 * scale * aside,
    height: scale * (far - near),
  });
  const limb = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g transform={`translate(${at(foot)}) rotate(${leanDeg - 90})`}>
      <rect {...box(0.06, 0, 0.62)} rx={0.06 * scale} fill="currentColor" />
      <rect {...box(0.12, 0.36, 0.78)} rx={0.05 * scale} fill={hue} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <polyline points={`${p(0, 1.06)} ${p(0.2 * side, 0.84)}`} {...limb} strokeWidth={0.06 * scale} />
          <polyline
            points={`${p(0, 0.78)} ${p(0.18 * side, 0.6)} ${p(0.16 * side, 0.36)}`}
            {...limb}
            strokeWidth={0.09 * scale}
          />
        </g>
      ))}
      <polyline points={`${p(0, 0.78)} ${p(0, 1.04)}`} {...limb} strokeWidth={0.24 * scale} />
      <circle
        cx={0}
        cy={-1.22 * scale}
        r={0.12 * scale}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** The point `out` metres from the wall, `deg` up from the level. */
const outFrom = (foot: Point, scale: number, deg: number, out: number): Point => [
  foot[0] - scale * out * Math.cos(radians(deg)),
  foot[1] - scale * out * Math.sin(radians(deg)),
];

const WALL = { width: 360, height: 322, foot: [318, 205], scale: 165, below: 252, reach: 1.5, plank: 0.3 } as const;

/** The rider from behind at his true lean, and how far the bike may lean before the tyres let go. */
export function WallView({ setup, shown, drop }: { setup: Setup; shown: WallFigures; drop: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, foot, scale, below, reach, plank } = WALL;
  const limit = (Math.atan(setup.grip) * 180) / Math.PI;
  const level = outFrom(foot, scale, 0, reach);
  const steepest = outFrom(foot, scale, limit, reach);
  const centre = outFrom(foot, scale, shown.lean_deg, setup.height_m);
  const plane = outFrom(foot, scale, shown.lean_deg, reach);
  const round = scale * reach;
  // The planks pass upwards as he slides down past them.
  const step = scale * plank;
  const first = step - ((drop * scale) % step);
  const seams = Array.from({ length: Math.ceil(below / step) }, (_, i) => first + i * step).filter((y) => y < below);
  const rows = [
    { key: "lean", stroke: hue(BIKE_HUE), values: { deg: formatNumber(shown.lean_deg, 1, locale) } },
    { key: "limit", stroke: hue(GRIP_HUE), values: { deg: formatNumber(limit, 1, locale) } },
    { key: "level", stroke: "currentColor", dash: "5 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.wallrider.view_wall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${at(foot)}L${at(level)}A${round} ${round} 0 0 1 ${at(steepest)}Z`}
        fill={hue(GRIP_HUE)}
        fillOpacity={0.2}
      />
      <path d={`M${at(foot)}L${at(steepest)}`} stroke={hue(GRIP_HUE)} strokeWidth={2.5} />
      <path d={`M${at(foot)}L${at(level)}`} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <rect x={foot[0]} y={0} width={width - foot[0]} height={below} fill="currentColor" fillOpacity={0.2} />
      <path d={`M${foot[0]},0V${below}`} stroke="currentColor" strokeWidth={2} />
      {seams.map((y, i) => (
        <path key={i} d={`M${foot[0]},${y.toFixed(1)}H${width}`} stroke="currentColor" strokeOpacity={0.5} />
      ))}
      <Machine leanDeg={shown.lean_deg} foot={foot} scale={scale} />
      <path d={`M${at(foot)}L${at(plane)}`} stroke={hue(BIKE_HUE)} strokeWidth={2.5} />
      <circle cx={centre[0]} cy={centre[1]} r={7} fill={hue(BIKE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      {rows.map((row, i) => (
        <g key={row.key}>
          <path d={`M12,${below + 19 + 20 * i}H36`} stroke={row.stroke} strokeWidth={3} strokeDasharray={row.dash} />
          <text x={44} y={below + 23 + 20 * i} fontSize={13} className="fill-current">
            {t(`experiments.wallrider.legend.${row.key}`, row.values)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 28, right: 348, top: 14, base: 174, fastest: 130, most: 10 } as const;
const SAMPLES = 60;

/** The push over the speed, from 10 km/h up to where it leaves the chart, in weights. */
function pushCurve(setup: Setup): [number, number][] {
  const curve: [number, number][] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const kmh = 10 + (i * (CHART.fastest - 10)) / SAMPLES;
    const load = figures({ ...setup, speed_kmh: kmh }).load_g;
    const last = curve.at(-1);
    if (load > CHART.most && last) {
      const share = (CHART.most - last[1]) / (load - last[1]);
      curve.push([last[0] + share * (kmh - last[0]), CHART.most]);
      break;
    }
    curve.push([kmh, load]);
  }
  return curve;
}

/** How hard the wall presses at each speed, and how hard it must for the tyres to carry the weight. */
export function LoadChart({ setup, shown }: { setup: Setup; shown: WallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, fastest, most } = CHART;
  const x = (kmh: number) => left + ((right - left) * kmh) / fastest;
  const y = (load: number) => base - ((base - top) * load) / most;
  const needed = 1 / setup.grip;
  const values = { grip: formatNumber(setup.grip, 2, locale), push: formatNumber(needed, 2, locale) };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.wallrider.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={top}
        width={x(shown.least_kmh) - left}
        height={base - top}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <g fontSize={12} className="fill-current">
        {[0, 2, 4, 6, 8, 10].map((load) => (
          <g key={load}>
            <path d={`M${left},${y(load)}H${right}`} stroke="currentColor" strokeOpacity={load === 0 ? 0.8 : 0.2} />
            <text x={left - 5} y={y(load) + 4} textAnchor="end">
              {load}
            </text>
          </g>
        ))}
        {[0, 20, 40, 60, 80, 100, 120].map((kmh) => (
          <text key={kmh} x={x(kmh)} y={base + 17} textAnchor="middle">
            {kmh}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 35} textAnchor="middle">
          {t("experiments.wallrider.chart.axis")}
        </text>
        <text x={44} y={base + 58}>
          {t("experiments.wallrider.chart.push")}
        </text>
        <text x={44} y={base + 77}>
          {t("experiments.wallrider.chart.needed", values)}
        </text>
      </g>
      <g fill="none" strokeWidth={2.5}>
        <path d={`M12,${base + 54}H36`} stroke={hue(BIKE_HUE)} />
        <path d={`M12,${base + 73}H36M${left},${y(needed)}H${right}`} stroke={hue(GRIP_HUE)} strokeDasharray="7 5" />
        <polyline
          points={pushCurve(setup)
            .map(([kmh, load]) => at([x(kmh), y(load)]))
            .join(" ")}
          stroke={hue(BIKE_HUE)}
        />
      </g>
      <circle
        cx={x(setup.speed_kmh)}
        cy={y(Math.min(most, shown.load_g))}
        r={6}
        fill={hue(BIKE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

/** The trick's walls: the smallest here, the fair's, and the one built for the record of 2016, m across. */
const TRICK_WALLS = [6, 10, 37.5] as const;
const TRICK = { width: 360, height: 142, cell: 120, foot: 106, road: 84, scale: 62 } as const;

/** Three walls, each ridden at its least speed: the lean is the same. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, cell, foot, road, scale } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.wallrider.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TRICK_WALLS.map((diameter_m, i) => {
        const wall = { ...start, diameter_m };
        const least = figures(wall).least_kmh;
        const there = figures({ ...wall, speed_kmh: least });
        const edge = cell * i + foot;
        return (
          <g key={diameter_m}>
            <rect x={edge} y={6} width={9} height={98} fill="currentColor" fillOpacity={0.3} />
            <path d={`M${edge},6V104`} stroke="currentColor" strokeWidth={2} />
            <Machine leanDeg={there.lean_deg} foot={[edge, road]} scale={scale} />
            <g fontSize={12} textAnchor="middle" className="fill-current">
              <text x={cell * (i + 0.5)} y={121} fontSize={14} fontWeight={700}>
                {`${formatNumber(least, 0, locale)}\u00a0km/h`}
              </text>
              <text x={cell * (i + 0.5)} y={137}>
                {t("experiments.wallrider.sweet.across", { metres: formatSig(diameter_m, locale) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
