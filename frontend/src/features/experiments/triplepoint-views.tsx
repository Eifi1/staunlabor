/**
 * The drawings of the water that boils while it freezes: `SceneView` (the dish under the bell jar, and water's diagram of pressure and
 * temperature) and `HaltView` (three runs that all stand still at the same temperature).
 *
 * Apart from `triplepoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `triplepoint-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/triplepoint.ts`); where the bubbles and the dots stand is this file's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  halt,
  MBAR_PA,
  meltingPa,
  ownPa,
  TRIPLE_K,
  TRIPLE_PA,
  ZERO_K,
  type Run,
  type Setup,
  type TriplepointFigures,
} from "./simulate/triplepoint";
import { STAGE, VIEW_FRAME } from "./stage";

const PHASES = ["ice", "liquid", "vapour"] as const;
type Phase = (typeof PHASES)[number];
const HUES: Record<Phase, number> = { ice: 0, liquid: 2, vapour: 1 };
const AIR_HUE = 4;

/** Words over a drawing's lines keep a rim of the ground's colour. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The scene in its own units: the jar on its plate with the dish, and the diagram beside it. */
const SCENE = { width: 450, height: 322 };
const JAR = { left: 26, right: 186, top: 32, plate: 192 };
const DISH = { left: 56, right: 156, floor: 184, deep: 46 };
const VALVE = { x: 128, y: 212, r: 7 };
const CHART = { left: 246, right: 440, top: 24, foot: 272 };
/** Bubbles in the water, and dots of air in the full jar and of vapour in the pumped one. */
const BUBBLES = 14;
const DOTS = 40;
const GOLDEN = 0.6180339887;

/** A pressure's figures: none after the point from a hundred on, two below ten. */
export const mbarDigits = (mbar: number) => (mbar >= 100 ? 0 : mbar >= 10 ? 1 : 2);

/** What fills the jar: air while there is some, thinning out as it is pumped, then vapour rising from the dish. */
function Gas({ run, shown }: { run: Run; shown: TriplepointFigures }) {
  const hue = useChartHue();
  const air = shown.stage === "air";
  // Of the air as many dots as its share of the start's; the vapour is far thinner than drawn, and the caption says so.
  const count = air ? Math.ceil(DOTS * Math.min(1, shown.pressure_mbar / 1013)) : DOTS / 2;
  const drift = shown.vapour_mg_s > 0 ? run.seconds / 40 : 0;
  const high = DISH.floor - DISH.deep - 58;
  return (
    <g fill={hue(air ? AIR_HUE : HUES.vapour)} data-testid={air ? "gas-air" : "gas-vapour"}>
      {Array.from({ length: count }, (_, i) => {
        const across = (0.5 + i * GOLDEN) % 1;
        const up = ((i + 0.5) / count + drift * (0.7 + 0.6 * across)) % 1;
        return (
          <circle
            key={i}
            cx={JAR.left + 20 + across * (JAR.right - JAR.left - 40)}
            cy={DISH.floor - DISH.deep - 6 - up * high}
            r={2.2}
          />
        );
      })}
    </g>
  );
}

/** The dish: the water left, its ice on top, and the bubbles while it boils. */
function Dish({ run, shown }: { run: Run; shown: TriplepointFigures }) {
  const hue = useChartHue();
  const { left, right, floor, deep } = DISH;
  const waterTop = floor - deep * shown.liquid;
  const iceTop = waterTop - deep * shown.ice;
  const boils = shown.vapour_mg_s > 0 && shown.liquid > 0.02;
  return (
    <g>
      {shown.liquid > 0.004 && (
        <rect
          data-testid="layer-liquid"
          x={left}
          y={waterTop}
          width={right - left}
          height={floor - waterTop}
          fill={hue(HUES.liquid)}
          fillOpacity={0.4}
        />
      )}
      {shown.ice > 0.004 && (
        <rect
          data-testid="layer-ice"
          x={left}
          y={iceTop}
          width={right - left}
          height={waterTop - iceTop}
          fill={hue(HUES.ice)}
          fillOpacity={0.75}
        />
      )}
      {boils && (
        <g fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1} data-testid="bubbles">
          {Array.from({ length: BUBBLES }, (_, i) => {
            const up = (i * GOLDEN + run.seconds / 30) % 1;
            const r = 1.4 + 1.8 * up;
            const room = Math.max(0, floor - waterTop - 2 * r - 2);
            return (
              <circle
                key={i}
                cx={left + 8 + ((i + 0.5) / BUBBLES) * (right - left - 16)}
                cy={floor - 1 - r - up * room}
                r={r}
              />
            );
          })}
        </g>
      )}
      <path
        d={`M${left - 2},${floor - deep - 8} V${floor + 1} H${right + 2} V${floor - deep - 8}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** The bell jar on its plate, the pipe with its valve, and what the instruments read. */
function Jar({ run, setup, shown }: { run: Run; setup: Setup; shown: TriplepointFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.triplepoint.scene.${key}`);
  const { left, right, top, plate } = JAR;
  const middle = (left + right) / 2;
  const shares: Record<Phase, number> = { ice: shown.ice, liquid: shown.liquid, vapour: shown.gone };
  const across = setup.pump ? VALVE.r : 0;
  const down = VALVE.r - across;
  return (
    <g>
      <Gas run={run} shown={shown} />
      <Dish run={run} shown={shown} />
      <path
        d={`M${left},${plate} V${top + 50} Q${left},${top} ${middle},${top} Q${right},${top} ${right},${top + 50} V${plate}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={`M${left - 10},${plate} H${right + 10}`} stroke="currentColor" strokeWidth={5} />
      <path d={`M${middle},${plate} V${VALVE.y} H${VALVE.x + 14}`} fill="none" stroke="currentColor" strokeWidth={3} />
      <circle cx={VALVE.x} cy={VALVE.y} r={VALVE.r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      {/* The handle lies along the pipe while the valve is open, across it once it is closed. */}
      <path
        d={`M${VALVE.x - across},${VALVE.y - down} L${VALVE.x + across},${VALVE.y + down}`}
        stroke="currentColor"
        strokeWidth={3}
        data-testid={setup.pump ? "valve-open" : "valve-closed"}
      />
      <text x={VALVE.x + 18} y={VALVE.y + 4} fontSize={12} className="fill-current">
        {w("pump")}
      </text>
      <text x={middle} y={20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.pressure_mbar, mbarDigits(shown.pressure_mbar), locale)} mbar`}
      </text>
      <text x={16} y={246} fontSize={16} fontWeight={600} className="fill-current">
        {`${formatNumber(shown.celsius, 2, locale)} °C`}
      </text>
      <text x={right + 10} y={246} fontSize={13} textAnchor="end" className="fill-current">
        {`${formatNumber(run.seconds / 60, 1, locale)} min`}
      </text>
      {PHASES.map((phase, i) => (
        <g key={phase}>
          <rect x={16} y={258 + 17 * i} width={10} height={10} rx={2} fill={hue(HUES[phase])} />
          <text x={32} y={267 + 17 * i} fontSize={12} className="fill-current">
            {`${w(`share_${phase}`)}: ${formatNumber(100 * shares[phase], 0, locale)} %`}
          </text>
        </g>
      ))}
    </g>
  );
}

const [COLD, WARM] = [-40, 80];
const [LOW, HIGH] = [0.1, 2000];
const xOf = (celsius: number) => CHART.left + ((celsius - COLD) / (WARM - COLD)) * (CHART.right - CHART.left);
const yOf = (mbar: number) => CHART.foot - (Math.log10(mbar / LOW) / Math.log10(HIGH / LOW)) * (CHART.foot - CHART.top);

type Point = readonly [number, number];
const path = (points: readonly Point[]) =>
  points.map(([celsius, mbar]) => `${xOf(celsius).toFixed(1)},${yOf(mbar).toFixed(1)}`).join(" L");

const TRIPLE: Point = [TRIPLE_K - ZERO_K, TRIPLE_PA / MBAR_PA];
/** The water's own pressure from `from` to `to` °C, points of the diagram. */
const own = (from: number, to: number): Point[] =>
  Array.from({ length: 41 }, (_, i): Point => {
    const celsius = from + ((to - from) * i) / 40;
    return [celsius, ownPa(celsius + ZERO_K) / MBAR_PA];
  });
const OVER_ICE = own(COLD, TRIPLE[0]);
const OVER_WATER = own(TRIPLE[0], WARM);
/** Where ice melts, a thousandth of a degree at a time up to the diagram's edge. */
const MELTS = Array.from({ length: 20 }, (_, i): Point => {
  const kelvin = TRIPLE_K - i / 1000;
  return [kelvin - ZERO_K, meltingPa(kelvin) / MBAR_PA];
}).filter(([, mbar]) => mbar <= HIGH);
const MELTS_TOP: Point = [MELTS[MELTS.length - 1][0], HIGH];
const FIELDS: Record<Phase, Point[]> = {
  ice: [...OVER_ICE, ...MELTS, MELTS_TOP, [COLD, HIGH]],
  liquid: [...OVER_WATER, [WARM, HIGH], MELTS_TOP, ...[...MELTS].reverse()],
  vapour: [[COLD, LOW], ...OVER_ICE, ...OVER_WATER, [WARM, LOW]],
};
/** Where the fields' names stand, °C and mbar. */
const NAMES: Record<Phase, Point> = { ice: [-21, 40], liquid: [40, 480], vapour: [42, 1.2] };

/** The diagram: what water is at each pressure and temperature, the way down from the start, and where the water stands. */
function Diagram({ setup, shown }: { setup: Setup; shown: TriplepointFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const start = ownPa(setup.celsius + ZERO_K) / MBAR_PA;
  return (
    <g>
      {PHASES.map((phase) => (
        <path key={phase} d={`M${path(FIELDS[phase])} Z`} fill={hue(HUES[phase])} fillOpacity={0.2} />
      ))}
      {[OVER_ICE, OVER_WATER, [...MELTS, MELTS_TOP]].map((line, i) => (
        <path key={i} d={`M${path(line)}`} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0.1, 1, 10, 100, 1000].map((mbar) => (
        <text key={mbar} x={left - 5} y={yOf(mbar) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(mbar, mbar < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={left - 5} y={top - 6} fontSize={12} textAnchor="middle" className="fill-current">
        mbar
      </text>
      {[-20, 0, 20, 40].map((celsius) => (
        <text key={celsius} x={xOf(celsius)} y={foot + 15} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={right} y={foot + 15} fontSize={12} textAnchor="end" className="fill-current">
        °C
      </text>
      <path
        d={`M${path([
          [setup.celsius, 1013.25],
          [setup.celsius, start],
        ])}`}
        stroke="currentColor"
        strokeDasharray="4 4"
        data-testid="way"
      />
      <g style={HALO} fontSize={12} textAnchor="middle">
        {PHASES.map((phase) => (
          <text key={phase} x={xOf(NAMES[phase][0])} y={yOf(NAMES[phase][1])} className="fill-current">
            {t(`experiments.triplepoint.scene.${phase}`)}
          </text>
        ))}
      </g>
      <circle cx={xOf(TRIPLE[0])} cy={yOf(TRIPLE[1])} r={7} fill="none" stroke="currentColor" />
      <text x={xOf(TRIPLE[0]) + 11} y={yOf(TRIPLE[1]) + 17} fontSize={12} className="fill-current" style={HALO}>
        {`${formatNumber(TRIPLE[0], 2, locale)} °C, ${formatNumber(TRIPLE[1], 1, locale)} mbar`}
      </text>
      <circle
        cx={xOf(shown.celsius)}
        cy={yOf(shown.pressure_mbar)}
        r={4.5}
        className="fill-current"
        data-testid="state"
      />
    </g>
  );
}

/**
 * The dish of water under the bell jar, liquid, ice and the vapour drawn off, and beside it the diagram: the dashed line is the air
 * being pumped away, the dot then runs along the curves, and the ring is the triple point.
 */
export function SceneView({ run, setup, shown }: { run: Run; setup: Setup; shown: TriplepointFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.triplepoint.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jar run={run} setup={setup} shown={shown} />
      <Diagram setup={setup} shown={shown} />
    </svg>
  );
}

/** The records in their own units: minutes across, °C up. */
const RECORD = { width: 420, height: 230, left: 40, right: 404, top: 26, foot: 194 };
const minuteX = (minutes: number) => RECORD.left + (minutes / 20) * (RECORD.right - RECORD.left);
const degreeY = (celsius: number) => RECORD.foot - ((celsius + 4) / 26) * (RECORD.foot - RECORD.top);
const LEAKS = [0.3, 0.2, 0.1] as const;
const records = () => LEAKS.map((leak, i) => ({ leak, hue: i, read: halt(leak) }));

/** Temperature over time for three amounts of heat from the room: the halt lasts for different times, at the same height. */
export function HaltView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => records(), []);
  return (
    <svg
      viewBox={`0 0 ${RECORD.width} ${RECORD.height}`}
      role="img"
      aria-label={t("experiments.triplepoint.view_halt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${RECORD.left},${RECORD.top} V${RECORD.foot} H${RECORD.right}`} fill="none" stroke="currentColor" />
      {[0, 10, 20].map((celsius) => (
        <text
          key={celsius}
          x={RECORD.left - 6}
          y={degreeY(celsius) + 4}
          fontSize={13}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={RECORD.left - 6} y={RECORD.top - 9} fontSize={13} textAnchor="end" className="fill-current">
        °C
      </text>
      {[0, 5, 10, 15].map((minutes) => (
        <text
          key={minutes}
          x={minuteX(minutes)}
          y={RECORD.foot + 17}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(minutes, 0, locale)}
        </text>
      ))}
      <text x={RECORD.right} y={RECORD.foot + 17} fontSize={13} textAnchor="end" className="fill-current">
        min
      </text>
      {lines.map(({ leak, hue: which, read }) => {
        const [seconds, celsius] = read[read.length - 1];
        return (
          <g key={leak}>
            <path
              d={`M${read.map(([s, c]) => `${minuteX(s / 60).toFixed(1)},${degreeY(c).toFixed(1)}`).join(" L")}`}
              fill="none"
              stroke={hue(which)}
              strokeWidth={2.5}
              data-testid={`record-${leak}`}
            />
            <text
              x={minuteX(seconds / 60)}
              y={degreeY(celsius) - 8}
              fontSize={13}
              textAnchor={leak === 0.1 ? "end" : "middle"}
              className="fill-current"
            >
              {formatNumber(leak, 1, locale)}
              {leak === 0.1 ? " W/K" : ""}
            </text>
          </g>
        );
      })}
      <text x={minuteX(3)} y={degreeY(0.01) + 17} fontSize={13} className="fill-current">
        {`${formatNumber(0.01, 2, locale)} °C`}
      </text>
    </svg>
  );
}
