/**
 * The drawings of the red ruby: `StoneView` (the cut stone on its light table, a thousand of its aluminium places beside it),
 * `SpectrumView` (which light comes through), `LevelsView` (the two steps an electron of chromium can take) and `RibbonView` (the
 * stone's colour from the weak field to the strong one).
 *
 * Apart from `ruby-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `ruby-sections.tsx` the text below it, and this file the drawings. Every colour is the port's (`simulate/ruby.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, onScreen } from "./simulate/colour";
import { FIELD_EV, HC_EV_NM, HOST_FIELD_EV, colour, taking, type Light, type StoneFigures } from "./simulate/ruby";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

const inkOf = (fieldEv: number, depth: number, light: Light) => css(onScreen(colour(fieldEv, depth, light)));
const spectral = (nm: number) => css(onScreen(laserColour(nm)));

const STONE = { width: 360, height: 220, x: 104, y: 110 } as const;
/** The light table, white under every lamp, as the eye takes it: the same in both themes. */
const TABLE = "#f8f8f6";
/** The cut's three rings from outside in: half the width and the height, the corner cut off, and how much of the thickness the light crosses. */
const RINGS = [
  { halfWidth: 86, halfHeight: 92, corner: 34, way: 0.4 },
  { halfWidth: 68, halfHeight: 74, corner: 27, way: 0.7 },
  { halfWidth: 48, halfHeight: 54, corner: 19, way: 1 },
] as const;
/** A thousand places: 25 in a row, 40 rows. */
const PLACES = { count: 1000, row: 25, step: 5, left: 218, top: 12 } as const;
/** From one chromium to the next: without a divisor in common with 1000, so no place comes twice, and none stand in a row. */
const SCATTER = { first: 212, stride: 377 } as const;

function corners({ halfWidth, halfHeight, corner }: (typeof RINGS)[number]): [number, number][] {
  const [w, h, c] = [halfWidth, halfHeight, corner];
  const right: [number, number][] = [
    [w - c, -h],
    [w, c - h],
    [w, h - c],
    [w - c, h],
  ];
  const left = right.map(([x, y]): [number, number] => [-x, -y]);
  return [...right, ...left].map(([x, y]) => [STONE.x + x, STONE.y + y]);
}

const pathOf = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${x},${y}`).join(" ");
const CUT = RINGS.map(corners);

/** The stone on the light table and a thousand of its aluminium places, those with chromium as thick dots. */
export function StoneView({
  fieldEv,
  depth,
  perThousand,
  light,
}: {
  fieldEv: number;
  depth: number;
  perThousand: number;
  light: Light;
}) {
  const { t } = useTranslation();
  const at = (place: number) => ({
    cx: PLACES.left + (place % PLACES.row) * PLACES.step,
    cy: PLACES.top + Math.floor(place / PLACES.row) * PLACES.step,
  });
  const swapped = Array.from(
    { length: Math.round(perThousand) },
    (_, k) => (SCATTER.first + k * SCATTER.stride) % PLACES.count,
  );
  return (
    <svg
      viewBox={`0 0 ${STONE.width} ${STONE.height}`}
      role="img"
      aria-label={t("experiments.ruby.view_stone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={STONE.width} height={STONE.height} fill={TABLE} />
      {RINGS.map(({ way }, k) => (
        <polygon
          key={way}
          points={pathOf(CUT[k])}
          fill={inkOf(fieldEv, depth * way, light)}
          stroke="#6b6b6b"
          strokeWidth={k === 0 ? 1.5 : 0.8}
        />
      ))}
      {CUT[0].map(([x, y], k) => (
        <line key={k} x1={x} y1={y} x2={CUT[2][k][0]} y2={CUT[2][k][1]} stroke="#6b6b6b" strokeWidth={0.8} />
      ))}
      <g fill="#a3a3a3">
        {Array.from({ length: PLACES.count }, (_, place) => (
          <circle key={place} {...at(place)} r={1.1} />
        ))}
      </g>
      <g fill="#7f1d1d" stroke={TABLE} strokeWidth={0.8}>
        {swapped.map((place) => (
          <circle key={place} {...at(place)} r={3.2} />
        ))}
      </g>
    </svg>
  );
}

const CHART = {
  width: 360,
  height: 226,
  left: 14,
  right: 346,
  from: 380,
  to: 720,
  strip: 8,
  top: 56,
  base: 176,
} as const;
const STEP_NM = 4;
const BARS = Array.from({ length: (CHART.to - CHART.from) / STEP_NM }, (_, k) => CHART.from + k * STEP_NM);
const BAR = ((CHART.right - CHART.left) * STEP_NM) / (CHART.to - CHART.from);
const INKS = BARS.map((nm) => spectral(nm + STEP_NM / 2));
const chartX = (nm: number) => CHART.left + ((CHART.right - CHART.left) * (nm - CHART.from)) / (CHART.to - CHART.from);
/** Half the width of a band's number: it stays inside the chart. */
const HALF_LABEL = 26;

/** Every colour, how much of it comes through the stone, and how strongly the chromium takes it. */
export function SpectrumView({ fieldEv, shown }: { fieldEv: number; shown: StoneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tall = CHART.base - CHART.top;
  const taken = [...BARS, CHART.to].map((nm) => [chartX(nm), CHART.base - (tall / 1.1) * taking(nm, fieldEv)]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ruby.view_spectrum")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BARS.map((nm, k) => {
        const through = tall * Math.exp(-shown.depth * taking(nm + STEP_NM / 2, fieldEv));
        // A little wider than its place, or hairlines show between the bars.
        const width = BAR + (k < BARS.length - 1 ? 0.5 : 0);
        return (
          <g key={nm} fill={INKS[k]}>
            <rect x={chartX(nm)} y={CHART.strip} width={width} height={18} />
            <rect x={chartX(nm)} y={CHART.base - through} width={width} height={through} />
          </g>
        );
      })}
      <line x1={CHART.left} x2={CHART.right} y1={CHART.base} y2={CHART.base} stroke="currentColor" />
      <polyline
        points={taken.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--bg-surface-2)"
        strokeWidth={5}
      />
      <polyline
        points={taken.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[shown.first_nm, shown.second_nm].map((nm, k) => (
        <text
          key={k}
          x={Math.max(CHART.left + HALF_LABEL, chartX(nm))}
          y={46}
          fontSize={12}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(nm, 0, locale)}\u00a0nm`}
        </text>
      ))}
      {[400, 500, 600, 700].map((nm) => (
        <g key={nm}>
          <line x1={chartX(nm)} x2={chartX(nm)} y1={CHART.base} y2={CHART.base + 5} stroke="currentColor" />
          <text x={chartX(nm)} y={CHART.base + 18} fontSize={11} textAnchor="middle" className="fill-current">
            {nm}
          </text>
        </g>
      ))}
      <text x={CHART.width / 2} y={CHART.height - 10} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ruby.chart.wavelength")}
      </text>
    </svg>
  );
}

const LEVELS = { width: 360, height: 196, base: 158, perEv: 58, line: 84 } as const;
const GEMS = [
  { name: "ruby", x: 92, field: HOST_FIELD_EV.corundum },
  { name: "emerald", x: 262, field: HOST_FIELD_EV.beryl },
] as const;

/** The lower and the upper level of chromium's electrons in ruby and in emerald, and the light that lifts one. */
export function LevelsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${LEVELS.width} ${LEVELS.height}`}
      role="img"
      aria-label={t("experiments.ruby.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {GEMS.map(({ name, x, field }) => {
        const top = LEVELS.base - LEVELS.perEv * field;
        const nm = HC_EV_NM / field;
        const arrow = x - 18;
        return (
          <g key={name}>
            {[LEVELS.base, top].map((y) => (
              <line
                key={y}
                x1={x - LEVELS.line / 2}
                x2={x + LEVELS.line / 2}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeWidth={3}
              />
            ))}
            <g stroke={spectral(nm)} fill={spectral(nm)}>
              <line x1={arrow} x2={arrow} y1={LEVELS.base - 3} y2={top + 14} strokeWidth={5} />
              <polygon points={`${arrow - 8},${top + 15} ${arrow + 8},${top + 15} ${arrow},${top + 3}`} />
            </g>
            <text x={x} y={96} fontSize={12} fontWeight={600} className="fill-current">
              {`${formatNumber(field, 2, locale)}\u00a0eV`}
            </text>
            <text x={x} y={113} fontSize={12} className="fill-current">
              {`${formatNumber(nm, 0, locale)}\u00a0nm`}
            </text>
            <text x={x} y={LEVELS.height - 14} fontSize={12} textAnchor="middle" className="fill-current">
              {t(`experiments.ruby.play.${name}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const RIBBON = { width: 360, height: 206, left: 14, right: 346, tall: 40, rows: { daylight: 48, bulb: 116 } } as const;
const SLICES = 80;
/** How deep in chromium the ribbon's stones are: five of a thousand places in 5 mm of corundum. */
export const RIBBON_STONE = {
  host: "corundum",
  field_ev: 2.23,
  per_thousand: 5,
  thick_mm: 5,
  light: "daylight",
} as const;
const ribbonX = (field: number) =>
  RIBBON.left + ((RIBBON.right - RIBBON.left) * (field - FIELD_EV[0])) / (FIELD_EV[1] - FIELD_EV[0]);

/** The stone's colour by the field alone, by day and under a light bulb; ruby and emerald marked. */
export function RibbonView({ depth }: { depth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const slice = (RIBBON.right - RIBBON.left) / SLICES;
  const inks = useMemo(() => {
    const fields = Array.from(
      { length: SLICES },
      (_, k) => FIELD_EV[0] + ((FIELD_EV[1] - FIELD_EV[0]) * (k + 0.5)) / SLICES,
    );
    return {
      daylight: fields.map((field) => inkOf(field, depth, "daylight")),
      bulb: fields.map((field) => inkOf(field, depth, "bulb")),
    };
  }, [depth]);
  return (
    <svg
      viewBox={`0 0 ${RIBBON.width} ${RIBBON.height}`}
      role="img"
      aria-label={t("experiments.ruby.view_ribbon")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["daylight", "bulb"] as const).map((light) => (
        <g key={light}>
          <text x={RIBBON.left} y={RIBBON.rows[light] - 7} fontSize={12} className="fill-current">
            {t(`experiments.ruby.play.lights.${light}`)}
          </text>
          {inks[light].map((ink, k) => (
            <rect
              key={k}
              x={RIBBON.left + k * slice}
              y={RIBBON.rows[light]}
              width={slice + (k < SLICES - 1 ? 0.5 : 0)}
              height={RIBBON.tall}
              fill={ink}
            />
          ))}
          {GEMS.map(({ name, field }) => (
            <line
              key={name}
              x1={ribbonX(field)}
              x2={ribbonX(field)}
              y1={RIBBON.rows[light]}
              y2={RIBBON.rows[light] + RIBBON.tall}
              stroke="#ffffff"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
          ))}
        </g>
      ))}
      {GEMS.map(({ name, field }) => (
        <text
          key={name}
          x={ribbonX(field)}
          y={18}
          fontSize={12}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {t(`experiments.ruby.play.${name}`)}
        </text>
      ))}
      {[2, 2.1, 2.2, 2.3].map((field) => (
        <text key={field} x={ribbonX(field)} y={172} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(field, 1, locale)}
        </text>
      ))}
      <text x={RIBBON.width / 2} y={RIBBON.height - 12} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ruby.chart.field")}
      </text>
    </svg>
  );
}
