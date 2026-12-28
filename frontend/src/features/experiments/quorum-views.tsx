/**
 * The drawings of the bacteria's page: `CubeView`, `SwitchChart` and `TrickView`.
 *
 * Apart from `quorum-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `quorum-sections.tsx` the text below it, and this file the drawings. How many bacteria and how much light are the port's
 * (`simulate/quorum.ts`); where they lie, their size and the signal's dots are not the model's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  balanceCells,
  begin,
  CELLS,
  figures,
  foldsNm,
  share,
  type QuorumFigures,
  type Setup,
  type State,
} from "./simulate/quorum";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The night in the cube, the same in the light and the dark appearance. */
const PAINT = {
  water: "rgb(8,20,38)",
  signal: "rgb(255,170,92)",
  glow: "rgb(116,255,224)",
  white: "rgb(255,255,255)",
} as const;
/** Dots of signal for each nmol/l, and the most that are drawn. */
const DOTS_PER_NM = 4;
const MOST_DOTS = 160;

const fraction = (v: number) => v - Math.floor(v);
/** Places spread evenly over a square, the first in its middle. */
const PLACES = Array.from({ length: CELLS[1] }, (_, k) => ({
  x: fraction(0.5 + k * 0.7548776662466927),
  y: fraction(0.5 + k * 0.5698402909980532),
  turn: (k * 137.5) % 180,
}));
const DOTS = Array.from({ length: MOST_DOTS }, (_, k) => ({
  x: fraction(0.1 + k * 0.4142135623730951),
  y: fraction(0.3 + k * 0.7320508075688772),
}));

/** A bacterium's colour: grey in the dark, bluish green at full light. */
function cellPaint(light: number): string {
  const mix = (dark: number, bright: number) => Math.round(dark + (bright - dark) * light);
  return `rgb(${mix(104, 116)},${mix(124, 255)},${mix(150, 224)})`;
}

/** The cube of water from the front, `size` wide: its bacteria, their light (0 to 1) and dots for the signal between them. */
function Water({ x, y, size, cells, light, dots }: Record<"x" | "y" | "size" | "cells" | "light" | "dots", number>) {
  const drawn = Math.min(CELLS[1], Math.round(cells));
  // Fewer are drawn larger, or one alone would be lost; many must not hide each other.
  const long = (size / 280) * Math.min(9, Math.max(3.2, 40 / Math.sqrt(Math.max(1, drawn))));
  const inside = (place: number) => 0.04 * size + place * 0.92 * size;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={size} height={size} rx={4} fill={PAINT.water} />
      <rect width={size} height={size} rx={4} fill={PAINT.glow} fillOpacity={0.16 * light} />
      {DOTS.slice(0, dots).map((place) => (
        <circle
          key={place.x}
          data-testid="signal"
          cx={inside(place.x)}
          cy={inside(place.y)}
          r={1.5}
          fill={PAINT.signal}
        />
      ))}
      {PLACES.slice(0, drawn).map((place) => (
        <g key={place.x} transform={`translate(${inside(place.x).toFixed(1)},${inside(place.y).toFixed(1)})`}>
          {light > 0.02 && <circle r={2.4 * long} fill={PAINT.glow} fillOpacity={0.28 * light} />}
          <rect
            data-testid="cell"
            x={-long}
            y={-long / 2}
            width={2 * long}
            height={long}
            rx={long / 2}
            transform={`rotate(${place.turn})`}
            fill={cellPaint(light)}
          />
        </g>
      ))}
    </g>
  );
}

const VIEW = { width: 360, height: 300, cube: 280, at: 10, gauge: 325, top: 34, foot: 262 } as const;

/** The cube of water, 0.1 mm across, with as many bacteria as the model has; beside it how much of the full light is on. */
export function CubeView({ state, shown }: { state: State; shown: QuorumFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const light = shown.light_pct / 100;
  const high = (VIEW.foot - VIEW.top) * light;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.quorum.view_cube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Water
        x={VIEW.at}
        y={VIEW.at}
        size={VIEW.cube}
        cells={state.cells}
        light={light}
        dots={Math.min(MOST_DOTS, Math.round(DOTS_PER_NM * state.signal_nm))}
      />
      {state.hours > 0 && (
        <g>
          <rect x={16} y={16} width={62} height={24} rx={4} fill={PAINT.water} />
          <text x={47} y={33} fontSize={14} textAnchor="middle" fill={PAINT.white}>
            {`${formatNumber(state.hours, 1, locale)}${NBSP}h`}
          </text>
        </g>
      )}
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={VIEW.gauge} y={24}>
          {t("experiments.quorum.scene.light")}
        </text>
        <text x={VIEW.gauge} y={284}>
          {`${formatNumber(shown.light_pct, 0, locale)}${NBSP}%`}
        </text>
      </g>
      <rect
        x={VIEW.gauge - 9}
        y={VIEW.top}
        width={18}
        height={VIEW.foot - VIEW.top}
        fill="none"
        stroke="currentColor"
      />
      <rect data-testid="gauge" x={VIEW.gauge - 8} y={VIEW.foot - high} width={16} height={high} fill={hue(2)} />
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 46, right: 344, top: 26, foot: 196 } as const;
const DECADES = [0.1, 1, 10, 100, 1000] as const;
const chartX = (cells: number) =>
  CHART.left + (Math.log10(cells / CELLS[0]) / Math.log10(CELLS[1] / CELLS[0])) * (CHART.right - CHART.left);
const chartY = (light: number) => CHART.foot - light * (CHART.foot - CHART.top);
/** The signals the curve is drawn through, nmol/l. */
const SIGNALS = Array.from({ length: 401 }, (_, i) => 10 ** (-3 + (8 * i) / 400));

/** The light at rest against the number of bacteria: an S lying on its side, whose middle (dashed) no signal keeps to; and where the cube is now. */
export function SwitchChart({ setup, state, shown }: { setup: Setup; state: State; shown: QuorumFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const folds = foldsNm(setup.feedback);
  /** The part of the curve between two signals, as far as it is on the chart. */
  const part = (from: number, to: number) =>
    [from, ...SIGNALS.filter((x) => x > from && x < to), to]
      .map((x) => ({ light: share(x), cells: balanceCells(x, setup.loss_h, setup.feedback) }))
      .filter(({ cells }) => cells >= CELLS[0] && cells <= CELLS[1])
      .map(({ light, cells }) => `${chartX(cells).toFixed(1)},${chartY(light).toFixed(1)}`)
      .join(" ");
  const [least, most] = [SIGNALS[0], SIGNALS[400]];
  const kept = folds ? [part(least, folds[0]), part(folds[1], most)] : [part(least, most)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.quorum.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {[0, 0.5, 1].map((light) => (
          <g key={light}>
            <path
              d={`M${CHART.left},${chartY(light)} H${CHART.right}`}
              stroke="currentColor"
              strokeOpacity={light === 0 ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={chartY(light) + 4} textAnchor="end">
              {100 * light}
            </text>
          </g>
        ))}
        {DECADES.map((cells) => (
          <g key={cells}>
            <path d={`M${chartX(cells)},${CHART.foot} v5`} stroke="currentColor" />
            <text x={chartX(cells)} y={CHART.foot + 19} textAnchor={cells === 1000 ? "end" : "middle"}>
              {formatNumber(cells, cells < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        <text x={8} y={16}>
          {t("experiments.quorum.chart.light")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 12} textAnchor="middle">
          {t("experiments.quorum.chart.cells")}
        </text>
      </g>
      {setup.loss_h > 0 && (
        <g fill="none" strokeWidth={3} stroke={hue(0)}>
          {kept.map((points, i) => (
            <polyline key={i === 0 ? "dark" : "bright"} data-testid="kept" points={points} />
          ))}
          {folds && (
            <polyline
              data-testid="between"
              points={part(folds[0], folds[1])}
              strokeWidth={2}
              strokeOpacity={0.6}
              strokeDasharray="4 4"
            />
          )}
        </g>
      )}
      <circle
        data-testid="now"
        cx={chartX(state.cells)}
        cy={chartY(shown.light_pct / 100)}
        r={6}
        fill={hue(1)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

/** The trick's three cubes: one alone, company, and one alone in water that hardly moves. */
const THREE = [
  { id: "alone", cells: 1, loss_h: 1 },
  { id: "company", cells: 13, loss_h: 1 },
  { id: "still", cells: 1, loss_h: 0.05 },
] as const;

/** The three cubes with the light each comes to by itself, from the dark. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox="0 0 360 172"
      role="img"
      aria-label={t("experiments.quorum.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {THREE.map(({ id, cells, loss_h }, i) => {
        const setup: Setup = { cells, loss_h, feedback: 9, grows: false };
        const { rest_nm, rest_pct } = figures(setup, begin(setup));
        const middle = 62 + 118 * i;
        return (
          <g key={id}>
            <Water
              x={middle - 52}
              y={8}
              size={104}
              cells={cells}
              light={(rest_pct ?? 0) / 100}
              dots={Math.min(MOST_DOTS / 4, Math.round(rest_nm ?? 0))}
            />
            <g fontSize={13} textAnchor="middle" className="fill-current">
              <text x={middle} y={131} fontWeight={600}>
                {t(`experiments.quorum.trick.${id}`)}
              </text>
              <text x={middle} y={149}>
                {t("experiments.quorum.trick.water", { rate: formatNumber(loss_h, loss_h < 1 ? 2 : 0, locale) })}
              </text>
              <text x={middle} y={166}>
                {t("experiments.quorum.trick.light", { light: formatNumber(rest_pct ?? 0, 0, locale) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
