/**
 * The drawings of the page of two states of one ocean: `SceneView`, `StatesChart`, `BalanceChart`.
 *
 * Apart from `oceancurrent-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `oceancurrent-sections.tsx` the text below it. Every number drawn is the port's (`simulate/oceancurrent.ts`); how
 * fast the arrows go round and how hard it rains is drawn after it, not to scale, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BRAKE_SV_PSU, FRESH_SV, carriedSv, figures, flowSv, type Sea } from "./simulate/oceancurrent";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const WARM_HUE = 1;
const TRAIL_HUE = 2;

/** One place on the way through the chart: the fresh water and the flow, both in Sv. */
export type Place = readonly [number, number];

/** A number with a real minus, and none before a naught. */
export function signed(value: number, digits: number, locale: string): string {
  const text = formatNumber(Math.abs(value), digits, locale);
  return value < 0 && Number(Math.abs(value).toFixed(digits)) !== 0 ? `−${text}` : text;
}

/** The scene in its own units: the sea's edges and the loop the water goes round in. */
const SCENE = { width: 400, height: 250, left: 14, right: 386, top: 88, floor: 240 };
const LOOP = { left: 62, right: 338, top: 114, base: 198 };
const ARROWS = 12;
const WIDE = LOOP.right - LOOP.left;
const TALL = LOOP.base - LOOP.top;
const ROUND = 2 * (WIDE + TALL);

/** Where on the loop the arrow `way` units from its upper left corner is, and which way clockwise points there. */
function onLoop(way: number): { x: number; y: number; turn: number } {
  const s = ((way % ROUND) + ROUND) % ROUND;
  if (s < WIDE) return { x: LOOP.left + s, y: LOOP.top, turn: 0 };
  if (s < WIDE + TALL) return { x: LOOP.right, y: LOOP.top + s - WIDE, turn: 90 };
  if (s < 2 * WIDE + TALL) return { x: LOOP.right - (s - WIDE - TALL), y: LOOP.base, turn: 180 };
  return { x: LOOP.left, y: LOOP.base - (s - 2 * WIDE - TALL), turn: 270 };
}

/** The cloud the fresh water rains from, its drops the denser the more there is, and the arrow through the air. */
function Rain({ fresh }: { fresh: number }) {
  const drops = Math.round(2 + 8 * fresh);
  return (
    <g stroke="currentColor">
      {fresh > 0 && (
        <>
          <path d="M 78 44 H 250" strokeWidth={1 + 4 * fresh} />
          <path d="M 250 36 L 262 44 L 250 52 Z" className="fill-current" stroke="none" />
        </>
      )}
      <path
        d="M 276 56 a 12 12 0 0 1 3 -23 a 17 17 0 0 1 32 -4 a 14 14 0 0 1 18 27 Z"
        strokeWidth={1.5}
        style={{ fill: "var(--bg-surface)" }}
      />
      {fresh > 0 &&
        Array.from({ length: drops }, (_, i) => {
          const x = 280 + ((i + 0.5) * 48) / drops;
          return <line key={i} x1={x} y1={61 + (i % 2) * 5} x2={x - 3} y2={72 + (i % 2) * 5} strokeWidth={1.5} />;
        })}
    </g>
  );
}

/**
 * The sea cut from the tropics at the left to the north at the right: the warm box, the cold one, the water going round
 * through both, as thick as it is strong, and above it the fresh water the air brings to the cold box.
 */
export function SceneView({ sea, salt, drift }: { sea: Sea; salt: number; drift: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.oceancurrent.view.${key}`, values);
  const flow = flowSv(sea, salt);
  const thick = 2 + 0.7 * Math.min(25, Math.abs(flow));
  const middle = SCENE.width / 2;
  const size = 5 + thick / 3;
  const text = { fontSize: 12, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.oceancurrent.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={middle - SCENE.left}
        height={SCENE.floor - SCENE.top}
        fill={hue(WARM_HUE)}
        fillOpacity={0.22}
      />
      <rect
        x={middle}
        y={SCENE.top}
        width={SCENE.right - middle}
        height={SCENE.floor - SCENE.top}
        fill={hue(COLD_HUE)}
        fillOpacity={0.22}
      />
      <path
        d={`M ${SCENE.left} ${SCENE.top} V ${SCENE.floor} H ${SCENE.right} V ${SCENE.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <Rain fresh={sea.fresh_sv} />
      <text x={12} y={20} {...text}>
        {w("fresh", { fresh: formatNumber(sea.fresh_sv, 2, locale) })}
      </text>
      <rect
        x={LOOP.left}
        y={LOOP.top}
        width={WIDE}
        height={TALL}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={thick}
      />
      {Array.from({ length: ARROWS }, (_, i) => {
        const { x, y, turn } = onLoop(drift + (i * ROUND) / ARROWS);
        return (
          <path
            key={i}
            d={`M ${-size} ${-size} L ${size} 0 L ${-size} ${size} Z`}
            transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${flow < 0 ? turn + 180 : turn})`}
            className="fill-current"
          />
        );
      })}
      <text x={middle} y={158} fontSize={20} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${signed(flow, 1, locale)} Sv`}
      </text>
      <text x={middle} y={175} textAnchor="middle" {...text}>
        {w("salt", { salt: formatNumber(salt, 1, locale) })}
      </text>
      <text x={SCENE.left + 8} y={SCENE.floor - 9} {...text}>
        {w("warm")}
      </text>
      <text x={SCENE.right - 8} y={SCENE.floor - 9} textAnchor="end" {...text}>
        {w("cold")}
      </text>
    </svg>
  );
}

/** The chart of the states, in its own units, and the flows its height spans. */
const STATES = { width: 320, height: 208, left: 34, right: 308, top: 24, base: 172, low: -12, high: 26 };
const CURVE_STEPS = 60;

const stateX = (fresh: number) => STATES.left + (fresh / FRESH_SV[1]) * (STATES.right - STATES.left);
const stateY = (flow: number) =>
  STATES.base - ((flow - STATES.low) / (STATES.high - STATES.low)) * (STATES.base - STATES.top);
const points = (places: readonly Place[]) =>
  places.map(([fresh, flow]) => `${stateX(fresh).toFixed(1)},${stateY(flow).toFixed(1)}`).join(" ");

/** The three parts of the line of rests: running, the tipping points between, stopped, as far as the chart goes. */
function restLines(sea: Sea): [Place[], Place[], Place[]] {
  const { thermal_sv, weakest_sv } = figures(sea, 0);
  const saltAt = (flow: number) => (thermal_sv - flow) / BRAKE_SV_PSU;
  const part = (from: number, to: number): Place[] =>
    Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const flow = from + ((to - from) * i) / CURVE_STEPS;
      return [carriedSv(sea, saltAt(flow)), flow] as const;
    }).filter(([fresh]) => fresh <= FRESH_SV[1]);
  return [part(thermal_sv, weakest_sv), part(weakest_sv, 0), part(0, STATES.low)];
}

/**
 * Every rest of this sea over the fresh water: drawn through where it is stable, dashed where the least push tips it;
 * the way the reader took, and where the sea is now.
 */
export function StatesChart({ sea, salt, trail }: { sea: Sea; salt: number; trail: readonly Place[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.oceancurrent.view.${key}`);
  const { fresh_sv, contrast_k, mixing_sv } = sea;
  // The line does not hang on the fresh water, which changes with every frame.
  const [running, tipping, stopped] = useMemo(
    () => restLines({ fresh_sv: 0, contrast_k, mixing_sv }),
    [contrast_k, mixing_sv],
  );
  const flow = flowSv(sea, salt);
  const text = { fontSize: 10, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${STATES.width} ${STATES.height}`}
      role="img"
      aria-label={t("experiments.oceancurrent.view_states")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={STATES.left} y1={STATES.top} x2={STATES.left} y2={STATES.base} stroke="currentColor" />
      <line x1={STATES.left} y1={STATES.base} x2={STATES.right} y2={STATES.base} stroke="currentColor" />
      <line
        x1={STATES.left}
        y1={stateY(0)}
        x2={STATES.right}
        y2={stateY(0)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeWidth={0.8}
      />
      <polyline points={points(running)} fill="none" stroke="currentColor" strokeWidth={2} />
      <polyline points={points(tipping)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <polyline points={points(stopped)} fill="none" stroke="currentColor" strokeWidth={2} />
      <polyline points={points(trail)} fill="none" stroke={hue(TRAIL_HUE)} strokeWidth={3} strokeOpacity={0.7} />
      <circle cx={stateX(fresh_sv)} cy={stateY(flow)} r={5} fill={hue(TRAIL_HUE)} />
      {[20, 10, 0, -10].map((sv) => (
        <text key={sv} x={STATES.left - 5} y={stateY(sv) + 3.5} textAnchor="end" {...text}>
          {signed(sv, 0, locale)}
        </text>
      ))}
      {[0, 0.5, 1, 1.5].map((sv) => (
        <text key={sv} x={stateX(sv)} y={STATES.base + 13} textAnchor="middle" {...text}>
          {formatNumber(sv, 1, locale)}
        </text>
      ))}
      <text x={6} y={13} {...text}>
        {w("flow_axis")}
      </text>
      <text x={STATES.right} y={STATES.height - 7} textAnchor="end" {...text}>
        {w("fresh_axis")}
      </text>
      <line x1={138} y1={10} x2={154} y2={10} stroke="currentColor" strokeWidth={2} />
      <text x={158} y={13} {...text}>
        {w("stable")}
      </text>
      <line x1={230} y1={10} x2={246} y2={10} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={250} y={13} {...text}>
        {w("tips")}
      </text>
    </svg>
  );
}

/** The balance, in its own units: up to 5.5 g/kg and 1.2 Sv. */
const BALANCE = { width: 320, height: 196, left: 34, right: 309, top: 24, base: 160, salt: 5.5, fresh: 1.2 };

/**
 * Why there are two: how much fresh water flow and exchange carry back, over the difference in salt, a hill and a
 * valley; the level line is what the air brings. Where they cross the sea rests: two stay, the open one tips.
 */
export function BalanceChart({ sea }: { sea: Sea }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.oceancurrent.view.${key}`, values);
  const x = (salt: number) => BALANCE.left + (salt / BALANCE.salt) * (BALANCE.right - BALANCE.left);
  const y = (fresh: number) => BALANCE.base - (fresh / BALANCE.fresh) * (BALANCE.base - BALANCE.top);
  const curve = Array.from({ length: 111 }, (_, i) => (i * BALANCE.salt) / 110)
    .filter((salt) => carriedSv(sea, salt) <= BALANCE.fresh)
    .map((salt) => `${x(salt).toFixed(1)},${y(carriedSv(sea, salt)).toFixed(1)}`)
    .join(" ");
  const shown = figures(sea, 0);
  const level = y(sea.fresh_sv);
  const top = (shown.thermal_sv - shown.weakest_sv) / BRAKE_SV_PSU;
  const text = { fontSize: 10, className: "fill-current" };
  const rests = [
    { key: "runs", flow: shown.running_sv, stays: true, dx: -7, dy: -5, anchor: "end" },
    { key: "tips", flow: shown.tipping_sv, stays: false, dx: 6, dy: -5, anchor: "start" },
    { key: "weak", flow: shown.stopped_sv, stays: true, dx: 5, dy: 14, anchor: "start" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${BALANCE.width} ${BALANCE.height}`}
      role="img"
      aria-label={t("experiments.oceancurrent.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={BALANCE.left} y1={BALANCE.top} x2={BALANCE.left} y2={BALANCE.base} stroke="currentColor" />
      <line x1={BALANCE.left} y1={BALANCE.base} x2={BALANCE.right} y2={BALANCE.base} stroke="currentColor" />
      <polyline points={curve} fill="none" stroke={hue(TRAIL_HUE)} strokeWidth={2.5} />
      <line x1={BALANCE.left} y1={level} x2={BALANCE.right} y2={level} stroke="currentColor" strokeWidth={1.5} />
      <text x={x(top)} y={y(shown.stop_sv) - 7} textAnchor="middle" {...text}>
        {w("carried")}
      </text>
      <text x={x(top)} y={level + 14} textAnchor="middle" {...text}>
        {w("arrives", { fresh: formatNumber(sea.fresh_sv, 1, locale) })}
      </text>
      {rests.map(({ key, flow, stays, dx, dy, anchor }) => {
        if (flow === null) return null;
        const at = x((shown.thermal_sv - flow) / BRAKE_SV_PSU);
        return (
          <g key={key}>
            <circle
              cx={at}
              cy={level}
              r={4.5}
              stroke="currentColor"
              strokeWidth={1.5}
              style={{ fill: stays ? "currentColor" : "var(--bg-surface-2)" }}
            />
            <text x={at + dx} y={level + dy} textAnchor={anchor} {...text}>
              {w(key)}
            </text>
          </g>
        );
      })}
      {[0, 0.5, 1].map((sv) => (
        <text key={sv} x={BALANCE.left - 5} y={y(sv) + 3.5} textAnchor="end" {...text}>
          {formatNumber(sv, 1, locale)}
        </text>
      ))}
      {[1, 2, 3, 4, 5].map((salt) => (
        <text key={salt} x={x(salt)} y={BALANCE.base + 13} textAnchor="middle" {...text}>
          {salt}
        </text>
      ))}
      <text x={6} y={13} {...text}>
        {w("fresh_axis")}
      </text>
      <text x={BALANCE.right} y={BALANCE.height - 7} textAnchor="end" {...text}>
        {w("salt_axis")}
      </text>
    </svg>
  );
}
