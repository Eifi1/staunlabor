/**
 * The drawings of the band gap's page: `ChainView`, `GapView`, `CarriersChart`.
 *
 * Apart from `bandgap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `bandgap-sections.tsx` the text below it, and this file the drawings. Every energy drawn is the port's
 * (`simulate/bandgap.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { formatPowerOfTen } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  APART_EV,
  SPACING_NM,
  carriersLg,
  chainEv,
  couplingEv,
  ladder,
  type BandgapFigures,
  type Level,
  type Setup,
} from "./simulate/bandgap";
import { css, onScreen } from "./simulate/colour";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

const LOWER_HUE = 0;
const UPPER_HUE = 1;
const ELECTRON_HUE = 2;

/** The first drawing: the atoms' strip on top, the levels over the spacing on the left, the ladder at the reader's spacing on the right. */
const CHAIN = { width: 480, height: 334, strip: 32, left: 40, right: 316, top: 80, base: 290 } as const;
const LADDER = { left: 352, right: 460 } as const;
/** The energies the first drawing spans, eV: a little more than both bands at the closest spacing. */
const SPAN_EV = [-5.5, 11.5] as const;
/** The strip's scale, units per nm, and an atom's cloud. */
const ATOM = { per_nm: 120, cloud: 15, core: 3.5 } as const;
const SAMPLES = 40;

const spacingX = (nm: number) =>
  CHAIN.left + ((nm - SPACING_NM[0]) / (SPACING_NM[1] - SPACING_NM[0])) * (CHAIN.right - CHAIN.left);
const energyY = (ev: number) => CHAIN.base - ((ev - SPAN_EV[0]) / (SPAN_EV[1] - SPAN_EV[0])) * (CHAIN.base - CHAIN.top);
const SPACINGS = Array.from(
  { length: SAMPLES + 1 },
  (_, k) => SPACING_NM[0] + (k / SAMPLES) * (SPACING_NM[1] - SPACING_NM[0]),
);
const pointsOf = (ys: readonly number[], xs: readonly number[]) =>
  ys.map((y, k) => `${xs[k].toFixed(1)},${y.toFixed(1)}`);

/** The atoms side by side, as far apart as the reader has them; those beyond the frame are left out. */
function Atoms({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const middle = (setup.atoms - 1) / 2;
  const places = Array.from({ length: setup.atoms }, (_, k) => ({
    k,
    x: CHAIN.width / 2 + (k - middle) * setup.spacing_nm * ATOM.per_nm,
  })).filter(({ x }) => x > -ATOM.cloud && x < CHAIN.width + ATOM.cloud);
  return (
    <g>
      {places.map(({ k, x }) => (
        <g key={k} data-testid="atom">
          <circle cx={x} cy={CHAIN.strip} r={ATOM.cloud} fill={hue(ELECTRON_HUE)} fillOpacity={0.28} />
          <circle cx={x} cy={CHAIN.strip} r={ATOM.core} className="fill-current" />
        </g>
      ))}
    </g>
  );
}

/** The levels of the row over the spacing, on the bands of an endless one. */
function Fan({ atoms }: { atoms: number }) {
  const hue = useChartHue();
  const xs = SPACINGS.map(spacingX);
  const rows = SPACINGS.map((nm) => chainEv(atoms, nm));
  return (
    <g>
      {[0, 1].map((band) => {
        const edge = (side: number) => SPACINGS.map((nm) => energyY(band * APART_EV + side * 2 * couplingEv(nm)));
        const area = [...pointsOf(edge(1), xs), ...pointsOf(edge(-1), xs).reverse()].join(" ");
        const colour = hue(band === 0 ? LOWER_HUE : UPPER_HUE);
        return (
          <g key={band}>
            <polygon points={area} fill={colour} fillOpacity={0.2} />
            {Array.from({ length: atoms }, (_, k) => (
              <polyline
                key={k}
                points={pointsOf(
                  rows.map((row) => energyY(band * APART_EV + row[k])),
                  xs,
                ).join(" ")}
                fill="none"
                stroke={colour}
                strokeWidth={1.2}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** The levels at the reader's spacing: thin where free, thick with two electrons, thick for half its length with one. */
function Rungs({ levels }: { levels: readonly Level[] }) {
  const hue = useChartHue();
  const wide = LADDER.right - LADDER.left;
  return (
    <g>
      {levels.map((level, k) => {
        const y = energyY(level.ev);
        return (
          <g key={k}>
            <line x1={LADDER.left} y1={y} x2={LADDER.right} y2={y} stroke="currentColor" strokeOpacity={0.6} />
            {level.electrons > 0 && (
              <line
                x1={LADDER.left}
                y1={y}
                x2={LADDER.left + (wide * level.electrons) / 2}
                y2={y}
                stroke={hue(ELECTRON_HUE)}
                strokeWidth={3.4}
                data-testid="occupied"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The row of atoms, what becomes of their two levels as they come together, and the levels at the spacing chosen with their electrons. */
export function ChainView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.bandgap.chart.${key}`, values);
  const here = spacingX(setup.spacing_nm);
  return (
    <svg
      viewBox={`0 0 ${CHAIN.width} ${CHAIN.height}`}
      role="img"
      aria-label={t("experiments.bandgap.view.chain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Atoms setup={setup} />
      <Fan atoms={setup.atoms} />
      <g className="fill-current" fontSize={15}>
        <path d={`M${CHAIN.left},${CHAIN.top} V${CHAIN.base} H${CHAIN.right}`} fill="none" stroke="currentColor" />
        <text x={8} y={CHAIN.top - 10}>
          {c("energy")}
        </text>
        {[-4, 0, 4, 8].map((ev) => (
          <text key={ev} x={CHAIN.left - 6} y={energyY(ev) + 4} textAnchor="end">
            {formatNumber(ev, 0, locale)}
          </text>
        ))}
        {[0.2, 0.4, 0.6, 0.8].map((nm) => (
          <text key={nm} x={spacingX(nm)} y={CHAIN.base + 17} textAnchor="middle">
            {formatNumber(nm, 1, locale)}
          </text>
        ))}
        <text x={CHAIN.right} y={CHAIN.base + 36} textAnchor="end">
          {c("spacing")}
        </text>
        <text x={(LADDER.left + LADDER.right) / 2} y={CHAIN.base + 17} textAnchor="middle">
          {c("here", { nm: formatNumber(setup.spacing_nm, 2, locale) })}
        </text>
      </g>
      <line x1={here} y1={CHAIN.top} x2={here} y2={CHAIN.base} stroke="currentColor" strokeDasharray="4 4" />
      <Rungs levels={ladder(setup)} />
    </svg>
  );
}

/** The second drawing: the bands' edges, 17 units an eV, and the column of words on the right. */
const GAP = {
  width: 400,
  height: 258,
  left: 20,
  right: 236,
  top: 30,
  full: 218,
  foot: 246,
  per_ev: 17,
  words: 250,
} as const;
const ARROW_X = 52;
/** What the eye sees, nm; beyond it the arrow is dashed. */
const SEEN_NM = [380, 750] as const;

/** A solid's full band and the free one above its gap, a dot for each power of ten of electrons up there, and how high a quantum lifts. */
export function GapView({ setup, shown }: { setup: Setup; shown: BandgapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const head = useId();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.bandgap.chart.${key}`, values);
  const free = GAP.full - GAP.per_ev * setup.gap_ev;
  const seen = SEEN_NM[0] <= setup.light_nm && setup.light_nm <= SEEN_NM[1];
  const light = seen ? css(onScreen(laserColour(setup.light_nm))) : "currentColor";
  const dots = Math.max(0, Math.floor(shown.carriers_lg));
  const middle = (GAP.full + free) / 2;
  const ev = (value: number) => formatNumber(value, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${GAP.width} ${GAP.height}`}
      role="img"
      aria-label={t("experiments.bandgap.view.gap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id={head} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={light} />
        </marker>
      </defs>
      <rect
        x={GAP.left}
        y={GAP.top}
        width={GAP.right - GAP.left}
        height={free - GAP.top}
        fill={hue(UPPER_HUE)}
        fillOpacity={0.2}
      />
      <rect
        x={GAP.left}
        y={GAP.full}
        width={GAP.right - GAP.left}
        height={GAP.foot - GAP.full}
        fill={hue(ELECTRON_HUE)}
        fillOpacity={0.75}
      />
      {Array.from({ length: dots }, (_, k) => (
        <circle key={k} cx={ARROW_X + 18 + 8 * k} cy={free - 6} r={3} fill={hue(ELECTRON_HUE)} data-testid="dot" />
      ))}
      <line
        x1={ARROW_X}
        y1={GAP.full}
        x2={ARROW_X}
        y2={GAP.full - GAP.per_ev * shown.quantum_ev}
        stroke={light}
        strokeWidth={4}
        strokeDasharray={seen ? undefined : "5 4"}
        markerEnd={`url(#${head})`}
      />
      <path
        d={`M${GAP.right + 2},${free} H${GAP.right + 8} V${GAP.full} H${GAP.right + 2}`}
        fill="none"
        stroke="currentColor"
      />
      <g className="fill-current" fontSize={13}>
        <text x={GAP.left} y={19}>
          {c("light", { nm: formatNumber(setup.light_nm, 0, locale), ev: ev(shown.quantum_ev) })}
        </text>
        <text x={GAP.words} y={GAP.top + 12}>
          {c("free")}
        </text>
        <text x={GAP.words} y={middle + 4}>
          {c("gap", { ev: ev(setup.gap_ev) })}
        </text>
        <text x={GAP.words} y={GAP.foot - 4}>
          {c("full")}
        </text>
      </g>
    </svg>
  );
}

/** The chart: gaps from 0 to 10 eV along, powers of ten from −70 to 30 up. */
const CHART = { width: 360, height: 232, left: 44, right: 344, top: 26, base: 190 } as const;
const MOST_EV = 10;
const POWERS = [-70, 30] as const;
/** The temperature of the chart's full line, °C. */
const ROOM_C = 27;
/** Copper's outer electrons per cm³, a power of ten (8.47·10²², Wikipedia, "Charge carrier density"). */
const COPPER_LG = 22.93;
/** The four solids, eV, and where their names stand beside their dots. */
const SOLIDS = [
  { key: "germanium", ev: 0.67, dx: 8, dy: -3, anchor: "start" },
  { key: "silicon", ev: 1.12, dx: 2, dy: 27, anchor: "middle" },
  { key: "diamond", ev: 5.47, dx: 8, dy: -7, anchor: "start" },
  { key: "silica", ev: 9, dx: -6, dy: 16, anchor: "end" },
] as const;
const gapX = (ev: number) => CHART.left + (ev / MOST_EV) * (CHART.right - CHART.left);
const powerY = (lg: number) => CHART.base - ((lg - POWERS[0]) / (POWERS[1] - POWERS[0])) * (CHART.base - CHART.top);

/** How many electrons warmth holds above a gap, over the gap: a straight line on a scale of powers of ten, and copper far above it. */
export function CarriersChart({ warmth }: { warmth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const c = (key: string) => t(`experiments.bandgap.chart.${key}`);
  const line = (celsius: number) => ({
    x1: gapX(0.5),
    y1: powerY(carriersLg(0.5, celsius)),
    x2: gapX(MOST_EV),
    y2: powerY(carriersLg(MOST_EV, celsius)),
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bandgap.view.chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <line {...line(ROOM_C)} stroke={hue(ELECTRON_HUE)} strokeWidth={2.4} />
        {warmth !== ROOM_C && <line {...line(warmth)} stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 4" />}
        <line
          x1={CHART.left}
          y1={powerY(COPPER_LG)}
          x2={CHART.right}
          y2={powerY(COPPER_LG)}
          stroke={hue(UPPER_HUE)}
          strokeWidth={2.4}
        />
      </g>
      <g className="fill-current" fontSize={11}>
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        <text x={6} y={14}>
          {c("above")}
        </text>
        {[20, 0, -20, -40, -60].map((lg) => (
          <text key={lg} x={CHART.left - 5} y={powerY(lg) + 4} textAnchor="end">
            {formatPowerOfTen(10 ** lg, { locale })}
          </text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((ev) => (
          <text key={ev} x={gapX(ev)} y={CHART.base + 15} textAnchor="middle">
            {formatNumber(ev, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 32} textAnchor="end">
          {c("gap_axis")}
        </text>
        <text x={CHART.right - 4} y={powerY(COPPER_LG) + 14} textAnchor="end">
          {c("copper")}
        </text>
        {SOLIDS.map(({ key, ev, dx, dy, anchor }) => {
          const [x, y] = [gapX(ev), powerY(carriersLg(ev, ROOM_C))];
          return (
            <g key={key}>
              <circle cx={x} cy={y} r={4} fill={hue(ELECTRON_HUE)} stroke="var(--bg-surface-2)" />
              <text
                x={x + dx}
                y={y + dy}
                textAnchor={anchor}
                stroke="var(--bg-surface-2)"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {t(`experiments.bandgap.solid.${key}`)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
