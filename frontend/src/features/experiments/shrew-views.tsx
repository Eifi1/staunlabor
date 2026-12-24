/**
 * The drawings of the shrew that is always eating: `SceneView`, the animal beside its food for a day, a square for
 * every hundredth of its weight; `ShareChart`, that food over the weight of the animals, with the measured shrews;
 * `TrickView`, the warmth made at rest against the warmth the air takes. And the numbers' ways of being written.
 *
 * Apart from `shrew-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `shrew-sections.tsx` the text below it. Every number drawn is the port's (`simulate/shrew.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ACTIVITY,
  ELEPHANT_KG,
  ELEPHANT_SHARE,
  FOOD_J_G,
  DAY_S,
  MASS_KG,
  MEASURED,
  figures,
  lossW,
  restW,
  type Setup,
  type ShrewFigures,
} from "./simulate/shrew";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the food and the model's line, the warmth lost, the warmth made at rest. */
const FOOD_HUE = 2;
const LOSS_HUE = 1;
const REST_HUE = 0;

// ── numbers as they are written ──────────────────────────────────────────────

/** Two digits for a small number, none past a hundred. */
export const digitsFor = (v: number) => (v < 1 ? 2 : v < 10 ? 1 : 0);

/** A weight in the unit it is thought in: 8.0 g, 3.6 kg, 6.0 t. */
export function weightParts(kg: number): { value: number; unit: string } {
  if (kg < 0.9995) return { value: kg * 1000, unit: "g" };
  return kg < 999.5 ? { value: kg, unit: "kg" } : { value: kg / 1000, unit: "t" };
}

function weightText(kg: number, locale: string): string {
  const { value, unit } = weightParts(kg);
  return `${formatNumber(value, digitsFor(value), locale)} ${unit}`;
}

/** Hours up to two days, days from there on: the number and which of the two. */
export function timeParts(hours: number): { value: number; unit: "hours" | "days" } {
  return hours < 48 ? { value: hours, unit: "hours" } : { value: hours / 24, unit: "days" };
}

// ── the animal and its food ──────────────────────────────────────────────────

const SCENE = { width: 420, height: 264, ground: 190 };
/** The food's squares: a body is ten by ten of them; four bodies at most are drawn, two by two. */
const FOOD = { x: 222, y: 50, cell: 8.6, gap: 8, bodies: 4 };
const BODY_PX = 10 * FOOD.cell;
/** The waves over the animal, each as much warmth as it makes at rest: this many at most. */
const MOST_WAVES = 8;
/** Up to which mass, kg, the small and the middle outline stand. */
const SMALL_KG = 0.5;
const MIDDLE_KG = 100;

function Shrew() {
  return (
    <>
      <path d="M 52 172 Q 26 182 12 162" fill="none" strokeWidth={3} />
      <path d="M 74 186 V 190 M 90 187 V 190 M 122 187 V 190 M 134 184 V 190" strokeWidth={5} />
      <path d="M 48 172 Q 52 136 98 134 Q 128 134 144 144 Q 166 152 192 174 Q 162 184 138 185 Q 98 192 66 187 Q 50 184 48 172 Z" />
      <circle cx={138} cy={146} r={7} />
      <circle cx={161} cy={163} r={2} className="fill-current" />
      <path d="M 180 172 L 192 164 M 180 174 L 194 182" strokeWidth={1} />
    </>
  );
}

function Cat() {
  return (
    <>
      <path d="M 54 142 Q 24 138 30 102" fill="none" strokeWidth={6} />
      <path d="M 62 152 V 188 M 76 154 V 188 M 116 154 V 188 M 130 152 V 188" strokeWidth={8} />
      <ellipse cx={96} cy={144} rx={47} ry={19} />
      <path d="M 136 116 L 137 98 L 148 107 Z M 156 107 L 166 98 L 168 116 Z" />
      <circle cx={152} cy={121} r={17} />
      <circle cx={159} cy={118} r={2} className="fill-current" />
    </>
  );
}

function Elephant() {
  return (
    <>
      <path d="M 36 118 Q 26 134 30 156" fill="none" strokeWidth={3} />
      <path d="M 54 146 V 188 M 76 150 V 188 M 106 150 V 188 M 126 146 V 188" strokeWidth={16} />
      <ellipse cx={90} cy={124} rx={55} ry={38} />
      <path d="M 166 118 Q 186 138 178 182" fill="none" strokeWidth={10} />
      <circle cx={150} cy={112} r={23} />
      <ellipse cx={134} cy={114} rx={15} ry={23} />
      <path d="M 162 130 Q 172 144 186 142" fill="none" strokeWidth={3} />
      <circle cx={160} cy={106} r={2} className="fill-current" />
    </>
  );
}

function Animal({ kg }: { kg: number }) {
  if (kg < SMALL_KG) return <Shrew />;
  return kg < MIDDLE_KG ? <Cat /> : <Elephant />;
}

/** One wave of warmth rising for each time the air takes what the animal makes at rest. */
function Waves({ times }: { times: number }) {
  const hue = useChartHue();
  const count = Math.min(MOST_WAVES, Math.round(times));
  return (
    <g data-waves={count} fill="none" stroke={hue(LOSS_HUE)} strokeWidth={2.4} strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={`M ${100 + (i - (count - 1) / 2) * 20} 74 q 6 -5 0 -11 q -6 -6 0 -12 q 5 -5 0 -9`} />
      ))}
    </g>
  );
}

/** The place of the food's square number `i`, a body after the other, each filled from its top row. */
function squareAt(i: number): readonly [number, number] {
  const body = Math.floor(i / 100);
  const inside = i % 100;
  return [
    FOOD.x + (body % 2) * (BODY_PX + FOOD.gap) + (inside % 10) * FOOD.cell,
    FOOD.y + Math.floor(body / 2) * (BODY_PX + FOOD.gap) + Math.floor(inside / 10) * FOOD.cell,
  ];
}

function Food({ share }: { share: number }) {
  const hue = useChartHue();
  const squares = Math.min(100 * FOOD.bodies, 100 * share);
  const whole = Math.floor(squares);
  const side = FOOD.cell - 1.2;
  const [x, y] = squareAt(whole);
  const d = Array.from({ length: whole }, (_, i) => {
    const at = squareAt(i);
    return `M${at[0].toFixed(1)} ${at[1].toFixed(1)}h${side}v${side}h${-side}z`;
  }).join("");
  return (
    <g>
      <g data-squares={whole} fill={hue(FOOD_HUE)}>
        <path d={d} />
        {whole < 100 * FOOD.bodies && <rect x={x} y={y} width={side * (squares - whole)} height={side} />}
      </g>
      <rect
        x={FOOD.x - 2.6}
        y={FOOD.y - 2.6}
        width={BODY_PX + 4}
        height={BODY_PX + 4}
        rx={2}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
    </g>
  );
}

/**
 * The animal, always drawn about the same size, in one of three outlines, the warmth it loses as waves over it; beside
 * it its food for a day, a square for every hundredth of its weight, the framed hundred as heavy as the animal itself.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: ShrewFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.shrew.scene.${key}`, o);
  const fast = timeParts(shown.fast_h);
  const time = t(`experiments.shrew.units.${fast.unit}`, {
    n: formatNumber(fast.value, digitsFor(fast.value), locale),
  });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shrew.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={14} className="fill-current">
        {weightText(setup.mass_kg, locale)}
      </text>
      <text x={10} y={36} fontSize={11} className="fill-current">
        {s("air", { c: formatNumber(setup.air_c, 0, locale) })}
      </text>
      <Waves times={shown.loss_w / shown.rest_w} />
      <g stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" fill="var(--bg-surface)">
        <Animal kg={setup.mass_kg} />
      </g>
      <line x1={10} x2={204} y1={SCENE.ground} y2={SCENE.ground} stroke="currentColor" />
      <text x={10} y={212} fontSize={12} className="fill-current">
        {s("fat", { time })}
      </text>
      <text x={FOOD.x - 2} y={20} fontSize={14} className="fill-current">
        {weightText(shown.food_g / 1000, locale)}
      </text>
      <text x={FOOD.x - 2} y={36} fontSize={11} className="fill-current">
        {s("food")}
      </text>
      <Food share={shown.food_share} />
      <text x={SCENE.width - 10} y={254} fontSize={10} textAnchor="end" className="fill-current">
        {shown.food_share > FOOD.bodies ? s("more") : s("square")}
      </text>
    </svg>
  );
}

// ── the logarithmic frames ───────────────────────────────────────────────────

const PLOT = { width: 420, height: 264, left: 52, right: 408, top: 20, foot: 226 };
/** Both charts' animals, as decades of a kilogram: a gram to ten tonnes. */
const XS = [-3, 4] as const;

interface Frame {
  ys: readonly [number, number];
  tick: (value: number) => string;
  xTitle: string;
  yTitle: string;
}

const xOf = (kg: number) => PLOT.left + ((Math.log10(kg) - XS[0]) / (XS[1] - XS[0])) * (PLOT.right - PLOT.left);
const yOf = (v: number, [lo, hi]: readonly [number, number]) =>
  PLOT.foot - ((Math.log10(v) - lo) / (hi - lo)) * (PLOT.foot - PLOT.top);
const decades = ([lo, hi]: readonly [number, number]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

function LogChart({ frame, name, children }: { frame: Frame; name: string; children: ReactNode }) {
  const { ys, tick, xTitle, yTitle } = frame;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {decades(XS).map((e) => {
        const { value, unit } = weightParts(10 ** e);
        return (
          <g key={`x${e}`}>
            <line
              x1={xOf(10 ** e)}
              x2={xOf(10 ** e)}
              y1={PLOT.top}
              y2={PLOT.foot}
              stroke="currentColor"
              opacity={0.15}
            />
            <text
              x={xOf(10 ** e)}
              y={PLOT.foot + 13}
              fontSize={10.5}
              textAnchor={e === XS[1] ? "end" : "middle"}
              className="fill-current"
            >
              {`${Math.round(value)} ${unit}`}
            </text>
          </g>
        );
      })}
      {decades(ys).map((e) => (
        <g key={`y${e}`}>
          <line
            x1={PLOT.left}
            x2={PLOT.right}
            y1={yOf(10 ** e, ys)}
            y2={yOf(10 ** e, ys)}
            stroke="currentColor"
            opacity={0.15}
          />
          <text x={PLOT.left - 4} y={yOf(10 ** e, ys) + 3} fontSize={10.5} textAnchor="end" className="fill-current">
            {tick(10 ** e)}
          </text>
        </g>
      ))}
      <text x={PLOT.right} y={PLOT.height - 8} fontSize={10.5} textAnchor="end" className="fill-current">
        {xTitle}
      </text>
      <text x={8} y={12} fontSize={10.5} className="fill-current">
        {yTitle}
      </text>
      {children}
    </svg>
  );
}

/** A curve over every animal's mass, sampled on the logarithmic axis. */
function curve(f: (kg: number) => number, ys: readonly [number, number], steps = 60): string {
  const [from, to] = MASS_KG;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const kg = i === steps ? to : from * (to / from) ** (i / steps);
    return `${xOf(kg).toFixed(1)},${yOf(f(kg), ys).toFixed(1)}`;
  }).join(" ");
}

/** A legend's line: its mark and its words, `row` lines down from the frame's top at `x`. */
function LegendRow({ x, row, label, children }: { x: number; row: number; label: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${PLOT.top + 13 + 13 * row})`}>
      {children}
      <text x={24} y={3} fontSize={10.5} className="fill-current">
        {label}
      </text>
    </g>
  );
}

const SHARE_YS = [-2, 1] as const;

/** The food for a day against the animal's weight, over the weight: this air's line, moving about alone, the thirty
 *  measured shrews, an elephant's 150 kg, and the animal now. */
export function ShareChart({ setup, shown }: { setup: Setup; shown: ShrewFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.shrew.chart.${key}`, o);
  const awake = (mass_kg: number) => figures({ ...setup, mass_kg, cold_h: 0 }).food_share;
  const moving = (kg: number) => (ACTIVITY * restW(kg) * DAY_S) / FOOD_J_G / (1000 * kg);
  const y = (share: number) => yOf(share, SHARE_YS);
  const frame: Frame = {
    ys: SHARE_YS,
    tick: (v) => `${formatNumber(100 * v, 0, locale)} %`,
    xTitle: c("axis_mass"),
    yTitle: c("axis_share"),
  };
  const legendX = 226;
  return (
    <LogChart frame={frame} name={t("experiments.shrew.view_chart")}>
      <polyline
        points={curve(moving, SHARE_YS)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <polyline points={curve(awake, SHARE_YS)} fill="none" stroke={hue(FOOD_HUE)} strokeWidth={2.4} />
      <g className="fill-current">
        {MEASURED.map(([grams, share], i) => (
          <circle key={i} cx={xOf(grams / 1000)} cy={y(share)} r={2.4} opacity={0.75} />
        ))}
      </g>
      <circle cx={xOf(ELEPHANT_KG)} cy={y(ELEPHANT_SHARE)} r={4} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <circle
        cx={xOf(setup.mass_kg)}
        cy={y(shown.food_share)}
        r={6}
        fill="none"
        stroke={hue(FOOD_HUE)}
        strokeWidth={2.6}
      />
      <LegendRow x={legendX} row={0} label={c("model", { c: formatNumber(setup.air_c, 0, locale) })}>
        <line x1={0} x2={18} y1={0} y2={0} stroke={hue(FOOD_HUE)} strokeWidth={2.4} />
      </LegendRow>
      <LegendRow x={legendX} row={1} label={c("moving")}>
        <line x1={0} x2={18} y1={0} y2={0} stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 4" />
      </LegendRow>
      <LegendRow x={legendX} row={2} label={c("measured")}>
        <circle cx={9} cy={0} r={2.4} className="fill-current" />
      </LegendRow>
      <LegendRow x={legendX} row={3} label={c("elephant")}>
        <circle cx={9} cy={0} r={4} fill="none" stroke="currentColor" strokeWidth={1.6} />
      </LegendRow>
    </LogChart>
  );
}

const HEAT_YS = [-2, 4] as const;
/** Left of this the crossing's label stands under the lines, so that it keeps clear of the axis. */
const LABEL_FLIPS_X = 110;

/** The warmth made at rest and the warmth the air takes, over the animal's weight, and where the two are the same. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, o?: Record<string, string>) => t(`experiments.shrew.trick.${key}`, o);
  const even = figures({ ...setup, cold_h: 0 }).warm_from_kg;
  const frame: Frame = {
    ys: HEAT_YS,
    tick: (v) => formatNumber(v, v < 0.05 ? 2 : v < 0.5 ? 1 : 0, locale),
    xTitle: k("axis_mass"),
    yTitle: k("axis_heat"),
  };
  const x = xOf(even);
  const y = yOf(restW(even), HEAT_YS);
  const under = x < LABEL_FLIPS_X;
  return (
    <LogChart frame={frame} name={t("experiments.shrew.view_trick")}>
      <polyline points={curve(restW, HEAT_YS)} fill="none" stroke={hue(REST_HUE)} strokeWidth={2.4} />
      <polyline
        points={curve((mass_kg) => lossW({ ...setup, mass_kg }), HEAT_YS)}
        fill="none"
        stroke={hue(LOSS_HUE)}
        strokeWidth={2.4}
      />
      {even >= MASS_KG[0] && (
        <g className="fill-current">
          <circle cx={x} cy={y} r={4.5} />
          <text
            x={under ? x + 10 : x - 8}
            y={under ? y + 16 : y - 9}
            fontSize={11}
            textAnchor={under ? "start" : "end"}
          >
            {weightText(even, locale)}
          </text>
        </g>
      )}
      <LegendRow x={PLOT.left + 8} row={0} label={k("rest")}>
        <line x1={0} x2={18} y1={0} y2={0} stroke={hue(REST_HUE)} strokeWidth={2.4} />
      </LegendRow>
      <LegendRow x={PLOT.left + 8} row={1} label={k("loss", { c: formatNumber(setup.air_c, 0, locale) })}>
        <line x1={0} x2={18} y1={0} y2={0} stroke={hue(LOSS_HUE)} strokeWidth={2.4} />
      </LegendRow>
    </LogChart>
  );
}
