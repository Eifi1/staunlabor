/**
 * The drawings of the page of the suitcase on the belt: `SceneView`, `SpeedChart`, `BeltsChart`.
 *
 * Apart from `conveyor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `conveyor-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/conveyor.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type ConveyorFigures, type Drop, type Moment } from "./simulate/conveyor";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const MOTION_HUE = 0;
const HEAT_HUE = 1;
const MOTOR_HUE = 2;

/** The scene in its own units. The metres are scaled so that all belts fit between the margins, with `lead` metres of belt before
 *  the drop and after the last belt's end, where the suitcase's middle stops. */
const SCENE = { width: 360, height: 244, margin: 8, lead: 0.4, belt: 98, thick: 13, bars: 158, bar: 12 } as const;
/** The suitcase in metres. */
const CASE = { long: 0.6, tall: 0.4 } as const;
/** The belts' slats, in metres apart; the narrowest belt, in units, that has room for its speed with the unit. */
const SLAT_M = 0.2;
const ROOMY = 64;

/** One belt from `from` to `to`, its slats moved on by `way` metres, its speed below it. */
function Belt({
  from,
  to,
  way,
  scale,
  speed,
}: {
  from: number;
  to: number;
  way: number;
  scale: number;
  speed: string;
}) {
  const { belt: top, thick } = SCENE;
  const [left, right] = [from + 1, to - 1];
  const first = (way % SLAT_M) * scale;
  const slats = Array.from({ length: Math.ceil((right - left) / (SLAT_M * scale)) }, (_, k) => {
    return left + first + k * SLAT_M * scale;
  }).filter((x) => x > left + 3 && x < right - 3);
  const middle = (left + right) / 2;
  return (
    <g data-testid="belt">
      <rect
        x={left}
        y={top}
        width={right - left}
        height={thick}
        rx={thick / 2}
        fill="currentColor"
        fillOpacity={0.15}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {slats.map((x, k) => (
        <line key={k} x1={x} y1={top + 1} x2={x} y2={top + 4} stroke="currentColor" strokeWidth={1} />
      ))}
      <text x={middle} y={top + thick + 16} fontSize={12} textAnchor="middle" className="fill-current">
        {speed}
      </text>
    </g>
  );
}

/** The motor's work so far, and under it what became of it, both to the scale of the whole. */
function EnergyBars({ moment, whole }: { moment: Moment; whole: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { margin, bars: top, bar } = SCENE;
  const right = SCENE.width - margin;
  const long = (joules: number) => (Math.min(joules, whole) / whole) * (right - margin);
  const says = (key: string, joules: number) =>
    t(`experiments.conveyor.scene.${key}`, { joules: formatNumber(joules, whole < 100 ? 1 : 0, locale) });
  const lower = top + 42;
  return (
    <g>
      <g fontSize={12} className="fill-current">
        <text x={margin} y={top}>
          {says("motor", moment.motor_j)}
        </text>
        <text x={margin} y={lower}>
          {says("motion", moment.motion_j)}
        </text>
        <text x={right} y={lower} textAnchor="end">
          {says("heat", moment.heat_j)}
        </text>
      </g>
      <rect x={margin} y={top + 6} width={long(moment.motor_j)} height={bar} fill={hue(MOTOR_HUE)} />
      <rect x={margin} y={lower + 6} width={long(moment.motion_j)} height={bar} fill={hue(MOTION_HUE)} />
      <rect
        data-testid="heat"
        x={margin + long(moment.motion_j)}
        y={lower + 6}
        width={long(moment.heat_j)}
        height={bar}
        fill={hue(HEAT_HUE)}
      />
      {[top + 6, lower + 6].map((y) => (
        <rect key={y} x={margin} y={y} width={right - margin} height={bar} fill="none" stroke="currentColor" />
      ))}
    </g>
  );
}

/**
 * The belts from the side and the suitcase on them, `at` seconds after it was set down; on the belt, in the heat's colour, the
 * stretch that has rubbed along the suitcase. Below, the motor's work and what became of it.
 */
export function SceneView({
  drop,
  shown,
  moment,
  at,
}: {
  drop: Drop;
  shown: ConveyorFigures;
  moment: Moment;
  at: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { lead, margin, belt: top } = SCENE;
  const end = shown.ends_m[shown.ends_m.length - 1] + lead;
  const scale = (SCENE.width - 2 * margin) / (end + lead);
  const x = (metres: number) => margin + (metres + lead) * scale;
  const [long, tall] = [CASE.long * scale, CASE.tall * scale];
  const middle = x(moment.x_m);
  const beltEnd = (k: number) => (k === drop.belts - 1 ? end : shown.ends_m[k]);
  // The rubbed stretch runs ahead of the suitcase with the belt and goes round the roller at the belt's end.
  const rubbedTo = Math.min(x(moment.x_m + moment.rubbed_m), x(beltEnd(moment.belt - 1)) - 5);
  const speed = (k: number, wide: number) => {
    const number = formatNumber((k + 1) * shown.step_m_s, 2, locale);
    return wide > ROOMY ? `${number}${NBSP}m/s` : number;
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.conveyor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={margin} y={20}>
          {`${formatNumber(at, 2, locale)}${NBSP}s`}
        </text>
        <text x={SCENE.width - margin} y={20} textAnchor="end">
          {t("experiments.conveyor.scene.case", { speed: formatNumber(moment.speed_m_s, 2, locale) })}
        </text>
      </g>
      {shown.ends_m.map((_, k) => {
        const [from, to] = [x(k === 0 ? -lead : shown.ends_m[k - 1]), x(beltEnd(k))];
        const way = (k + 1) * shown.step_m_s * at;
        return <Belt key={k} from={from} to={to} way={way} scale={scale} speed={speed(k, to - from)} />;
      })}
      {rubbedTo > middle && (
        <line
          data-testid="rubbed"
          x1={middle}
          y1={top + 6.5}
          x2={rubbedTo}
          y2={top + 6.5}
          stroke={hue(HEAT_HUE)}
          strokeWidth={5}
        />
      )}
      <g data-testid="case">
        <rect
          x={middle - long / 2}
          y={top - tall}
          width={long}
          height={tall}
          rx={3}
          fill={hue(MOTION_HUE)}
          fillOpacity={0.45}
          stroke={hue(MOTION_HUE)}
          strokeWidth={1.5}
        />
        <path
          d={`M${middle - long / 7},${top - tall} v-5 h${(2 * long) / 7} v5`}
          fill="none"
          stroke={hue(MOTION_HUE)}
          strokeWidth={2.5}
        />
      </g>
      <EnergyBars moment={moment} whole={shown.motor_j} />
    </svg>
  );
}

const CHART = { width: 360, height: 232, left: 44, right: 344, top: 46, base: 184 } as const;

/**
 * Speeds over the time of sliding: the belts' stairs above, the suitcase's straight line below. The area under a line is a way,
 * and times the friction it is an energy: under the suitcase's line its motion, between the two the heat.
 */
export function SpeedChart({ drop, shown, slid }: { drop: Drop; shown: ConveyorFigures; slid: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.conveyor.speeds.${key}`);
  const { left, right, top, base } = CHART;
  const x = (s: number) => left + (s / shown.slide_s) * (right - left);
  const y = (v: number) => base - (v / drop.speed_m_s) * (base - top);
  const part = shown.slide_s / drop.belts;
  const steps = Array.from({ length: drop.belts }, (_, k) => k);
  const point = (s: number, v: number) => `${x(s).toFixed(1)},${y(v).toFixed(1)}`;
  const legend = [
    { key: "motion", hue: MOTION_HUE, x: 168 },
    { key: "heat", hue: HEAT_HUE, x: 268 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.conveyor.view_speeds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={[point(0, 0), point(shown.slide_s, drop.speed_m_s), point(shown.slide_s, 0)].join(" ")}
        fill={hue(MOTION_HUE)}
        fillOpacity={0.35}
      />
      {steps.map((k) => {
        const [from, to] = [k * shown.step_m_s, (k + 1) * shown.step_m_s];
        return (
          <polygon
            key={k}
            points={[point(k * part, from), point(k * part, to), point((k + 1) * part, to)].join(" ")}
            fill={hue(HEAT_HUE)}
            fillOpacity={0.55}
          />
        );
      })}
      <polyline
        points={steps
          .flatMap((k) => [point(k * part, (k + 1) * shown.step_m_s), point((k + 1) * part, (k + 1) * shown.step_m_s)])
          .join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <polyline
        points={[point(0, 0), point(shown.slide_s, drop.speed_m_s)].join(" ")}
        fill="none"
        stroke={hue(MOTION_HUE)}
        strokeWidth={2.5}
      />
      <path d={`M${left},${top - 8} V${base} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <line
        x1={x(slid)}
        y1={top - 8}
        x2={x(slid)}
        y2={base}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray="4 3"
      />
      {legend.map((entry) => (
        <rect key={entry.key} x={entry.x} y={9} width={11} height={11} fill={hue(entry.hue)} fillOpacity={0.6} />
      ))}
      <g fontSize={12} className="fill-current">
        <text x={8} y={19}>
          {c("speed")}
        </text>
        {legend.map((entry) => (
          <text key={entry.key} x={entry.x + 16} y={19}>
            {c(entry.key)}
          </text>
        ))}
        <text x={left - 7} y={y(drop.speed_m_s) + 4} textAnchor="end">
          {formatNumber(drop.speed_m_s, 1, locale)}
        </text>
        <text x={left - 7} y={base + 4} textAnchor="end">
          0
        </text>
        <text x={left} y={base + 18} textAnchor="middle">
          0
        </text>
        <text x={right} y={base + 18} textAnchor="end">
          {formatNumber(shown.slide_s, 2, locale)}
        </text>
        <text x={right} y={base + 38} textAnchor="end">
          {c("time")}
        </text>
      </g>
    </svg>
  );
}

const PILES = { width: 360, height: 236, left: 20, right: 340, top: 34, base: 192, wide: 40 } as const;
const COUNTS = [1, 2, 3, 4, 5] as const;

/** The motor's work for the same suitcase and speed with one to five belts: the motion below, the heat on it, its share above. */
export function BeltsChart({ drop }: { drop: Drop }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const piles = COUNTS.map((belts) => ({ belts, shown: figures({ ...drop, belts }) }));
  const most = piles[0].shown.motor_j;
  const tall = (joules: number) => (joules / most) * (PILES.base - PILES.top);
  const pitch = (PILES.right - PILES.left) / COUNTS.length;
  return (
    <svg
      viewBox={`0 0 ${PILES.width} ${PILES.height}`}
      role="img"
      aria-label={t("experiments.conveyor.view_belts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {piles.map(({ belts, shown }, k) => {
        const middle = PILES.left + (k + 0.5) * pitch;
        const motionTop = PILES.base - tall(shown.motion_j);
        const heatTop = motionTop - tall(shown.heat_j);
        return (
          <g key={belts}>
            <rect
              x={middle - PILES.wide / 2}
              y={motionTop}
              width={PILES.wide}
              height={tall(shown.motion_j)}
              fill={hue(MOTION_HUE)}
              fillOpacity={0.6}
            />
            <rect
              x={middle - PILES.wide / 2}
              y={heatTop}
              width={PILES.wide}
              height={tall(shown.heat_j)}
              fill={hue(HEAT_HUE)}
              fillOpacity={0.8}
            />
            <g fontSize={12} textAnchor="middle" className="fill-current">
              <text x={middle} y={heatTop - 6}>
                {`${formatNumber(100 * shown.lost, 1, locale)}${NBSP}%`}
              </text>
              <text x={middle} y={PILES.base + 17}>
                {belts}
              </text>
            </g>
          </g>
        );
      })}
      <path d={`M${PILES.left},${PILES.base} H${PILES.right}`} stroke="currentColor" strokeWidth={1.2} />
      <text x={PILES.width / 2} y={PILES.base + 36} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.conveyor.belts.count")}
      </text>
    </svg>
  );
}
