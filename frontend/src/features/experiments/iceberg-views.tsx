/**
 * The drawings of the page "Why mountains have roots": `BlockView`, `SheetView`,
 * `SliceChart`, `RiseChart`, `RaftView`.
 *
 * `iceberg-page.tsx` holds the state and the play, `iceberg-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every depth and height is the port's (`simulate/iceberg.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NORMAL_CRUST_M, rootM, sheetFigures, topLowerM, type Block, type Sheet } from "./simulate/iceberg";
import { STAGE, VIEW_FRAME } from "./stage";

/** Water and ice in one colour, the crust in the page's ink, the mantle in another. */
const ICE_HUE = 0;
const MANTLE_HUE = 1;
const NOW_HUE = 3;

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Metres for the iceberg, kilometres for the mountain, to three figures. */
function useLength(berg: boolean) {
  const locale = useLocale();
  return (metres: number) => (berg ? `${formatSig(metres, locale, 3)} m` : `${formatSig(metres / 1000, locale, 3)} km`);
}

/** The scene in its own units: where the block stands, and the rooms kept at the top and the foot. */
const VIEW = { width: 560, height: 360, middle: 270, half: 120, top: 26, foot: 14, bar: 424 } as const;
/** Peaks and valleys over the mean height, and the root's foot: shares of the
 *  mean from the left edge to the right; both average to one. */
const PEAKS = [0.72, 0.94, 1.22, 0.96, 1.3, 1.02, 1.12, 0.72] as const;
const FOOT = [0.8, 0.98, 1.06, 1.1, 1.12, 1.06, 1.0, 0.88] as const;

const xOf = (k: number) => VIEW.middle - VIEW.half + (2 * VIEW.half * k) / (PEAKS.length - 1);

/** What the block looked like before anything was cut or piled: its height at rest. */
const heightBefore = (b: Block, cut: number) => b.height_m + topLowerM(b, cut);

/** The two measures beside the block: how much stands out, how much is below. */
function Measure({ from, to, text, above }: { from: number; to: number; text: string; above: boolean }) {
  return (
    <g>
      <path
        d={`M${VIEW.bar - 5} ${from} h10 M${VIEW.bar} ${from} V${to} M${VIEW.bar - 5} ${to} h10`}
        stroke="currentColor"
      />
      <text
        x={VIEW.bar + 12}
        y={above ? Math.min((from + to) / 2, from - 2) : (from + to) / 2 + 5}
        fontSize={17}
        fontWeight={600}
        className="fill-current"
      >
        {text}
      </text>
    </g>
  );
}

/**
 * The block cut open, to scale: an iceberg in the sea, or a mountain range with
 * its root in the mantle under a crust 30 km thick. `sunk` is how far it still
 * is below its place of rest; dashed, where top and foot were before the first slice.
 */
export function BlockView({
  block,
  berg,
  cut,
  sunk,
  clock,
}: {
  block: Block;
  berg: boolean;
  cut: number;
  sunk: number;
  clock: string | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const length = useLength(berg);
  const s = (key: string) => t(`experiments.iceberg.scene.${key}`);
  const crust = berg ? 0 : NORMAL_CRUST_M;
  const before = { ...block, height_m: heightBefore(block, cut) };
  const tallest = before.height_m > block.height_m ? before : block;
  const [up, down] = [1.3 * tallest.height_m, crust + 1.12 * rootM(tallest)];
  const scale = (VIEW.height - VIEW.top - VIEW.foot) / (up + down);
  const level = VIEW.top + up * scale;
  const base = level + crust * scale;
  const above = Math.max(0, block.height_m - sunk);
  const below = rootM(block) + sunk;
  const top = PEAKS.map((share, k): Xy => [xOf(k), level - share * above * scale]);
  const foot = FOOT.map((share, k): Xy => [xOf(k), base + share * below * scale]);
  const [left, right] = [VIEW.middle - VIEW.half - 24, VIEW.middle + VIEW.half + 24];
  const outline: readonly Xy[] = berg
    ? [...top, ...[...foot].reverse()]
    : [
        [-2, level],
        [left, level],
        ...top,
        [right, level],
        [VIEW.width + 2, level],
        [VIEW.width + 2, base],
        [right, base],
        ...[...foot].reverse(),
        [left, base],
        [-2, base],
      ];
  const dashed = [level - before.height_m * scale, base + rootM(before) * scale];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.iceberg.${berg ? "view_berg" : "view_mountain"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        y={level}
        width={VIEW.width}
        height={VIEW.height - level}
        fill={hue(berg ? ICE_HUE : MANTLE_HUE)}
        fillOpacity={berg ? 0.3 : 0.4}
      />
      {/* The block over what it floats on: first the page's own ground, so that none of it shows through. */}
      <polygon points={points(outline)} className="fill-surface" />
      <polygon
        points={points(outline)}
        fill={berg ? hue(ICE_HUE) : "currentColor"}
        fillOpacity={berg ? 0.1 : 0.22}
        stroke={berg ? hue(ICE_HUE) : "currentColor"}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {cut !== 0 &&
        dashed.map((y) => (
          <line
            key={y}
            x1={left}
            y1={y}
            x2={right}
            y2={y}
            stroke={hue(NOW_HUE)}
            strokeWidth={1.8}
            strokeDasharray="6 5"
          />
        ))}
      <Measure from={level} to={level - above * scale} text={length(above)} above />
      <Measure from={base} to={base + below * scale} text={length(below)} above={false} />
      <g className="fill-current" fontSize={15}>
        <text x={12} y={berg ? level + 24 : level + (crust * scale) / 2 + 5}>
          {s(berg ? "sea" : "crust")}
        </text>
        {!berg && (
          <text x={12} y={Math.min(base + 24, VIEW.height - 8)}>
            {s("mantle")}
          </text>
        )}
        {clock && (
          <text x={12} y={18} fontWeight={600}>
            {clock}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The ice sheet's scene: the land's level without ice, units a metre, and how far the ice reaches. */
const LAND = { level: 190, perMetre: 0.05, half: 215, crust: 78, step: 28 } as const;
/** How thick the ice is so far from its middle, as a share of the middle's thickness. */
const dome = (x: number) => Math.max(0, 1 - Math.abs(x / LAND.half) ** 2.5);

/**
 * The land under an ice sheet, or after it: every column of land lies as deep as
 * the ice upon it is heavy. The heights are drawn far larger than the widths;
 * the crust is only hinted at. Dashed, where the land lies without ice.
 */
export function SheetView({
  sheet,
  left,
  melted,
  clock,
}: {
  sheet: Sheet;
  left: number;
  melted: boolean;
  clock: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.iceberg.scene.${key}`, o);
  const middle = VIEW.width / 2;
  const xs = Array.from({ length: 21 }, (_, k) => (k - 10) * LAND.step);
  const line = (lift: number, ice: number) =>
    xs.map((x): Xy => [middle + x, LAND.level + lift + (left - ice) * dome(x) * LAND.perMetre]);
  const land = line(0, 0);
  const moho = line(LAND.crust, 0);
  const metres = (m: number) => `${formatNumber(m, 0, locale)} m`;
  const depth = LAND.level + left * LAND.perMetre;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.iceberg.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${points(moho)} ${VIEW.width},${VIEW.height} 0,${VIEW.height}`}
        fill={hue(MANTLE_HUE)}
        fillOpacity={0.4}
      />
      <polygon points={points([...land, ...[...moho].reverse()])} className="fill-current" fillOpacity={0.22} />
      <polyline points={points(land)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      {!melted && (
        <polygon
          points={points([...land, ...line(0, sheet.ice_m).reverse()])}
          fill={hue(ICE_HUE)}
          fillOpacity={0.35}
          stroke={hue(ICE_HUE)}
          strokeWidth={1.5}
        />
      )}
      <line
        x1={0}
        y1={LAND.level}
        x2={VIEW.width}
        y2={LAND.level}
        stroke={hue(NOW_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      <line x1={middle} y1={LAND.level} x2={middle} y2={depth} stroke={hue(NOW_HUE)} strokeWidth={4} />
      <g className="fill-current" fontSize={15}>
        {!melted && sheet.ice_m > 700 && (
          <text x={middle} y={LAND.level - 14} textAnchor="middle" fontWeight={600}>
            {s("ice", { ice: metres(sheet.ice_m) })}
          </text>
        )}
        <text x={middle} y={depth + 21} textAnchor="middle" fontSize={17} fontWeight={600}>
          {s("low", { depth: metres(left) })}
        </text>
        <text x={12} y={LAND.level + LAND.crust - 12}>
          {s("crust")}
        </text>
        <text x={12} y={VIEW.height - 12}>
          {s("mantle")}
        </text>
        <text x={12} y={22} fontWeight={600}>
          {clock}
        </text>
      </g>
    </svg>
  );
}

/** Every chart's frame, in its own units. */
const CHART = { width: 360, height: 210, left: 52, right: 346, top: 32, foot: 164 } as const;

/** The axes' names and the numbers at their ends. */
function Axes({ x, y, ends }: { x: string; y: string; ends: { top: string; left: string; right: string } }) {
  return (
    <g fontSize={11} className="fill-current">
      <path
        d={`M${CHART.left} ${CHART.top - 6} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <text x={6} y={15}>
        {y}
      </text>
      <text x={CHART.left - 6} y={CHART.top + 4} textAnchor="end">
        {ends.top}
      </text>
      <text x={CHART.left - 6} y={CHART.foot + 4} textAnchor="end">
        0
      </text>
      <text x={CHART.left} y={CHART.foot + 16} textAnchor="middle">
        {ends.left}
      </text>
      <text x={CHART.right} y={CHART.foot + 16} textAnchor="end">
        {ends.right}
      </text>
      <text x={CHART.right} y={CHART.height - 10} textAnchor="end">
        {x}
      </text>
    </g>
  );
}

/**
 * How high the block still stands over how much has come off its top: standing
 * on rock it would lose every metre cut (dashed); afloat it loses a small part.
 * The dot falls with the slice and climbs back to the line as the rest rises.
 */
export function SliceChart({ block, berg, cut, sunk }: { block: Block; berg: boolean; cut: number; sunk: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const length = useLength(berg);
  const c = (key: string) => t(`experiments.iceberg.chart.${key}`);
  const before = heightBefore(block, cut);
  const all = (before * block.under) / (block.under - block.density);
  const first = Math.min(0, cut);
  const highest = Math.max(before, block.height_m, 1);
  const x = (off: number) => CHART.left + ((off - first) / (all - first || 1)) * (CHART.right - CHART.left);
  const y = (high: number) => CHART.foot - (Math.max(0, high) / highest) * (CHART.foot - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.iceberg.view_slices")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={c("axis_off")}
        y={c("axis_high")}
        ends={{ top: length(highest), left: first === 0 ? "0" : length(first), right: length(all) }}
      />
      <line
        x1={x(0)}
        y1={y(before)}
        x2={x(before)}
        y2={y(0)}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <line
        x1={x(first)}
        y1={y(before - topLowerM(block, first))}
        x2={x(all)}
        y2={y(0)}
        stroke={hue(ICE_HUE)}
        strokeWidth={2.6}
      />
      <circle cx={x(cut)} cy={y(block.height_m - sunk)} r={5.5} fill={hue(NOW_HUE)} />
      <g fontSize={12} fontWeight={600}>
        <text x={x(before) + 8} y={CHART.foot - 8} className="fill-current">
          {c("on_rock")}
        </text>
        <text x={x(first + 0.55 * (all - first))} y={y(0.45 * before) - 14} fill={hue(ICE_HUE)}>
          {c("afloat")}
        </text>
      </g>
    </svg>
  );
}

/** How the land comes up after the ice: fast at first, then ever more slowly; today marked. */
export function RiseChart({
  sheet,
  years,
  span,
  today,
}: {
  sheet: Sheet;
  years: number | null;
  span: number;
  today: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.iceberg.chart.${key}`);
  const dent = sheetFigures(sheet, 0).dent_m;
  const x = (at: number) => CHART.left + (at / span) * (CHART.right - CHART.left);
  const y = (risen: number) => CHART.foot - (risen / (dent || 1)) * (CHART.foot - CHART.top);
  const risen = (at: number) => sheetFigures(sheet, at).risen_m;
  const curve = Array.from({ length: 61 }, (_, k): Xy => [x((k * span) / 60), y(risen((k * span) / 60))]);
  const now = years ?? 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.iceberg.view_rise")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={c("axis_years")}
        y={c("axis_risen")}
        ends={{ top: `${formatNumber(dent, 0, locale)} m`, left: "0", right: formatNumber(span, 0, locale) }}
      />
      <line
        x1={x(today)}
        y1={CHART.top - 6}
        x2={x(today)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeDasharray="5 4"
        strokeOpacity={0.7}
      />
      <text x={x(today) + 6} y={CHART.foot - 8} fontSize={12} fontWeight={600} className="fill-current">
        {c("today")}
      </text>
      <polyline points={points(curve)} fill="none" stroke={hue(ICE_HUE)} strokeWidth={2.6} />
      <circle cx={x(now)} cy={y(risen(now))} r={5.5} fill={hue(NOW_HUE)} />
    </svg>
  );
}

/** The trick's raft: three blocks of crust on the mantle, how far each stands out, km. */
const RAFT = { width: 360, height: 244, level: 56, perKm: 10.5, block: 78, gap: 26, left: 32 } as const;
const OUT_KM = [1, 2, 3] as const;

/** Airy's raft: the block that stands out furthest reaches down furthest, in the same proportion as the others. */
export function RaftView({ density, under }: { density: number; under: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${RAFT.width} ${RAFT.height}`}
      role="img"
      aria-label={t("experiments.iceberg.view_raft")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        y={RAFT.level}
        width={RAFT.width}
        height={RAFT.height - RAFT.level}
        fill={hue(MANTLE_HUE)}
        fillOpacity={0.4}
      />
      {OUT_KM.map((out, k) => {
        const root = rootM({ height_m: 1000 * out, density, under }) / 1000;
        const box = {
          x: RAFT.left + k * (RAFT.block + RAFT.gap),
          y: RAFT.level - out * RAFT.perKm,
          width: RAFT.block,
          height: (out + root) * RAFT.perKm,
        };
        return (
          <g key={out}>
            <rect {...box} className="fill-surface" />
            <rect {...box} className="fill-current" fillOpacity={0.22} stroke="currentColor" strokeWidth={1.6} />
            <g fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              <text x={box.x + RAFT.block / 2} y={box.y - 5}>
                {`${formatNumber(out, 0, locale)} km`}
              </text>
              <text x={box.x + RAFT.block / 2} y={RAFT.level + (root * RAFT.perKm) / 2 + 5}>
                {`${formatNumber(root, 0, locale)} km`}
              </text>
            </g>
          </g>
        );
      })}
      <line
        x1={0}
        y1={RAFT.level}
        x2={RAFT.width}
        y2={RAFT.level}
        stroke={hue(NOW_HUE)}
        strokeWidth={1.6}
        strokeDasharray="6 5"
      />
    </svg>
  );
}
