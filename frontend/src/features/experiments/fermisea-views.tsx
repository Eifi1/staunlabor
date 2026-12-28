/**
 * The drawings of the Fermi sea in a metal: `SeaView`, `EdgeChart`, `TrickView`.
 *
 * The page (`fermisea-page.tsx`) holds the state and the play, `fermisea-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Energies and speeds are the port's (`simulate/fermisea.ts`); where an electron starts and
 * which way it flies is the drawing's choice.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, filled, speedKmS, type SeaFigures, type Setup } from "./simulate/fermisea";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the vessel at the left, its half width at the top, and the piece of metal at the right. */
const SCENE = { width: 560, height: 300 };
const VESSEL = { middle: 168, half: 94, top: 42, base: 280 };
const BOX = { left: 308, top: 40, side: 240 };
/** The vessel goes on this far above the edge. */
const ABOVE_EDGE = 1.15;
/** How wide the piece of metal is, nm; an electron's tail is its way in this time, fs. */
const WIDE_NM = 10;
const TAIL_FS = 0.5;
/** At rest or nearly, the electrons lie side by side at the bottom, not on one point. */
const HEAP = 30;
const SEA_HUE = 1;
const ELECTRON_HUE = 2;
const GAS_HUE = 4;

const part = (v: number) => v - Math.floor(v);

/** A coordinate after `way` nm in a straight line, thrown back by the walls, and whether it runs forwards then. */
function thrownBack(from: number, way: number) {
  const at = part((from + way) / (2 * WIDE_NM)) * 2 * WIDE_NM;
  return at <= WIDE_NM ? { at, sign: 1 } : { at: 2 * WIDE_NM - at, sign: -1 };
}

/** Where electron `one` (0 or 1) of level `k` is after `way` nm: the two of a level fly in opposite directions. */
function flown(k: number, one: number, way: number) {
  const i = 2 * k + one + 1;
  const angle = 2.4 * k + one * Math.PI;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const x = thrownBack(part(i * 0.7549) * WIDE_NM, dx * way);
  const y = thrownBack(part(i * 0.5698) * WIDE_NM, dy * way);
  return { x: x.at, y: y.at, dx: dx * x.sign, dy: dy * y.sign };
}

/** The vessel's half width at `share` of the edge: how many places there are at that energy. */
const halfAt = (share: number) => VESSEL.half * Math.sqrt(share / ABOVE_EDGE);
const heightAt = (share: number) => VESSEL.base - (share / ABOVE_EDGE) * (VESSEL.base - VESSEL.top);

/** A shape symmetric about the vessel's middle, its half width by energy. */
function vesselPath(halfOf: (share: number) => number) {
  const steps = Array.from({ length: 231 }, (_, i) => (i / 230) * ABOVE_EDGE);
  const side = (sign: number) =>
    steps.map((s) => `${(VESSEL.middle + sign * halfOf(s)).toFixed(1)},${heightAt(s).toFixed(1)}`);
  return `M${side(-1).reverse().join(" L")} L${side(1).join(" L")}`;
}

/** The vessel, filled as far as the electrons reach, and the electrons at their energies. */
function Vessel({ setup, levels, shown }: { setup: Setup; levels: readonly number[]; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sea = setup.rule === "exclusion";
  const edgeY = heightAt(1);
  return (
    <g>
      {sea && (
        <path
          d={`${vesselPath((s) => halfAt(s) * filled(setup, s * shown.edge_ev))} Z`}
          fill={hue(SEA_HUE)}
          fillOpacity={0.25}
        />
      )}
      <path d={vesselPath(halfAt)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {sea && (
        <line x1={70} y1={edgeY} x2={270} y2={edgeY} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 4" />
      )}
      {levels.flatMap((ev, k) => {
        const share = ev / shown.edge_ev;
        const half = (sea ? halfAt(share) : Math.max(HEAP, halfAt(share))) - 3;
        const aside = (0.12 + 0.85 * part(0.6 + k * 0.618)) * half;
        return [-1, 1].map((sign) => (
          <circle
            key={`${k}:${sign}`}
            cx={VESSEL.middle + sign * aside}
            cy={heightAt(share) - 2.6}
            r={2.6}
            fill={hue(sea ? ELECTRON_HUE : GAS_HUE)}
          />
        ));
      })}
      <text x={8} y={edgeY + 5} fontSize={15} className="fill-current">
        {`${formatNumber(shown.edge_ev, 1, locale)}\u00a0eV`}
      </text>
      <text x={8} y={VESSEL.base + 5} fontSize={15} className="fill-current">
        {"0\u00a0eV"}
      </text>
      <text x={8} y={24} fontSize={15} className="fill-current">
        {t("experiments.fermisea.scene.energy")}
      </text>
    </g>
  );
}

/** The same electrons in a piece of the metal 10 nm wide, each with a tail as long as it is fast. */
function Piece({ setup, levels, ways }: { setup: Setup; levels: readonly number[]; ways: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colour = hue(setup.rule === "exclusion" ? ELECTRON_HUE : GAS_HUE);
  return (
    <g>
      <rect
        x={BOX.left}
        y={BOX.top}
        width={BOX.side}
        height={BOX.side}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <svg
        x={BOX.left}
        y={BOX.top}
        width={BOX.side}
        height={BOX.side}
        viewBox={`0 0 ${WIDE_NM} ${WIDE_NM}`}
        aria-hidden="true"
      >
        {levels.flatMap((ev, k) => {
          const tail = (speedKmS(ev) / 1000) * TAIL_FS;
          return [0, 1].map((one) => {
            const { x, y, dx, dy } = flown(k, one, ways[k]);
            return (
              <g key={`${k}:${one}`}>
                <line
                  x1={x}
                  y1={y}
                  x2={x - dx * tail}
                  y2={y - dy * tail}
                  stroke={colour}
                  strokeOpacity={0.5}
                  strokeWidth={0.08}
                />
                <circle cx={x} cy={y} r={0.13} fill={colour} />
              </g>
            );
          });
        })}
      </svg>
      <text x={BOX.left} y={24} fontSize={15} className="fill-current">
        {`${t(`experiments.fermisea.metals.${setup.metal}`)}, ${WIDE_NM}\u00a0nm`}
      </text>
    </g>
  );
}

/**
 * Sixty electrons twice: at the left by their energy, in a vessel as wide as there are places at that energy, filled from below up to
 * the edge; at the right flying through a piece of the metal, their speeds to scale. Without the rule they all lie at the bottom.
 */
export function SeaView({
  setup,
  levels,
  shown,
  ways,
}: {
  setup: Setup;
  levels: readonly number[];
  shown: SeaFigures;
  ways: readonly number[];
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fermisea.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Vessel setup={setup} levels={levels} shown={shown} />
      <Piece setup={setup} levels={levels} ways={ways} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 200, left: 40, right: 306, top: 24, base: 158 };
/** The edge under the lens: this far to either side, eV. */
const LENS_EV = 0.6;

const acrossOf = (from: number, to: number) => (v: number) =>
  CHART.left + ((v - from) / (to - from)) * (CHART.right - CHART.left);
const upOf = (most: number) => (v: number) => CHART.base - (v / most) * (CHART.base - CHART.top);

/** A chart's axes with their marks, and what they count. */
function Axes({
  marksX,
  marksY,
  axisX,
  axisY,
}: {
  marksX: readonly (readonly [number, string])[];
  marksY: readonly (readonly [number, string])[];
  axisX: string;
  axisY: string;
}) {
  return (
    <g fontSize={10.5}>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marksX.map(([x, says]) => (
        <g key={says}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} textAnchor="middle" className="fill-current">
            {says}
          </text>
        </g>
      ))}
      {marksY.map(([y, says]) => (
        <g key={says}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 6} y={y + 3.5} textAnchor="end" className="fill-current">
            {says}
          </text>
        </g>
      ))}
      <text x={6} y={13} className="fill-current">
        {axisY}
      </text>
      <text x={CHART.right} y={CHART.height - 9} textAnchor="end" className="fill-current">
        {axisX}
      </text>
    </g>
  );
}

const points = (row: readonly (readonly [number, number])[]) =>
  row.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** How many of the places are taken, 0.6 eV to either side of the edge: at the metal's temperature, and dashed at 0 K. */
export function EdgeChart({ setup, shown }: { setup: Setup; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = acrossOf(-LENS_EV, LENS_EV);
  const y = upOf(1);
  const curve = Array.from({ length: 241 }, (_, i) => {
    const ev = -LENS_EV + (i / 240) * 2 * LENS_EV;
    return [x(ev), y(filled(setup, shown.edge_ev + ev))] as const;
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fermisea.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        marksX={[-0.4, 0, 0.4].map((ev) => [x(ev), formatNumber(ev, ev === 0 ? 0 : 1, locale)] as const)}
        marksY={[0, 0.5, 1].map((share) => [y(share), formatNumber(100 * share, 0, locale)] as const)}
        axisX={t("experiments.fermisea.chart.axis_energy")}
        axisY={t("experiments.fermisea.chart.axis_filled")}
      />
      <path
        d={`M${x(-LENS_EV)},${y(1)} H${x(0)} V${y(0)} H${x(LENS_EV)}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="4 3"
      />
      <polyline points={points(curve)} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={2} />
    </svg>
  );
}

/** The trick's chart goes from absolute zero to this temperature, K, and up to this speed, km/s. */
const WARM_K = 900;
const FAST_KM_S = 1500;

/** Copper's electrons' mean speed by temperature: with the rule nearly a level line, without it a curve down to naught. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = acrossOf(0, WARM_K);
  const y = upOf(FAST_KM_S);
  const w = (key: string) => t(`experiments.fermisea.trick.${key}`);
  const curveOf = (rule: Setup["rule"]) =>
    Array.from({ length: 91 }, (_, i) => {
      const kelvin = (i / 90) * WARM_K;
      return [x(kelvin), y(figures({ metal: "copper", temperature_k: kelvin, rule }).mean_km_s)] as const;
    });
  const curves = [
    { rule: "exclusion", colour: hue(ELECTRON_HUE) },
    { rule: "none", colour: hue(GAS_HUE) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fermisea.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        marksX={[0, 300, 600, 900].map((k) => [x(k), formatNumber(k, 0, locale)] as const)}
        marksY={[0, 500, 1000, 1500].map((v) => [y(v), formatNumber(v, 0, locale)] as const)}
        axisX={w("axis_kelvin")}
        axisY={w("axis_speed")}
      />
      {curves.map(({ rule, colour }) => {
        const curve = curveOf(rule);
        return (
          <g key={rule}>
            <polyline points={points(curve)} fill="none" stroke={colour} strokeWidth={2} />
            <text
              x={CHART.right}
              y={curve[curve.length - 1][1] - 8}
              fontSize={11}
              textAnchor="end"
              className="fill-current"
            >
              {w(rule)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
