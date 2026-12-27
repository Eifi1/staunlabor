/**
 * The drawings of the tyre patch's page: `UnderView`, `PatchView`, `SquaresView`, `CompareChart`, and how an area is written.
 *
 * Apart from `tyrepressure-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tyrepressure-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/tyrepressure.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GROUNDS_KPA,
  POSTCARD_M,
  compared,
  perKgCm2,
  type Kind,
  type Rig,
  type TyrepressureFigures,
} from "./simulate/tyrepressure";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** An area's digits: about three figures. */
export const areaDigits = (cm2: number) => (cm2 < 10 ? 2 : cm2 < 100 ? 1 : 0);

export function areaText(cm2: number, locale: string): string {
  return `${formatNumber(cm2, areaDigits(cm2), locale)}${NBSP}cm²`;
}

/** The view from below in its own units: its middle, and how many of them a metre is for each vehicle. */
const SCENE = { width: 520, height: 280, x: 260, y: 140, foot: 268 } as const;
const PER_M: Readonly<Record<Kind, number>> = { car: 110, bike: 260 };
/** The drawn car and bicycle, m: length, breadth, from axle to axle and from wheel to wheel, a tyre's diameter and width. */
const CAR = { long: 4.3, broad: 1.8, axles: 2.6, track: 1.55, tyre: 0.63, thick: 0.195 } as const;
const CYCLE = { axles: 1.0, tyre: 0.68, thick: 0.028, bars: 0.45 } as const;

/** Where the wheels stand, in the drawing's units from its middle. */
function wheelsAt(kind: Kind): [number, number][] {
  const half = (PER_M[kind] * (kind === "car" ? CAR.axles : CYCLE.axles)) / 2;
  if (kind === "bike") return [-half, half].map((x) => [x, 0]);
  const side = (PER_M.car * CAR.track) / 2;
  return [-half, half].flatMap((x): [number, number][] => [
    [x, -side],
    [x, side],
  ]);
}

/** One patch round the drawing's origin, `per` units to a centimetre: a car's a rectangle, a bicycle's an ellipse. */
function Patch({ kind, shown, per }: { kind: Kind; shown: TyrepressureFigures; per: number }) {
  const hue = useChartHue();
  const [long, wide] = [per * shown.long_cm, per * shown.wide_cm];
  return kind === "car" ? (
    <rect data-testid="patch" x={-long / 2} y={-wide / 2} width={long} height={wide} fill={hue(0)} />
  ) : (
    <ellipse data-testid="patch" rx={long / 2} ry={wide / 2} fill={hue(0)} />
  );
}

function CarOutline() {
  const [long, broad] = [PER_M.car * CAR.long, PER_M.car * CAR.broad];
  return (
    <rect
      x={-long / 2}
      y={-broad / 2}
      width={long}
      height={broad}
      rx={44}
      fill="currentColor"
      fillOpacity={0.08}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

function CycleOutline() {
  const per = PER_M.bike;
  const front = (per * CYCLE.axles) / 2 - 0.15 * per;
  const bars = (per * CYCLE.bars) / 2;
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round">
      <path
        d={`M${(-per * CYCLE.axles) / 2},0 H${front} M${front - 14},${-bars} L${front},${-bars + 20} V${bars - 20}`}
      />
      <path d={`M${front},${bars - 20} L${front - 14},${bars}`} />
      <ellipse cx={-0.25 * per} rx={0.13 * per} ry={0.07 * per} />
    </g>
  );
}

/** The vehicle from below, as through a floor of glass, with its patches to the same scale. */
export function UnderView({ rig, shown }: { rig: Rig; shown: TyrepressureFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const per = PER_M[rig.kind];
  const { tyre, thick } = rig.kind === "car" ? CAR : CYCLE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.tyrepressure.view_under.${rig.kind}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.x} y={24} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.tyrepressure.scene.together", { area: areaText(shown.total_cm2, locale) })}
      </text>
      <g transform={`translate(${SCENE.x} ${SCENE.y})`}>
        {rig.kind === "car" ? <CarOutline /> : <CycleOutline />}
        {wheelsAt(rig.kind).map(([x, y]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
            <rect
              x={(-per * tyre) / 2}
              y={(-per * thick) / 2}
              width={per * tyre}
              height={per * thick}
              rx={3}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
            />
            <Patch kind={rig.kind} shown={shown} per={per / 100} />
          </g>
        ))}
      </g>
      <path
        d={`M20,${SCENE.foot - 10} v10 M20,${SCENE.foot - 5} h${per / 2} m0,-5 v10`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={28 + per / 2} y={SCENE.foot} fontSize={15} className="fill-current">
        {`${formatNumber(50, 0, locale)}${NBSP}cm`}
      </text>
    </svg>
  );
}

/** One patch beside a postcard: how many units a centimetre is, the middle and the foot. */
const CLOSE = { height: 240, per: 11, y: 126, foot: 229 } as const;

/** One patch large, a postcard dashed over it. */
export function PatchView({ rig, shown }: { rig: Rig; shown: TyrepressureFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [wide, tall] = POSTCARD_M.map((m) => 100 * CLOSE.per * m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.tyrepressure.view_patch")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.x} y={26} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.tyrepressure.scene.one", {
          area: areaText(shown.patch_cm2, locale),
          cards: formatNumber(shown.postcards, 2, locale),
        })}
      </text>
      <g transform={`translate(${SCENE.x} ${CLOSE.y})`}>
        <g opacity={0.6}>
          <Patch kind={rig.kind} shown={shown} per={CLOSE.per} />
        </g>
        <rect
          x={-wide / 2}
          y={-tall / 2}
          width={wide}
          height={tall}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      </g>
      <text x={SCENE.x} y={CLOSE.foot} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.tyrepressure.scene.card")}
      </text>
    </svg>
  );
}

/** The squares in their own units: how many of them a centimetre is, where the squares' middle and the words stand, and the
 *  height of each row's middle, the visitor's own last. */
const SQUARES = { width: 340, height: 226, per: 14, x: 50, words: 94, rows: [48, 114, 150, 176, 204] } as const;
type Ground = keyof typeof GROUNDS_KPA;

/** How much ground carries one kilogram, as squares of that area: under four others and under the vehicle set above. */
export function SquaresView({ rig }: { rig: Rig }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const others = (Object.keys(GROUNDS_KPA) as Ground[]).map((key): [string, number] => [key, GROUNDS_KPA[key]]);
  return (
    <svg
      viewBox={`0 0 ${SQUARES.width} ${SQUARES.height}`}
      role="img"
      aria-label={t("experiments.tyrepressure.view_squares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[...others, ["yours", 100 * rig.bar] as [string, number]].map(([key, kpa], k) => {
        const area = perKgCm2(kpa);
        const side = SQUARES.per * Math.sqrt(area);
        const middle = SQUARES.rows[k];
        return (
          <g key={key}>
            <rect
              x={SQUARES.x - side / 2}
              y={middle - side / 2}
              width={side}
              height={side}
              fill={key === "yours" ? hue(0) : hue(2)}
            />
            <text x={SQUARES.words} y={middle + 4} fontSize={12} className="fill-current">
              {`${t(`experiments.tyrepressure.ground.${key}`)}: ${areaText(area, locale)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units: the pressure along, up to 3.2 bar, the patch up, to 400 %. */
const CHART = { width: 340, height: 236, left: 46, right: 326, top: 32, base: 186, bar: 3.2, percent: 400 } as const;
const CURVE = { from: 0.5, to: 3, samples: 50 } as const;

/** The rule's patch over the pressure, as a line, and one real tyre's prints, as dots; both 100 % at 2 bar. */
export function CompareChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (bar: number) => CHART.left + (bar / CHART.bar) * (CHART.right - CHART.left);
  const y = (percent: number) => CHART.base - (percent / CHART.percent) * (CHART.base - CHART.top);
  const rows = compared();
  // The rule's own value at any pressure, from its first row: twice the air, half the patch.
  const [firstBar, , firstRule] = rows[0];
  const curve = Array.from({ length: CURVE.samples + 1 }, (_, k) => {
    const bar = CURVE.from + ((CURVE.to - CURVE.from) * k) / CURVE.samples;
    return `${k ? "L" : "M"}${x(bar).toFixed(2)},${y((firstRule * firstBar) / bar).toFixed(2)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tyrepressure.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.tyrepressure.chart.patch")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path d={curve} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {rows.map(([bar, print]) => (
        <circle key={bar} cx={x(bar)} cy={y(print)} r={4} fill={hue(2)} stroke="currentColor" />
      ))}
      {[0, 100, 200, 300, 400].map((percent) => (
        <text
          key={percent}
          x={CHART.left - 6}
          y={y(percent) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(percent, 0, locale)}
        </text>
      ))}
      {[0, 1, 2, 3].map((bar) => (
        <text key={bar} x={x(bar)} y={CHART.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(bar, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.tyrepressure.chart.bar")}
      </text>
    </svg>
  );
}
