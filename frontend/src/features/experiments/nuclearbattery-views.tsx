/**
 * The drawings of the page about Voyager's generators: `ProbeView` and `PowerChart`.
 *
 * Apart from `nuclearbattery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `nuclearbattery-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/nuclearbattery.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PANEL_M2, READINGS, YEARS, figures, type NuclearbatteryFigures, type Setup } from "./simulate/nuclearbattery";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A power with two or three digits: kilowatts from a thousand watts on. */
export function powerText(watts: number, locale: string): string {
  if (watts >= 1000) return `${formatNumber(watts / 1000, 1, locale)}${NBSP}kW`;
  return `${formatNumber(watts, watts < 1 ? 2 : watts < 10 ? 1 : 0, locale)}${NBSP}W`;
}

export function areaText(m2: number, locale: string): string {
  return `${formatNumber(m2, m2 < 100 ? 1 : 0, locale)}${NBSP}m²`;
}

/** Sunlight, W/m²: two digits after the point where it is faint. */
function sunlightText(wM2: number, locale: string): string {
  return `${formatNumber(wM2, wM2 < 1 ? 2 : wM2 < 100 ? 1 : 0, locale)}${NBSP}W/m²`;
}

/** The scene in its own units: the way at the top, the generators at the left and the panel at the right, each over its lamps. */
const SCENE = { width: 360, height: 340, way: 54, centre: 165, left: 92, right: 268 } as const;
/** The way's scale: every step of the same length multiplies the distance, from 1 to 250 au. */
const WAY = { x: 50, long: 282, most: 250 } as const;
/** Lamps of 10 W each, ten to a row. */
const LAMPS = { count: 50, row: 10, watts: 10, top: 274, gap: 14.5, down: 13, r: 4.6 } as const;
const GLOW = "#f59e0b";
const EMBER = "#ef4444";

const LINE = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" } as const;

const wayX = (au: number) => WAY.x + (Math.log(au) / Math.log(WAY.most)) * WAY.long;

/** The Sun, the orbits passed, and the probe on its way. */
function Way({ au }: { au: number }) {
  const { t } = useTranslation();
  const orbits = [
    { key: "earth", au: 1 },
    { key: "jupiter", au: 5.2 },
    { key: "neptune", au: 30 },
  ];
  const y = SCENE.way;
  return (
    <g>
      <circle cx={18} cy={y} r={9} fill={GLOW} />
      <path d={`M32,${y} H344`} {...LINE} strokeOpacity={0.4} />
      {orbits.map((orbit) => (
        <g key={orbit.key}>
          <circle cx={wayX(orbit.au)} cy={y} r={3.5} fill="currentColor" />
          <text x={wayX(orbit.au)} y={y + 20} fontSize={12} textAnchor="middle" className="fill-current">
            {t(`experiments.nuclearbattery.scene.${orbit.key}`)}
          </text>
        </g>
      ))}
      {/* The probe: its dish towards the Sun, a boom behind it. */}
      <g data-testid="probe" transform={`translate(${wayX(au).toFixed(2)} ${y})`} stroke="var(--text-primary)">
        <path d="M-7,-22 q9,8 0,16 M-3,-14 h14 M4,-14 v14" fill="none" strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** One generator cut open: the plutonium glowing in the middle, the couples around it, the fins that give the rest away. */
function Generator({ warm }: { warm: number }) {
  const couples = Array.from({ length: 12 }, (_, k) => k * 30);
  return (
    <g transform={`translate(${SCENE.left} ${SCENE.centre})`}>
      <circle r={22} fill={EMBER} fillOpacity={0.25 + 0.75 * warm} />
      {couples.map((turn) => (
        <g key={turn} transform={`rotate(${turn})`} strokeWidth={4}>
          <path d="M-3,-25 v-13" stroke="var(--text-primary)" />
          <path d="M3,-25 v-13" stroke="currentColor" strokeOpacity={0.6} />
        </g>
      ))}
      <circle r={41} {...LINE} />
      {couples.map((turn) => (
        <path key={turn} d="M0,-41 v-11" transform={`rotate(${turn})`} {...LINE} />
      ))}
    </g>
  );
}

/** The solar panel, its area to scale with itself, and the sunlight that falls on it, paler farther out. */
function Panel({ area, light }: { area: number; light: number }) {
  const wide = 144 * Math.sqrt(area / PANEL_M2[1]);
  const [x, y, high] = [SCENE.right - wide / 2, SCENE.centre - wide / 4 + 8, wide / 2];
  const columns = [1, 2, 3, 4, 5].map((k) => `M${x + (k * wide) / 6},${y} v${high}`);
  const rows = [1, 2].map((k) => `M${x},${y + (k * high) / 3} h${wide}`);
  return (
    <g>
      {[-48, -24, 0, 24, 48].map((dx) => (
        <path
          key={dx}
          d={`M${SCENE.right + dx},110 v18 m-4,-5 l4,5 l4,-5`}
          {...LINE}
          stroke={GLOW}
          strokeOpacity={Math.max(0.1, light ** 0.3)}
        />
      ))}
      <rect x={x} y={y} width={wide} height={high} fill="#1d4ed8" stroke="currentColor" />
      <path d={[...columns, ...rows].join(" ")} fill="none" stroke="#93c5fd" strokeWidth={0.8} />
    </g>
  );
}

/** Fifty lamps of 10 W: as many burn as the power feeds, the last one in part. */
function Lamps({ centre, watts, testId }: { centre: number; watts: number; testId: string }) {
  const left = centre - ((LAMPS.row - 1) * LAMPS.gap) / 2;
  return (
    <g data-testid={testId}>
      {Array.from({ length: LAMPS.count }, (_, k) => {
        const lit = Math.min(1, Math.max(0, watts / LAMPS.watts - k));
        return (
          <circle
            key={k}
            data-lit={lit > 0 ? "yes" : "no"}
            cx={left + (k % LAMPS.row) * LAMPS.gap}
            cy={LAMPS.top + Math.floor(k / LAMPS.row) * LAMPS.down}
            r={LAMPS.r}
            fill={GLOW}
            fillOpacity={lit}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        );
      })}
    </g>
  );
}

/** A column's words: its name above, what it takes in and what it gives below the drawing. */
function Words({ centre, name, takes, gives }: { centre: number; name: string; takes: string; gives: string }) {
  return (
    <g textAnchor="middle">
      <text x={centre} y={101} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={centre} y={236} fontSize={12} className="fill-current">
        {takes}
      </text>
      <text x={centre} y={258} fontSize={16} fontWeight={600} fill="var(--text-primary)">
        {gives}
      </text>
    </g>
  );
}

/** Where the probe is, and what its generators and a solar panel give there. */
export function ProbeView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.nuclearbattery.scene.${key}`, values);
  const shown = figures(setup);
  const launch = figures({ ...setup, years: 0 });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.nuclearbattery.view_probe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={20} fontSize={13} className="fill-current">
        {s("after", { years: formatNumber(setup.years, 1, locale) })}
      </text>
      <text x={346} y={20} fontSize={13} textAnchor="end" fill="var(--text-primary)">
        {`${formatNumber(shown.distance_au, 1, locale)}${NBSP}au`}
      </text>
      <Way au={shown.distance_au} />
      <Generator warm={shown.heat_w / launch.heat_w} />
      <Panel area={setup.panel_m2} light={shown.sunlight_w_m2 / launch.sunlight_w_m2} />
      <Words
        centre={SCENE.left}
        name={s("generators")}
        takes={s("heat", { heat: powerText(shown.heat_w, locale) })}
        gives={powerText(shown.electric_w, locale)}
      />
      <Words
        centre={SCENE.right}
        name={s("panel", { area: `${formatNumber(setup.panel_m2, 0, locale)}${NBSP}m²` })}
        takes={s("sunlight", { light: sunlightText(shown.sunlight_w_m2, locale) })}
        gives={powerText(shown.panel_w, locale)}
      />
      <Lamps centre={SCENE.left} watts={shown.electric_w} testId="generator-lamps" />
      <Lamps centre={SCENE.right} watts={shown.panel_w} testId="panel-lamps" />
    </svg>
  );
}

/** The chart in its own units: years along, watts up. */
const CHART = { width: 360, height: 250, left: 44, right: 344, top: 32, base: 200, most: 500 } as const;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;
/** The years the lines are drawn at: closer together at the start, where the panel's falls. */
const DRAWN = Array.from({ length: 241 }, (_, k) => YEARS[1] * (k / 240) ** 2);

const along = (years: number) => CHART.left + (years / YEARS[1]) * (CHART.right - CHART.left);
const up = (watts: number) => CHART.base - (Math.min(watts, CHART.most) / CHART.most) * (CHART.base - CHART.top);

function trace(setup: Setup, power: (f: NuclearbatteryFigures) => number): string {
  const points = DRAWN.map((years) => [years, power(figures({ ...setup, years }))] as const);
  // Above the scale nothing is drawn: the panel's line comes in from the top.
  return points
    .filter(([, watts]) => watts <= CHART.most)
    .map(([years, watts], k) => `${k ? "L" : "M"}${along(years).toFixed(1)},${up(watts).toFixed(1)}`)
    .join(" ");
}

function ChartScales() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.nuclearbattery.chart.${key}`);
  return (
    <g fontSize={12} className="fill-current">
      {[0, 100, 200, 300, 400, 500].map((watts) => (
        <g key={watts}>
          <path d={`M${CHART.left},${up(watts)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={up(watts) + 4} textAnchor="end">
            {formatNumber(watts, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60].map((years) => (
        <text key={years} x={along(years)} y={CHART.base + 17} textAnchor="middle">
          {formatNumber(years, 0, locale)}
        </text>
      ))}
      <text x={8} y={18}>
        {c("up")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 38} textAnchor="middle">
        {c("along")}
      </text>
    </g>
  );
}

/** The power over sixty years: the generators', the panel's, what the decay alone would leave, and Voyager's own readings. */
export function PowerChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.nuclearbattery.chart.${key}`);
  const shown = figures(setup);
  const ageing = setup.couples === "ageing";
  const fresh: Setup = { ...setup, couples: "fresh" };
  const shownAt36 = figures({ ...setup, years: 36 }).electric_w;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.nuclearbattery.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartScales />
      <path d={`M${along(setup.years)},${CHART.top} V${CHART.base}`} stroke="var(--text-primary)" strokeOpacity={0.5} />
      {ageing && (
        <path
          d={trace(fresh, (f) => f.electric_w)}
          fill="none"
          stroke={hue(0)}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      )}
      <path d={trace(setup, (f) => f.electric_w)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <path d={trace(setup, (f) => f.panel_w)} fill="none" stroke={hue(2)} strokeWidth={2.5} />
      {READINGS.map(([years, watts]) => (
        <circle
          key={years}
          cx={along(years)}
          cy={up(watts)}
          r={4}
          fill="var(--bg-surface-2)"
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      ))}
      <circle cx={along(setup.years)} cy={up(shown.electric_w)} r={5} fill={hue(0)} />
      {shown.panel_w <= CHART.most && (
        <circle cx={along(setup.years)} cy={up(shown.panel_w)} r={5} fill={hue(2)} data-testid="panel-dot" />
      )}
      <g fontSize={12} fill="var(--text-primary)" {...HALO}>
        {/* Above the upper line stands its name; below the lower one, clear of the readings, the generators' while they age. */}
        <text x={along(42)} y={up(figures({ ...fresh, years: 30 }).electric_w + 12)} textAnchor="middle">
          {c(ageing ? "fresh" : "generators")}
        </text>
        {ageing && (
          <text x={along(36)} y={up(shownAt36 - 78)} textAnchor="middle">
            {c("generators")}
          </text>
        )}
        <text x={along(11)} y={up(62)}>
          {c("panel")}
        </text>
      </g>
    </svg>
  );
}
