/**
 * The drawings of the page on the wandering pole: `PoleView`, `DistanceView`, `SumView`. The page holds the state and the play,
 * `chandler-sections.tsx` the text below it. Every place drawn is the port's (`simulate/chandler.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIRST_YEAR, LAST_YEAR, MEASURED, pole, STEP_Y, type Place, type Setup } from "./simulate/chandler";
import { STAGE, VIEW_FRAME } from "./stage";

const FREE_HUE = 0;
const YEARLY_HUE = 1;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

/** The ground at the pole from above: pixels to a metre, the rings' radii, a tennis court for its size, m. */
const FIELD = { width: 360, height: 320, x: 180, y: 156, metre: 11 };
const RINGS_M = [5, 10] as const;
const COURT_M = { length: 23.77, width: 10.97 } as const;
/** How much of the way stays drawn, and the steps of the drawn curves, in years. */
const TRAIL_Y = 3;
const CURVE_Y = 0.02;

/** Greenwich is below and 90° east to the right, as on a map of the Arctic: round with the Earth is anticlockwise. */
const spotX = (at: Place) => FIELD.x + FIELD.metre * at.east_m;
const spotY = (at: Place) => FIELD.y + FIELD.metre * at.greenwich_m;
const line = (places: readonly Place[]) =>
  places.map((at) => `${spotX(at).toFixed(1)},${spotY(at).toFixed(1)}`).join(" ");

/** The measured pole at any moment, straight between two places of the series. */
function seenAt(year: number): Place {
  const at = (year - FIRST_YEAR) / STEP_Y;
  const k = Math.min(MEASURED.length - 2, Math.floor(at));
  const share = at - k;
  const mix = (a: number, b: number) => a + share * (b - a);
  const [before, after] = [MEASURED[k], MEASURED[k + 1]];
  return {
    greenwich_m: mix(before.greenwich_m, after.greenwich_m),
    east_m: mix(before.east_m, after.east_m),
    distance_m: mix(before.distance_m, after.distance_m),
  };
}

/** The model's way and the measured one over the last years up to `year`. */
function trails(setup: Setup, year: number) {
  const from = Math.max(FIRST_YEAR, year - TRAIL_Y);
  const steps = Math.floor((year - from) / CURVE_Y);
  const model = Array.from({ length: steps + 1 }, (_, k) => pole(setup, from + k * CURVE_Y));
  const seen = MEASURED.filter((_, k) => {
    const at = FIRST_YEAR + k * STEP_Y;
    return at >= from && at <= year;
  });
  return { model: [...model, pole(setup, year)], seen: [...seen, seenAt(year)] };
}

function Ground() {
  return (
    <>
      <rect
        x={FIELD.x - (FIELD.metre * COURT_M.length) / 2}
        y={FIELD.y - (FIELD.metre * COURT_M.width) / 2}
        width={FIELD.metre * COURT_M.length}
        height={FIELD.metre * COURT_M.width}
        fill="currentColor"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <g fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 4">
        {RINGS_M.map((radius) => (
          <circle key={radius} cx={FIELD.x} cy={FIELD.y} r={FIELD.metre * radius} />
        ))}
      </g>
      <path d={`M${FIELD.x - 5} ${FIELD.y}h10M${FIELD.x} ${FIELD.y - 5}v10`} stroke="currentColor" strokeWidth={1.5} />
    </>
  );
}

/** The rings' radii, drawn after the ways: these run through every place a word could stand at. */
function RingWords() {
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current" style={HALO}>
      {RINGS_M.map((radius) => (
        <text
          key={radius}
          x={FIELD.x + FIELD.metre * radius * Math.SQRT1_2 + 3}
          y={FIELD.y - FIELD.metre * radius * Math.SQRT1_2}
        >
          {`${formatNumber(radius, 0, locale)}\u00a0m`}
        </text>
      ))}
    </g>
  );
}

/** The pole's place on the ground from above, its way over the last three years: the model's and the measured one. */
export function PoleView({ setup, year }: { setup: Setup; year: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const f = (key: string) => t(`experiments.chandler.field.${key}`);
  const { model, seen } = useMemo(() => trails(setup, year), [setup, year]);
  const now = model[model.length - 1];
  const real = seen[seen.length - 1];
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={t("experiments.chandler.view_field")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground />
      <g fill="none" strokeLinejoin="round">
        <polyline points={line(seen)} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.9} />
        <polyline points={line(model)} stroke={hue(FREE_HUE)} strokeWidth={2.5} />
      </g>
      <RingWords />
      <circle cx={spotX(real)} cy={spotY(real)} r={4} fill="currentColor" />
      <circle cx={spotX(now)} cy={spotY(now)} r={6} fill={hue(FREE_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={11} className="fill-current">
        <line x1={8} x2={26} y1={12} y2={12} stroke={hue(FREE_HUE)} strokeWidth={2.5} />
        <text x={31} y={16}>
          {f("model")}
        </text>
        <line x1={8} x2={26} y1={28} y2={28} stroke="currentColor" strokeWidth={1.5} />
        <text x={31} y={32}>
          {f("measured")}
        </text>
        <text x={FIELD.x} y={FIELD.height - 8} textAnchor="middle">
          {f("greenwich")}
        </text>
        <text x={FIELD.width - 5} y={FIELD.y + 4} textAnchor="end">
          {f("east")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 190, left: 30, right: 350, top: 26, base: 152, most: 12 };
const YEAR_MARKS = [1985, 1990, 1995, 2000, 2005] as const;
const METRE_MARKS = [0, 4, 8, 12] as const;
const yearX = (year: number) =>
  CHART.left + ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * (CHART.right - CHART.left);
const metreY = (metres: number) => CHART.base - (metres / CHART.most) * (CHART.base - CHART.top);

/** How far the pole is from the middle of its way, all twenty years: the swelling and shrinking, the model's and the measured. */
export function DistanceView({ setup, year }: { setup: Setup; year: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chandler.chart.${key}`);
  const curve = useMemo(() => {
    const steps = Math.round((LAST_YEAR - FIRST_YEAR) / STEP_Y);
    return Array.from({ length: steps + 1 }, (_, k) => {
      const at = FIRST_YEAR + k / 10;
      return `${yearX(at).toFixed(1)},${metreY(pole(setup, at).distance_m).toFixed(1)}`;
    }).join(" ");
  }, [setup]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chandler.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.25}>
        {METRE_MARKS.map((metres) => (
          <line key={metres} x1={CHART.left} x2={CHART.right} y1={metreY(metres)} y2={metreY(metres)} />
        ))}
      </g>
      <line
        x1={yearX(year)}
        x2={yearX(year)}
        y1={CHART.top}
        y2={CHART.base}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <g fill="currentColor">
        {MEASURED.map((at, k) => (
          <circle key={k} cx={yearX(FIRST_YEAR + k * STEP_Y)} cy={metreY(at.distance_m)} r={1.6} />
        ))}
      </g>
      <polyline points={curve} fill="none" stroke={hue(FREE_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <g fontSize={11} className="fill-current">
        <text x={5} y={14}>
          {c("distance")}
        </text>
        {METRE_MARKS.map((metres) => (
          <text key={metres} x={CHART.left - 6} y={metreY(metres) + 4} textAnchor="end">
            {metres}
          </text>
        ))}
        {YEAR_MARKS.map((at) => (
          <text
            key={at}
            x={yearX(at)}
            y={CHART.base + 15}
            textAnchor={at === FIRST_YEAR ? "start" : at === LAST_YEAR ? "end" : "middle"}
          >
            {at}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 6} textAnchor="middle">
          {c("year")}
        </text>
      </g>
    </svg>
  );
}

const SUM = { width: 360, height: 122, metre: 18, y: 54, step: 14, together: 16, against: 200 };

/** An arrow along the line, to the right or, for a negative length, to the left. */
function Arrow({ x, y, length, hue }: { x: number; y: number; length: number; hue: string }) {
  const tip = x + length;
  const back = 7 * Math.sign(length);
  return (
    <>
      <line x1={x} x2={tip - back} y1={y} y2={y} stroke={hue} strokeWidth={4} />
      <path d={`M${tip} ${y}l${-back - Math.sign(length)} -6v12z`} fill={hue} />
    </>
  );
}

/** The two swings as arrows, once the same way and once against each other: why the circle grows wide and narrow. */
export function SumView({ setup, widest, narrowest }: { setup: Setup; widest: number; narrowest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.chandler.sweet.${key}`);
  const free = SUM.metre * setup.chandler_m;
  const yearly = SUM.metre * setup.yearly_m;
  const panels = [
    { key: "together", x: SUM.together, y: SUM.y, turn: yearly, sum: widest },
    { key: "against", x: SUM.against, y: SUM.y + SUM.step, turn: -yearly, sum: narrowest },
  ];
  return (
    <svg
      viewBox={`0 0 ${SUM.width} ${SUM.height}`}
      role="img"
      aria-label={t("experiments.chandler.view_sum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map(({ key, x, y, turn, sum }) => (
        <g key={key}>
          <Arrow x={x} y={SUM.y} length={free} hue={hue(FREE_HUE)} />
          <Arrow x={x + free} y={y} length={turn} hue={hue(YEARLY_HUE)} />
          <path
            d={`M${x} 84v6M${x} 87h${SUM.metre * sum}M${x + SUM.metre * sum} 84v6`}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <g fontSize={12} className="fill-current">
            <text x={x} y={26}>
              {w(key)}
            </text>
            <text x={x} y={108} fontWeight={600}>
              {`${formatNumber(sum, 1, locale)}\u00a0m`}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
