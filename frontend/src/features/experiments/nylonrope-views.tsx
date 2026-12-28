/**
 * The drawings of the page of the thread from two liquids: `RopeView`, `ChainView` and `StrengthChart`.
 *
 * Apart from `nylonrope-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `nylonrope-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/nylonrope.ts`);
 * beaker, pulley and reel are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  figures,
  FINENESS,
  KG_MM2,
  MEASURED,
  STRETCH,
  strengthMpa,
  type RopeFigures,
  type Setup,
} from "./simulate/nylonrope";
import { STAGE, VIEW_FRAME } from "./stage";

const ACID_FILL = "rgb(232 160 40)";
const AMINE_FILL = "rgb(64 132 200)";

const VIEW = { width: 360, height: 264 } as const;
const BEAKER = { left: 40, right: 170, top: 118, level: 155, skin: 200, foot: 250, middle: 105 } as const;
const PULLEY = { x: 113, y: 44, r: 8 } as const;
const REEL = { x: 285, y: 104, empty: 15, full: 34, turns: 9 } as const;
/** The dots of a liquid: twelve a row, clear of the skin's peak, three rows. */
const DOTS = { row: 12, rows: 3, step: 8.4, gap: 11 } as const;
const MOST = DOTS.row * DOTS.rows;
const dotX = (column: number) => (column < DOTS.row / 2 ? 48 : 70) + column * DOTS.step;

/** What is still in the two liquids: a dot for as many molecules in the one as in the other. */
function Molecules({ setup, shown }: { setup: Setup; shown: RopeFigures }) {
  const start = figures(setup, 0);
  const each = Math.max(start.acid_mmol, start.amine_mmol) / MOST;
  // A last trace is still a dot; a remainder of the reckoning is not.
  const count = (mmol: number) => Math.min(MOST, Math.ceil(mmol / each - 1e-6));
  const at = (i: number) => ({ x: dotX(i % DOTS.row), row: Math.floor(i / DOTS.row) });
  return (
    <g stroke="currentColor" strokeWidth={0.5}>
      {Array.from({ length: count(shown.acid_mmol) }, (_, i) => (
        <rect
          key={`acid${i}`}
          data-testid="acid"
          x={at(i).x - 3}
          y={164 + at(i).row * DOTS.gap}
          width={6}
          height={6}
          fill={ACID_FILL}
        />
      ))}
      {Array.from({ length: count(shown.amine_mmol) }, (_, i) => (
        <circle
          key={`amine${i}`}
          data-testid="amine"
          cx={at(i).x}
          cy={240 - at(i).row * DOTS.gap}
          r={3.2}
          fill={AMINE_FILL}
        />
      ))}
    </g>
  );
}

/** The two liquids, the skin between them drawn up to a peak as long as there is one. */
function Beaker({ skin }: { skin: boolean }) {
  const { left, right, top, level, skin: y, foot, middle } = BEAKER;
  const width = right - left;
  return (
    <g>
      <rect x={left} y={level} width={width} height={y - level} fill={ACID_FILL} fillOpacity={0.22} />
      <rect x={left} y={y} width={width} height={foot - y} fill={AMINE_FILL} fillOpacity={0.22} />
      <path d={`M${left},${top} V${foot} H${right} V${top}`} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <path d={`M${left},${level} H${right}`} stroke="currentColor" strokeOpacity={0.5} />
      {skin ? (
        <path
          data-testid="skin"
          d={`M${left + 1},${y} C${middle - 20},${y} ${middle - 3},192 ${middle - 1},150 H${middle + 1} C${middle + 3},192 ${middle + 20},${y} ${right - 1},${y}`}
          fill="currentColor"
          fillOpacity={0.12}
          stroke="currentColor"
          strokeWidth={2}
        />
      ) : (
        <path d={`M${left},${y} H${right}`} stroke="currentColor" strokeOpacity={0.5} />
      )}
    </g>
  );
}

/** The reel: fuller and turned further the more thread is on it. */
function Reel({ share, radius }: { share: number; radius: number }) {
  return (
    <g>
      <path d={`M${REEL.x},${REEL.y} H352`} stroke="currentColor" strokeWidth={4} strokeOpacity={0.5} />
      <circle cx={REEL.x} cy={REEL.y} r={radius} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <g transform={`rotate(${(360 * REEL.turns * share).toFixed(1)} ${REEL.x} ${REEL.y})`}>
        <circle cx={REEL.x} cy={REEL.y} r={12} fill="none" stroke="currentColor" />
        <path d={`M${REEL.x - 12},${REEL.y} h24 M${REEL.x},${REEL.y - 12} v24`} stroke="currentColor" strokeWidth={2} />
      </g>
    </g>
  );
}

/** The beaker, the thread over its pulley and the reel. `length` is what is pulled, m, written out. */
export function RopeView({
  setup,
  shown,
  share,
  length,
}: {
  setup: Setup;
  shown: RopeFigures;
  share: number;
  length: string;
}) {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.nylonrope.scene.${key}`, values);
  const skin = share < 1;
  // The wound layers' area grows with the thread.
  const radius = Math.sqrt(REEL.empty ** 2 + share * (REEL.full ** 2 - REEL.empty ** 2));
  const fine = Math.log(setup.fineness_mg_m / FINENESS[0]) / Math.log(FINENESS[1] / FINENESS[0]);
  const { middle } = BEAKER;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.nylonrope.view_rope")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Beaker skin={skin} />
      <Molecules setup={setup} shown={shown} />
      <circle cx={PULLEY.x} cy={PULLEY.y} r={PULLEY.r} fill="var(--bg-surface-2)" stroke="currentColor" />
      {skin && (
        <path
          data-testid="thread"
          d={`M${middle},150 V${PULLEY.y} A${PULLEY.r},${PULLEY.r} 0 0 1 ${PULLEY.x},${PULLEY.y - PULLEY.r} L${REEL.x},${(REEL.y - radius).toFixed(1)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1 + 2.5 * fine}
        />
      )}
      <Reel share={share} radius={radius} />
      <text x={352} y={24} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
        {s("thread", { length })}
      </text>
      <g fontSize={13} className="fill-current">
        <text x={182} y={180}>
          {s("acid")}
        </text>
        {skin && (
          <text x={182} y={205} fontWeight={600}>
            {s("skin")}
          </text>
        )}
        <text x={182} y={232}>
          {s("amine")}
        </text>
      </g>
    </svg>
  );
}

const PIECE = {
  width: 360,
  height: 226,
  left: 20,
  long: 80,
  thick: 120,
  middle: 116,
  columns: 4,
  rows: 6,
  half: 6.5,
} as const;

/** A piece of the thread, undrawn dashed and as it is drawn, with pieces of its chains turned as the port turns them. */
export function ChainView({ shown, stretch }: { shown: RopeFigures; stretch: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, long, thick, middle, columns, rows, half } = PIECE;
  const [length, height] = [long * stretch, thick / Math.sqrt(stretch)];
  const slots = columns * rows;
  return (
    <svg
      viewBox={`0 0 ${PIECE.width} ${PIECE.height}`}
      role="img"
      aria-label={t("experiments.nylonrope.view_chains")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={28} fontSize={14} fontWeight={600} className="fill-current">
        {t("experiments.nylonrope.chains.drawn", { drawn: formatNumber(stretch, 1, locale) })}
      </text>
      <rect
        x={left}
        y={middle - height / 2}
        width={length}
        height={height}
        fill={ACID_FILL}
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <rect
        x={left}
        y={middle - thick / 2}
        width={long}
        height={thick}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {shown.tilts_deg.map((tilt, i) => {
        // Spread over the piece in an order that does not show the angles'.
        const slot = (7 * i) % slots;
        const x = left + (((slot % columns) + 0.5) / columns) * length;
        // The rows keep off the edges, so that a steep piece stays inside the thinnest thread.
        const y = middle + ((Math.floor(slot / columns) + 0.5) / rows - 0.5) * 0.8 * height;
        const angle = ((i % 2 ? 1 : -1) * tilt * Math.PI) / 180;
        const [dx, dy] = [half * Math.cos(angle), half * Math.sin(angle)];
        return (
          <line
            key={i}
            x1={(x - dx).toFixed(1)}
            y1={(y - dy).toFixed(1)}
            x2={(x + dx).toFixed(1)}
            y2={(y + dy).toFixed(1)}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      <text x={left} y={206} fontSize={13} className="fill-current">
        {t("experiments.nylonrope.chains.aligned", { percent: formatNumber(100 * shown.aligned, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 270, left: 44, right: 344, top: 34, foot: 220, high: 160 } as const;
const chartX = (stretch: number) =>
  CHART.left + 12 + ((CHART.right - CHART.left - 24) * (stretch - STRETCH[0])) / (STRETCH[1] - STRETCH[0]);
const chartY = (mpa: number) => CHART.foot - ((CHART.foot - CHART.top) * mpa) / CHART.high;

/** The strength over how far the thread was drawn: every measurement, the line through their means, and the reader's thread. */
export function StrengthChart({ shown, stretch }: { shown: RopeFigures; stretch: number }) {
  const { t } = useTranslation();
  const [least, most] = STRETCH;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.nylonrope.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.nylonrope.chart.axis_y")}
      </text>
      {[50, 100, 150].map((mpa) => (
        <line
          key={mpa}
          x1={CHART.left}
          y1={chartY(mpa)}
          x2={CHART.right}
          y2={chartY(mpa)}
          stroke="currentColor"
          strokeOpacity={0.2}
        />
      ))}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fontSize={13} className="fill-current">
        {[0, 50, 100, 150].map((mpa) => (
          <text key={mpa} x={CHART.left - 6} y={chartY(mpa) + 4} textAnchor="end">
            {mpa}
          </text>
        ))}
        {[1, 2, 3, 4].map((times) => (
          <text key={times} x={chartX(times)} y={CHART.foot + 18} textAnchor="middle">
            {`${times}×`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {t("experiments.nylonrope.chart.axis_x")}
        </text>
      </g>
      <line
        x1={chartX(least)}
        y1={chartY(strengthMpa(least))}
        x2={chartX(most)}
        y2={chartY(strengthMpa(most))}
        stroke={ACID_FILL}
        strokeWidth={3}
      />
      {MEASURED.flatMap(([times, values]) =>
        values.map((value, i) => (
          <circle
            key={`${times}-${i}`}
            data-testid="measured"
            cx={chartX(times)}
            cy={chartY(KG_MM2 * value)}
            r={3}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        )),
      )}
      {shown.strength_mpa !== null && (
        <circle data-testid="yours" cx={chartX(stretch)} cy={chartY(shown.strength_mpa)} r={6} fill="currentColor" />
      )}
    </svg>
  );
}
