/**
 * The drawings of the page on the car on its way: `SceneView`, `EnergyChart`, `TrickView`.
 * The page holds the state and the play, `cruising-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/cruising.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { airN, costs, figures, tyresN, type Car } from "./simulate/cruising";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the air, the tyres, what runs besides; the drive's loss is grey. */
const AIR_HUE = 0;
const TYRES_HUE = 1;
const AUX_HUE = 2;
/** Words that may lie on a line keep the frame's colour round them. */
const ON_LINE = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;
/** The scales, kWh for 100 km: the everyday one, and one for a storm or a crawl with the heating on. */
const SCALES: readonly { most: number; ticks: readonly number[] }[] = [
  { most: 40, ticks: [0, 10, 20, 30, 40] },
  { most: 110, ticks: [0, 20, 40, 60, 80, 100] },
];
const scaleFor = (total: number) => SCALES[total <= SCALES[0].most ? 0 : 1];

/** The four parts of the bar and the chart, in the order they are stacked. Where the wind pushes, it
 *  takes its share off the tyres' part, so the whole keeps its length. */
function useParts() {
  const hue = useChartHue();
  return (car: Car) => {
    const c = costs(car);
    return [
      {
        key: "tyres",
        kwh: c.tyres_kwh,
        drawn: c.tyres_kwh + Math.min(0, c.air_kwh),
        fill: hue(TYRES_HUE),
        opacity: 0.8,
      },
      { key: "air", kwh: c.air_kwh, drawn: Math.max(0, c.air_kwh), fill: hue(AIR_HUE), opacity: 0.8 },
      { key: "drive", kwh: c.drive_kwh, drawn: c.drive_kwh, fill: "currentColor", opacity: 0.3 },
      { key: "aux", kwh: c.aux_kwh, drawn: c.aux_kwh, fill: hue(AUX_HUE), opacity: 0.8 },
    ];
  };
}

/** The scene in its own units: the road, the car's middle, the rows under it, the bar. */
const SCENE = { width: 560, height: 330, ground: 184, cx: 290, bar: 240, left: 20, right: 540 } as const;
/** The car drawn stands for this drag area; one with more is drawn higher. */
const DRAWN_M2 = 0.65;
/** The streaks: how high over the road each row runs, how long one is, how far to the next. */
const ROWS = [20, 45, 70, 98, 130] as const;
const STREAK = { length: 36, gap: 90 } as const;
const DASH = 40;
const WHEEL = 16;

const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** How high a streak runs at `x`: over the road, and lifted over the car. */
function streakY(x: number, row: number, tall: number): number {
  const lift = 80 * tall * smooth((440 - x) / 90) * smooth((x - 120) / 110);
  return SCENE.ground - Math.hypot(row, lift);
}

/** The air as the car meets it: streaks that pass over it, `way` along. */
function Streaks({ way, tall }: { way: number; tall: number }) {
  const hue = useChartHue();
  const wide = Math.ceil((SCENE.width + 2 * STREAK.gap) / STREAK.gap) * STREAK.gap;
  return (
    <g fill="none" stroke={hue(AIR_HUE)} strokeWidth={2} strokeLinecap="round" aria-hidden>
      {ROWS.flatMap((row, k) =>
        Array.from({ length: wide / STREAK.gap }, (_, i) => {
          const at = i * STREAK.gap + k * 37 - way;
          const x = (((at % wide) + wide) % wide) - STREAK.gap;
          const points = [0, 1, 2, 3, 4].map((j) => {
            const px = x + (j / 4) * STREAK.length;
            return `${px.toFixed(1)},${streakY(px, row, tall).toFixed(1)}`;
          });
          return <polyline key={`${row}:${i}`} points={points.join(" ")} strokeOpacity={0.75} />;
        }),
      )}
    </g>
  );
}

/** The car from the side, driving to the right, its body as tall as its drag area is large. */
function CarDrawing({ way, tall }: { way: number; tall: number }) {
  const { ground } = SCENE;
  const turn = way / WHEEL;
  return (
    <g>
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: SCENE.width / DASH + 1 }, (_, i) => {
        const x = i * DASH - (((way % DASH) + DASH) % DASH);
        return <line key={i} x1={x} y1={ground + 7} x2={x + 18} y2={ground + 7} stroke="currentColor" opacity={0.5} />;
      })}
      <g transform={`translate(0 ${ground - 12}) scale(1 ${tall})`}>
        <path
          d="M190 0 L190 -26 Q191 -34 200 -38 L222 -56 Q228 -60 240 -61 L288 -61 Q300 -61 310 -55 L340 -34 Q372 -30 384 -22 Q391 -16 391 0 Z"
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2.5}
        />
        <path
          d="M208 -36 L227 -52 Q231 -55 241 -55 L262 -55 L262 -36 Z M269 -36 L269 -55 L287 -55 Q297 -55 305 -50 L325 -36 Z"
          fill="currentColor"
          opacity={0.25}
        />
      </g>
      {[228, 352].map((x) => (
        <g key={x}>
          <circle
            cx={x}
            cy={ground - WHEEL}
            r={WHEEL - 2}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={5}
          />
          {[0, 1, 2, 3, 4].map((k) => {
            const angle = turn + (k * 2 * Math.PI) / 5;
            return (
              <line
                key={k}
                x1={x}
                y1={ground - WHEEL}
                x2={x + 11 * Math.cos(angle)}
                y2={ground - WHEEL + 11 * Math.sin(angle)}
                stroke="currentColor"
                strokeWidth={2}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** What 100 km cost as one bar of four parts, with a legend of the parts under it. */
function CostBar({ car, total }: { car: Car; total: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { most, ticks } = scaleFor(total);
  const parts = useParts()(car);
  const wide = SCENE.right - SCENE.left;
  const kwh = (v: number) => `${formatNumber(v, 1, locale)} kWh`;
  return (
    <g>
      <text x={SCENE.left} y={SCENE.bar - 7} fontSize={14} fontWeight={700} className="fill-current">
        {`${t("experiments.cruising.play.bar")} ${kwh(total)}`}
      </text>
      {parts.map(({ key, kwh: amount, drawn, fill, opacity }, k) => {
        const from = parts.slice(0, k).reduce((sum, part) => sum + part.drawn, 0);
        const lx = SCENE.left + (k % 2) * 265;
        const ly = SCENE.bar + 52 + Math.floor(k / 2) * 20;
        return (
          <g key={key}>
            <rect
              x={SCENE.left + (from / most) * wide}
              y={SCENE.bar}
              width={(drawn / most) * wide}
              height={18}
              fill={fill}
              opacity={opacity}
            />
            <rect x={lx} y={ly - 10} width={11} height={11} fill={fill} opacity={opacity} />
            <text x={lx + 16} y={ly} fontSize={14} className="fill-current">
              {`${t(`experiments.cruising.play.part.${key}`)} ${kwh(amount)}`}
            </text>
          </g>
        );
      })}
      <line x1={SCENE.left} y1={SCENE.bar + 18} x2={SCENE.right} y2={SCENE.bar + 18} stroke="currentColor" />
      {ticks.map((v) => (
        <text
          key={v}
          x={SCENE.left + (v / most) * wide}
          y={SCENE.bar + 32}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {v}
        </text>
      ))}
    </g>
  );
}

/**
 * The car from the side with the road and the air running past, each at its own speed (`road` and
 * `air`, how far they have come), the two speeds, and what 100 km cost as a bar.
 */
export function SceneView({ car, road, air }: { car: Car; road: number; air: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(car);
  const tall = Math.sqrt(car.drag_m2 / DRAWN_M2);
  const speed = (v: number) => `${formatNumber(Math.abs(v), 0, locale)} km/h`;
  const wind = t(`experiments.cruising.play.${shown.air_km_h < 0 ? "air_behind" : "air_ahead"}`);
  const row = { y: 208, fontSize: 14, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cruising.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Streaks way={air} tall={tall} />
      <CarDrawing way={road} tall={tall} />
      <text x={SCENE.left} {...row}>
        {`${t("experiments.cruising.play.car")} ${speed(car.speed_km_h)}`}
      </text>
      <text x={SCENE.right} textAnchor="end" {...row}>
        {`${wind} ${speed(shown.air_km_h)}`}
      </text>
      <CostBar car={car} total={shown.total_kwh} />
    </svg>
  );
}

/** The charts' frame, in their own units; the speeds they show. */
const CHART = { width: 320, height: 200, left: 36, right: 308, base: 160, top: 26, from: 10, to: 160 } as const;
const SPEEDS = Array.from({ length: 76 }, (_, i) => CHART.from + i * 2);
const speedX = (v: number) => CHART.left + ((v - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
const LABEL = { fontSize: 11, className: "fill-current" } as const;

/** The axes both charts share: the speeds along the foot, the amount's name at the top. */
function Axes({ amount, speed }: { amount: string; speed: string }) {
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[10, 40, 70, 100, 130, 160].map((v) => (
        <text key={v} x={speedX(v)} y={CHART.base + 14} textAnchor="middle" {...LABEL}>
          {v}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 29} textAnchor="end" {...LABEL}>
        {speed}
      </text>
      <text x={6} y={13} {...LABEL}>
        {amount}
      </text>
    </g>
  );
}

/** What 100 km cost over the speed, the bar's four parts stacked, with a line at the car's speed. */
export function EnergyChart({ car }: { car: Car }) {
  const { t } = useTranslation();
  const clip = useId();
  const partsOf = useParts();
  const word = (key: string) => t(`experiments.cruising.chart.${key}`);
  const total = figures(car).total_kwh;
  const { most, ticks } = scaleFor(total);
  const y = (kwh: number) => CHART.base - (kwh / most) * (CHART.base - CHART.top);
  const stacks = SPEEDS.map((speed_km_h) => {
    let sum = 0;
    return partsOf({ ...car, speed_km_h }).map(({ key, fill, opacity, drawn }) => {
      const from = sum;
      sum += drawn;
      return { key, fill, opacity, from, to: sum };
    });
  });
  const point = (i: number, kwh: number) => `${speedX(SPEEDS[i]).toFixed(1)},${y(kwh).toFixed(1)}`;
  const here = speedX(car.speed_km_h);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cruising.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {stacks[0].map(({ key, fill, opacity }, k) => {
          const upper = stacks.map((stack, i) => point(i, stack[k].to));
          const lower = stacks.map((stack, i) => point(i, stack[k].from)).reverse();
          return <polygon key={key} points={[...upper, ...lower].join(" ")} fill={fill} opacity={opacity} />;
        })}
        <line x1={here} y1={CHART.top} x2={here} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
        <circle cx={here} cy={y(total)} r={4} fill="currentColor" />
      </g>
      {ticks.map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 4} textAnchor="end" {...LABEL}>
          {v}
        </text>
      ))}
      <Axes amount={word("energy")} speed={word("speed")} />
    </svg>
  );
}

/** The most force the trick's chart shows, N, and its height with the two rows of the legend. */
const TRICK = { most: 800, height: 236 } as const;

/** The two forces over the speed for the page's car in still air: the tyres' level, the air's curve
 *  with its fourfold from 50 to 100 km/h, and where the two meet. */
export function TrickView({ car }: { car: Car }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.cruising.trick.${key}`);
  const at = (speed_km_h: number) => ({ ...car, speed_km_h, wind_km_h: 0 });
  const y = (force: number) => CHART.base - (force / TRICK.most) * (CHART.base - CHART.top);
  const equal = figures(at(car.speed_km_h)).equal_km_h;
  const curves = [
    { key: "tyres", force: tyresN, stroke: hue(TYRES_HUE) },
    { key: "air", force: airN, stroke: hue(AIR_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.cruising.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {curves.map(({ key, force, stroke }, k) => (
        <g key={key}>
          <polyline
            points={SPEEDS.map((v) => `${speedX(v).toFixed(1)},${y(force(at(v))).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={stroke}
            strokeWidth={2.5}
          />
          <line x1={10} y1={206 + k * 15} x2={30} y2={206 + k * 15} stroke={stroke} strokeWidth={2.5} />
          <text x={36} y={210 + k * 15} {...LABEL}>
            {word(key)}
          </text>
        </g>
      ))}
      {[50, 100].map((v) => (
        <g key={v}>
          <circle cx={speedX(v)} cy={y(airN(at(v)))} r={4} fill={hue(AIR_HUE)} />
          <text x={speedX(v) + 7} y={y(airN(at(v))) + 9} {...ON_LINE} {...LABEL}>
            {`${formatNumber(airN(at(v)), 0, locale)} N`}
          </text>
        </g>
      ))}
      {equal !== null && (
        <g>
          <circle cx={speedX(equal)} cy={y(tyresN(car))} r={5.5} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={speedX(equal)} y={y(tyresN(car)) - 12} textAnchor="end" fontWeight={700} {...ON_LINE} {...LABEL}>
            {`${formatNumber(equal, 0, locale)} km/h`}
          </text>
        </g>
      )}
      {[0, 200, 400, 600, 800].map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 4} textAnchor="end" {...LABEL}>
          {v}
        </text>
      ))}
      <Axes amount={word("force")} speed={t("experiments.cruising.chart.speed")} />
    </svg>
  );
}
