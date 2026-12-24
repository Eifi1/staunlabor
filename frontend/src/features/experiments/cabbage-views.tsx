/**
 * The drawings of the page of red and blue cabbage: `GlassView`, `LightChart`, `ShareChart`, `GreenView`.
 *
 * Apart from `cabbage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `cabbage-sections.tsx` the text below it, and this file the drawings. Every share,
 * light and colour is the port's (`simulate/cabbage.ts`); a single wavelength's colour is the site's own way
 * to the screen (`simulate/colour.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  FORM_NAMES,
  PHS,
  TOLD_NM,
  absorbance,
  colour,
  shares,
  type CabbageFigures,
  type FormName,
  type Setup,
} from "./simulate/cabbage";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

/** Fixed inks for the four forms: they name the dye's own colours, the same in light and dark. */
const INKS: Record<FormName, string> = { red: "#e11d48", purple: "#a855f7", blue: "#3b82f6", yellow: "#ca8a04" };
/** The daylight behind a glass, and the glass itself. */
const DAY = "#ffffff";
const RIM = "#64748b";

/** The scene: the glass on the left, on the right the bar of the forms and the row of glasses. */
const SCENE = { width: 560, height: 250, left: 200, wide: 344 } as const;
const GLASS = { x: 30, y: 40, width: 138, height: 180 } as const;
const BAR = { y: 34, height: 24, legend: [82, 104] } as const;
const ROW = { title: 138, y: 148, width: 18, height: 56, numbers: 220, marker: 228 } as const;
const STEPS = Array.from({ length: PHS[1] - PHS[0] + 1 }, (_, i) => PHS[0] + i);
const STEP = (SCENE.wide - ROW.width) / (PHS[1] - PHS[0]);

/** One wavelength's colour, as bright as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

/** Of a hundred dye molecules, how many are in each form: a bar, and the numbers under it. */
function FormsBar({ parts }: { parts: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const before = (i: number) => parts.slice(0, i).reduce((sum, part) => sum + part, 0);
  return (
    <g>
      <text x={SCENE.left} y={BAR.y - 12} fontSize={15} className="fill-current">
        {t("experiments.cabbage.scene.hundred")}
      </text>
      {FORM_NAMES.map((name, i) => {
        const x = SCENE.left + (i % 2) * (SCENE.wide / 2);
        const y = BAR.legend[Math.floor(i / 2)];
        return (
          <g key={name}>
            <rect
              x={SCENE.left + before(i) * SCENE.wide}
              y={BAR.y}
              width={parts[i] * SCENE.wide}
              height={BAR.height}
              fill={INKS[name]}
            />
            <rect x={x} y={y - 11} width={12} height={12} rx={2} fill={INKS[name]} />
            <text x={x + 19} y={y} fontSize={15} className="fill-current">
              {`${t(`experiments.cabbage.forms.${name}`)} ${formatNumber(100 * parts[i], 0, locale)}`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The same juice at every whole pH, and where the glass is now. */
function JuiceRow({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { strength_umol_l } = setup;
  const colours = useMemo(() => STEPS.map((ph) => css(colour(shares(ph), strength_umol_l))), [strength_umol_l]);
  const at = SCENE.left + ROW.width / 2 + (setup.ph - PHS[0]) * STEP;
  return (
    <g>
      <text x={SCENE.left} y={ROW.title} fontSize={15} className="fill-current">
        {t("experiments.cabbage.scene.row")}
      </text>
      {STEPS.map((ph, i) => (
        <g key={ph}>
          <rect
            x={SCENE.left + i * STEP}
            y={ROW.y}
            width={ROW.width}
            height={ROW.height}
            rx={4}
            fill={colours[i]}
            stroke={RIM}
          />
          <text
            x={SCENE.left + ROW.width / 2 + i * STEP}
            y={ROW.numbers}
            fontSize={13}
            textAnchor="middle"
            className="fill-current"
          >
            {ph}
          </text>
        </g>
      ))}
      <path d={`M${at.toFixed(1)},${ROW.marker} l7,12 h-14 Z`} className="fill-current" data-testid="cabbage-marker" />
    </g>
  );
}

/**
 * The glass before daylight in the colour that comes through it, its pH above; beside it how the dye is shared
 * out among its four forms, and the same juice at every whole pH.
 */
export function GlassView({ setup, shown }: { setup: Setup; shown: CabbageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y, width, height } = GLASS;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cabbage.view_glass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x + width / 2} y={24} fontSize={18} fontWeight={600} textAnchor="middle" className="fill-current">
        {`pH ${formatNumber(setup.ph, 2, locale)}`}
      </text>
      <rect x={x - 12} y={y - 6} width={width + 24} height={height + 18} rx={6} fill={DAY} />
      <path
        d={`M${x},${y + 26} H${x + width} V${y + height - 10} q0,10 -10,10 H${x + 10} q-10,0 -10,-10 Z`}
        fill={css(shown.colour)}
      />
      <path
        d={`M${x},${y} V${y + height - 10} q0,10 10,10 H${x + width - 10} q10,0 10,-10 V${y}`}
        fill="none"
        stroke={RIM}
        strokeWidth={4}
      />
      <FormsBar parts={shown.shares} />
      <JuiceRow setup={setup} />
    </svg>
  );
}

/** The two charts' frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, top: 32, base: 136, ticks: 160 } as const;
const chartY = (share: number) => CHART.base - share * (CHART.base - CHART.top);

/** The upright axis of both charts, naught to a hundred per cent, and its words. */
function PercentAxis({ words }: { words: string }) {
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <text x={4} y={12} fontSize={11} className="fill-current">
        {words}
      </text>
      {[0, 50, 100].map((value) => (
        <text
          key={value}
          x={CHART.left - 6}
          y={chartY(value / 100) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {value}
        </text>
      ))}
    </g>
  );
}

const LIGHT = { from: 400, to: 700, step: 5 } as const;
const LIGHTS = Array.from({ length: (LIGHT.to - LIGHT.from) / LIGHT.step }, (_, i) => {
  const nm = LIGHT.from + (i + 0.5) * LIGHT.step;
  return { nm, ink: spectral(nm) };
});

/** What the glass leaves of daylight, wavelength by wavelength, each in its own colour. */
export function LightChart({ setup, shown }: { setup: Setup; shown: CabbageFigures }) {
  const { t } = useTranslation();
  const x = (nm: number) => CHART.left + ((nm - LIGHT.from) / (LIGHT.to - LIGHT.from)) * (CHART.right - CHART.left);
  const wide = x(LIGHT.from + LIGHT.step) - x(LIGHT.from);
  const passing = LIGHTS.map(({ nm }) => 10 ** -absorbance(shown.shares, setup.strength_umol_l, nm));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cabbage.view_light")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LIGHTS.map(({ nm, ink }, i) => (
        <rect
          key={nm}
          x={x(nm) - wide / 2}
          y={chartY(passing[i])}
          width={wide + 0.3}
          height={CHART.base - chartY(passing[i])}
          fill={ink}
        />
      ))}
      <polyline
        points={LIGHTS.map(({ nm }, i) => `${x(nm).toFixed(1)},${chartY(passing[i]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line
        x1={CHART.left}
        y1={chartY(1)}
        x2={CHART.right}
        y2={chartY(1)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <PercentAxis words={t("experiments.cabbage.light.axis")} />
      {[400, 500, 600, 700].map((nm) => (
        <text
          key={nm}
          x={x(nm)}
          y={CHART.ticks}
          fontSize={11}
          textAnchor={nm === LIGHT.to ? "end" : "middle"}
          className="fill-current"
        >
          {nm === LIGHT.to ? `${nm} nm` : nm}
        </text>
      ))}
    </svg>
  );
}

/** Where each form's name stands over its hill, by pH. */
const NAMES_AT: Record<FormName, number> = { red: 1.4, purple: 5.6, blue: 9, yellow: 12.7 };
const HILL_STEPS = 140;
const HILLS = Array.from({ length: HILL_STEPS + 1 }, (_, i) => {
  const ph = PHS[0] + (i / HILL_STEPS) * (PHS[1] - PHS[0]);
  return { ph, parts: shares(ph) };
});

/** The four forms' shares over the pH, and where the glass is now. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const x = (ph: number) => CHART.left + ((ph - PHS[0]) / (PHS[1] - PHS[0])) * (CHART.right - CHART.left);
  const now = shares(setup.ph);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cabbage.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={x(setup.ph)}
        y1={CHART.top}
        x2={x(setup.ph)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {FORM_NAMES.map((name, i) => (
        <g key={name}>
          <polyline
            points={HILLS.map(({ ph, parts }) => `${x(ph).toFixed(1)},${chartY(parts[i]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={INKS[name]}
            strokeWidth={2.5}
          />
          <circle cx={x(setup.ph)} cy={chartY(now[i])} r={3.5} fill={INKS[name]} />
          <text x={x(NAMES_AT[name])} y={CHART.top - 6} fontSize={11} textAnchor="middle" className="fill-current">
            {t(`experiments.cabbage.forms.${name}`)}
          </text>
        </g>
      ))}
      <PercentAxis words={t("experiments.cabbage.chart.axis")} />
      {[0, 2, 4, 6, 8, 10, 12].map((ph) => (
        <text key={ph} x={x(ph)} y={CHART.ticks} fontSize={11} textAnchor="middle" className="fill-current">
          {ph}
        </text>
      ))}
      <text x={CHART.right} y={CHART.ticks} fontSize={11} textAnchor="end" className="fill-current">
        pH 14
      </text>
    </svg>
  );
}

/** The trick's drawing: three glasses, under each the three lights that are left. */
const TRICK = {
  width: 340,
  height: 196,
  columns: [60, 170, 280],
  glass: { y: 26, width: 64, height: 58 },
  base: 172,
  tall: 60,
  bar: 24,
  gap: 30,
} as const;
/** The pH and the strength the three glasses are drawn for: the page's start, in the middle of the green. */
const GREEN: Setup = { ph: 11.5, strength_umol_l: 20 };
const LIGHT_INKS = TOLD_NM.map(spectral);

/** The green taken apart: the blue form of a glass alone, its yellow form alone, and both, as they are in it. */
export function GreenView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { glass, base, tall, bar, gap } = TRICK;
  const [red, purple, blue, yellow] = shares(GREEN.ph);
  const glasses = [
    { key: "blue", parts: [0, 0, blue, 0] },
    { key: "yellow", parts: [0, 0, 0, yellow] },
    { key: "both", parts: [red, purple, blue, yellow] },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.cabbage.view_green")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {glasses.map(({ key, parts }, i) => {
        const middle = TRICK.columns[i];
        return (
          <g key={key}>
            <text x={middle} y={17} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {t(`experiments.cabbage.green.${key}`)}
            </text>
            <rect
              x={middle - glass.width / 2}
              y={glass.y}
              width={glass.width}
              height={glass.height}
              rx={5}
              fill={css(colour(parts, GREEN.strength_umol_l))}
              stroke={RIM}
              strokeWidth={2}
            />
            {TOLD_NM.map((nm, k) => {
              const passes = 10 ** -absorbance(parts, GREEN.strength_umol_l, nm);
              const x = middle + (k - 1) * gap;
              return (
                <g key={nm} fontSize={11} textAnchor="middle">
                  <rect
                    x={x - bar / 2}
                    y={base - passes * tall}
                    width={bar}
                    height={passes * tall}
                    fill={LIGHT_INKS[k]}
                    stroke={RIM}
                    strokeWidth={0.5}
                  />
                  <text x={x} y={base - passes * tall - 4} className="fill-current">
                    {formatNumber(100 * passes, 0, locale)}
                  </text>
                  <text x={x} y={base + 14} className="fill-current">
                    {nm}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
