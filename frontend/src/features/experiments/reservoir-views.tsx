/**
 * The drawings of the lake for a battery's page: `SceneView`, `DayChart`, `WaterView`.
 *
 * The page (`reservoir-page.tsx`) holds the state and the play,
 * `reservoir-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/reservoir.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CAR_KWH, HOUSEHOLD_KWH, kwhPerM3, STEPS, type Day, type Works } from "./simulate/reservoir";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const SUN_HUE = 3;
const LACK_HUE = 1;

/** The step of the day `hour` falls into. */
export const stepAt = (hour: number): number => Math.min(STEPS - 1, Math.max(0, Math.floor((hour * STEPS) / 24)));

/** The lake's water at `hour`, millions of m³, between two steps in proportion. */
function waterAt(day: Day, hour: number): number {
  const i = stepAt(hour);
  const part = Math.min(1, (hour * STEPS) / 24 - i);
  return day.water[i] + part * (day.water[i + 1] - day.water[i]);
}

/** Hours and minutes as a clock shows them, to five minutes. */
function clock(hour: number): string {
  const minutes = stepAt(hour) * 5;
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}

// ── the scene ────────────────────────────────────────────────────────────────

/** The scene in its own units: the ground, the upper lake's brim and bed, the pipe, the machine, the lower lake. */
const SCENE = { width: 440, height: 318, ground: 232 } as const;
const UPPER = { left: 26, right: 150, brim: 74, bed: 116, slope: 14 } as const;
const PIPE = { x1: 138, y1: 112, x2: 230, y2: 246 } as const;
const LOWER = { left: 270, right: 328, top: 238, bed: 260 } as const;
const MACHINE_R = 12;
/** How far the pipe's dashes run while the lake fills once. */
const DASHES = 600;

/** The mountain with the basin in its shoulder, and the plain with the lower lake's. */
const GROUND = [
  `M0,60 L${UPPER.left},${UPPER.brim - 6} L${UPPER.left + UPPER.slope},${UPPER.bed}`,
  `L${UPPER.right - UPPER.slope},${UPPER.bed} L${UPPER.right},${UPPER.brim - 6} L162,${UPPER.brim - 6}`,
  `L250,${SCENE.ground} L${LOWER.left - 6},${SCENE.ground} L${LOWER.left},${LOWER.bed}`,
  `L${LOWER.right},${LOWER.bed} L${LOWER.right + 6},${SCENE.ground} L${SCENE.width},${SCENE.ground}`,
  `L${SCENE.width},268 L0,268 Z`,
].join(" ");

/** The sun on its way from six to eighteen o'clock; behind the mountain at first. */
function Sun({ hour }: { hour: number }) {
  const hue = useChartHue();
  const way = (hour - 6) / 12;
  if (way <= 0 || way >= 1) return null;
  return (
    <circle cx={215 + 205 * way} cy={SCENE.ground - 8 - 185 * Math.sin(Math.PI * way)} r={11} fill={hue(SUN_HUE)} />
  );
}

/** Both lakes, the upper as full as it is. */
function Lakes({ fill }: { fill: number }) {
  const hue = useChartHue();
  const { left, right, brim, bed, slope } = UPPER;
  const top = bed - (bed - brim) * fill;
  const in_ = (slope * (bed - top)) / (bed - brim + 6);
  const water = `M${left + slope - in_},${top} L${right - slope + in_},${top} L${right - slope},${bed} L${left + slope},${bed} Z`;
  return (
    <g fill={hue(WATER_HUE)} fillOpacity={0.6}>
      {fill > 0.002 && <path d={water} />}
      <rect x={LOWER.left} y={LOWER.top} width={LOWER.right - LOWER.left} height={LOWER.bed - LOWER.top} />
    </g>
  );
}

/** The pipe with its water running the way the lake's level goes, the machine, and an arrow. */
function PipeAndMachine({ works, fill, flow }: { works: Works; fill: number; flow: number }) {
  const hue = useChartHue();
  const wide = 5 + works.pipe_m;
  const { x1, y1, x2, y2 } = PIPE;
  const [mx, my] = [x2 + 8, y2 + 4];
  const line = `M${x1},${y1} L${x2},${y2} L${mx},${my} L${LOWER.left + 4},${my}`;
  return (
    <g fill="none">
      <path d={line} stroke="currentColor" strokeWidth={wide + 3} strokeLinejoin="round" />
      <path d={line} stroke={hue(WATER_HUE)} strokeWidth={wide} strokeLinejoin="round" />
      <path
        d={line}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        strokeDasharray="6 12"
        strokeDashoffset={DASHES * fill}
      />
      <circle cx={mx} cy={my} r={MACHINE_R} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
      <path d={`M${mx - 7},${my} h14 M${mx},${my - 7} v14`} stroke="currentColor" strokeWidth={2} />
      {flow !== 0 && (
        <path
          d="M0,15 V-15 M-6,-7 L0,-15 L6,-7"
          transform={`translate(${flow > 0 ? 212 : 214} 186) rotate(${flow > 0 ? -34 : 146})`}
          stroke="currentColor"
          strokeWidth={2.5}
        />
      )}
    </g>
  );
}

/** Three houses, as many of their windows lit as there is electricity for, and beside them what generates it. */
function Town({ works, lit }: { works: Works; lit: number }) {
  const hue = useChartHue();
  const y = SCENE.ground;
  const houses = [338, 358, 378];
  const windows = houses.flatMap((x, h) =>
    Array.from({ length: 6 }, (_, k) => ({ x: x + 3 + 7 * (k % 2), y: y - 32 + 9 * Math.floor(k / 2), at: h + 3 * k })),
  );
  return (
    <g stroke="currentColor" fill="var(--bg-surface-2)">
      {houses.map((x) => (
        <path
          key={x}
          d={`M${x},${y} V${y - 36} L${x + 8.5},${y - 46} L${x + 17},${y - 36} V${y} Z`}
          strokeWidth={1.5}
        />
      ))}
      {windows.map((w) => (
        <rect
          key={`${w.x},${w.y}`}
          x={w.x}
          y={w.y}
          width={4.5}
          height={5.5}
          strokeWidth={0.5}
          fill={w.at < Math.ceil(lit * windows.length - 1e-6) ? hue(SUN_HUE) : "var(--bg-surface-2)"}
        />
      ))}
      {works.source === "sun" ? (
        <g strokeWidth={1.5}>
          <path
            d={`M404,${y - 4} L414,${y - 20} H436 L426,${y - 4} Z M410,${y - 12} H431 M415,${y - 4} L425,${y - 20}`}
          />
          <path d={`M415,${y - 4} V${y}`} />
        </g>
      ) : (
        <path d={`M404,${y} Q412,${y - 24} 407,${y - 44} H431 Q426,${y - 24} 434,${y} Z`} strokeWidth={1.5} />
      )}
    </g>
  );
}

/** One number under the scene with its word above it. */
function Reading({
  x,
  anchor,
  word,
  value,
}: {
  x: number;
  anchor: "start" | "middle" | "end";
  word: string;
  value: string;
}) {
  return (
    <g textAnchor={anchor} fontSize={13} className="fill-current">
      <text x={x} y={286}>
        {word}
      </text>
      <text x={x} y={304} fontWeight={700}>
        {value}
      </text>
    </g>
  );
}

/**
 * The plant at one moment of its day: the upper lake as full as it is, the
 * water in the pipe on its way up or down, the town with its windows lit as far
 * as the electricity goes, what generates it, and the three numbers of the moment.
 */
export function SceneView({ works, day, hour, days }: { works: Works; day: Day; hour: number; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.reservoir.play.${key}`, o);
  const i = stepAt(hour);
  const fill = waterAt(day, hour) / works.volume_mm3;
  const flow = day.flow[i];
  const mw = (n: number) => `${formatNumber(n, 0, locale)} MW`;
  const way = flow > 0 ? "going_up" : flow < 0 ? "going_down" : "standing";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.reservoir.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {works.source === "sun" && <Sun hour={hour} />}
      <path d={GROUND} fill="var(--bg-surface-2)" />
      <path d={GROUND} fill="currentColor" fillOpacity={0.16} stroke="currentColor" strokeWidth={1.5} />
      <Lakes fill={fill} />
      <PipeAndMachine works={works} fill={fill} flow={flow} />
      <Town works={works} lit={1 - day.missing[i] / day.used[i]} />
      <path d={`M10,${UPPER.brim + 6} V246 M5,${UPPER.brim + 6} h10 M5,246 h10`} stroke="currentColor" fill="none" />
      <g fontSize={13} className="fill-current">
        <text x={18} y={176}>
          {`${formatNumber(works.head_m, 0, locale)} m`}
        </text>
        <text x={8} y={20} fontWeight={700}>
          {p("clock", { day: String(days), time: clock(hour) })}
        </text>
        <text x={(UPPER.left + UPPER.right) / 2} y={UPPER.brim - 14} textAnchor="middle">
          {`${formatNumber(100 * fill, 0, locale)} %`}
        </text>
      </g>
      <Reading x={8} anchor="start" word={p("made_word")} value={mw(day.made[i])} />
      <Reading x={SCENE.width / 2} anchor="middle" word={p("used_word")} value={mw(day.used[i])} />
      <Reading
        x={SCENE.width - 8}
        anchor="end"
        word={p(way)}
        value={`${formatNumber(Math.abs(flow), 1, locale)} m³/s`}
      />
    </svg>
  );
}

// ── the day ──────────────────────────────────────────────────────────────────

/** The chart's frame: the hours across, the power above, the lake's level below. */
const CHART = { width: 420, height: 258, left: 42, right: 410, top: 48, base: 154, high: 174, low: 228 } as const;
const chartX = (hour: number) => CHART.left + (hour / 24) * (CHART.right - CHART.left);

/** Boxes one step wide from one power to another, as one path. */
function boxes(day: Day, y: (mw: number) => number, span: (i: number) => [number, number]): string {
  const wide = (chartX(24 / STEPS) - CHART.left).toFixed(2);
  return day.used
    .map((_, i) => {
      const [from, to] = span(i);
      if (to - from < 1e-6) return "";
      return `M${chartX((i * 24) / STEPS).toFixed(2)},${y(to).toFixed(2)}h${wide}V${y(from).toFixed(2)}h-${wide}Z`;
    })
    .join("");
}

/** What the lake takes and gives in step `i`, from which power to which. */
function throughLake(day: Day, i: number): [number, number] {
  const { made, used, missing, spilled } = day;
  return made[i] >= used[i] ? [used[i], made[i] - spilled[i]] : [made[i], used[i] - missing[i]];
}

/** What no lake takes or gives in step `i`: left over at the top, not covered at the top. */
function notCovered(day: Day, i: number): [number, number] {
  const { made, used, missing, spilled } = day;
  return made[i] >= used[i] ? [made[i] - spilled[i], made[i]] : [used[i] - missing[i], used[i]];
}

function Key({ x, y, fill, line, word }: { x: number; y: number; fill?: string; line?: string; word: string }) {
  return (
    <g>
      {fill ? (
        <rect x={x} y={y - 8} width={14} height={9} fill={fill} fillOpacity={0.55} />
      ) : (
        <line x1={x} y1={y - 4} x2={x + 14} y2={y - 4} stroke={line} strokeWidth={2.5} />
      )}
      <text x={x + 19} y={y} fontSize={11} className="fill-current">
        {word}
      </text>
    </g>
  );
}

/** The whole day at a glance: generated and used, between them what goes through the lake, and its level. */
export function DayChart({ works, day, hour }: { works: Works; day: Day; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.reservoir.chart.${key}`);
  const { left, right, top, base, high, low } = CHART;
  const most = Math.max(...day.used, ...day.made);
  const y = (mw: number) => base - (mw / most) * (base - top);
  const level = (water: number) => low - (water / works.volume_mm3) * (low - high);
  const curve = (values: number[]) =>
    values.map((v, i) => `${chartX(((i + 0.5) * 24) / STEPS).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const water = day.water.map((v, i) => `L${chartX((i * 24) / STEPS).toFixed(1)},${level(v).toFixed(1)}`).join("");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.reservoir.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Key x={8} y={16} line={hue(SUN_HUE)} word={word("made")} />
      <Key x={216} y={16} line="currentColor" word={word("used")} />
      <Key x={8} y={32} fill={hue(WATER_HUE)} word={word("lake")} />
      <Key x={216} y={32} fill={hue(LACK_HUE)} word={word("lost")} />
      <path d={boxes(day, y, (i) => throughLake(day, i))} fill={hue(WATER_HUE)} fillOpacity={0.4} />
      <path d={boxes(day, y, (i) => notCovered(day, i))} fill={hue(LACK_HUE)} fillOpacity={0.55} />
      <polyline points={curve(day.made)} fill="none" stroke={hue(SUN_HUE)} strokeWidth={2.5} />
      <polyline points={curve(day.used)} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d={`M${left},${low}${water}L${right},${low}Z`} fill={hue(WATER_HUE)} fillOpacity={0.5} />
      <g stroke="currentColor">
        <path d={`M${left},${top} V${base} H${right} M${left},${high} V${low} H${right}`} fill="none" />
        <line x1={left} y1={high} x2={right} y2={high} strokeDasharray="3 3" strokeOpacity={0.6} />
        <line x1={chartX(hour)} y1={top} x2={chartX(hour)} y2={low} strokeWidth={1.5} />
      </g>
      <g fontSize={11} className="fill-current">
        <g textAnchor="end">
          <text x={left - 4} y={top + 4}>
            {formatNumber(most, 0, locale)}
          </text>
          <text x={left - 4} y={(top + base) / 2 + 4}>
            MW
          </text>
          <text x={left - 4} y={base + 3}>
            0
          </text>
          <text x={left - 4} y={high + 6}>
            100 %
          </text>
          <text x={left - 4} y={low + 2}>
            0 %
          </text>
        </g>
        {/* Rimmed in the ground's colour: the line of the hour runs behind it. */}
        <text x={left + 5} y={high - 5} stroke="var(--bg-surface-2)" strokeWidth={4} paintOrder="stroke">
          {word("level")}
        </text>
        {[0, 6, 12, 18, 24].map((h) => (
          <text key={h} x={chartX(h)} y={low + 14} textAnchor="middle">
            {h}
          </text>
        ))}
        <text x={right} y={CHART.height - 4} textAnchor="end">
          {word("hours")}
        </text>
      </g>
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

/** The trick's drawing: units per metre, the floor, where a person and three cubes of water stand. */
const CUBES = { width: 380, height: 196, metre: 26, floor: 136, person: 20, middles: [68, 160, 298] } as const;
const PERSON_M = 1.7;

/** One cube of water, its front face `side` metres wide, drawn a little from above. */
function Cube({ middle, side }: { middle: number; side: number }) {
  const hue = useChartHue();
  const { metre, floor } = CUBES;
  const a = side * metre;
  const back = 0.3 * a;
  const x = middle - (a + back) / 2;
  const y = floor - a;
  return (
    <g fill={hue(WATER_HUE)} stroke={hue(WATER_HUE)} strokeWidth={1.5} strokeLinejoin="round">
      <rect x={x} y={y} width={a} height={a} fillOpacity={0.35} />
      <path d={`M${x},${y} l${back},${-back} h${a} l${-back},${back} Z`} fillOpacity={0.2} />
      <path d={`M${x + a},${y} l${back},${-back} v${a} l${-back},${back} Z`} fillOpacity={0.5} />
    </g>
  );
}

/** How much water it takes, `headM` up, for a kilowatt-hour or so, a household's day and an electric car. */
export function WaterView({ headM }: { headM: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { metre, floor, person, middles } = CUBES;
  const each = kwhPerM3(headM);
  const cubes = [
    { kwh: each, digits: 2, word: null },
    { kwh: HOUSEHOLD_KWH / 365, digits: 1, word: t("experiments.reservoir.trick.household") },
    { kwh: CAR_KWH, digits: 0, word: t("experiments.reservoir.trick.car") },
  ];
  const tall = PERSON_M * metre;
  return (
    <svg
      viewBox={`0 0 ${CUBES.width} ${CUBES.height}`}
      role="img"
      aria-label={t("experiments.reservoir.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={4} y1={floor} x2={CUBES.width - 4} y2={floor} stroke="currentColor" />
      <g className="fill-current">
        <circle cx={person} cy={floor - tall + 5} r={5} />
        <path
          d={`M${person - 7},${floor - tall + 12} h14 v15 h-3 V${floor} h-3 v-14 h-2 V${floor} h-3 V${floor - tall + 27} h-3 Z`}
        />
      </g>
      {cubes.map(({ kwh, digits, word }, i) => (
        <g key={middles[i]} textAnchor="middle" fontSize={12} className="fill-current">
          <Cube middle={middles[i]} side={Math.cbrt(kwh / each)} />
          <text x={middles[i]} y={floor + 17}>
            {`${formatNumber(kwh / each, kwh / each > 20 || i === 0 ? 0 : 1, locale)} m³`}
          </text>
          <text x={middles[i]} y={floor + 33} fontWeight={700}>
            {`${formatNumber(kwh, digits, locale)} kWh`}
          </text>
          {word && (
            <text x={middles[i]} y={floor + 50} fontSize={11}>
              {word}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
