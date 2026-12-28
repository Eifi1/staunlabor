/**
 * The drawings of the page about the road to chaos: `TreeView`, what the years settle on for every place of the knob, and `YearsView`, the
 * years from the start.
 *
 * Apart from `perioddoubling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `perioddoubling-sections.tsx` the text below it. Every number drawn is the port's (`simulate/perioddoubling.ts`).
 */

import { useMemo, useRef, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { seen, WATCH, YEARS, type Beat } from "./simulate/perioddoubling";
import { STAGE, VIEW_FRAME } from "./stage";

const TREE_HUE = 0;
const KNOB_HUE = 3;

/** A part of the tree: from which growth factor to which, from which share to which, the ticks of both, and the knob's steps. */
export interface Section {
  growth: readonly [number, number];
  share: readonly [number, number];
  growthTicks: readonly number[];
  growthDigits: number;
  shareTicks: readonly number[];
  /** The slider's step. */
  step: number;
  /** How far the knob goes at a click while it turns by itself. */
  stride: number;
}

const TREE = { width: 364, height: 304, left: 42, right: 350, top: 34, foot: 252 } as const;
const COLUMNS = TREE.right - TREE.left;
const ROWS = TREE.foot - TREE.top;
/** How dark a spot is: by the part of the watched years that hit it, from the darkest on. */
const INKS = [
  { share: 0.03, opacity: 1 },
  { share: 0.008, opacity: 0.65 },
  { share: 0, opacity: 0.35 },
] as const;

/** The tree of a section as one path for every darkness: a column for every growth factor, a spot where the years come by. */
function treePaths({ growth, share }: Section): string[] {
  const paths = INKS.map(() => "");
  for (let column = 0; column < COLUMNS; column += 1) {
    const hits = new Array<number>(ROWS).fill(0);
    for (const x of seen({ growth: growth[0] + ((growth[1] - growth[0]) * (column + 0.5)) / COLUMNS })) {
      const row = Math.floor((ROWS * (share[1] - x)) / (share[1] - share[0]));
      if (row >= 0 && row < ROWS) hits[row] += 1;
    }
    const inkOf = (row: number) => (hits[row] ? INKS.findIndex((ink) => hits[row] > ink.share * WATCH) : -1);
    for (let row = 0; row < ROWS;) {
      const ink = inkOf(row);
      const from = row;
      while (row < ROWS && inkOf(row) === ink) row += 1;
      if (ink < 0) continue;
      // A branch is one spot high: a little more, or it would be a hair on a phone.
      const height = row - from + (ink === 0 ? 0.8 : 0);
      paths[ink] += `M${TREE.left + column},${TREE.top + from}h1v${height}h-1z`;
    }
  }
  return paths;
}

/** The reader's hand on the knob: a click beside the line sets it, and the line can be dragged. */
function useKnob(section: Section, onGrowth?: (growth: number) => void) {
  const held = useRef(false);
  const dragged = useRef(false);
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onGrowth) return;
    const part = Math.min(1, Math.max(0, (p[0] - TREE.left) / COLUMNS));
    onGrowth(section.growth[0] + part * (section.growth[1] - section.growth[0]));
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onGrowth || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    held.current = true;
    dragged.current = true;
  };
  const release = () => {
    held.current = false;
  };
  const onTree = {
    onPointerDown: () => {
      if (!held.current) dragged.current = false;
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      if (held.current) place(e.currentTarget, e.clientX, e.clientY);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onClick: (e: MouseEvent<SVGSVGElement>) => {
      // The click that ends a drag is not a click on the tree.
      if (!dragged.current) place(e.currentTarget, e.clientX, e.clientY);
      dragged.current = false;
    },
  };
  return { grab, onTree };
}

/** What the years settle on, for every growth factor of a section, with the knob's place as a line and its beat as dots. */
export function TreeView({
  section,
  growth,
  beat,
  onGrowth,
}: {
  section: Section;
  growth: number;
  beat: Beat;
  onGrowth?: (growth: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { grab, onTree } = useKnob(section, onGrowth);
  const paths = useMemo(() => treePaths(section), [section]);
  const [from, to] = section.growth;
  const [least, most] = section.share;
  const x = (r: number) => TREE.left + (COLUMNS * (r - from)) / (to - from);
  const y = (share: number) => TREE.foot - (ROWS * (share - least)) / (most - least);
  const at = x(growth);
  return (
    <svg
      viewBox={`0 0 ${TREE.width} ${TREE.height}`}
      role="img"
      aria-label={t("experiments.perioddoubling.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onGrowth ? "cursor-pointer" : ""}`}
      {...onTree}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.perioddoubling.chart.settled")}
      </text>
      {section.shareTicks.map((share) => (
        <g key={share}>
          <line x1={TREE.left} y1={y(share)} x2={TREE.right} y2={y(share)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={TREE.left - 6} y={y(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      {paths.map((d, i) => (
        <path key={INKS[i].opacity} d={d} fill={hue(TREE_HUE)} fillOpacity={INKS[i].opacity} />
      ))}
      <path d={`M${TREE.left},${TREE.top} V${TREE.foot} H${TREE.right}`} fill="none" stroke="currentColor" />
      {section.growthTicks.map((r) => (
        <g key={r}>
          <line x1={x(r)} y1={TREE.foot} x2={x(r)} y2={TREE.foot + 5} stroke="currentColor" />
          {/* A long number at the right end moves in, so that the picture's edge does not cut it. */}
          <text
            x={Math.min(x(r), TREE.width - 2 - 4 * (section.growthDigits + 2))}
            y={TREE.foot + 20}
            fontSize={13}
            textAnchor="middle"
            className="fill-current"
          >
            {formatNumber(r, section.growthDigits, locale)}
          </text>
        </g>
      ))}
      <text x={TREE.left + COLUMNS / 2} y={TREE.foot + 40} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.perioddoubling.chart.growth")}
      </text>
      <g
        ref={onGrowth ? holdTouch : undefined}
        className={onGrowth ? "cursor-grab" : ""}
        onPointerDown={grab}
        data-testid="knob"
      >
        <rect x={at - 14} y={TREE.top} width={28} height={ROWS} fill="transparent" />
        <line x1={at} y1={TREE.top - 4} x2={at} y2={TREE.foot} stroke={hue(KNOB_HUE)} strokeWidth={2} />
        <path d={`M${at - 6},${TREE.top - 10} h12 l-6,9 z`} fill={hue(KNOB_HUE)} />
      </g>
      {beat.shares
        .filter((share) => share > least && share < most)
        .map((share) => (
          <circle
            key={share}
            cx={at}
            cy={y(share)}
            r={beat.years > 8 ? 2.5 : 5}
            fill={hue(KNOB_HUE)}
            stroke="var(--bg-surface-2)"
            strokeWidth={beat.years > 8 ? 0.5 : 1.5}
          />
        ))}
    </svg>
  );
}

const CHART = { width: 364, height: 236, left: 42, right: 350, top: 36, foot: 190 } as const;
const YEAR_TICKS = [0, 10, 20, 30, 40, 50, 60] as const;
const SHARE_TICKS = [0, 0.25, 0.5, 0.75, 1] as const;

/** The years one after another from the start, a dot for each; the last ones shaded as long as one beat, if it is short enough. */
export function YearsView({ years, beat }: { years: readonly number[]; beat: Beat }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (year: number) => CHART.left + 4 + ((CHART.right - CHART.left - 8) * year) / YEARS;
  const y = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;
  const shaded = beat.years > 0 && beat.years <= YEARS / 2;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.perioddoubling.view_years")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.perioddoubling.chart.share")}
      </text>
      {shaded && (
        <rect
          x={x(YEARS - beat.years)}
          y={CHART.top}
          width={x(YEARS) - x(YEARS - beat.years)}
          height={CHART.foot - CHART.top}
          fill={hue(KNOB_HUE)}
          fillOpacity={0.25}
          data-testid="one-beat"
        />
      )}
      {SHARE_TICKS.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 6} y={y(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`} fill="none" stroke="currentColor" />
      <polyline
        points={years.map((share, year) => `${x(year).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(TREE_HUE)}
        strokeOpacity={0.6}
        strokeWidth={1.2}
      />
      {years.map((share, year) => (
        <circle key={year} cx={x(year)} cy={y(share)} r={2.4} fill={hue(TREE_HUE)} />
      ))}
      {YEAR_TICKS.map((year) => (
        <text key={year} x={x(year)} y={CHART.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {year}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.foot + 37}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.perioddoubling.chart.years")}
      </text>
    </svg>
  );
}
