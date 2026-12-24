/**
 * The drawings of the hanging rope's page: `HangingView`, `GapView`, `GapChart`, and how a length and a force are
 * written.
 *
 * Apart from `suspension-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `suspension-sections.tsx` the text below it, and this file the drawings. Every curve drawn is the
 * port's (`simulate/suspension.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GOLDEN_GATE, curve, gapM, parabolaM, type Setup, type SuspensionFigures } from "./simulate/suspension";
import { STAGE, VIEW_FRAME } from "./stage";

interface Parts {
  value: number;
  digits: number;
  unit: string;
}

/** Metres in the unit that suits them; `null` under a tenth of a millimetre. */
export function lengthParts(metres: number): Parts | null {
  if (metres < 1e-4) return null;
  if (metres < 0.01) return { value: 1000 * metres, digits: 1, unit: "mm" };
  if (metres < 1) return { value: 100 * metres, digits: metres < 0.1 ? 1 : 0, unit: "cm" };
  return { value: metres, digits: metres < 100 ? 1 : 0, unit: "m" };
}

export function lengthText(metres: number, locale: string): string | null {
  const parts = lengthParts(metres);
  return parts && `${formatNumber(parts.value, parts.digits, locale)} ${parts.unit}`;
}

/** Kilonewtons in the unit that suits them: newtons to meganewtons. */
export function forceParts(kn: number): Parts {
  const [value, unit] = kn < 1 ? [1000 * kn, "N"] : kn < 1000 ? [kn, "kN"] : [kn / 1000, "MN"];
  return { value, digits: value < 100 ? 1 : 0, unit };
}

/** The scene in its own units: the towers' tops, how wide and how deep the rope may get, the ground. */
const SCENE = { width: 560, height: 300, top: 36, wide: 420, deep: 196, ground: 266, legend: 290 } as const;
/** The hangers drawn, and how far under the rope's lowest point the road hangs. */
const HANGERS = 14;
const UNDER = 14;

type Point = readonly [number, number];
const path = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" L")}`;
/** The whole rope from its right half. */
const both = (half: Point[]): Point[] => [
  ...half
    .slice(1)
    .reverse()
    .map(([x, y]): Point => [-x, y]),
  ...half,
];
/** The rope's height `x` out, between the points it is drawn through. */
function heightAt(half: Point[], x: number): number {
  const k = Math.max(
    1,
    half.findIndex(([far]) => far >= x),
  );
  const [[x0, y0], [x1, y1]] = [half[k - 1], half[k]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
/** Pixels a metre in the scene. */
const scaleOf = (s: Setup) => Math.min(SCENE.wide / s.span_m, SCENE.deep / (s.sag * s.span_m));

/** One line of the legend: a sample and its name. */
function Sample({ x, colour, dashes, text }: { x: number; colour: string; dashes: string; text: string }) {
  return (
    <g>
      <path
        d={`M${x},${SCENE.legend - 5} h30`}
        fill="none"
        stroke={colour}
        strokeWidth={2.5}
        strokeDasharray={dashes}
      />
      <text x={x + 36} y={SCENE.legend} fontSize={14} className="fill-current">
        {text}
      </text>
    </g>
  );
}

const CHAIN_DASHES = "9 5";
const PARABOLA_DASHES = "2 4";

/** The rope between its towers, to scale, with its road; over it the chain line and the parabola of the same sag. */
export function HangingView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.suspension.scene.${key}`, values);
  const scale = scaleOf(setup);
  const sag = setup.sag * setup.span_m;
  const half = (scale * setup.span_m) / 2;
  const middle = SCENE.width / 2;
  const at = ([x, y]: Point): Point => [middle + scale * x, SCENE.top + scale * (sag - y)];
  const rope = curve(setup);
  const chain = curve({ ...setup, road: 0 });
  const parabola = chain.map(([x]): Point => [x, parabolaM(setup, x)]);
  const road = SCENE.top + scale * sag + UNDER;
  const hangers = Array.from({ length: HANGERS - 1 }, (_, k) => ((k + 1) / HANGERS - 0.5) * setup.span_m);
  const [ringX, ringY] = at([setup.span_m / 4, heightAt(rope, setup.span_m / 4)]);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.suspension.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={middle} y={20} fontSize={14} textAnchor="middle" className="fill-current">
        {s("sizes", { span: lengthText(setup.span_m, locale) ?? "", sag: lengthText(sag, locale) ?? "" })}
      </text>
      <path d={`M24,${SCENE.ground} H${SCENE.width - 24}`} stroke="currentColor" strokeWidth={1.5} />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={`M${middle + side * half},${SCENE.top - 4} V${SCENE.ground}`}
          stroke="currentColor"
          strokeWidth={5}
        />
      ))}
      {setup.road > 0 && (
        <g data-testid="road" stroke="currentColor">
          {hangers.map((x) => (
            <path key={x} d={`M${middle + scale * x},${at([0, heightAt(rope, Math.abs(x))])[1]} V${road}`} />
          ))}
          <path d={`M${middle - half},${road} h${2 * half}`} strokeWidth={2 + 7 * setup.road} />
        </g>
      )}
      <path
        data-testid="rope"
        d={path(both(rope).map(at))}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={9 - 4 * setup.road}
      />
      <path d={path(both(chain).map(at))} fill="none" stroke={hue(0)} strokeWidth={2} strokeDasharray={CHAIN_DASHES} />
      <path
        d={path(both(parabola).map(at))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.4}
        strokeDasharray={PARABOLA_DASHES}
      />
      <circle cx={ringX} cy={ringY} r={8} fill="none" stroke="currentColor" strokeWidth={2} />
      <Sample x={90} colour={hue(0)} dashes={CHAIN_DASHES} text={s("chain")} />
      <Sample x={310} colour={hue(2)} dashes={PARABOLA_DASHES} text={s("parabola")} />
    </svg>
  );
}

/** The magnified gap in its own units: the parabola as a level line, the lines' room under it. */
const GAP = { width: 560, height: 170, left: 60, wide: 440, level: 46, deep: 84, words: 156 } as const;

/** How far the rope and a bare one hang under the parabola along the span, magnified until it is seen. */
export function GapView({ setup, shown }: { setup: Setup; shown: SuspensionFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.suspension.scene.${key}`, values);
  const tiny = t("experiments.suspension.play.status.tiny");
  const tall = GAP.deep / shown.gap_chain_m;
  const under = (rope: Point[]) =>
    path(
      both(rope).map(([x, y]) => [
        GAP.left + (x / setup.span_m + 0.5) * GAP.wide,
        GAP.level + tall * (parabolaM(setup, x) - y),
      ]),
    );
  const times = Number((tall / scaleOf(setup)).toPrecision(2));
  return (
    <svg
      viewBox={`0 0 ${GAP.width} ${GAP.height}`}
      role="img"
      aria-label={t("experiments.suspension.view_gap")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={GAP.width / 2} y={22} fontSize={14} textAnchor="middle" className="fill-current">
        {s("magnified", { times: formatNumber(times, times < 10 ? 1 : 0, locale) })}
      </text>
      <path
        d={`M${GAP.left},${GAP.level} h${GAP.wide}`}
        stroke={hue(2)}
        strokeWidth={2.4}
        strokeDasharray={PARABOLA_DASHES}
      />
      <path d={under(curve(setup))} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={7} />
      <path
        d={under(curve({ ...setup, road: 0 }))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2}
        strokeDasharray={CHAIN_DASHES}
      />
      <text x={GAP.width / 2} y={GAP.words} fontSize={14} textAnchor="middle" className="fill-current">
        {s("under", {
          chain: lengthText(shown.gap_chain_m, locale) ?? tiny,
          rope: lengthText(shown.gap_m, locale) ?? tiny,
        })}
      </text>
    </svg>
  );
}

/** The chart in its own units: the sag as a share of the span along, the gap as a share of the sag up. */
const CHART = { width: 320, height: 206, left: 40, right: 308, top: 28, base: 164 } as const;
const SAG_TO = 1.5;
const GAP_TO = 0.15;
const SAMPLES = 20;
const chartX = (sag: number) => CHART.left + (sag / SAG_TO) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - (share / GAP_TO) * (CHART.base - CHART.top);
/** The gap over the sag for a rope whose road is `road` of the weight; the span and the load do not matter. */
const share = (road: number, sag: number) => gapM({ span_m: 1, sag, road, load_kn_m: 1 }) / sag;
const line = (road: number) =>
  path([
    [chartX(0), chartY(0)],
    ...Array.from({ length: SAMPLES }, (_, k): Point => {
      const sag = ((k + 1) / SAMPLES) * SAG_TO;
      return [chartX(sag), chartY(share(road, sag))];
    }),
  ]);

/** How far the two curves are apart, over how deep the rope sags. */
export function GapChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.suspension.chart.${key}`);
  const bare = useMemo(() => line(0), []);
  const loaded = useMemo(() => line(setup.road), [setup.road]);
  const percent = (value: number) => formatNumber(100 * value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.suspension.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("gap")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path
        d={`M${chartX(GOLDEN_GATE.sag)},${CHART.top + 4} V${CHART.base}`}
        stroke="currentColor"
        strokeWidth={0.8}
        strokeDasharray="2 3"
      />
      <text x={chartX(GOLDEN_GATE.sag) + 5} y={CHART.top + 12} fontSize={11} className="fill-current">
        {t("experiments.suspension.play.gate")}
      </text>
      <path d={loaded} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={5} />
      <path d={bare} fill="none" stroke={hue(0)} strokeWidth={2} strokeDasharray={CHAIN_DASHES} />
      <circle
        cx={chartX(setup.sag)}
        cy={chartY(share(setup.road, setup.sag))}
        r={4.5}
        fill={hue(0)}
        stroke="currentColor"
      />
      {[0, 0.05, 0.1, 0.15].map((value) => (
        <text
          key={value}
          x={CHART.left - 5}
          y={chartY(value) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {percent(value)}
        </text>
      ))}
      {[0.5, 1, 1.5].map((value) => (
        <text
          key={value}
          x={chartX(value)}
          y={CHART.base + 14}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {percent(value)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 32} fontSize={11} textAnchor="end" className="fill-current">
        {c("sag")}
      </text>
    </svg>
  );
}
