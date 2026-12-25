/**
 * The drawings of the page of gold's origin: `ChartView`, `EndView`, `TrickView`, and how a nucleus and a time are written.
 *
 * Apart from `goldorigin-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `goldorigin-sections.tsx` the text below it. Every number drawn is the port's (`simulate/goldorigin.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ELEMENTS,
  GOLD_ATOMS,
  GOLD_MB,
  IRON_Z,
  MERCURY_ATOMS,
  MERCURY_MB,
  YEAR_S,
  slowShare,
  type Cell,
  type Shower,
  type Track,
} from "./simulate/goldorigin";
import { STAGE, VIEW_FRAME } from "./stage";

const WAY_HUE = 0;
const NUCLEUS_HUE = 3;
const GOLD_Z = 79;
const GOLD_N = 118;

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** Ten to the power of a whole number, as one writes it. */
export function powerText(power: number): string {
  return `10${[...String(Math.round(power))].map((digit) => SUPERSCRIPTS[Number(digit)]).join("")}`;
}

/** A nucleus by its element and its number of nucleons, as "Au-197". */
export function nuclideText(z: number, n: number): string {
  return `${ELEMENTS[z - IRON_Z].symbol}-${z + n}`;
}

/** A time in the unit that suits it, two digits; days and years are words of the reader's language. */
export function useTimeParts(): (seconds: number) => { value: number; digits: number; unit: string } {
  const { t } = useTranslation();
  const units: [number, string][] = [
    [YEAR_S, t("experiments.goldorigin.play.years")],
    [86_400, t("experiments.goldorigin.play.days")],
    [3600, "h"],
    [60, "min"],
    [1, "s"],
    [1e-3, "ms"],
    [1e-6, "µs"],
    [1e-9, "ns"],
  ];
  return (seconds) => {
    const [size, unit] = units.find(([least]) => seconds >= least) ?? units[4];
    const value = Number((seconds / size).toPrecision(2));
    return { value, digits: value > 0 && value < 10 ? 1 : 0, unit };
  };
}

/** The same as one text, its space unbroken. */
export function useTimeText(): (seconds: number) => string {
  const locale = useLocale();
  const parts = useTimeParts();
  return (seconds) => {
    const { value, unit } = parts(seconds);
    return `${formatSig(value, locale, 2)}\u00a0${unit}`;
  };
}

/** The chart of nuclei in its own units: a square a nucleus, neutrons to the right, protons up. */
const CHART = { width: 560, height: 336, left: 26, bottom: 292, cell: 4.8, n: 28, z: 26 };
/** The closed shells of neutrons, and between which protons their lines are drawn. */
const SHELLS = [
  { n: 50, from: 26, to: 42 },
  { n: 82, from: 44, to: 68 },
  { n: 126, from: 58, to: 83 },
];
const chartX = (n: number) => CHART.left + (n - CHART.n) * CHART.cell;
const chartY = (z: number) => CHART.bottom - (z - CHART.z + 1) * CHART.cell;

/** What never changes: how far nuclei had been seen, the shells' lines, and the nuclei that last. */
function Valley() {
  const { cell, bottom } = CHART;
  return (
    <g>
      {ELEMENTS.map((element, i) => (
        <rect
          key={element.symbol}
          x={chartX(element.first)}
          y={chartY(IRON_Z + i)}
          width={(element.seen - element.first + 1) * cell}
          height={cell}
          fill="currentColor"
          opacity={0.13}
        />
      ))}
      {SHELLS.map(({ n, from, to }) => (
        <g key={n}>
          <line
            x1={chartX(n + 0.5)}
            y1={chartY(from) + cell}
            x2={chartX(n + 0.5)}
            y2={chartY(to)}
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.6}
          />
          <text x={chartX(n + 0.5)} y={bottom + 16} fontSize={14} textAnchor="middle" className="fill-current">
            {n}
          </text>
        </g>
      ))}
    </g>
  );
}

function Lasting() {
  const { cell } = CHART;
  return (
    <g fill="currentColor">
      {ELEMENTS.flatMap((element, i) =>
        element.half_lives_s.map((life, k) =>
          life === Infinity ? (
            <rect
              key={`${element.symbol}-${k}`}
              x={chartX(element.first + k) + 0.9}
              y={chartY(IRON_Z + i) + 0.9}
              width={cell - 1.8}
              height={cell - 1.8}
            />
          ) : null,
        ),
      )}
    </g>
  );
}

/** All nuclei between iron and bismuth, the way the shower takes them, and one nucleus on it after `step` steps. */
export function ChartView({
  shower,
  cells,
  way,
  step,
  time,
}: {
  shower: Shower;
  cells: readonly Cell[];
  way: Track;
  step: number;
  time: string;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, cell, left, bottom } = CHART;
  const c = (key: string) => t(`experiments.goldorigin.chart.${key}`);
  const right = chartX(136);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.goldorigin.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Valley />
      <g fill={hue(WAY_HUE)}>
        {cells.map(({ z, n, share }) => (
          <rect
            key={`${z}-${n}`}
            x={chartX(n)}
            y={chartY(z)}
            width={cell}
            height={cell}
            opacity={0.2 + 0.8 * Math.min(1, share)}
          />
        ))}
      </g>
      <Lasting />
      <circle
        cx={chartX(GOLD_N + 0.5)}
        cy={chartY(GOLD_Z) + cell / 2}
        r={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={chartX(GOLD_N) - 34} y={24} fontSize={18} fontWeight={600} textAnchor="end" className="fill-current">
        {c("gold")}
      </text>
      <line
        x1={chartX(GOLD_N) - 30}
        y1={19}
        x2={chartX(GOLD_N + 0.5) - 7}
        y2={chartY(GOLD_Z)}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <circle
        cx={chartX(way.n[step] + 0.5)}
        cy={chartY(way.z[step]) + cell / 2}
        r={5.5}
        fill={hue(NUCLEUS_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <text x={left} y={26} fontSize={16} className="fill-current">
        {`↑ ${c("protons")}`}
      </text>
      <text x={right} y={bottom + 36} fontSize={16} textAnchor="end" className="fill-current">
        {`${c("neutrons")} →`}
      </text>
      <text x={left} y={bottom + 16} fontSize={16} className="fill-current">
        {c("iron")}
      </text>
      <text x={right} y={246} fontSize={18} textAnchor="end" className="fill-current">
        {`${powerText(shower.power)} ${c("per_cm3")}`}
      </text>
      <text x={right} y={274} fontSize={22} fontWeight={600} textAnchor="end" className="fill-current">
        {time}
      </text>
    </svg>
  );
}

/** The window round the end, in nuclei and in its own units. */
const END = { width: 360, height: 216, columns: 10, rows: 6, cell: 34, left: 10, top: 6 };

/** The last nuclei large enough to read: what the way passes, what lasts, and where the nucleus is. */
export function EndView({ cells, way, step }: { cells: readonly Cell[]; way: Track; step: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const endZ = way.z[way.z.length - 1];
  const endN = way.n[way.n.length - 1];
  const lowZ = Math.min(endZ - 3, IRON_Z + ELEMENTS.length - END.rows);
  const lowN = endN - 3;
  const shares = new Map(cells.map(({ z, n, share }) => [`${z}-${n}`, share]));
  const places = Array.from({ length: END.rows * END.columns }, (_, i) => ({
    z: lowZ + Math.floor(i / END.columns),
    n: lowN + (i % END.columns),
  }));
  const x = (n: number) => END.left + (n - lowN) * END.cell;
  const y = (z: number) => END.top + (lowZ + END.rows - 1 - z) * END.cell;
  const here = { z: way.z[step], n: way.n[step] };
  const inside =
    here.z >= lowZ && here.z < lowZ + END.rows && here.n >= lowN && here.n < lowN + END.columns ? here : null;
  return (
    <svg
      viewBox={`0 0 ${END.width} ${END.height}`}
      role="img"
      aria-label={t("experiments.goldorigin.view_end")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {places.map(({ z, n }) => {
        const element = ELEMENTS[z - IRON_Z] as (typeof ELEMENTS)[number] | undefined;
        const share = shares.get(`${z}-${n}`);
        const lasts = element?.half_lives_s[n - element.first] === Infinity;
        if (!element || (share === undefined && !lasts)) return null;
        return (
          <g key={`${z}-${n}`}>
            <rect
              x={x(n) + 1.5}
              y={y(z) + 1.5}
              width={END.cell - 3}
              height={END.cell - 3}
              rx={3}
              fill={share === undefined ? "none" : hue(WAY_HUE)}
              fillOpacity={0.08 + 0.32 * Math.min(1, share ?? 0)}
              stroke="currentColor"
              strokeWidth={lasts ? 2 : 0.6}
            />
            <text x={x(n) + END.cell / 2} y={y(z) + 16} fontSize={13} textAnchor="middle" className="fill-current">
              {element.symbol}
            </text>
            <text x={x(n) + END.cell / 2} y={y(z) + 27} fontSize={10} textAnchor="middle" className="fill-current">
              {z + n}
            </text>
          </g>
        );
      })}
      {inside && (
        <rect
          x={x(inside.n)}
          y={y(inside.z)}
          width={END.cell}
          height={END.cell}
          rx={4}
          fill="none"
          stroke={hue(NUCLEUS_HUE)}
          strokeWidth={3}
        />
      )}
    </svg>
  );
}

/** The trick's drawing: two bars, how fast a nucleus catches neutrons times how many of it there are. */
const TRICK = { width: 330, height: 142, left: 12, right: 318, bar: 20, mercury: 32, gold: 88 };

export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.goldorigin.trick.${key}`);
  const share = slowShare();
  const whole = TRICK.right - TRICK.left;
  const product = (name: string, mb: number, atoms: number, digits: number) =>
    `${c(name)}: ${formatNumber(mb, 0, locale)} × ${formatNumber(atoms, 3, locale)} = ${formatNumber(mb * atoms, digits, locale)}`;
  const percent = (value: number) => `${formatNumber(100 * value, 0, locale)}\u00a0%`;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.goldorigin.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={TRICK.left} y={TRICK.mercury - 8} fontSize={12} className="fill-current">
        {product("mercury", MERCURY_MB, MERCURY_ATOMS, 0)}
      </text>
      <rect x={TRICK.left} y={TRICK.mercury} width={whole * share} height={TRICK.bar} fill={hue(WAY_HUE)} />
      <text x={TRICK.left} y={TRICK.gold - 8} fontSize={12} className="fill-current">
        {product("gold", GOLD_MB, GOLD_ATOMS, 0)}
      </text>
      <rect
        x={TRICK.left}
        y={TRICK.gold}
        width={whole}
        height={TRICK.bar}
        fill={hue(NUCLEUS_HUE)}
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <rect x={TRICK.left} y={TRICK.gold} width={whole * share} height={TRICK.bar} fill={hue(WAY_HUE)} />
      <text x={TRICK.left} y={TRICK.gold + TRICK.bar + 17} fontSize={12} className="fill-current">
        {`${c("slow")}: ${percent(share)}`}
      </text>
      <text x={TRICK.right} y={TRICK.gold + TRICK.bar + 17} fontSize={12} textAnchor="end" className="fill-current">
        {`${c("fast")}: ${percent(1 - share)}`}
      </text>
    </svg>
  );
}
