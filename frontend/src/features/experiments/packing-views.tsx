/**
 * The drawings of the page of balls that order themselves: `TrayView`, `OrderView`,
 * `StacksView`.
 *
 * Apart from `packing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `packing-sections.tsx` the text
 * below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/packing.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ATTEMPTS, HIGH, MOST_FADE_S, ROW, WIDE, type Look, type Place } from "./simulate/packing";
import { STAGE, VIEW_FRAME } from "./stage";

/** The tray in the drawing's units: a ball width, the frame round it, the legend's line under it. */
const TRAY = { ball: 26, edge: 10, legend: 34 } as const;
const TRAY_WIDTH = WIDE * TRAY.ball + 2 * TRAY.edge;
const TRAY_FLOOR = HIGH * TRAY.ball + TRAY.edge;
const TRAY_HEIGHT = TRAY_FLOOR + TRAY.edge + TRAY.legend;
/** Drawn a little smaller than they are, so that balls that touch can be told apart. */
const RADIUS = TRAY.ball / 2 - 0.8;

/** The colour of rows that run at `degrees`, 0 to 60: once round the circle of colours, since
 *  rows at 60° are rows at 0° again. */
const rowsColour = (degrees: number) => `hsl(${Math.round(degrees * 6)} 62% 54%)`;

/** How a ball is painted: with six neighbours in its rows' colour, inside without six dark,
 *  at the edge, where six do not fit, as a ring. */
function paint(six: boolean, inside: boolean, degrees: number) {
  if (six) return { fill: rowsColour(degrees) };
  return inside
    ? { className: "fill-current", fillOpacity: 0.6 }
    : { className: "fill-current", fillOpacity: 0.1, stroke: "currentColor", strokeOpacity: 0.5 };
}

/**
 * The tray from the front: every ball where the model has it, coloured by its rows'
 * direction if it has six neighbours, dark if it lies inside and has not, a ring at the
 * edge; the legend below. A press on a ball takes it out, where the page allows it.
 */
export function TrayView({
  places,
  look,
  onTake,
}: {
  places: readonly Place[];
  look: Look;
  onTake?: (ball: number) => void;
}) {
  const { t } = useTranslation();
  const legend = TRAY_FLOOR + TRAY.edge + TRAY.legend / 2;
  const item = (k: number) => TRAY.edge + 6 + (k * (TRAY_WIDTH - 2 * TRAY.edge)) / 3;
  return (
    <svg
      viewBox={`0 0 ${TRAY_WIDTH} ${TRAY_HEIGHT}`}
      role="img"
      aria-label={t("experiments.packing.view_tray")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${TRAY.edge - 2},${TRAY.edge} V${TRAY_FLOOR + 2} H${TRAY_WIDTH - TRAY.edge + 2} V${TRAY.edge}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {places.map(([x, y], i) => (
        <circle
          key={i}
          cx={(TRAY.edge + x * TRAY.ball).toFixed(1)}
          cy={(TRAY_FLOOR - y * TRAY.ball).toFixed(1)}
          r={RADIUS}
          {...paint(look.neighbours[i] === 6, look.inside[i], look.direction[i])}
          style={onTake ? { cursor: "pointer" } : undefined}
          onClick={onTake ? () => onTake(i) : undefined}
        />
      ))}
      <g aria-hidden>
        {[0, 20, 40].map((degrees, k) => (
          <circle key={degrees} cx={item(0) + k * 9} cy={legend} r={8} fill={rowsColour(degrees)} />
        ))}
        <circle cx={item(1) + 18} cy={legend} r={8} {...paint(false, true, 0)} />
        <circle cx={item(2) + 18} cy={legend} r={8} {...paint(false, false, 0)} />
      </g>
      {(["six", "other", "edge"] as const).map((key, k) => (
        <text key={key} x={item(k) + 32} y={legend + 6} fontSize={17} className="fill-current">
          {t(`experiments.packing.legend.${key}`)}
        </text>
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 196, left: 34, right: 308, base: 162, top: 24 } as const;

/** One attempt of the reader's: its fade in seconds and the share with six neighbours at its end. */
export interface Outcome {
  fade_s: number;
  share: number;
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/**
 * The balls with six neighbours over the fade: twenty attempts at each of five fades as
 * dots with a line through their means, and the reader's own as rings, the last one filled.
 */
export function OrderView({ outcomes }: { outcomes: readonly Outcome[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.packing.chart.${key}`);
  const x = (fade: number) => CHART.left + 8 + (fade / MOST_FADE_S) * (CHART.right - CHART.left - 8);
  const y = (percent: number) => CHART.base - (percent / 100) * (CHART.base - CHART.top);
  const rows = Object.entries(ATTEMPTS).map(([fade, percents]) => ({ fade: Number(fade), percents }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.packing.view_order")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text
          key={percent}
          x={CHART.left - 5}
          y={y(percent) + 3}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(percent, 0, locale)}
        </text>
      ))}
      {[0, 2, 4, 6, 8, 10].map((fade) => (
        <text key={fade} x={x(fade)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(fade, 0, locale)}
        </text>
      ))}
      {rows.flatMap(({ fade, percents }) =>
        percents.map((percent, k) => (
          <circle
            key={`${fade}-${k}`}
            cx={x(fade)}
            cy={y(percent)}
            r={2.2}
            className="fill-current"
            fillOpacity={0.35}
          />
        )),
      )}
      <polyline
        points={rows.map(({ fade, percents }) => `${x(fade)},${y(mean(percents))}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      {outcomes.map(({ fade_s, share }, k) => (
        <circle
          key={k}
          cx={x(fade_s)}
          cy={y(100 * share)}
          r={5}
          fill={k === outcomes.length - 1 ? hue(1) : "none"}
          stroke={hue(1)}
          strokeWidth={2}
        />
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_fade")}
      </text>
    </svg>
  );
}

/** The two stacks: a ball width, the rows and the balls in one, their floor and left edges. */
const STACKS = { width: 320, height: 176, ball: 14, rows: 8, across: 6, floor: 134, left: [34, 194] } as const;

/**
 * The same balls stacked twice, eight rows of six: each on top of the one below, and each in
 * the hollow between two; beside each stack its height, below it the share it covers.
 */
export function StacksView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { ball, rows, across, floor } = STACKS;
  const stacks = [
    { key: "squares", step: 1, shift: 0, share: Math.PI / 4 },
    { key: "rows", step: ROW, shift: 0.5, share: Math.PI / (4 * ROW) },
  ];
  return (
    <svg
      viewBox={`0 0 ${STACKS.width} ${STACKS.height}`}
      role="img"
      aria-label={t("experiments.packing.view_stacks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {stacks.map(({ key, step, shift, share }, k) => {
        const left = STACKS.left[k];
        const tall = 1 + (rows - 1) * step;
        const top = floor - tall * ball;
        const side = left - 12;
        const middle = left + (across * ball) / 2;
        return (
          <g key={key}>
            {Array.from({ length: rows * across }, (_, i) => {
              const row = Math.floor(i / across);
              return (
                <circle
                  key={i}
                  cx={left + ((i % across) + 0.5 + (row % 2) * shift) * ball}
                  cy={floor - (0.5 + row * step) * ball}
                  r={ball / 2 - 0.5}
                  fill={hue(k ? 1 : 3)}
                />
              );
            })}
            <line x1={left - 18} y1={floor} x2={left + 7 * ball} y2={floor} stroke="currentColor" strokeWidth={2} />
            <path d={`M${side - 4},${top} h8 m-4,0 V${floor}`} fill="none" stroke="currentColor" />
            <text x={side - 5} y={(top + floor) / 2 + 3} fontSize={10} textAnchor="end" className="fill-current">
              {formatNumber(tall, k ? 2 : 0, locale)}
            </text>
            <text x={middle} y={floor + 16} fontSize={10} textAnchor="middle" className="fill-current">
              {t(`experiments.packing.stacks.${key}`)}
            </text>
            <text x={middle} y={floor + 30} fontSize={10} textAnchor="middle" className="fill-current">
              {t("experiments.packing.stacks.share", { share: formatNumber(100 * share, 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
