/**
 * The drawings on drinking water from the sea: `PistonView`, `PressureChart`, `PriceView`.
 *
 * Apart from `seawater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `seawater-sections.tsx` the text below it. Every number drawn is the port's (`simulate/seawater.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { counterBar, figures, type Push, type PushFigures, type Stroke } from "./simulate/seawater";
import { STAGE, VIEW_FRAME } from "./stage";

const SEA_HUE = 0;
const PUSH_HUE = 1;
const FRESH_HUE = 2;

/** The cylinder over the vessel, in the scene's units: both as wide, so a litre is as tall above as below. */
const SCENE = { width: 420, height: 300, left: 160, right: 264, litre: 110, membrane: 152, floor: 288, dot: 2.2 };
/** The fall from the membrane into the vessel, and how often a second a drop starts. */
const DROPS = { from: 158, way: 14, rate: 1.2, xs: [186, 212, 238] };
/** How far a step of the golden section carries a dot across, as a share of the width: evenly spread, never in rows. */
const GOLDEN = 0.6180339887498949;

/** A name and under it a value, on the cylinder's left or right. */
function Label({ x, y, end, lines }: { x: number; y: number; end?: boolean; lines: string[] }) {
  return lines.map((line, i) => (
    <text
      key={i}
      x={x}
      y={y + 18 * i}
      fontSize={14}
      fontWeight={i === 0 ? undefined : 600}
      textAnchor={end ? "end" : undefined}
      className="fill-current"
    >
      {line}
    </text>
  ));
}

/**
 * A litre of salt water under the piston at this moment, over a membrane, and the fresh water in the vessel below. The dots are the
 * salt: as many as there are half grams in the litre, and none is lost, so they crowd as the water leaves.
 */
export function PistonView({
  push,
  now,
  seconds,
  flowing,
}: {
  push: Push;
  now: Stroke;
  seconds: number;
  flowing: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.seawater.scene.${key}`);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { left, right, litre, membrane, floor, dot } = SCENE;
  const wide = right - left;
  const middle = (left + right) / 2;
  const top = membrane - litre * (1 - now.won);
  const room = { x: left + 6, y: top + dot, wide: wide - 12, tall: Math.max(0, membrane - 3 - top - 2 * dot) };
  const dots = Math.round(push.salt_g_l * 2);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.seawater.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={wide} height={membrane - top} fill={hue(SEA_HUE)} fillOpacity={0.35} />
      {Array.from({ length: dots }, (_, i) => (
        <circle
          key={i}
          cx={room.x + ((i * GOLDEN) % 1) * room.wide}
          cy={room.y + ((i + 0.5) / dots) * room.tall}
          r={dot}
          className="fill-current"
        />
      ))}
      <rect
        x={left}
        y={floor - litre * now.won}
        width={wide}
        height={litre * now.won}
        fill={hue(FRESH_HUE)}
        fillOpacity={0.45}
      />
      {flowing &&
        DROPS.xs.map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={DROPS.from + ((seconds * DROPS.rate + i / 3) % 1) * DROPS.way}
            r={2.5}
            fill={hue(FRESH_HUE)}
          />
        ))}
      <path d={`M${left} 26V${membrane}M${right} 26V${membrane}`} stroke="currentColor" strokeWidth={3} />
      <path d={`M${left} 176V${floor}H${right}V176`} fill="none" stroke="currentColor" strokeWidth={2} />
      <line
        x1={left}
        y1={membrane}
        x2={right}
        y2={membrane}
        stroke="currentColor"
        strokeWidth={4}
        strokeDasharray="5 3"
      />
      <line
        x1={middle}
        y1={2}
        x2={middle}
        y2={top - 8}
        stroke={hue(PUSH_HUE)}
        strokeWidth={4 + push.pressure_bar / 5}
      />
      <rect x={left + 2} y={top - 9} width={wide - 4} height={9} fill={hue(PUSH_HUE)} />
      <Label x={left - 12} y={46} end lines={[word("push"), `${n(push.pressure_bar, 1)}\u00a0bar`]} />
      <Label x={left - 12} y={98} end lines={[word("counter"), `${n(now.counter_bar, 1)}\u00a0bar`]} />
      <Label x={left - 12} y={157} end lines={[word("membrane")]} />
      <Label
        x={right + 12}
        y={62}
        lines={[word("sea"), `${n(1 - now.won, 2)}\u00a0L`, `${n(now.salt_g_l, 0)}\u00a0g/L`]}
      />
      <Label x={right + 12} y={236} lines={[word("fresh"), `${n(now.won, 2)}\u00a0L`]} />
    </svg>
  );
}

/** The chart's frame, in its own units, its axis up to 100 bar, and how many pieces the curve is drawn in. */
const CHART = { width: 320, height: 206, left: 34, right: 308, base: 162, top: 24, bar: 100, pieces: 60 };

/**
 * How hard the rest pushes back over the share that is through: the area under the curve is the least work, the one between the
 * curve and the pressure's line what a steady push spends on top; both only as far as the water has got.
 */
export function PressureChart({ push, shown, now }: { push: Push; shown: PushFigures; now: Stroke }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.seawater.chart.${key}`);
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (bar: number) => CHART.base - (bar / CHART.bar) * (CHART.base - CHART.top);
  const along = (to: number) =>
    Array.from({ length: CHART.pieces + 1 }, (_, i) => {
      const share = (to * i) / CHART.pieces;
      return `${x(share).toFixed(1)},${y(counterBar(push.salt_g_l, share)).toFixed(1)}`;
    }).join(" ");
  const line = y(push.pressure_bar);
  // Beside the curve wherever it runs: left above the line once the crossing lies to the right, else right below it.
  const above = shown.won > 0.5;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.seawater.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {now.won > 0 && (
        <>
          <polygon
            points={`${x(0)},${CHART.base} ${along(now.won)} ${x(now.won)},${CHART.base}`}
            fill={hue(FRESH_HUE)}
            fillOpacity={0.45}
          />
          <polygon
            points={`${x(0)},${line} ${along(now.won)} ${x(now.won)},${line}`}
            fill={hue(PUSH_HUE)}
            fillOpacity={0.3}
          />
        </>
      )}
      <polyline points={along(1 - shown.osmotic_bar / CHART.bar)} fill="none" stroke={hue(SEA_HUE)} strokeWidth={2.5} />
      <line
        x1={CHART.left}
        y1={line}
        x2={CHART.right}
        y2={line}
        stroke={hue(PUSH_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <text
        x={above ? CHART.left + 5 : CHART.right}
        y={above ? line - 5 : line + 12}
        fontSize={10}
        textAnchor={above ? undefined : "end"}
        className="fill-current"
      >
        {word("push")}
      </text>
      <circle cx={x(now.won)} cy={y(now.counter_bar)} r={4} className="fill-current" />
      <path
        d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {[0, 50, 100].map((bar) => (
        <text key={bar} x={CHART.left - 5} y={y(bar) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {bar}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {word("up")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={x(share)}
          y={CHART.base + 14}
          fontSize={10}
          textAnchor={share === 1 ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {word("along")}
      </text>
    </svg>
  );
}

/** Measured energies, kWh a cubic metre: treating surface water and groundwater (Aumesquet-Carreto and others 2022), and whole
 *  sea water plants, from about 3 to 5.5 (Wikipedia, "Reverse osmosis"). The engine's unit test has them with the sources' words. */
const SURFACE_KWH = 0.37;
const GROUND_KWH = 0.48;
const WHOLE_KWH = 3;
const WHOLE_MOST_KWH = 5.5;
/** The page's example: ordinary sea water at 60 bar. */
const EXAMPLE = { salt_g_l: 35, pressure_bar: 60 } as const;
const BARS = { width: 320, row: 32, left: 10, perKwh: 46, top: 4 };

/** What a cubic metre of drinking water costs, from the river to the sea water plant, one bar each. */
export function PriceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.seawater.price.${key}`);
  const [reused, wasted] = [figures({ ...EXAMPLE, exchanger: true }), figures({ ...EXAMPLE, exchanger: false })];
  const rows: { key: string; kwh: number; digits: number; colour: number; most?: number }[] = [
    { key: "surface", kwh: SURFACE_KWH, digits: 2, colour: FRESH_HUE },
    { key: "ground", kwh: GROUND_KWH, digits: 2, colour: FRESH_HUE },
    { key: "least", kwh: reused.least_kwh ?? 0, digits: 1, colour: SEA_HUE },
    { key: "single", kwh: reused.single_kwh ?? 0, digits: 1, colour: SEA_HUE },
    { key: "exchanger", kwh: reused.plant_kwh ?? 0, digits: 1, colour: SEA_HUE },
    { key: "without", kwh: wasted.plant_kwh ?? 0, digits: 1, colour: SEA_HUE },
    { key: "whole", kwh: WHOLE_KWH, digits: 0, colour: FRESH_HUE, most: WHOLE_MOST_KWH },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.top + BARS.row * rows.length + 4}`}
      role="img"
      aria-label={t("experiments.seawater.view_price")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, kwh, digits, colour, most }, i) => {
        const y = BARS.top + BARS.row * i;
        const value = formatNumber(kwh, digits, locale);
        return (
          <g key={key}>
            <text x={BARS.left} y={y + 13} fontSize={11} className="fill-current">
              {word(key)}
            </text>
            {most !== undefined && (
              <rect
                x={BARS.left}
                y={y + 18}
                width={BARS.perKwh * most}
                height={9}
                rx={2}
                fill={hue(colour)}
                fillOpacity={0.4}
              />
            )}
            <rect x={BARS.left} y={y + 18} width={BARS.perKwh * kwh} height={9} rx={2} fill={hue(colour)} />
            <text
              x={BARS.left + BARS.perKwh * (most ?? kwh) + 6}
              y={y + 26.5}
              fontSize={11}
              fontWeight={600}
              className="fill-current"
            >
              {most === undefined ? value : `${value}–${formatNumber(most, 1, locale)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
