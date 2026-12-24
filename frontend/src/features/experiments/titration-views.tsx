/**
 * The drawings of the drop that turns it all: `SceneView` (the glass under the
 * burette, beside it the pH over the drops) and `TrickView` (the last drops one
 * by one: how much acid is left, and the pH).
 *
 * Apart from `titration-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `titration-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/titration.ts`); the colours alone are this file's.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DROP_ML,
  mostDrops,
  phAfter,
  share,
  type Flask,
  type Indicator,
  type TitrationFigures,
} from "./simulate/titration";
import { STAGE, VIEW_FRAME } from "./stage";

type Rgb = readonly [number, number, number];
/** The light each dye lets through, with its hydrogen and without it: red, green, blue. */
const COLOURS: Readonly<Record<Indicator, readonly [Rgb, Rgb]>> = {
  phenolphthalein: [
    [232, 242, 250],
    [214, 30, 150],
  ],
  bromothymol: [
    [246, 200, 14],
    [30, 92, 214],
  ],
  methyl_orange: [
    [218, 36, 30],
    [250, 204, 24],
  ],
};

/**
 * The glass's colour with `part` of the dye changed. The two forms lie in the
 * same light one behind the other, so what each lets through multiplies: yellow
 * and blue make green, as they do in the flask, where the middle of the two
 * numbers would be grey.
 */
function colourOf(indicator: Indicator, part: number): string {
  const [held, freed] = COLOURS[indicator];
  const [r, g, b] = held.map((from, i) => Math.round(from ** (1 - part) * freed[i] ** part));
  return `rgb(${r} ${g} ${b})`;
}

/** The scene in its own units: the glass on the left, the chart on the right. */
const SCENE = { width: 400, height: 284, left: 214, right: 388, top: 22, foot: 244 };
const GLASS = { left: 28, right: 142, top: 96, base: 226, ml: 125 };
const BURETTE = { x: 85, top: 6, foot: 60, tip: 74, half: 8 };
const CURVE_HUE = 0;
const ACID_HUE = 1;
const LYE_HUE = 2;
const PH = { low: 0, high: 14 };

/** The drop on its way down, or the thread of a fast run. */
function Falling({ part, stream, surface }: { part: number; stream: boolean; surface: number }) {
  const { x, tip } = BURETTE;
  if (stream) {
    return <line x1={x} y1={tip} x2={x} y2={surface} stroke="currentColor" strokeWidth={2} strokeDasharray="5 6" />;
  }
  if (part <= 0) return null;
  // Falling, so by the square of the time.
  return <circle cx={x} cy={tip + 4 + (surface - tip - 4) * part * part} r={3.2} className="fill-current" />;
}

/** The burette with what is left of its lye, the glass filled to its height in the dye's colour, both numbers under it. */
function Glass({
  flask,
  shown,
  part,
  stream,
}: {
  flask: Flask;
  shown: TitrationFigures;
  part: number;
  stream: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, ml } = GLASS;
  const full = flask.flask_ml + shown.base_ml;
  const surface = base - (full / ml) * (base - top);
  const { x, half, foot, tip } = BURETTE;
  const gone = (flask.drops / mostDrops(flask)) * (foot - BURETTE.top - 8);
  const middle = (left + right) / 2;
  return (
    <g>
      <rect
        x={x - half}
        y={BURETTE.top + 4 + gone}
        width={2 * half}
        height={foot - BURETTE.top - 4 - gone}
        className="fill-current"
        fillOpacity={0.18}
      />
      <path
        d={`M${x - half},${BURETTE.top} V${foot} L${x - 2},${tip - 6} V${tip} M${x + half},${BURETTE.top} V${foot} L${x + 2},${tip - 6} V${tip}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={x - 13} y1={foot + 3} x2={x + 13} y2={foot + 3} stroke="currentColor" strokeWidth={3} />
      <Falling part={part} stream={stream} surface={surface} />
      <rect
        x={left}
        y={surface}
        width={right - left}
        height={base - surface}
        fill={colourOf(flask.indicator, shown.share)}
        data-testid="liquid"
      />
      <path
        d={`M${left - 5},${top} Q${left},${top} ${left},${top + 6} V${base} H${right} V${top + 6} Q${right},${top} ${right + 5},${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={middle} y={base + 24} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {`pH ${formatNumber(shown.ph, 2, locale)}`}
      </text>
      <text x={middle} y={base + 42} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.titration.scene.drops", { n: formatNumber(flask.drops, 0, locale) })}
      </text>
    </g>
  );
}

/** Where the curve is computed: every drop round the jump, and evenly elsewhere. */
function stops(flask: Flask, equal: number): number[] {
  const most = mostDrops(flask);
  const even = Array.from({ length: 81 }, (_, i) => Math.round((most * i) / 80));
  const near = Array.from({ length: 41 }, (_, i) => Math.round(equal) - 20 + i);
  return [...new Set([...even, ...near, flask.drops])].filter((n) => n >= 0 && n <= most).sort((a, b) => a - b);
}

/** The pH over the drops: the whole curve dashed, so far drawn through; the dye's colours beside the axis. */
function Chart({ flask, shown }: { flask: Flask; shown: TitrationFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const strip = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { left, right, top, foot } = SCENE;
  const most = mostDrops(flask);
  const equal = shown.equivalence_drops;
  const xOf = (n: number) => left + (n / most) * (right - left);
  const yOf = (ph: number) => foot - ((ph - PH.low) / (PH.high - PH.low)) * (foot - top);
  const points = stops(flask, equal).map((n) => ({
    n,
    at: `${xOf(n).toFixed(1)},${yOf(phAfter(flask, n)).toFixed(1)}`,
  }));
  const line = (upTo: number) =>
    points
      .filter(({ n }) => n <= upTo)
      .map(({ at }) => at)
      .join(" ");
  return (
    <g>
      <defs>
        <linearGradient id={strip} x1={0} y1={1} x2={0} y2={0}>
          {Array.from({ length: 29 }, (_, i) => (
            <stop
              key={i}
              offset={i / 28}
              stopColor={colourOf(flask.indicator, share(flask.indicator, PH.low + ((PH.high - PH.low) * i) / 28))}
            />
          ))}
        </linearGradient>
      </defs>
      <rect
        x={left - 11}
        y={top}
        width={9}
        height={foot - top}
        fill={`url(#${strip})`}
        stroke="currentColor"
        strokeWidth={0.5}
      />
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={foot} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10, 12, 14].map((ph) => (
        <g key={ph}>
          <line x1={left} y1={yOf(ph)} x2={right} y2={yOf(ph)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={left - 15} y={yOf(ph) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {ph}
          </text>
        </g>
      ))}
      <text x={left - 15} y={top - 9} fontSize={10} textAnchor="end" className="fill-current">
        pH
      </text>
      <line x1={xOf(equal)} y1={top} x2={xOf(equal)} y2={foot} stroke="currentColor" strokeDasharray="2 4" />
      <text x={xOf(equal)} y={top - 9} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.titration.chart.equal")}
      </text>
      {[0, 0.5, 1, 1.5, 2].map((k) => (
        <text
          key={k}
          x={xOf(k * equal) + (k === 2 ? 5 : 0)}
          y={foot + 13}
          fontSize={9}
          textAnchor={k === 2 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(k * equal, 0, locale)}
        </text>
      ))}
      <text x={right} y={foot + 28} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.titration.chart.axis")}
      </text>
      <polyline points={line(most)} fill="none" stroke={hue(CURVE_HUE)} strokeOpacity={0.55} strokeDasharray="3 3" />
      <polyline points={line(flask.drops)} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.4} />
      <circle
        cx={xOf(flask.drops)}
        cy={yOf(shown.ph)}
        r={5}
        fill={colourOf(flask.indicator, shown.share)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </g>
  );
}

/**
 * The glass under the burette, filled to its height and in its dye's colour,
 * the drop on its way (`part` of the fall) or the thread of a fast run; beside
 * it the pH over the drops, the dye's colour at every pH along the axis, and
 * the drop dashed at which as much lye as acid has fallen.
 */
export function SceneView({
  flask,
  shown,
  part = 0,
  stream = false,
}: {
  flask: Flask;
  shown: TitrationFigures;
  part?: number;
  stream?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.titration.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glass flask={flask} shown={shown} part={part} stream={stream} />
      <Chart flask={flask} shown={shown} />
    </svg>
  );
}

/** The trick's two panels, one over the other, and the drops they show to either side. */
const PANEL = { width: 360, height: 290, left: 40, right: 346 };
const ACID_BOX = { top: 26, foot: 112 };
const PH_BOX = { top: 150, foot: 262 };
const AROUND = 10;

/**
 * The trick: the last ten drops before and the first ten after, one by one.
 * Above, what is left of the acid and then what is too much of the lye, counted
 * in drops: a straight way down and up, a drop a drop. Below, the pH of the same
 * drops, each in the glass's colour: almost level, a leap of two drops, almost level.
 */
export function TrickView({ flask }: { flask: Flask }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const equal = Math.round(flask.flask_ml / DROP_ML);
  const drops = Array.from({ length: 2 * AROUND + 1 }, (_, i) => equal - AROUND + i);
  const xOf = (n: number) => PANEL.left + 10 + ((n - equal + AROUND) / (2 * AROUND)) * (PANEL.right - PANEL.left - 20);
  const leftOf = (n: number) => ACID_BOX.foot - (Math.abs(n - equal) / AROUND) * (ACID_BOX.foot - ACID_BOX.top);
  const yOf = (ph: number) => PH_BOX.foot - (ph / PH.high) * (PH_BOX.foot - PH_BOX.top);
  const steps = drops.map((n) => ({ n, ph: phAfter(flask, n) }));
  const tr = (key: string) => t(`experiments.titration.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.titration.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[ACID_BOX, PH_BOX].map((box) => (
        <path
          key={box.top}
          d={`M${PANEL.left},${box.top} V${box.foot} H${PANEL.right}`}
          fill="none"
          stroke="currentColor"
        />
      ))}
      {[0, 5, 10].map((k) => (
        <text
          key={k}
          x={PANEL.left - 6}
          y={leftOf(equal + k) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {k}
        </text>
      ))}
      {[4, 7, 10].map((ph) => (
        <g key={ph}>
          <line x1={PANEL.left} y1={yOf(ph)} x2={PANEL.right} y2={yOf(ph)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={PANEL.left - 6} y={yOf(ph) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {ph}
          </text>
        </g>
      ))}
      <text x={PANEL.left + 4} y={ACID_BOX.top - 10} fontSize={10} fill={hue(ACID_HUE)}>
        {tr("acid")}
      </text>
      <text x={PANEL.right} y={ACID_BOX.top - 10} fontSize={10} textAnchor="end" fill={hue(LYE_HUE)}>
        {tr("lye")}
      </text>
      <text x={PANEL.left + 4} y={PH_BOX.top - 8} fontSize={10} className="fill-current">
        {tr("ph")}
      </text>
      {drops.map((n) => (
        <circle key={n} cx={xOf(n)} cy={leftOf(n)} r={3.4} fill={hue(n <= equal ? ACID_HUE : LYE_HUE)} />
      ))}
      <polyline
        points={steps.map(({ n, ph }) => `${xOf(n).toFixed(1)},${yOf(ph).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {steps.map(({ n, ph }) => (
        <circle
          key={n}
          cx={xOf(n)}
          cy={yOf(ph)}
          r={4}
          fill={colourOf(flask.indicator, share(flask.indicator, ph))}
          stroke="currentColor"
        />
      ))}
      {[-10, -5, 0, 5, 10].map((k) => (
        <text key={k} x={xOf(equal + k)} y={PH_BOX.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(equal + k, 0, locale)}
        </text>
      ))}
      <text x={PANEL.right} y={PANEL.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {tr("axis")}
      </text>
    </svg>
  );
}
