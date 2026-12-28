/**
 * The drawings of the liquid nitrogen's page: `FlowerView`, `ColdChart` and `VolumeView`.
 *
 * Apart from `liquidnitrogen-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `liquidnitrogen-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/liquidnitrogen.ts`); the glass, the flower's shape and the bubbles are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { course, figures, SECONDS, type Course, type NitrogenFigures, type Setup } from "./simulate/liquidnitrogen";
import { STAGE, VIEW_FRAME } from "./stage";

const LIQUID_HUE = 0;
const PETAL_HUE = 3;
const STEM_HUE = 2;
const PETAL = "rgb(214,64,104)";
const GREEN = "rgb(74,140,70)";
const FROST = "rgb(236,243,250)";
const OUTLINE = "rgb(96,110,128)";

const VIEW = { width: 360, height: 292 } as const;
/** The glass: its inside, where the liquid stands and where the flowers' heads hang. */
const GLASS = { left: 14, right: 198, top: 62, level: 100, foot: 278, head: 214 } as const;
/** The cubes on the right: their floor, middle and scale, px per centimetre of edge. */
const CUBE = { floor: 278, middle: 282, px: 2.4 } as const;
/** The edge of a cube of so many litres, cm. */
const edge = (litres: number) => 10 * Math.cbrt(litres);

/** A whole number without a minus before naught. */
const whole = (value: number, locale: string) => formatNumber(Math.round(value) || 0, 0, locale);

/** One flower head down: a tulip of three petals under its stem, each under as much frost as it has ice. */
function Flower({ x, size, setup, shown }: { x: number; size: number; setup: Setup; shown: NitrogenFigures }) {
  const thick = 1.5 * setup.stem_mm;
  const y = GLASS.head;
  const side = `M${x},${y - 24 * size} C${x - 34 * size},${y - 22 * size} ${x - 30 * size},${y + 14 * size} ${x - 20 * size},${y + 40 * size} Q${x - 4 * size},${y + 18 * size} ${x},${y - 24 * size} Z`;
  const other = `M${x},${y - 24 * size} C${x + 34 * size},${y - 22 * size} ${x + 30 * size},${y + 14 * size} ${x + 20 * size},${y + 40 * size} Q${x + 4 * size},${y + 18 * size} ${x},${y - 24 * size} Z`;
  const middle = `M${x},${y - 24 * size} C${x - 20 * size},${y - 4 * size} ${x - 14 * size},${y + 26 * size} ${x},${y + 44 * size} C${x + 14 * size},${y + 26 * size} ${x + 20 * size},${y - 4 * size} ${x},${y - 24 * size} Z`;
  const stem = { x: x - thick / 2, width: thick };
  return (
    <g>
      <rect {...stem} y={44} height={y - 22 * size - 44} fill={GREEN} />
      <rect
        {...stem}
        y={GLASS.level}
        height={y - 22 * size - GLASS.level}
        fill={FROST}
        fillOpacity={0.9 * shown.stem_ice}
      />
      {[side, other, middle].map((d) => (
        <g key={d}>
          <path d={d} fill={PETAL} />
          <path d={d} fill={FROST} fillOpacity={0.85 * shown.petals_ice} stroke={OUTLINE} strokeWidth={1} />
        </g>
      ))}
    </g>
  );
}

/** Bubbles from the petals and from the stem, each kind for as long as its part gives off heat. They rise with the clock, by a fixed stride. */
function Bubbles({ xs, setup, shown }: { xs: readonly number[]; setup: Setup; shown: NitrogenFigures }) {
  const { seconds } = setup;
  if (seconds === 0) return null;
  const petals = seconds < shown.petals_done_s ? 16 : 0;
  const stem = seconds < shown.stem_done_s ? 9 : 0;
  const rising = (count: number, from: number, wide: number, kind: string) =>
    xs.flatMap((x) =>
      Array.from({ length: count }, (_, i) => {
        const up = (seconds * 0.12 + i * 0.382) % 1;
        const cx = x + (((i * 47) % 100) / 50 - 1) * wide;
        const cy = from - up * (from - GLASS.level - 6);
        return (
          <circle
            key={`${kind}-${x}-${i}`}
            cx={Math.min(GLASS.right - 6, Math.max(GLASS.left + 6, cx))}
            cy={cy}
            r={2 + 2.4 * up}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={1.2}
          />
        );
      }),
    );
  const spread = 34 / Math.sqrt(xs.length);
  return (
    <g>
      {rising(petals, GLASS.head + 34, spread, "petals")}
      {rising(stem, GLASS.head - 30, spread / 2, "stem")}
    </g>
  );
}

/** The flowers in their glass, how cold petals and stem are, and to one scale the litre of liquid and the gas made so far. */
export function FlowerView({ setup, shown }: { setup: Setup; shown: NitrogenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.liquidnitrogen.scene.${key}`, values);
  const wide = (GLASS.right - GLASS.left) / setup.flowers;
  const xs = Array.from({ length: setup.flowers }, (_, i) => GLASS.left + wide * (i + 0.5));
  const size = [1.25, 1.1, 0.88, 0.68, 0.55][setup.flowers - 1];
  const gas = CUBE.px * edge(shown.gas_l);
  const litre = CUBE.px * edge(1);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.liquidnitrogen.view_flower")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={18} fontSize={13} className="fill-current">
        {`${w("petals")}: ${whole(shown.petals_c, locale)}\u00a0°C`}
      </text>
      <text x={14} y={36} fontSize={13} className="fill-current">
        {`${w("stem")}: ${whole(shown.stem_c, locale)}\u00a0°C`}
      </text>
      <rect
        x={GLASS.left}
        y={GLASS.level}
        width={GLASS.right - GLASS.left}
        height={GLASS.foot - GLASS.level}
        fill={hue(LIQUID_HUE)}
        fillOpacity={0.22}
      />
      {xs.map((x) => (
        <Flower key={x} x={x} size={size} setup={setup} shown={shown} />
      ))}
      <Bubbles xs={xs} setup={setup} shown={shown} />
      <line
        x1={GLASS.left}
        y1={GLASS.level}
        x2={GLASS.right}
        y2={GLASS.level}
        stroke={hue(LIQUID_HUE)}
        strokeWidth={2}
      />
      <path
        d={`M${GLASS.left},${GLASS.top} V${GLASS.foot} H${GLASS.right} V${GLASS.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <text x={CUBE.middle} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {w("liquid")}
      </text>
      <rect x={CUBE.middle - litre / 2} y={28} width={litre} height={litre} fill={hue(LIQUID_HUE)} />
      <text x={CUBE.middle} y={122} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {w("gas", { n: whole(shown.gas_l, locale) })}
      </text>
      <rect
        x={CUBE.middle - gas / 2}
        y={CUBE.floor - gas}
        width={gas}
        height={gas}
        fill={hue(LIQUID_HUE)}
        fillOpacity={0.25}
        stroke={hue(LIQUID_HUE)}
        strokeWidth={1.5}
      />
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 44, right: 346, top: 36, foot: 214, warm: 20, cold: -200 } as const;
const chartX = (seconds: number) => CHART.left + (CHART.right - CHART.left) * Math.sqrt(seconds / SECONDS[1]);
const chartY = (c: number) => CHART.top + ((CHART.foot - CHART.top) * (CHART.warm - c)) / (CHART.warm - CHART.cold);
const LINES = [
  { key: "petals", hue: PETAL_HUE, dash: undefined, legend: 44 },
  { key: "stem", hue: STEM_HUE, dash: "7 4", legend: 210 },
] as const;

/** The temperatures of petals and stem over the time, and the clock's time now. */
export function ColdChart({ setup, shown, run }: { setup: Setup; shown: NitrogenFigures; run: Course }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.liquidnitrogen.${key}`);
  const now = { petals: shown.petals_c, stem: shown.stem_c };
  const along = (times: readonly number[]) => {
    const points = times.map((s, k) => `${chartX(s).toFixed(1)},${chartY(run.temperature_c[k]).toFixed(1)}`);
    return `${points.join(" ")} ${CHART.right},${chartY(run.temperature_c[times.length - 1]).toFixed(1)}`;
  };
  const lines = { petals: along(run.petals_s), stem: along(run.stem_s) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -50, -100, -150, -200].map((c) => (
        <g key={c}>
          <line
            x1={CHART.left}
            y1={chartY(c)}
            x2={CHART.right}
            y2={chartY(c)}
            stroke="currentColor"
            strokeOpacity={c === CHART.cold ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={chartY(c) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {whole(c, locale)}
          </text>
        </g>
      ))}
      <line
        x1={chartX(setup.seconds)}
        y1={CHART.top}
        x2={chartX(setup.seconds)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {LINES.map(({ key, hue: at, dash, legend }) => (
        <g key={key}>
          <polyline points={lines[key]} fill="none" stroke={hue(at)} strokeWidth={2.5} strokeDasharray={dash} />
          <circle cx={chartX(setup.seconds)} cy={chartY(now[key])} r={4} fill={hue(at)} stroke="currentColor" />
          <line x1={legend} y1={16} x2={legend + 24} y2={16} stroke={hue(at)} strokeWidth={3} strokeDasharray={dash} />
          <text x={legend + 31} y={20} fontSize={13} className="fill-current">
            {w(`scene.${key}`)}
          </text>
        </g>
      ))}
      {[0, 2, 10, 30, 60, 90].map((s) => (
        <g key={s}>
          <line x1={chartX(s)} y1={CHART.foot} x2={chartX(s)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={chartX(s)} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {s}
          </text>
        </g>
      ))}
      <text x={195} y={CHART.height - 9} fontSize={13} textAnchor="middle" className="fill-current">
        {w("chart.axis_x")}
      </text>
    </svg>
  );
}

const VOLUME = { width: 360, height: 292, floor: 176, px: 1.85 } as const;
/** One litre, whatever the reader has poured: the page's start. */
const LITRE: Setup = { litres: 1, flowers: 1, petal_mm: 0.3, stem_mm: 5, room_m3: 30, seconds: 0 };
const BAR = { left: 12, wide: 336, y: 226, height: 16 } as const;

/** A litre of nitrogen, its gas just boiled and its gas at 20 °C as cubes to one scale; and how the heat for it falls into two parts. */
export function VolumeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.liquidnitrogen.volume.${key}`, values);
  const shown = figures(LITRE, course(LITRE));
  const cubes = [
    { key: "liquid", middle: 40, litres: 1, celsius: "\u2212196", strength: 1 },
    { key: "cold", middle: 129, litres: shown.cold_gas_l, celsius: "\u2212196", strength: 0.45 },
    { key: "warm", middle: 270, litres: shown.room_gas_l, celsius: "20", strength: 0.2 },
  ];
  const boiling = BAR.wide * (1 - shown.warming_share);
  const parts = [
    { key: "boiling", x: BAR.left, wide: boiling, hue: LIQUID_HUE, row: 262, share: 1 - shown.warming_share },
    { key: "warming", x: BAR.left + boiling, wide: BAR.wide - boiling, hue: 1, row: 281, share: shown.warming_share },
  ];
  return (
    <svg
      viewBox={`0 0 ${VOLUME.width} ${VOLUME.height}`}
      role="img"
      aria-label={t("experiments.liquidnitrogen.view_volume")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {cubes.map(({ key, middle, litres, celsius, strength }) => {
        const side = VOLUME.px * edge(litres);
        return (
          <g key={key}>
            <rect
              x={middle - side / 2}
              y={VOLUME.floor - side}
              width={side}
              height={side}
              fill={hue(LIQUID_HUE)}
              fillOpacity={strength}
              stroke={hue(LIQUID_HUE)}
              strokeWidth={1.5}
            />
            <text x={middle} y={194} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {`${w("litres", { n: whole(litres, locale) })} ${w(key === "liquid" ? "liquid" : "gas")}`}
            </text>
            <text x={middle} y={212} fontSize={13} textAnchor="middle" className="fill-current">
              {`${celsius}\u00a0°C`}
            </text>
          </g>
        );
      })}
      {parts.map((part) => (
        <g key={part.key}>
          <rect x={part.x} y={BAR.y} width={part.wide} height={BAR.height} fill={hue(part.hue)} />
          <rect x={BAR.left} y={part.row - 11} width={14} height={12} fill={hue(part.hue)} />
          <text x={BAR.left + 21} y={part.row} fontSize={13} className="fill-current">
            {`${w(part.key)}: ${whole(100 * part.share, locale)}\u00a0%`}
          </text>
        </g>
      ))}
    </svg>
  );
}
