/**
 * The drawings of the page on why a geyser takes breaks: `ShaftView` (the shaft
 * in the ground beside its water's temperature against the boiling curve),
 * `WaitChart` (the three parcels' temperatures over one wait) and `TrickView`
 * (the boiling curve before and after the first splash).
 *
 * Apart from `geyser-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `geyser-sections.tsx` the
 * text below it, `geyser-film.ts` the film. Every number drawn is the port's
 * (`simulate/geyser.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { boilsAt, parcelSpan, type Moment } from "./geyser-film";
import { boilingC, PARCELS, SPLASH_M, stateAt, SURFACE_C, type Cycle, type Shaft, type State } from "./simulate/geyser";
import { STAGE, VIEW_FRAME } from "./stage";

const COOL_HUE = 0;
const HOT_HUE = 1;
const CURVE_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;
const PARCEL_LIST = Array.from({ length: PARCELS }, (_, j) => j);
/** The parcels' names, from the bottom up. */
const NAMES = ["bottom", "middle", "top"] as const;

/** The scene in its own units: sky, ground, shaft, and the chart at the same heights. */
const SCENE = { width: 420, height: 336, ground: 120, foot: 304, mouth: 74, half: 17, left: 150, right: 408 };
/** The shaft over the water, drawn as at Old Faithful, m. */
const THROAT_M = 7;
/** The jet's own scale: this many metres reach the top of the sky. */
const SKY_M = 68;
/** The chart's temperatures, °C. */
const COLDEST = 75;
const HOTTEST = 135;

const tempX = (c: number) => SCENE.left + ((c - COLDEST) / (HOTTEST - COLDEST)) * (SCENE.right - SCENE.left);
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The boiling curve from the water's surface down, as `[°C, m under the surface]`. */
const curveOf = (level: number) =>
  Array.from({ length: 25 }, (_, i) => (i / 24) * level).map((z) => [boilingC(z), z] as const);

/** Where in a parcel the water is hotter than it can be: between the curve and its temperature. */
function tooHot(hot: number, top: number, bottom: number): (readonly [number, number])[] {
  const steps = Array.from({ length: 13 }, (_, i) => top + (i / 12) * (bottom - top)).filter((z) => boilingC(z) < hot);
  if (steps.length < 2) return [];
  return [...steps.map((z) => [boilingC(z), z] as const), [hot, steps[steps.length - 1]], [hot, top]];
}

/**
 * The water's temperature at each height and the boiling curve through it: a
 * bar per parcel, as long as it is hot, the curve from the surface down, and
 * filled in where the water is hotter than its boiling point.
 */
function Profile({
  depth,
  state,
  x,
  y,
  curve = true,
}: {
  depth: number;
  state: State;
  /** °C to the drawing's units. */
  x: (c: number) => number;
  /** Metres above the shaft's floor to the drawing's units. */
  y: (above: number) => number;
  curve?: boolean;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const { level_m: level, temps_c } = state;
  return (
    <g>
      {PARCEL_LIST.map((j) => {
        const span = parcelSpan(depth, level, j);
        if (!span) return null;
        const [top, bottom] = [y(level - span.top), y(level - span.bottom)];
        const over = tooHot(temps_c[j], span.top, span.bottom);
        return (
          <g key={NAMES[j]}>
            <rect
              x={x(COLDEST)}
              y={top}
              width={x(temps_c[j]) - x(COLDEST)}
              height={bottom - top}
              fill={hue(HOT_HUE)}
              fillOpacity={0.22}
              stroke={hue(HOT_HUE)}
              strokeOpacity={0.6}
            />
            {over.length > 0 && (
              <polygon points={points(over.map(([c, z]) => [x(c), y(level - z)] as const))} fill={hue(HOT_HUE)} />
            )}
            {bottom - top > 13 && (
              <text x={x(COLDEST) + 5} y={(top + bottom) / 2 + 4} fontSize={11} className="fill-current">
                {`${formatNumber(temps_c[j], 0, locale)} °C`}
              </text>
            )}
          </g>
        );
      })}
      {curve && level > 0.2 && (
        <polyline
          points={points(curveOf(level).map(([c, z]) => [x(c), y(level - z)] as const))}
          fill="none"
          stroke={hue(CURVE_HUE)}
          strokeWidth={2.5}
        />
      )}
    </g>
  );
}

/** Bubbles in a parcel that boils, rising with the film's clock. */
function Bubbles({ top, bottom, clock }: { top: number; bottom: number; clock: number }) {
  const room = bottom - top;
  if (room < 6) return null;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((k) => {
        const up = (clock * 0.7 + k * 0.37) % 1;
        const x = SCENE.mouth - SCENE.half + 6 + ((k * 13) % (2 * SCENE.half - 10));
        return (
          <circle
            key={k}
            cx={x}
            cy={bottom - 2 - up * (room - 4)}
            r={1.5 + 1.5 * up}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.8}
          />
        );
      })}
    </g>
  );
}

/** The jet over the mouth: a column that widens upwards, its height by its own scale. */
function Jet({ metres, label }: { metres: number; label: string | null }) {
  const hue = useChartHue();
  const { mouth, ground } = SCENE;
  const up = (Math.min(metres, SKY_M) / SKY_M) * (ground - 14);
  if (up < 1) return null;
  const y = ground - 6 - up;
  const wide = 5 + up * 0.16;
  return (
    <g>
      <path
        d={`M${mouth - 5},${ground - 5} Q${mouth - 5},${y + up * 0.4} ${mouth - wide},${y + 4} Q${mouth},${y - 7} ${mouth + wide},${y + 4} Q${mouth + 5},${y + up * 0.4} ${mouth + 5},${ground - 5} Z`}
        fill={hue(COOL_HUE)}
        fillOpacity={0.45}
        stroke={hue(COOL_HUE)}
      />
      {label && (
        <text x={mouth + wide + 6} y={y + 8} fontSize={12} className="fill-current">
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * The shaft cut open, with its water in three parcels, and beside it at the same
 * heights how hot each is and where it would boil. Above the ground the splash
 * and the jet.
 */
export function ShaftView({
  shaft,
  moment,
  clock,
  height,
  minutes,
  film,
}: {
  shaft: Shaft;
  moment: Moment;
  clock: number;
  /** The jet's full height, m, or `null` where nothing erupts. */
  height: number | null;
  /** Since the last eruption began, in words. */
  minutes: string;
  /** How the picture's clock runs, in words. */
  film: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { ground, foot, mouth, half } = SCENE;
  const { state, phase } = moment;
  const whole = THROAT_M + shaft.depth_m;
  const y = (above: number) => foot - (above / whole) * (foot - ground);
  const simmers = phase === "simmering" || phase === "spring";
  const splutter = simmers ? 2.5 * Math.max(0, Math.sin(clock * 5)) : 0;
  const metres = Math.max(splutter, moment.jet * (height ?? 0));
  const under = (m: number) => `${formatNumber(m, m % 1 ? 1 : 0, locale)} m`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.geyser.view_shaft")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M8,${ground} L${mouth - 26},${ground} L${mouth - 6},${ground - 6} L${mouth - 6},${y(shaft.depth_m) - 7} L${mouth - half},${y(shaft.depth_m) - 1} L${mouth - half},${foot} L${mouth + half},${foot} L${mouth + half},${y(shaft.depth_m) - 1} L${mouth + 6},${y(shaft.depth_m) - 7} L${mouth + 6},${ground - 6} L${mouth + 26},${ground} L136,${ground} L136,${foot + 12} L8,${foot + 12} Z`}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {PARCEL_LIST.map((j) => {
        const span = parcelSpan(shaft.depth_m, state.level_m, j);
        if (!span) return null;
        const [top, bottom] = [y(state.level_m - span.top), y(state.level_m - span.bottom)];
        const hot = state.temps_c[j];
        return (
          <g key={NAMES[j]}>
            <rect
              x={mouth - half}
              y={top}
              width={2 * half}
              height={bottom - top}
              fill={hue(COOL_HUE)}
              fillOpacity={0.5}
            />
            <rect
              x={mouth - half}
              y={top}
              width={2 * half}
              height={bottom - top}
              fill={hue(HOT_HUE)}
              fillOpacity={Math.min(0.85, Math.max(0, (hot - 80) / 45))}
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            {boilsAt(hot, span.top) && <Bubbles top={top} bottom={bottom} clock={clock} />}
          </g>
        );
      })}
      {(simmers || metres > 0) && (
        // What goes up: steam and water in the empty shaft, from the water to the mouth.
        <rect
          x={mouth - 5}
          y={ground - 5}
          width={10}
          height={y(state.level_m) - ground + 5}
          fill={hue(COOL_HUE)}
          fillOpacity={0.35}
        />
      )}
      <Jet metres={metres} label={phase === "erupting" && moment.jet > 0.99 ? under(Math.round(height ?? 0)) : null} />
      {[0, THROAT_M, whole].map((m) => (
        <text
          key={m}
          x={mouth - half - 7}
          y={y(whole - m) + (m === 0 ? 14 : 4)}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {under(m)}
        </text>
      ))}
      <text x={mouth} y={foot + 25} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.geyser.scene.heat")}
      </text>
      <text x={SCENE.right} y={18} fontSize={13} textAnchor="end" className="fill-current">
        {minutes}
      </text>
      <text x={SCENE.right} y={34} fontSize={11} textAnchor="end" className="fill-current">
        {film}
      </text>
      <text x={SCENE.left} y={74} fontSize={11} className="fill-current">
        {t("experiments.geyser.scene.water")}
      </text>
      <text x={SCENE.left} y={90} fontSize={11} fill={hue(CURVE_HUE)}>
        {t("experiments.geyser.scene.curve")}
      </text>
      {[80, 100, 120].map((c) => (
        <g key={c}>
          <line x1={tempX(c)} y1={ground} x2={tempX(c)} y2={foot} stroke="currentColor" strokeOpacity={0.15} />
          <text x={tempX(c)} y={foot + 14} fontSize={11} textAnchor="middle" className="fill-current">
            {`${formatNumber(c, 0, locale)} °C`}
          </text>
        </g>
      ))}
      <line x1={SCENE.left} y1={foot} x2={SCENE.right} y2={foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={ground} x2={SCENE.left} y2={foot} stroke="currentColor" />
      <Profile depth={shaft.depth_m} state={state} x={tempX} y={y} />
    </svg>
  );
}

/** The waiting chart's frame and its temperatures, °C. */
const WAIT = { width: 320, height: 190, left: 30, right: 276, top: 22, base: 150, coldest: 78, hottest: 124 };

/** Whole minutes a chart's axis is marked at: four or so. */
function ticksTo(minutes: number): number[] {
  const step = [10, 20, 30, 60, 120, 240, 480].find((s) => minutes / s <= 5) ?? 960;
  return Array.from({ length: Math.floor(minutes / step) + 1 }, (_, i) => i * step);
}

/**
 * One wait from the end of an eruption to the next: how hot the three parcels
 * get, each from the moment it is there, the moment the shaft is full, and the
 * eruption at the right edge (or, for a spring, the top going on boiling).
 */
export function WaitChart({ shaft, way, seconds }: { shaft: Shaft; way: Cycle; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ends = way.erupts_s ?? 1.5 * (way.boils_s ?? way.full_s);
  const x = (s: number) => WAIT.left + (Math.min(s, ends) / ends) * (WAIT.right - WAIT.left);
  const y = (c: number) => WAIT.base - ((c - WAIT.coldest) / (WAIT.hottest - WAIT.coldest)) * (WAIT.base - WAIT.top);
  const samples = Array.from({ length: 121 }, (_, i) => (i / 120) * ends).map((s) => [s, stateAt(way, s)] as const);
  const there = (state: State, j: number) => state.level_m > (j / PARCELS) * shaft.depth_m + 0.05;
  const last = samples[samples.length - 1][1];
  const now = stateAt(way, Math.min(seconds, ends));
  return (
    <svg
      viewBox={`0 0 ${WAIT.width} ${WAIT.height}`}
      role="img"
      aria-label={t("experiments.geyser.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={WAIT.left} y1={WAIT.base} x2={WAIT.right} y2={WAIT.base} stroke="currentColor" />
      <line x1={WAIT.left} y1={WAIT.top} x2={WAIT.left} y2={WAIT.base} stroke="currentColor" />
      {ticksTo(ends / 60).map((m) => (
        <text key={m} x={x(60 * m)} y={WAIT.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {[80, 90, 100, 110, 120].map((c) => (
        <text key={c} x={WAIT.left - 4} y={y(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.geyser.wait.axis_temp")}
      </text>
      <text x={WAIT.right} y={WAIT.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.geyser.wait.axis_time")}
      </text>
      <line
        x1={x(way.full_s)}
        y1={WAIT.top - 6}
        x2={x(way.full_s)}
        y2={WAIT.base}
        stroke="currentColor"
        strokeDasharray="1 3"
      />
      <text x={x(way.full_s) - 3} y={WAIT.top - 1} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.geyser.wait.full")}
      </text>
      <line
        x1={WAIT.left}
        y1={y(SURFACE_C)}
        x2={WAIT.right}
        y2={y(SURFACE_C)}
        stroke={hue(CURVE_HUE)}
        strokeDasharray="4 3"
      />
      {PARCEL_LIST.map((j) => (
        <g key={NAMES[j]}>
          <polyline
            points={points(
              samples.filter(([, s]) => there(s, j)).map(([s, state]) => [x(s), y(state.temps_c[j])] as const),
            )}
            fill="none"
            stroke={hue(HOT_HUE)}
            strokeWidth={2.5 - 0.6 * j}
          />
          <text x={WAIT.right + 4} y={y(last.temps_c[j]) + 3} fontSize={9} className="fill-current" {...HALO}>
            {t(`experiments.geyser.wait.${NAMES[j]}`)}
          </text>
          {there(now, j) && (
            <circle cx={x(seconds)} cy={y(now.temps_c[j])} r={3.5} fill={hue(HOT_HUE)} stroke="currentColor" />
          )}
        </g>
      ))}
    </svg>
  );
}

/** The trick's frame in its own units. */
const TRICK = { width: 320, height: 226, left: 34, right: 308, top: 26, base: 190 };

/**
 * The trick: the shaft at the end of its wait, right after the first splash.
 * Dashed the boiling curve while the shaft was full, solid the one with two
 * metres less water on it; filled in where the water is now too hot.
 */
export function TrickView({ shaft, way }: { shaft: Shaft; way: Cycle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (c: number) => TRICK.left + ((c - 85) / 42) * (TRICK.right - TRICK.left);
  const y = (above: number) => TRICK.base - (above / shaft.depth_m) * (TRICK.base - TRICK.top);
  const state = { level_m: shaft.depth_m - SPLASH_M, temps_c: way.states[way.states.length - 1].temps_c };
  const before = curveOf(shaft.depth_m).map(([c, z]) => [x(c), y(shaft.depth_m - z)] as const);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.geyser.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[90, 100, 110, 120].map((c) => (
        <g key={c}>
          <line x1={x(c)} y1={TRICK.top} x2={x(c)} y2={TRICK.base} stroke="currentColor" strokeOpacity={0.15} />
          <text x={x(c)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(c, 0, locale)}
          </text>
        </g>
      ))}
      <Profile depth={shaft.depth_m} state={state} x={(c) => x(Math.max(85, c))} y={y} />
      <polyline points={points(before)} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={1.8} strokeDasharray="4 3" />
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, shaft.depth_m].map((z) => (
        <text
          key={z}
          x={TRICK.left - 4}
          y={y(shaft.depth_m - z) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(z, z % 1 ? 1 : 0, locale)} m`}
        </text>
      ))}
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.geyser.trick.axis_depth")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.geyser.trick.axis_temp")}
      </text>
    </svg>
  );
}
