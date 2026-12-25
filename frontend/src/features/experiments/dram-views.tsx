/**
 * The drawings of the forgetting memory's page: `MemoryView`, `LeakChart`, `WeakChart`. The page (`dram-page.tsx`) holds the
 * state and the play, `dram-sections.tsx` the text below it. Every number drawn is the port's (`simulate/dram.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELLS_32GB, COLUMNS, fullCells, level, ROWS, weakCells, type Memory } from "./simulate/dram";
import { STAGE, VIEW_FRAME } from "./stage";

/** A cell read as full, and one read as empty although it was written full. */
const FULL_HUE = 2;
const LOST_HUE = 3;

/** A span of time in the unit that suits `scale` (the time itself, unless a clock runs up to it). */
export function duration(seconds: number, locale: string, scale = seconds): string {
  if (scale < 1) return `${formatNumber(seconds * 1000, 0, locale)}\u00a0ms`;
  const [value, unit] = scale < 120 ? [seconds, "s"] : [seconds / 60, "min"];
  const most = scale < 120 ? scale : scale / 60;
  return `${formatNumber(value, most < 100 ? 1 : 0, locale)}\u00a0${unit}`;
}

/** The scene in its own units: at the left the cells, at the right the weakest one enlarged. */
const SCENE = { width: 560, height: 300 };
const GRID = { x: 34, y: 36, pitch: 30, cell: 24 };
const BIG = { x: 408, y: 66, width: 84, height: 180 };

/** One cell as a vessel, filled as far as its charge. */
function Vessel({ x, y, size, charge }: { x: number; y: number; size: number; charge: number | null }) {
  const hue = useChartHue();
  const lost = charge !== null && charge < 0.5;
  const height = (charge ?? 0) * size;
  return (
    <>
      {charge !== null && (
        <rect
          x={x}
          y={y + size - height}
          width={size}
          height={height}
          fill={hue(lost ? LOST_HUE : FULL_HUE)}
          fillOpacity={0.85}
        />
      )}
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        fill="none"
        stroke={lost ? hue(LOST_HUE) : "currentColor"}
        strokeOpacity={charge === null ? 0.25 : 1}
        strokeWidth={lost ? 2 : 1}
      />
    </>
  );
}

/** The weakest cell enlarged, with the half that decides. */
function Weakest({ charge }: { charge: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const middle = BIG.x + BIG.width / 2;
  const half = BIG.y + BIG.height / 2;
  return (
    <>
      <text x={middle} y={BIG.y - 14} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.dram.scene.weakest")}
      </text>
      <rect
        x={BIG.x}
        y={BIG.y + BIG.height * (1 - charge)}
        width={BIG.width}
        height={BIG.height * charge}
        fill={hue(charge < 0.5 ? LOST_HUE : FULL_HUE)}
        fillOpacity={0.85}
      />
      <rect
        x={BIG.x}
        y={BIG.y}
        width={BIG.width}
        height={BIG.height}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={BIG.x - 8} y1={half} x2={BIG.x + BIG.width + 8} y2={half} stroke="currentColor" strokeDasharray="5 4" />
      <text x={BIG.x + BIG.width + 12} y={half + 5} fontSize={14} className="fill-current">
        {`${formatNumber(50, 0, locale)}\u00a0%`}
      </text>
      <text x={middle} y={BIG.y + BIG.height + 24} fontSize={16} textAnchor="middle" className="fill-current">
        {`${formatNumber(100 * charge, 0, locale)}\u00a0%`}
      </text>
    </>
  );
}

/**
 * The memory at the time `t` after the heart was written: every cell a vessel as full as its charge, the row last refreshed
 * marked (`sweep`, where the refreshes come slowly enough to be followed), and the weakest cell enlarged.
 */
export function MemoryView({
  memory,
  t: now,
  clock,
  sweep,
}: {
  memory: Memory;
  t: number;
  clock: string;
  sweep: boolean;
}) {
  const { t } = useTranslation();
  const cells = useMemo(() => fullCells(), []);
  const full = useMemo(() => new Set(cells), [cells]);
  const done = Math.floor((now / memory.interval_s) * ROWS);
  const row = memory.power && sweep && done > 0 ? (done - 1) % ROWS : null;
  const s = (key: string) => t(`experiments.dram.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dram.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={GRID.x} y={23} fontSize={14} fontWeight={600} className="fill-current">
        {`${s(memory.power ? "on" : "off")} · ${clock}`}
      </text>
      {row !== null && (
        <path
          d={`M${GRID.x - 20},${GRID.y + row * GRID.pitch + 4} l12,8 l-12,8 z`}
          fill="currentColor"
          aria-hidden="true"
        />
      )}
      {Array.from({ length: ROWS * COLUMNS }, (_, cell) => (
        <Vessel
          key={cell}
          x={GRID.x + (cell % COLUMNS) * GRID.pitch}
          y={GRID.y + Math.floor(cell / COLUMNS) * GRID.pitch}
          size={GRID.cell}
          charge={full.has(cell) ? level(memory, cell, now) : null}
        />
      ))}
      <Weakest charge={level(memory, cells[0], now)} />
    </svg>
  );
}

/** The leak's chart in its own units; the names of its two lines stand right of it. */
const LEAK = { width: 320, height: 176, left: 40, right: 212, top: 22, base: 136 };
const SAMPLES = 400;

/** The charge of the weakest and of the middle cell over time: through four refreshes, or fading without power. */
export function LeakChart({ memory, without }: { memory: Memory; without: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dram.chart.${key}`);
  const span = memory.power ? 4 * memory.interval_s : without;
  const x = (seconds: number) => LEAK.left + (seconds / span) * (LEAK.right - LEAK.left);
  const y = (charge: number) => LEAK.base - charge * (LEAK.base - LEAK.top);
  const cells = fullCells();
  const lines = [
    { key: "middle", cell: cells[cells.length / 2], hue: FULL_HUE, at: 44, dash: undefined },
    { key: "weakest", cell: cells[0], hue: LOST_HUE, at: 62, dash: "5 2" },
  ];
  return (
    <svg
      viewBox={`0 0 ${LEAK.width} ${LEAK.height}`}
      role="img"
      aria-label={t("experiments.dram.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LEAK.left} y1={LEAK.base} x2={LEAK.right} y2={LEAK.base} stroke="currentColor" />
      <line x1={LEAK.left} y1={LEAK.top} x2={LEAK.left} y2={LEAK.base} stroke="currentColor" />
      <line x1={LEAK.left} y1={y(0.5)} x2={LEAK.right} y2={y(0.5)} stroke="currentColor" strokeDasharray="3 3" />
      {[0, 0.5, 1].map((charge) => (
        <text key={charge} x={LEAK.left - 5} y={y(charge) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * charge, 0, locale)}\u00a0%`}
        </text>
      ))}
      {[0, span / 2, span].map((seconds) => (
        <text key={seconds} x={x(seconds)} y={LEAK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {duration(seconds, locale, span)}
        </text>
      ))}
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={Array.from({ length: SAMPLES + 1 }, (_, k) => (span * k) / SAMPLES)
              .map((at) => `${x(at).toFixed(1)},${y(level(memory, line.cell, at)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(line.hue)}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <line
            x1={LEAK.right + 8}
            y1={line.at - 3}
            x2={LEAK.right + 22}
            y2={line.at - 3}
            stroke={hue(line.hue)}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={LEAK.right + 26} y={line.at} fontSize={9} className="fill-current">
            {c(line.key)}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("charge")}
      </text>
      <text x={LEAK.right} y={LEAK.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {c("time")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: three bars, each under its name, on a scale of powers of ten. */
const BARS = { width: 320, height: 150, left: 10, full: 200, top: 20, pitch: 44, thick: 12, decades: 12 };

/** A 32 GB memory's cells, and how few of them could not wait four times and twice as long as the standard. */
export function WeakChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const weak = weakCells().map(([interval, count]) => ({
    count,
    name: t("experiments.dram.weak.lost", { interval: duration(interval, locale) }),
    hue: LOST_HUE,
  }));
  const bars = [{ count: CELLS_32GB, name: t("experiments.dram.weak.all"), hue: FULL_HUE }, ...weak.reverse()];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.dram.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map((bar, k) => {
        const top = BARS.top + k * BARS.pitch;
        const wide = (Math.log10(bar.count) / BARS.decades) * BARS.full;
        return (
          <g key={bar.count}>
            <text x={BARS.left} y={top} fontSize={10} className="fill-current">
              {bar.name}
            </text>
            <rect x={BARS.left} y={top + 6} width={wide} height={BARS.thick} fill={hue(bar.hue)} />
            <text x={BARS.left + wide + 6} y={top + 16} fontSize={10} className="fill-current">
              {formatNumber(bar.count, 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
