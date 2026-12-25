/**
 * The drawings of the cicadas' page: `SceneView` with its `SceneKey`, and `LuckChart`.
 *
 * Apart from `cicadas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cicadas-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/cicadas.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lineup, type Cicadas } from "./simulate/cicadas";
import { STAGE, VIEW_FRAME } from "./stage";

/** The sheet of years in its own units: a row for each swarm, as many cells as its cycle has years. */
const SHEET = { width: 400, height: 324, left: 42, right: 394, top: 34, row: 20, swarms: 14 };
const HUE = { swarm: 1, rival: 0 } as const;

/** The last year on the sheet: fourteen swarms, so that the longest rival (13) is seen to come round again. */
export const lastYear = ({ cycle }: Cicadas) => SHEET.swarms * cycle - 1;

/** A cicada from above, its wings folded back beside the body. */
function Insect({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g>
      <ellipse
        cx={x - 3.4}
        cy={y + 1}
        rx={2.5}
        ry={6.4}
        transform={`rotate(20 ${x - 3.4} ${y + 1})`}
        {...wing(colour)}
      />
      <ellipse
        cx={x + 3.4}
        cy={y + 1}
        rx={2.5}
        ry={6.4}
        transform={`rotate(-20 ${x + 3.4} ${y + 1})`}
        {...wing(colour)}
      />
      <ellipse cx={x} cy={y - 0.5} rx={2.3} ry={6} fill={colour} />
    </g>
  );
}

const wing = (colour: string) => ({ fill: colour, fillOpacity: 0.3, stroke: colour, strokeWidth: 0.8 });

type MarkKind = "swarm" | "rival" | "both";
const MARKS: MarkKind[] = ["swarm", "rival", "both"];

/** What comes in a year: the swarm an insect, the rival a disc, both the insect on the rival's full ground. */
function Mark({ kind, x, y, width, height }: { kind: MarkKind; x: number; y: number; width: number; height: number }) {
  const hue = useChartHue();
  const centre = { x: x + width / 2, y: y + height / 2 };
  if (kind === "rival") return <circle cx={centre.x} cy={centre.y} r={4.8} fill={hue(HUE.rival)} />;
  return (
    <g>
      {kind === "both" && (
        <rect
          x={x + 0.8}
          y={y + 0.8}
          width={width - 1.6}
          height={height - 1.6}
          rx={2}
          fill={hue(HUE.rival)}
          fillOpacity={0.4}
          stroke={hue(HUE.rival)}
          strokeWidth={1.6}
        />
      )}
      <Insect x={centre.x} y={centre.y} colour={hue(HUE.swarm)} />
    </g>
  );
}

/** What the marks on the sheet mean. */
export function SceneKey() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {MARKS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true" data-no-dock>
            <Mark kind={kind} x={0} y={0} width={20} height={20} />
          </svg>
          {t(`experiments.cicadas.key.${kind}`)}
        </li>
      ))}
    </ul>
  );
}

/** What comes in `year`, or nothing. */
function markOf({ cycle, rival, start }: Cicadas, year: number): MarkKind | undefined {
  const swarm = year % cycle === 0;
  // The rival's first year is its smallest, so no year before it is met by mistake.
  const met = year % rival === start;
  if (swarm) return met ? "both" : "swarm";
  return met ? "rival" : undefined;
}

/** The years, a row for each swarm: the swarm always stands in the first column, the rival wherever its cycle takes it.
 *  Years after `year` are still empty. */
export function SceneView({ cicadas, year }: { cicadas: Cicadas; year: number }) {
  const { t } = useTranslation();
  const { width, height, left, right, top, row, swarms } = SHEET;
  const { cycle, rival } = cicadas;
  const cell = (right - left) / cycle;
  const years = Array.from({ length: swarms * cycle }, (_, i) => i);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.cicadas.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left - 6} y={22} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.cicadas.drawing.year")}
      </text>
      <text x={right} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.cicadas.drawing.pair", { cycle: String(cycle), rival: String(rival) })}
      </text>
      {Array.from({ length: swarms }, (_, swarm) => (
        <text
          key={swarm}
          x={left - 6}
          y={top + (swarm + 0.5) * row + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {String(swarm * cycle)}
        </text>
      ))}
      <rect x={left} y={top} width={cell} height={swarms * row} fill="currentColor" fillOpacity={0.12} />
      {years.map((one) => {
        const x = left + (one % cycle) * cell;
        const y = top + Math.floor(one / cycle) * row;
        const kind = one <= year ? markOf(cicadas, one) : undefined;
        return (
          <g key={one}>
            <rect
              x={x}
              y={y}
              width={cell}
              height={row}
              fill="none"
              stroke="currentColor"
              strokeOpacity={one <= year ? 0.3 : 0.12}
            />
            {kind && <Mark kind={kind} x={x} y={y} width={cell} height={row} />}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame, in its own units; its axis ends at 70 %, above the worst cycle's 65. */
const CHART = { width: 360, height: 216, left: 44, right: 352, top: 12, base: 176, full: 70 };
const TICKS = [0, 20, 40, 60];

/** Every cycle from 10 to 20 years against rivals of 2 to 9: a bar from the luckiest start to the unluckiest, the mean over
 *  all starts as a line; for a prime the bar is a point. */
export function LuckChart({ cycle }: { cycle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, full } = CHART;
  const rows = lineup();
  const step = (right - left) / rows.length;
  const y = (percent: number) => base - (percent / full) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.cicadas.view_luck")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {TICKS.map((percent) => (
        <text key={percent} x={left - 5} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {`${formatNumber(percent, 0, locale)}\u00a0%`}
        </text>
      ))}
      <line
        x1={left}
        y1={y(rows[0].average_percent)}
        x2={right}
        y2={y(rows[0].average_percent)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      {rows.map((one, i) => {
        const x = left + (i + 0.5) * step;
        const spread = one.worst_percent - one.best_percent;
        return (
          <g key={one.cycle}>
            {one.cycle === cycle && (
              <rect x={x - step / 2} y={top} width={step} height={base - top} fill="currentColor" fillOpacity={0.15} />
            )}
            {spread > 0.01 ? (
              <rect
                x={x - 7}
                y={y(one.worst_percent)}
                width={14}
                height={y(one.best_percent) - y(one.worst_percent)}
                rx={3}
                fill={hue(HUE.rival)}
                fillOpacity={0.55}
              />
            ) : (
              <circle cx={x} cy={y(one.average_percent)} r={6} fill={hue(HUE.swarm)} />
            )}
            <text x={x} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
              {String(one.cycle)}
            </text>
          </g>
        );
      })}
      <text x={right} y={height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.cicadas.chart.cycle")}
      </text>
    </svg>
  );
}
