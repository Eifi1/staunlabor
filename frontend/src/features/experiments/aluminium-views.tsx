/**
 * The drawings of the metal that current sets free: `CellView` (the cell cut open, `CellLegend` its colours), `EnergyView` (what a kilogram takes,
 * beside melting an old one) and `CansView` (one new can, and the old ones its energy would melt).
 *
 * Apart from `aluminium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `aluminium-sections.tsx` the text below it. Every number drawn is the port's (`simulate/aluminium.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, LEAST_KWH, MELT_KWH, MODERN, type AluminiumFigures, type Cell } from "./simulate/aluminium";
import { STAGE, VIEW_FRAME } from "./stage";

const METAL_HUE = 0;
const NEED_HUE = 1;
const HEAT_HUE = 3;

/** The scene in its own units: the vessel's inside, the bath's surface, the floor the metal lies on, a centimetre's height. */
const SCENE = { width: 420, height: 308 };
const VESSEL = { left: 40, right: 360, rim: 104, bath: 118, floor: 262, base: 284, wall: 12 };
const PER_CM = 12;
/** The metal's height at the start, how far it rises and the carbon wastes, and the metal and the carbon that takes. */
const METAL = { start: 22, rise: 24, waste: 14, mostKg: 4100, mostCarbonKg: 1370 };
/** The two blocks of carbon, their height when new, and where the gas goes up beside each. */
const BLOCKS = [
  { x: 66, gas: 53 },
  { x: 224, gas: 347 },
] as const;
const BLOCK = { width: 110, height: 114 };
/** The gas: bubbles under each block, and how many of their ways one hour is. */
const BUBBLES = [0, 1, 2, 3, 4, 5];
const WAYS_PER_H = 0.6;
const BUS_Y = 14;
const WIRE_X = 396;

/** A bubble under a block, `part` of its way done: outwards along the block, then up to the bath's surface. */
function bubbleAt(mid: number, gas: number, y: number, part: number): readonly [number, number] {
  const across = Math.abs(gas - mid);
  const way = part * (across + y - VESSEL.bath);
  if (way < across) return [mid + Math.sign(gas - mid) * way, y];
  return [gas, y - (way - across)];
}

/** The wire from the carbon through the source to the vessel's floor, and which way the electrons go. */
function Wire() {
  const arrow = (y: number) => `M${WIRE_X - 5},${y - 7} L${WIRE_X},${y} L${WIRE_X + 5},${y - 7}`;
  return (
    <g>
      <path
        d={`M${VESSEL.right - 20},${BUS_Y + 4} L${WIRE_X},${BUS_Y + 4} L${WIRE_X},273 L${VESSEL.right + VESSEL.wall},273`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <path d={`${arrow(94)} ${arrow(232)}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect
        x={380}
        y={128}
        width={32}
        height={52}
        rx={4}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={18} textAnchor="middle" className="fill-current">
        <text x={WIRE_X} y={147}>
          +
        </text>
        <text x={WIRE_X} y={173}>
          −
        </text>
      </g>
      <text x={WIRE_X - 8} y={78} fontSize={13} textAnchor="end" className="fill-current">
        e⁻
      </text>
    </g>
  );
}

/** What the colours stand for: under the drawing, where words of any length have room. */
function Legend({ entries }: { entries: { key: string; words: string; colour: string; opacity: number }[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {entries.map(({ key, words, colour, opacity }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
            <rect x={0.5} y={0.5} width={11} height={11} fill={colour} fillOpacity={opacity} stroke="currentColor" />
          </svg>
          {words}
        </li>
      ))}
    </ul>
  );
}

/**
 * The cell cut open: two blocks of carbon in the glowing bath, the liquid metal below. The metal rises with the hours, the
 * carbon wastes away below, and the blocks follow the metal so that their distance stays as set. A smaller distance is drawn
 * smaller in proportion; nothing else is to scale.
 */
export function CellView({ cell, shown, hours }: { cell: Cell; shown: AluminiumFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, rim, bath, floor, base, wall } = VESSEL;
  const done = Math.min(1, shown.metal_kg / METAL.mostKg);
  const metal = floor - METAL.start - METAL.rise * done;
  const face = metal - cell.gap_cm * PER_CM;
  const top = face - BLOCK.height + METAL.waste * Math.min(1, shown.carbon_kg / METAL.mostCarbonKg);
  const middle = (left + right) / 2;
  const foot = `${formatNumber(hours, 1, locale)} h · ${formatNumber(shown.metal_kg, 0, locale)} kg Al`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.aluminium.view_cell")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={bath} width={right - left} height={metal - bath} fill={hue(HEAT_HUE)} fillOpacity={0.35} />
      <rect x={left} y={metal} width={right - left} height={floor - metal} fill={hue(METAL_HUE)} fillOpacity={0.6} />
      <path
        d={`M${left - wall},${rim} L${left},${rim} L${left},${floor} L${right},${floor} L${right},${rim} L${right + wall},${rim} L${right + wall},${base} L${left - wall},${base} Z`}
        className="fill-current"
        fillOpacity={0.75}
      />
      <rect x={left + 20} y={BUS_Y} width={right - left - 40} height={8} className="fill-current" />
      {BLOCKS.map(({ x, gas }) => (
        <g key={x}>
          <rect x={x + BLOCK.width / 2 - 4} y={BUS_Y + 8} width={8} height={top - BUS_Y - 8} className="fill-current" />
          <rect x={x} y={top} width={BLOCK.width} height={face - top} className="fill-current" fillOpacity={0.75} />
          {BUBBLES.map((i) => {
            const part = (hours * WAYS_PER_H + i / BUBBLES.length) % 1;
            const [cx, cy] = bubbleAt(x + BLOCK.width / 2, gas, face + 6, part);
            return <circle key={i} cx={cx} cy={cy} r={4} className="fill-surface" stroke="currentColor" />;
          })}
        </g>
      ))}
      <line x1={176} x2={224} y1={face} y2={face} stroke="currentColor" strokeDasharray="4 3" />
      <line x1={middle} x2={middle} y1={face + 1} y2={metal - 1} stroke="currentColor" strokeWidth={2} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={middle} y={face - 7}>{`${formatNumber(cell.gap_cm, 1, locale)} cm`}</text>
        <text x={middle} y={base + 17}>
          {foot}
        </text>
      </g>
      <Wire />
    </svg>
  );
}

/** The cell's colours in words, under the drawing; the preview goes without. */
export function CellLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <Legend
      entries={[
        { key: "carbon", words: t("experiments.aluminium.parts.carbon"), colour: "currentColor", opacity: 0.75 },
        { key: "bath", words: t("experiments.aluminium.parts.bath"), colour: hue(HEAT_HUE), opacity: 0.35 },
        { key: "metal", words: t("experiments.aluminium.parts.metal"), colour: hue(METAL_HUE), opacity: 0.6 },
        { key: "gas", words: t("experiments.aluminium.parts.gas"), colour: "none", opacity: 1 },
      ]}
    />
  );
}

/** The bars in their own units: kilowatt-hours a kilogram, past the most the sliders give (22.1). */
const BAR = { width: 360, height: 142, left: 12, right: 348, most: 24, h: 22 };

/** What a kilogram takes in the cell as set, the unavoidable part and the heat; under it, on the same scale, melting an old one. */
export function EnergyView({ shown }: { shown: AluminiumFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, most, h } = BAR;
  const x = (kwh: number) => left + (kwh / most) * (right - left);
  const words = (key: string, kwh?: string) => t(`experiments.aluminium.energy.${key}`, { kwh });
  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${BAR.width} ${BAR.height}`}
        role="img"
        aria-label={t("experiments.aluminium.view_energy")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <g fontSize={12} className="fill-current">
          <text x={left} y={16}>
            {words("cell", formatNumber(shown.kwh_per_kg, 1, locale))}
          </text>
          <text x={left} y={64}>
            {words("melt", formatNumber(MELT_KWH, 2, locale))}
          </text>
        </g>
        <rect x={left} y={22} width={x(LEAST_KWH) - left} height={h} fill={hue(NEED_HUE)} />
        <rect x={x(LEAST_KWH)} y={22} width={x(shown.kwh_per_kg) - x(LEAST_KWH)} height={h} fill={hue(HEAT_HUE)} />
        <rect x={left} y={70} width={x(MELT_KWH) - left} height={h} fill={hue(METAL_HUE)} />
        <line x1={left} x2={right} y1={98} y2={98} stroke="currentColor" />
        <g fontSize={11} className="fill-current">
          {[0, 5, 10, 15, 20].map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} x2={x(tick)} y1={98} y2={103} stroke="currentColor" />
              <text x={x(tick)} y={116} textAnchor={tick === 0 ? "start" : "middle"}>
                {formatNumber(tick, 0, locale)}
              </text>
            </g>
          ))}
          <text x={right} y={133} textAnchor="end">
            {words("axis")}
          </text>
        </g>
      </svg>
      <Legend
        entries={[
          { key: "need", words: words("need"), colour: hue(NEED_HUE), opacity: 1 },
          { key: "heat", words: words("heat"), colour: hue(HEAT_HUE), opacity: 1 },
        ]}
      />
    </div>
  );
}

/** A can, its top left corner at (x, y). */
function Can({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) {
  return (
    <g stroke="currentColor">
      <rect x={x} y={y} width={w} height={h} rx={w / 6} fill={fill} fillOpacity={0.5} />
      <line x1={x + w / 8} x2={x + w - w / 8} y1={y + h / 8} y2={y + h / 8} />
    </g>
  );
}

const CANS = { width: 360, height: 160, columns: 10, left: 124, top: 14, stepX: 23, stepY: 28 };

/** One can's metal out of alumina, and as many cans' metal as the same energy would at best melt again. */
export function CansView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const count = Math.round(figures(MODERN, 0).melts);
  const { columns, left, top, stepX, stepY } = CANS;
  return (
    <svg
      viewBox={`0 0 ${CANS.width} ${CANS.height}`}
      role="img"
      aria-label={t("experiments.aluminium.view_cans")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Can x={38} y={40} w={32} h={54} fill={hue(NEED_HUE)} />
      {Array.from({ length: count }, (_, i) => (
        <Can
          key={i}
          x={left + (i % columns) * stepX}
          y={top + Math.floor(i / columns) * stepY}
          w={14}
          h={23}
          fill={hue(METAL_HUE)}
        />
      ))}
      <line x1={108} x2={108} y1={12} y2={148} stroke="currentColor" strokeOpacity={0.4} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={54} y={147}>
          {t("experiments.aluminium.cans.fresh")}
        </text>
        <text x={234} y={147}>
          {t("experiments.aluminium.cans.old", { cans: String(count) })}
        </text>
      </g>
    </svg>
  );
}
