/**
 * The drawings of the page on charging without a plug: `TableView` (the charger, the phone over it and the field between them),
 * `ShareChart` (what arrives, over how far the phone lies aside) and `CouplingChart` (the coupling, which goes through naught). Every
 * number drawn is the port's (`simulate/wirelesscharge.ts`). The page (`wirelesscharge-page.tsx`) holds the state and the play,
 * `wirelesscharge-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  RADII,
  coupling,
  efficiency,
  figures,
  fluxWb,
  type ChargeFigures,
  type Setup,
} from "./simulate/wirelesscharge";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the field going up (and of the share with a capacitor), of the field coming back (and of the share without) and of the
 *  power at a held current. */
const HUES = { up: 0, back: 1, held: 2 } as const;
/** How far aside the charts and the slider go, mm. */
export const ASIDE_MM = 50;
/** Words on a line or a curve stand on their own ground. */
const GROUND = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

/** The scene in its own units: the charger's middle, its coil's height, and how much a millimetre is. */
const SCENE = { width: 360, height: 212, x: 106, y: 150, mm: 2.8 } as const;
const sceneX = (mm: number) => SCENE.x + mm * SCENE.mm;
const sceneY = (mm: number) => SCENE.y - mm * SCENE.mm;

/** The grid the field's lines are found on, mm: from the axis outwards and from the picture's foot to its top. No point lies on a wire. */
const GRID = { step: 1.5, across: 64, up: 53, low: -22.75 } as const;
/** The lines' levels as shares of the most the coil sends through any circle. */
const LEVELS = [0.05, 0.1, 0.17, 0.26, 0.37, 0.5, 0.65, 0.82] as const;

/** What the charger's coil sends through a circle of `r` round its axis at the height `z`, both mm, for one ampere. */
const sent = (r: number, z: number) => RADII.reduce((sum, a) => sum + fluxWb(a, r / 1000, z / 1000), 0);

/** One level's line as an SVG path, piece by piece: each cell's edges the level crosses, joined; mirrored to the axis's other side. */
function linePath(at: number[][], level: number): string {
  let d = "";
  for (let i = 0; i < GRID.across; i++) {
    for (let j = 0; j < GRID.up; j++) {
      const corners = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];
      const met = corners.flatMap(([i0, j0], n) => {
        const [i1, j1] = corners[(n + 1) % 4];
        const [from, to] = [at[i0][j0], at[i1][j1]];
        if (from < level === to < level) return [];
        const part = (level - from) / (to - from);
        return [[(i0 + part * (i1 - i0)) * GRID.step, GRID.low + (j0 + part * (j1 - j0)) * GRID.step]];
      });
      for (let n = 0; n + 1 < met.length; n += 2) {
        for (const side of [1, -1]) {
          const [a, b] = [met[n], met[n + 1]].map(([r, z]) => `${sceneX(side * r).toFixed(1)},${sceneY(z).toFixed(1)}`);
          d += `M${a}L${b}`;
        }
      }
    }
  }
  return d;
}

/** The field's lines round the charger's coil: they do not depend on the phone, so they are found once. */
function fieldLines(): string[] {
  const at = Array.from({ length: GRID.across + 1 }, (_, i) =>
    Array.from({ length: GRID.up + 1 }, (_, j) => sent(i * GRID.step, GRID.low + j * GRID.step)),
  );
  // Close to a wire the flux jumps about; just above the coil it does not.
  const most = Math.max(...RADII.map((r) => sent(1000 * r, 1)));
  return LEVELS.map((share) => linePath(at, share * most));
}

/** How far from the axis the field at the height `z` turns from going up to coming down, mm: there the flux through a circle is most. */
function turnsAt(z: number): number {
  let best = 0;
  let most = 0;
  for (let r = 5; r <= 80; r += 0.5) {
    const flux = sent(r, z);
    if (flux > most) [best, most] = [r, flux];
  }
  return best;
}

/** A flat coil cut through: its turns left and right of its middle. */
function CoilCut({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g fill={colour}>
      {RADII.flatMap((r) =>
        [-1, 1].map((side) => <circle key={`${side}${r}`} cx={x + side * r * 1000 * SCENE.mm} cy={y} r={1.6} />),
      )}
    </g>
  );
}

/** Where along the phone's coil the arrows stand, mm from its middle. */
const ARROWS_MM = [-17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5] as const;

/** Which way the charger's field goes through the phone's coil: up near the charger's middle, back down further out. */
function FieldArrows({ offset, y, turn }: { offset: number; y: number; turn: number }) {
  const hue = useChartHue();
  return (
    <g strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {ARROWS_MM.map((mm) => {
        const up = Math.abs(offset + mm) < turn;
        const x = sceneX(offset + mm);
        const [tail, tip] = up ? [y - 6, y - 20] : [y - 20, y - 6];
        const barb = up ? 5 : -5;
        return (
          <path
            key={mm}
            d={`M${x},${tail}V${tip}M${x - 3.5},${tip + barb}L${x},${tip}L${x + 3.5},${tip + barb}`}
            stroke={hue(up ? HUES.up : HUES.back)}
          />
        );
      })}
    </g>
  );
}

/** The charger below and the phone above it, cut through; the field's lines, the way it takes through the phone's coil, how far the
 *  phone lies aside, and what share of the power arrives. */
export function TableView({ setup, shown }: { setup: Setup; shown: ChargeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => fieldLines(), []);
  const turn = useMemo(() => turnsAt(setup.gap_mm), [setup.gap_mm]);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wirelesscharge.scene.${key}`, o);
  const x = sceneX(setup.offset_mm);
  const y = sceneY(setup.gap_mm);
  const { mm } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wirelesscharge.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.3} fill="none">
        {lines.map((d, k) => (
          <path key={k} d={d} />
        ))}
      </g>
      <rect
        x={sceneX(-36)}
        y={sceneY(1.2)}
        width={72 * mm}
        height={9 * mm}
        rx={6}
        className="fill-current"
        fillOpacity={0.12}
        stroke="currentColor"
      />
      <CoilCut x={SCENE.x} y={SCENE.y} colour="currentColor" />
      <rect
        x={x - 36 * mm}
        y={y - 9.5 * mm}
        width={72 * mm}
        height={10.7 * mm}
        rx={6}
        fill="var(--bg-surface-2)"
        fillOpacity={0.8}
        stroke="currentColor"
      />
      <CoilCut x={x} y={y} colour="currentColor" />
      <FieldArrows offset={setup.offset_mm} y={y} turn={turn} />
      <g fontSize={12} className="fill-current">
        <text x={x} y={y - 9.5 * mm - 6} textAnchor="middle" {...GROUND}>
          {p("phone")}
        </text>
        <text x={8} y={192} {...GROUND}>
          {p("charger")}
        </text>
        <text x={x + 8} y={204} {...GROUND}>
          {`${n(setup.offset_mm, 1)}${NBSP}mm`}
        </text>
      </g>
      <path d={`M${SCENE.x},194V206M${x},194V206M${SCENE.x},200H${x}`} fill="none" stroke="currentColor" />
      <text x={10} y={22} fontSize={15} fontWeight={600} className="fill-current" {...GROUND}>
        {p("arrives", { share: n(100 * shown.share, 1) })}
      </text>
      <rect x={236} y={11} width={112} height={12} rx={3} fill="var(--bg-surface-2)" stroke="currentColor" />
      <rect x={236} y={11} width={112 * shown.share} height={12} rx={3} fill={hue(HUES.up)} />
    </svg>
  );
}

/** A chart's frame in its own units: how far aside along. */
const CHART = { width: 360, height: 232, left: 46, right: 346, top: 48, base: 192 } as const;
const chartX = (mm: number) => CHART.left + (mm / ASIDE_MM) * (CHART.right - CHART.left);

/** The places a curve is worked out at: every millimetre, closer round the place where the coupling is naught, and that place itself. */
function placesFor(null_mm: number): number[] {
  const even = Array.from({ length: ASIDE_MM + 1 }, (_, mm) => mm);
  const close = [0, 0.05, 0.15, 0.3, 0.5, 0.75].flatMap((d) => [null_mm - d, null_mm + d]);
  return [...even, ...close].filter((mm) => mm >= 0 && mm <= ASIDE_MM).sort((a, b) => a - b);
}

/** The curve of the coupling at this height, over the places it is drawn at. */
function useCouplings(gap_mm: number, null_mm: number) {
  return useMemo(
    () => placesFor(null_mm).map((mm) => ({ mm, k: coupling(gap_mm / 1000, mm / 1000) })),
    [gap_mm, null_mm],
  );
}

/** The axis along the bottom, the same on both charts. */
function AsideAxis() {
  const { t } = useTranslation();
  return (
    <g fontSize={11} className="fill-current">
      {[0, 10, 20, 30, 40, 50].map((mm) => (
        <text key={mm} x={chartX(mm)} y={CHART.base + 15} textAnchor="middle">
          {mm}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {t("experiments.wirelesscharge.chart.aside")}
      </text>
    </g>
  );
}

/** What arrives over how far the phone lies aside: the best share with and without the phone's capacitor, and the power if the charger
 *  just held its current. The curve of the reader's phone is bold, the dot its place. */
export function ShareChart({ setup, shown }: { setup: Setup; shown: ChargeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.wirelesscharge.chart.${key}`);
  const places = useCouplings(setup.gap_mm, shown.null_mm);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curve = (value: (k: number) => number) =>
    places.map(({ mm, k }) => `${chartX(mm).toFixed(1)},${y(value(k)).toFixed(1)}`).join(" ");
  const curves = [
    { key: "with", hue: HUES.up, bold: setup.tuned, value: (k: number) => efficiency(k, setup.quality, true) },
    { key: "without", hue: HUES.back, bold: !setup.tuned, value: (k: number) => efficiency(k, setup.quality, false) },
    { key: "held", hue: HUES.held, bold: false, value: (k: number) => (k / shown.middle_coupling) ** 2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wirelesscharge.view_share")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {curves.map(({ key, hue: index, bold }, k) => (
          <g key={key} transform={`translate(${k === 1 ? 190 : 10},${k === 2 ? 32 : 15})`}>
            <line x1={0} x2={16} y1={-4} y2={-4} stroke={hue(index)} strokeWidth={bold ? 3.5 : 1.8} />
            <text x={21}>{name(key)}</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((share) => (
          <text key={share} x={CHART.left - 6} y={y(share) + 4} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        <text x={CHART.left} y={CHART.height - 7}>
          {name("percent")}
        </text>
      </g>
      <AsideAxis />
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.map(({ key, hue: index, bold, value }) => (
        <polyline
          key={key}
          points={curve(value)}
          fill="none"
          stroke={hue(index)}
          strokeWidth={bold ? 3 : 1.6}
          strokeLinejoin="round"
        />
      ))}
      <circle
        cx={chartX(Math.min(ASIDE_MM, setup.offset_mm))}
        cy={y(shown.share)}
        r={5}
        fill={hue(setup.tuned ? HUES.up : HUES.back)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick's chart: the coupling's range. */
const RANGE = { most: 0.7, least: -0.14 } as const;

/** The coupling over how far the phone lies aside, at the page's start: down through naught, and a little below it further out. */
export function CouplingChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(start), [start]);
  const places = useCouplings(start.gap_mm, shown.null_mm);
  const y = (k: number) => CHART.base - ((k - RANGE.least) / (RANGE.most - RANGE.least)) * (CHART.base - CHART.top);
  const line = (from: number, to: number) =>
    places
      .filter(({ mm }) => mm >= from && mm <= to)
      .map(({ mm, k }) => `${chartX(mm).toFixed(1)},${y(k).toFixed(1)}`)
      .join(" ");
  const name = (key: string) => t(`experiments.wirelesscharge.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wirelesscharge.view_coupling")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <AsideAxis />
      <g fontSize={11} className="fill-current">
        <text x={8} y={18}>
          {name("coupling")}
        </text>
        {[0, 0.2, 0.4, 0.6].map((k) => (
          <text key={k} x={CHART.left - 6} y={y(k) + 4} textAnchor="end">
            {formatNumber(k, 1, locale)}
          </text>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={CHART.left} x2={CHART.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      <g fill="none" strokeWidth={3} strokeLinejoin="round">
        <polyline points={line(0, shown.null_mm)} stroke={hue(HUES.up)} />
        <polyline points={line(shown.null_mm, ASIDE_MM)} stroke={hue(HUES.back)} />
      </g>
      <circle cx={chartX(shown.null_mm)} cy={y(0)} r={5} fill="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={chartX(shown.null_mm) + 4} y={y(0) - 12}>
          {`${formatNumber(shown.null_mm, 1, locale)}${NBSP}mm`}
        </text>
        <text x={chartX(15) + 14} y={y(0.36)}>
          {name("from_below")}
        </text>
        <text x={chartX(22)} y={y(-0.1)} textAnchor="end">
          {name("from_behind")}
        </text>
      </g>
    </svg>
  );
}
