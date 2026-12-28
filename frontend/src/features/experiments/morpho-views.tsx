/**
 * The drawings of the blue without a dye: `WingsView` (the butterfly lit from the front and held against the light, a drop on it),
 * `StackView` (the topmost layers and the light that turns back at each) and `SpectrumChart` (how much of each colour comes back).
 *
 * Apart from `morpho-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `morpho-sections.tsx` the text below it, and this file the drawings. Every colour is the port's (`simulate/morpho.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WAVELENGTHS_NM, css, onScreen } from "./simulate/colour";
import { LAYER_NM, figures, spectrum, type Wing, type WingFigures } from "./simulate/morpho";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

const WINGS = { width: 360, height: 194, left: 92, right: 268, middle: 88, drop: 21 } as const;
/** One side's fore and hind wing, from the body at the origin. */
const FORE = "M3,-14 C20,-50 55,-62 76,-56 C78,-40 66,-12 48,2 C34,8 14,6 3,0 Z";
const HIND = "M3,0 C18,4 40,4 50,6 C60,22 56,46 40,54 C26,58 10,36 3,14 Z";
/** The wing's dark edge and the white of the window: the same in both themes, as the wing is. */
const EDGE = "#1d1712";
const WINDOW = "#faf8f1";

/** One butterfly in its dry colour, with a drop in the wet one on its right fore wing. */
function Butterfly({ x, dry, wet, drop }: { x: number; dry: string; wet: string; drop: number }) {
  const clip = useId();
  return (
    <g transform={`translate(${x} ${WINGS.middle})`}>
      <clipPath id={clip}>
        <path d={FORE} />
      </clipPath>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`} fill={dry}>
          <path d={HIND} />
          <path d={FORE} />
          {side > 0 && drop > 0 && (
            <circle
              cx={43}
              cy={-25}
              r={drop}
              fill={wet}
              stroke="#ffffff"
              strokeWidth={1.5}
              clipPath={`url(#${clip})`}
            />
          )}
          <g fill="none" stroke={EDGE} strokeWidth={4} strokeLinejoin="round">
            <path d={HIND} />
            <path d={FORE} />
          </g>
        </g>
      ))}
      <ellipse rx={3.5} ry={24} fill={EDGE} />
    </g>
  );
}

/** The butterfly twice, lit from the front and held against a white window; `spread` is the drop's size, 1 when fresh. */
export function WingsView({ wing, spread = 1 }: { wing: Wing; spread?: number }) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.morpho.view.${key}`);
  const { index, gap_nm, tilt_deg, layers } = wing;
  const [dry, wet] = useMemo(
    () => [1, index].map((filled) => figures({ index: filled, gap_nm, tilt_deg, layers })),
    [index, gap_nm, tilt_deg, layers],
  );
  const drop = index > 1 ? WINGS.drop * spread : 0;
  const ink = (shown: WingFigures, side: "front" | "against") => css(onScreen(shown[side]));
  return (
    <svg
      viewBox={`0 0 ${WINGS.width} ${WINGS.height}`}
      role="img"
      aria-label={t("experiments.morpho.view_wings")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={184} y={10} width={168} height={156} rx={6} fill={WINDOW} />
      <Butterfly x={WINGS.left} dry={ink(dry, "front")} wet={ink(wet, "front")} drop={drop} />
      <Butterfly x={WINGS.right} dry={ink(dry, "against")} wet={ink(wet, "against")} drop={drop} />
      {(["front", "against"] as const).map((side, k) => (
        <text
          key={side}
          x={k ? WINGS.right : WINGS.left}
          y={184}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {v(side)}
        </text>
      ))}
    </svg>
  );
}

/** The stack to scale: pixels a nanometre, the first layer's top, how many layers are drawn at most, where they lie. */
const STACK = { width: 360, height: 272, scale: 0.22, top: 62, most: 4, left: 14, right: 250, sky: 12 } as const;
/** Where the light of the first layer turns back, and how far on that of the next one does. */
const RAY = { first: 66, step: 46, apart: 4 } as const;

/** A line of light with its head at the end. */
function Ray({ from, to, ink }: { from: readonly [number, number]; to: readonly [number, number]; ink: string }) {
  const turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return (
    <g stroke={ink} fill={ink}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} strokeWidth={2} />
      <path d="M0,0 L-8,-3.5 L-8,3.5 Z" stroke="none" transform={`translate(${to[0]} ${to[1]}) rotate(${turn})`} />
    </g>
  );
}

/** Light that comes down to one layer and the part of it that turns back there, as far as the drawing has room. */
function Rays({ x, y, tilt, ink }: { x: number; y: number; tilt: number; ink: string }) {
  const along = Math.tan((tilt * Math.PI) / 180);
  const room = (width: number) => Math.min(y - STACK.sky, along > 0 ? width / along : Infinity);
  const [left, right] = [x - RAY.apart, x + RAY.apart];
  const [down, up] = [room(left - STACK.left), room(STACK.right - right)];
  return (
    <>
      <Ray from={[left - down * along, y - down]} to={[left, y]} ink="currentColor" />
      <Ray from={[right, y]} to={[right + up * along, y - up]} ink={ink} />
    </>
  );
}

/** The topmost layers of the stack, to scale, what fills the gaps, and the light that turns back at each layer. */
export function StackView({ wing, shown }: { wing: Wing; shown: WingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const drawn = Math.min(wing.layers, STACK.most);
  const thick = LAYER_NM * STACK.scale;
  const gap = wing.gap_nm * STACK.scale;
  const tops = Array.from({ length: drawn }, (_, k) => STACK.top + k * (thick + gap));
  const foot = tops[drawn - 1] + thick;
  const seen = shown.centre_nm >= 390 && shown.centre_nm <= 740;
  // Towards the text colour: pure violet and blue would hardly show on the dark ground.
  const pure = css(onScreen(laserColour(shown.centre_nm)));
  const ink = seen ? `color-mix(in srgb, ${pure} 60%, currentColor)` : "currentColor";
  const size = (nm: number) => `${formatNumber(nm, 0, locale)}\u00a0nm`;
  return (
    <svg
      viewBox={`0 0 ${STACK.width} ${STACK.height}`}
      role="img"
      aria-label={t("experiments.morpho.view_stack")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {wing.index > 1 && (
        <rect
          x={STACK.left}
          y={STACK.top - 14}
          width={STACK.right - STACK.left}
          height={foot + 8 - STACK.top + 14}
          fill={hue(0)}
          fillOpacity={0.08 + 0.4 * (wing.index - 1)}
        />
      )}
      {tops.map((y) => (
        <rect
          key={y}
          x={STACK.left}
          y={y}
          width={STACK.right - STACK.left}
          height={thick}
          fill="currentColor"
          fillOpacity={0.45}
        />
      ))}
      {tops.map((y, k) => (
        <Rays key={y} x={RAY.first + k * RAY.step} y={y} tilt={wing.tilt_deg} ink={ink} />
      ))}
      <text x={STACK.right + 8} y={STACK.top + thick / 2 + 3} fontSize={11.5} className="fill-current">
        {size(LAYER_NM)}
      </text>
      {drawn > 1 && (
        <text x={STACK.right + 8} y={STACK.top + thick + gap / 2 + 5} fontSize={11.5} className="fill-current">
          {size(wing.gap_nm)}
        </text>
      )}
      {wing.layers > drawn && (
        <text x={STACK.left} y={foot + 21} fontSize={11.5} className="fill-current">
          {t("experiments.morpho.stack.more", { more: String(wing.layers - drawn) })}
        </text>
      )}
    </svg>
  );
}

const CHART = { width: 360, height: 214, left: 40, right: 346, top: 32, base: 142, strip: 148, stripH: 18 } as const;
const FROM_NM = WAVELENGTHS_NM[0];
const TO_NM = WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1];
const acrossOf = (nm: number) => CHART.left + ((CHART.right - CHART.left) * (nm - FROM_NM)) / (TO_NM - FROM_NM);
const heightOf = (share: number) => CHART.base - (CHART.base - CHART.top) * share;
const lineOf = (shares: readonly number[]) =>
  shares.map((r, k) => `${acrossOf(WAVELENGTHS_NM[k]).toFixed(1)},${heightOf(r).toFixed(1)}`).join(" ");
/** The colours of the light under the axis, one bar for every 5 nm. */
const BARS = WAVELENGTHS_NM.slice(0, -1).map((nm) => ({ nm, ink: css(onScreen(laserColour(nm + 2.5))) }));

/** How much of each colour the stack sends back; dashed the same stack with air, where a liquid fills it. */
export function SpectrumChart({ wing, shown }: { wing: Wing; shown: WingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { index, gap_nm, tilt_deg, layers } = wing;
  const [dry, now] = useMemo(
    () => [1, index].map((filled) => lineOf(spectrum({ index: filled, gap_nm, tilt_deg, layers }))),
    [index, gap_nm, tilt_deg, layers],
  );
  const inside = shown.centre_nm >= FROM_NM && shown.centre_nm <= TO_NM;
  const at = acrossOf(shown.centre_nm);
  const foot = CHART.strip + CHART.stripH;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.morpho.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={heightOf(share)}
            y2={heightOf(share)}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={CHART.left - 5} y={heightOf(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      {BARS.map(({ nm, ink }) => (
        // A little wider than its place, or hairlines show between the bars.
        <rect
          key={nm}
          x={acrossOf(nm)}
          y={CHART.strip}
          width={acrossOf(nm + 5) - acrossOf(nm) + (nm < TO_NM - 5 ? 0.6 : 0)}
          height={CHART.stripH}
          fill={ink}
        />
      ))}
      {inside && (
        <>
          <line x1={at} x2={at} y1={CHART.top - 8} y2={foot} stroke={hue(4)} strokeWidth={1.5} />
          <text
            x={Math.min(CHART.right - 26, Math.max(CHART.left + 26, at))}
            y={17}
            fontSize={12}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${formatNumber(shown.centre_nm, 0, locale)}\u00a0nm`}
          </text>
        </>
      )}
      {index > 1 && <polyline points={dry} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />}
      <polyline points={now} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {[400, 500, 600, 700].map((nm) => (
        <text key={nm} x={acrossOf(nm)} y={foot + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {nm}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.morpho.chart.axis")}
      </text>
    </svg>
  );
}
