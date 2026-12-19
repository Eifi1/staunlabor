/**
 * The drawings of the heat pad with the click: `SceneView` (the pad from
 * above beside its temperature over time) and `TrickView` (the heat in a
 * kilogram over its temperature), with the course they draw (`courseOf`,
 * `nowOf`).
 *
 * Apart from `heatpack-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `heatpack-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/heatpack.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOIL_C, MELT_C, WARM_C, enthalpyJKg, figures, moment, type Moment, type Pad } from "./simulate/heatpack";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * What the page's clock runs through: the pad out of boiling water, liquid from
 * 100 °C at the clock's naught (`hot`, or none), and the pad as a click leaves
 * it (`clicked`, its start the liquid's temperature at `clickAt`); before any
 * click at rest, the course a click now would start, drawn dashed (`done`
 * false). `end`: where the clock stops, the pad within a kelvin of the air.
 */
export interface Course {
  hot: Pad | null;
  clicked: Pad | null;
  clickAt: number;
  done: boolean;
  end: number;
}

export function courseOf(pad: Pad, hot: boolean, clickAt: number | null): Course {
  const hotPad = hot ? { ...pad, start_c: BOIL_C } : null;
  if (clickAt === null && hotPad) {
    return { hot: hotPad, clicked: null, clickAt: 0, done: false, end: figures(hotPad).settled_s };
  }
  const at = clickAt ?? 0;
  // Never past the boiling water's 100 °C, which the sum of the air and its excess may pass by a last bit.
  const start = hotPad ? Math.min(moment(hotPad, at).temp_c, BOIL_C) : pad.air_c;
  const clicked = { ...pad, start_c: start };
  return { hot: hotPad, clicked, clickAt: at, done: clickAt !== null, end: at + figures(clicked).settled_s };
}

/** The pad at the clock's `clock`: as clicked, as a cooling liquid, or at rest at the air's temperature. */
export function nowOf(course: Course, pad: Pad, clock: number): Moment {
  if (course.done && course.clicked && clock >= course.clickAt) return moment(course.clicked, clock - course.clickAt);
  if (course.hot) return moment(course.hot, clock);
  return { temp_c: pad.air_c, solid: 0 };
}

/** The scene in its own units: the pad's box on the left, the chart's frame on the right. */
const SCENE = { width: 400, height: 280, padX: 14, padY: 60, padW: 140, padH: 100, left: 196, right: 368, top: 24 };
const FOOT = 246;
const LIQUID_HUE = 0;
const CLICK_HUE = 1;
const SOLID_HUE = 2;
/** Needles of crystal, as fractions of the pad: from the disc's corner outward, fixed. */
const NEEDLES = Array.from({ length: 48 }, (_, i) => {
  const a = (i * 2.399) % (Math.PI / 2);
  const r = 0.15 + ((i * 0.618) % 1) * 0.85;
  return { x: 0.12 + r * Math.cos(a) * 0.86, y: 0.82 - r * Math.sin(a) * 0.7, a: a + (i % 3) - 1, i };
});

/** About five round ticks up to `endS`, in minutes or hours. */
function timeAxis(endS: number) {
  const [unit, per] = endS > 3 * 3600 ? (["h", 3600] as const) : (["min", 60] as const);
  const span = Math.max(endS / per, 1e-9);
  const raw = span / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const end = Math.ceil(span / step) * step;
  const ticks = Array.from({ length: Math.round(end / step) + 1 }, (_, i) => i * step * per);
  return { end: end * per, ticks, unit, per };
}

/** A warm tint for a temperature: the pad's colour from the cold to the melting point and past. */
function warmth(tempC: number): number {
  return Math.min(1, Math.max(0, (tempC - 15) / (MELT_C - 15)));
}

/** The pad from above: its pouch, the wool round it, the liquid warmed to orange, the crystals white, the disc. */
function PadView({ pad, now, done }: { pad: Pad; now: Moment; done: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { padX: x, padY: y, padW: w, padH: h } = SCENE;
  const wool = Math.min(12, pad.wrap_mm * 1.2);
  const shown = NEEDLES.filter((n) => n.i < Math.round(NEEDLES.length * now.solid));
  return (
    <g>
      {wool > 0 && (
        <rect
          x={x - wool}
          y={y - wool}
          width={w + 2 * wool}
          height={h + 2 * wool}
          rx={14 + wool}
          className="fill-current"
          fillOpacity={0.18}
          strokeDasharray="2 2"
          stroke="currentColor"
        />
      )}
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#f97316" fillOpacity={0.12 + 0.5 * warmth(now.temp_c)} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="white" fillOpacity={0.75 * now.solid} />
      {shown.map((n) => (
        <line
          key={n.i}
          x1={x + n.x * w}
          y1={y + n.y * h}
          x2={x + n.x * w + 9 * Math.cos(n.a)}
          y2={y + n.y * h - 9 * Math.sin(n.a)}
          stroke="white"
          strokeWidth={1.6}
        />
      ))}
      <rect x={x} y={y} width={w} height={h} rx={14} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={x + 18} cy={y + h - 18} r={7} fill="none" stroke={hue(CLICK_HUE)} strokeWidth={2} />
      <text x={x + w / 2} y={y - 22} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(now.temp_c, 1, locale)} °C`}
      </text>
      <text x={x + w / 2} y={y + h + 24} fontSize={10} textAnchor="middle" fill={hue(SOLID_HUE)}>
        {t("experiments.heatpack.scene.solid", { n: formatNumber(100 * now.solid, 0, locale) })}
      </text>
      {!done && (
        <text x={x + 30} y={y + h - 14} fontSize={9} fill={hue(CLICK_HUE)}>
          {t("experiments.heatpack.scene.disc")}
        </text>
      )}
    </g>
  );
}

/** A course's temperatures and solid shares as polylines over the chart's frame. */
function tracks(
  pad: Pad,
  from: number,
  to: number,
  shift: number,
  xOf: (s: number) => number,
  yOf: (c: number) => number,
) {
  const n = 90;
  const temps: string[] = [];
  const solids: string[] = [];
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n;
    const m = moment(pad, Math.max(0, s - shift));
    temps.push(`${xOf(s).toFixed(1)},${yOf(m.temp_c).toFixed(1)}`);
    solids.push(`${xOf(s).toFixed(1)},${(FOOT - (FOOT - SCENE.top) * m.solid).toFixed(1)}`);
  }
  return { temps: temps.join(" "), solids: solids.join(" ") };
}

/** The temperature over the clock: the liquid out of boiling water, the clicked pad, its solid share, now. */
function Chart({ pad, course, clock }: { pad: Pad; course: Course; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const axis = timeAxis(course.end);
  const low = Math.floor((Math.min(pad.air_c, course.clicked?.start_c ?? pad.air_c) - 5) / 10) * 10;
  const high = course.hot ? BOIL_C : 60;
  const xOf = (s: number) => SCENE.left + (s / axis.end) * (SCENE.right - SCENE.left);
  const yOf = (c: number) => FOOT - ((c - low) / (high - low)) * (FOOT - SCENE.top);
  const liquidTo = course.done ? course.clickAt : axis.end;
  const liquid = course.hot ? tracks(course.hot, 0, liquidTo, 0, xOf, yOf) : null;
  const click = course.clicked ? tracks(course.clicked, course.clickAt, axis.end, course.clickAt, xOf, yOf) : null;
  const guides = [MELT_C, WARM_C].map((c) => ({ c, y: yOf(c) }));
  const x = xOf(Math.min(clock, axis.end));
  return (
    <g>
      <line x1={SCENE.left} y1={FOOT} x2={SCENE.right} y2={FOOT} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={FOOT} stroke="currentColor" />
      {guides.map((g) => (
        <g key={g.c}>
          <line
            x1={SCENE.left}
            y1={g.y}
            x2={SCENE.right}
            y2={g.y}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="3 3"
          />
          <text x={SCENE.left - 4} y={g.y + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(g.c, 0, locale)}
          </text>
        </g>
      ))}
      {/* The top only out of boiling water: at 60 °C it sat on the 58 °C guide's label. */}
      {(course.hot ? [low, high] : [low]).map((c) => (
        <text key={c} x={SCENE.left - 4} y={yOf(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {axis.ticks.map((s) => (
        <text key={s} x={xOf(s)} y={FOOT + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s / axis.per, s / axis.per < 10 && axis.unit === "h" ? 1 : 0, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.heatpack.chart.axis_t", { unit: axis.unit })}
      </text>
      <text x={SCENE.left} y={SCENE.top - 8} fontSize={9} className="fill-current">
        {t("experiments.heatpack.chart.axis_temp")}
      </text>
      <text x={SCENE.right + 4} y={SCENE.top + 3} fontSize={9} fill={hue(SOLID_HUE)}>
        100 %
      </text>
      <text x={SCENE.right + 4} y={FOOT + 3} fontSize={9} fill={hue(SOLID_HUE)}>
        0 %
      </text>
      {liquid && <polyline points={liquid.temps} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={2} />}
      {click && (
        <g strokeDasharray={course.done ? undefined : "5 4"} fill="none">
          <polyline points={click.solids} stroke={hue(SOLID_HUE)} strokeWidth={1.5} />
          <polyline points={click.temps} stroke={hue(CLICK_HUE)} strokeWidth={2.2} />
        </g>
      )}
      <line x1={x} y1={SCENE.top} x2={x} y2={FOOT} stroke="currentColor" strokeDasharray="2 3" />
    </g>
  );
}

/**
 * The pad from above, its temperature written over it, the wool round it
 * dashed, the liquid tinted the warmer it is, white needles for its crystals
 * and the disc in its corner; beside it the temperature over the clock: the
 * liquid out of boiling water, the pad after the click (dashed before it), its
 * solid share on the right's scale, 58 °C and 40 °C dashed, and the moment now.
 */
export function SceneView({ pad, course, clock }: { pad: Pad; course: Course; clock: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heatpack.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PadView pad={pad} now={nowOf(course, pad, clock)} done={course.done} />
      <Chart pad={pad} course={course} clock={clock} />
    </svg>
  );
}

/** The trick's frame in its own units and its temperatures, °C. */
const CHART = { width: 320, height: 220, left: 44, right: 304, top: 16, base: 186 };
const T_LOW = -20;
const T_HIGH = 100;

/**
 * The trick: the heat in a kilogram over its temperature, counted from the
 * solid at 58 °C: the solid's line, the liquid's above the melting point and,
 * dashed, supercooled below it, the step of the latent heat between them at
 * 58 °C. The click keeps the heat: from the pad's start on the liquid's line it
 * goes straight across to the step and lands where its crystals' share says.
 */
export function TrickView({ pad }: { pad: Pad }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kj = (c: number, solid: number) => enthalpyJKg(c, solid) / 1000;
  const lowH = kj(T_LOW, 1);
  const highH = kj(T_HIGH, 0);
  const xOf = (c: number) => CHART.left + ((c - T_LOW) / (T_HIGH - T_LOW)) * (CHART.right - CHART.left);
  const yOf = (h: number) => CHART.base - ((h - lowH) / (highH - lowH)) * (CHART.base - CHART.top);
  const line = (from: number, to: number, solid: number) =>
    `${xOf(from).toFixed(1)},${yOf(kj(from, solid)).toFixed(1)} ${xOf(to).toFixed(1)},${yOf(kj(to, solid)).toFixed(1)}`;
  const start = pad.air_c;
  const share = figures({ ...pad, start_c: start }).share;
  const across = kj(start, 0);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heatpack.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 20, 40, 58, 80, 100].map((c) => (
        <text key={c} x={xOf(c)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.heatpack.trick.axis_t")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.heatpack.trick.axis_h")}
      </text>
      <polyline points={line(T_LOW, T_HIGH, 1)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline points={line(MELT_C, T_HIGH, 0)} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={2} />
      <polyline
        points={line(T_LOW, MELT_C, 0)}
        fill="none"
        stroke={hue(LIQUID_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <line
        x1={xOf(MELT_C)}
        y1={yOf(0)}
        x2={xOf(MELT_C)}
        y2={yOf(kj(MELT_C, 0))}
        stroke={hue(SOLID_HUE)}
        strokeWidth={3}
      />
      {/* Each label where its line runs away from it: the crystals' above their line far right, the
          liquid's under its dashed start, which rises to the right. */}
      <text x={xOf(72)} y={yOf(kj(72, 1)) - 10} fontSize={9} className="fill-current">
        {t("experiments.heatpack.trick.solid")}
      </text>
      <text x={xOf(T_LOW + 2)} y={yOf(kj(T_LOW + 2, 0)) + 14} fontSize={8} fill={hue(LIQUID_HUE)}>
        {t("experiments.heatpack.trick.supercooled")}
      </text>
      <line
        x1={xOf(start)}
        y1={yOf(across)}
        x2={xOf(MELT_C)}
        y2={yOf(across)}
        stroke={hue(CLICK_HUE)}
        strokeWidth={2}
        markerEnd="url(#heatpack-arrow)"
      />
      <defs>
        <marker id="heatpack-arrow" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={6} markerHeight={6} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(CLICK_HUE)} />
        </marker>
      </defs>
      <circle cx={xOf(start)} cy={yOf(across)} r={4} fill={hue(CLICK_HUE)} />
      <text x={xOf(MELT_C) + 6} y={yOf(across) + 4} fontSize={10} fill={hue(CLICK_HUE)}>
        {t("experiments.heatpack.trick.landed", { n: formatNumber(100 * share, 0, locale) })}
      </text>
    </svg>
  );
}
