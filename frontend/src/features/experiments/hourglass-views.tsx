/**
 * The drawings of the hourglass page: `SceneView`, `ScaleChart`, `TrickView`, and the
 * page's clock (`CLOCK`, `momentAt`), which gives each stage its own pace.
 *
 * Apart from `hourglass-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hourglass-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/hourglass.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, G0, moment, type Glass, type HourglassFigures, type Moment } from "./simulate/hourglass";
import { STAGE, VIEW_FRAME } from "./stage";

const SAND_HUE = 3;
const LIGHT_HUE = 0;
const HEAVY_HUE = 1;
const NECK_HUE = 4;
const REST_HUE = 2;

/**
 * Where on the page's clock, 0 to 1, each stage ends: the hole still shut, the first
 * grains fall, full flow, the last grains fall, and then rest to 1. The first and the
 * last fall take a fraction of a second, the flow up to minutes: on one time scale the
 * two would be hairlines.
 */
export const CLOCK = { shut: 0.04, first: 0.34, empty: 0.64, over: 0.9 } as const;

/** The moment, in seconds from the opening, that the page's clock shows; naught while the hole is shut. */
function timeAt(shown: HourglassFigures, clock: number): number {
  const between = (from: number, to: number, a: number, b: number) => a + ((clock - from) / (to - from)) * (b - a);
  if (clock <= CLOCK.shut) return 0;
  if (clock <= CLOCK.first) return between(CLOCK.shut, CLOCK.first, 0, shown.first_s);
  if (clock <= CLOCK.empty) return between(CLOCK.first, CLOCK.empty, shown.first_s, shown.empty_s);
  if (clock < CLOCK.over) return between(CLOCK.empty, CLOCK.over, shown.empty_s, shown.over_s);
  return shown.over_s;
}

/** What the page calls the stage its clock shows: the engine's four, and "shut" before the opening. */
type Shown = Moment["stage"] | "shut";

/** A moment as the page shows it. */
type Seen = Omit<Moment, "stage"> & { stage: Shown };

/** The sand and the scale at the page's clock; while the hole is shut nothing moves and nothing is missing. */
export function momentAt(glass: Glass, shown: HourglassFigures, clock: number): Seen {
  const now = moment(glass, timeAt(shown, clock));
  return clock <= CLOCK.shut ? { ...now, stage: "shut", excess_n: 0, neck_n: 0 } : now;
}

/** The unit a scale would give a reading in, and how many of it make a kilogram. */
function scaleUnit(newtons: number): { unit: string; perKg: number } {
  const grams = (1000 * Math.abs(newtons)) / G0;
  if (grams >= 0.9995 || grams === 0) return { unit: "g", perKg: 1e3 };
  return grams >= 0.0009995 ? { unit: "mg", perKg: 1e6 } : { unit: "µg", perKg: 1e9 };
}

/** A force as a scale shows it, in grams, milligrams or micrograms; `signed` says which way it differs. */
export function scaleText(newtons: number, locale: string, signed = false): string {
  const { unit, perKg } = scaleUnit(newtons);
  // A plain naught: `-0` would be written with a minus.
  const value = newtons === 0 ? 0 : (perKg * newtons) / G0;
  const digits = newtons === 0 || Math.abs(value) >= 999.95 ? 0 : 1;
  const plus = signed && newtons > 0 ? "+" : "";
  return `${plus}${formatNumber(signed ? value : Math.abs(value), digits, locale)} ${unit}`;
}

/** The scene in its own units: the glass's middle and half width, its chambers' tops and height, the plate
 *  with the hole, the scale under it; and the panel of forces beside it. */
const SCENE = { width: 560, height: 336, x: 132, half: 54, upper: 30, lower: 158, tall: 118, plate: 10 };
const PAN = 284;
const PANEL = { left: 262, right: 548, zero: 405, half: 138, first: 66, step: 58 } as const;
/** How wide the stream is drawn at the hole, and how fast its marks run down, in units over the whole clock. */
const STREAM_WIDE = 11;
const MARKS_RUN = 1800;

/** The falling sand: narrower where it is faster, with marks that run down it. */
function Stream({ now, glass, shown, clock }: { now: Seen; glass: Glass; shown: HourglassFigures; clock: number }) {
  const hue = useChartHue();
  const scale = SCENE.tall / glass.height_m;
  if (now.stage === "shut" || now.stage === "rest") return null;
  const y = (m: number) => SCENE.lower + m * scale;
  const cuts = Array.from({ length: 13 }, (_, k) => now.top_m + (k / 12) * (now.foot_m - now.top_m));
  const half = (m: number) =>
    (STREAM_WIDE / 2) * Math.sqrt(shown.leave_m_s / Math.sqrt(shown.leave_m_s ** 2 + 2 * G0 * m));
  const side = (sign: number) => cuts.map((m) => `${(SCENE.x + sign * half(m)).toFixed(2)},${y(m).toFixed(2)}`);
  return (
    <g>
      <polygon points={[...side(-1), ...side(1).reverse()].join(" ")} fill={hue(SAND_HUE)} />
      <line
        x1={SCENE.x}
        x2={SCENE.x}
        y1={y(now.top_m)}
        y2={y(now.foot_m)}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="3 9"
        strokeDashoffset={-((clock * MARKS_RUN) % 12)}
      />
    </g>
  );
}

/** The glass with its sand, standing on the scale, whose display shows the difference to the weight at rest. */
function GlassOnScale({ glass, shown, clock }: { glass: Glass; shown: HourglassFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = momentAt(glass, shown, clock);
  const scale = SCENE.tall / glass.height_m;
  const [left, wide] = [SCENE.x - SCENE.half, 2 * SCENE.half];
  const above = now.upper_m * scale;
  const below = now.lower_m * scale;
  const floor = SCENE.lower + SCENE.tall;
  const neck = SCENE.upper + SCENE.tall;
  return (
    <g>
      <rect x={left} y={neck - above} width={wide} height={above} fill={hue(SAND_HUE)} />
      <rect x={left} y={floor - below} width={wide} height={below} fill={hue(SAND_HUE)} />
      {now.stage !== "shut" && now.upper_m > 0 && (
        <rect x={SCENE.x - STREAM_WIDE / 2} y={neck} width={STREAM_WIDE} height={SCENE.plate} fill={hue(SAND_HUE)} />
      )}
      <Stream now={now} glass={glass} shown={shown} clock={clock} />
      <g fill="currentColor">
        <rect x={left} y={neck} width={SCENE.half - STREAM_WIDE / 2} height={SCENE.plate} />
        <rect x={SCENE.x + STREAM_WIDE / 2} y={neck} width={SCENE.half - STREAM_WIDE / 2} height={SCENE.plate} />
        {now.stage === "shut" && <rect x={SCENE.x - 9} y={neck + SCENE.plate - 4} width={18} height={4} />}
      </g>
      <rect
        x={left}
        y={SCENE.upper}
        width={wide}
        height={floor - SCENE.upper}
        rx={4}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
      />
      <rect x={SCENE.x - 84} y={PAN - 7} width={168} height={6} rx={3} fill="currentColor" />
      <path
        d={`M${SCENE.x - 74},${PAN + 2} H${SCENE.x + 74} L${SCENE.x + 104},330 H${SCENE.x - 104} Z`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <text x={SCENE.x} y={316} textAnchor="middle" fontSize={22} fontWeight={700} className="fill-current">
        {scaleText(now.excess_n, locale, true)}
      </text>
      <text x={SCENE.x} y={18} textAnchor="middle" fontSize={15} className="fill-current">
        {t(`experiments.hourglass.play.stages.${now.stage}`)}
      </text>
    </g>
  );
}

/** The three forces that make the scale differ, and their sum, as bars to either side of naught. */
function ForceBars({ glass, shown, clock }: { glass: Glass; shown: HourglassFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = momentAt(glass, shown, clock);
  // The hardest landing, the first grain's: no bar is ever longer.
  const most = moment(glass, shown.first_s).land_n;
  const rows = [
    { key: "air", value: now.air_n, colour: hue(LIGHT_HUE) },
    { key: "neck", value: now.neck_n, colour: hue(NECK_HUE) },
    { key: "land", value: now.land_n, colour: hue(HEAVY_HUE) },
    { key: "sum", value: now.excess_n, colour: hue(REST_HUE) },
  ];
  const foot = PANEL.first + 3 * PANEL.step + 28;
  return (
    <g className="fill-current">
      <text x={PANEL.right} y={24} textAnchor="end" fontSize={16} fontWeight={600}>
        {t("experiments.hourglass.play.clock", { s: formatNumber(timeAt(shown, clock), 2, locale) })}
      </text>
      {rows.map(({ key, value, colour }, k) => {
        const y = PANEL.first + k * PANEL.step;
        const long = (PANEL.half * Math.abs(value)) / most;
        return (
          <g key={key} fontSize={15} fontWeight={key === "sum" ? 700 : 400}>
            <text x={PANEL.left} y={y}>
              {t(`experiments.hourglass.play.forces.${key}`)}
            </text>
            <text x={PANEL.right} y={y} textAnchor="end">
              {scaleText(value, locale, true)}
            </text>
            <rect x={value < 0 ? PANEL.zero - long : PANEL.zero} y={y + 8} width={long} height={14} fill={colour} />
            <line x1={PANEL.zero} x2={PANEL.zero} y1={y + 5} y2={y + 25} stroke="currentColor" strokeWidth={1.4} />
          </g>
        );
      })}
      <g fontSize={13}>
        <text x={PANEL.zero - 8} y={foot + 20} textAnchor="end">
          {`← ${t("experiments.hourglass.play.lighter")}`}
        </text>
        <text x={PANEL.zero + 8} y={foot + 20}>
          {`${t("experiments.hourglass.play.heavier")} →`}
        </text>
      </g>
    </g>
  );
}

/** The hourglass on its scale at the page's clock, and beside it what makes the reading. */
export function SceneView({ glass, clock }: { glass: Glass; clock: number }) {
  const { t } = useTranslation();
  const shown = figures(glass);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hourglass.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <GlassOnScale glass={glass} shown={shown} clock={clock} />
      <ForceBars glass={glass} shown={shown} clock={clock} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 340, height: 200, left: 42, right: 332, top: 34, base: 162 };
/** How many moments the curve is drawn through in each stage. */
const SHOTS = 60;

/** A round step that cuts `reach` into at most `most` parts. */
function niceStep(reach: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(reach / most));
  return [1, 2, 5, 10].map((f) => f * ten).find((step) => reach / step <= most) ?? 10 * ten;
}

/** The curve's corners, stage by stage: at a change of stage the reading jumps, so each side has its own. */
function curveOf(glass: Glass, shown: HourglassFigures): { clock: number; newtons: number }[] {
  const stages = [
    [CLOCK.shut, CLOCK.first],
    [CLOCK.first, CLOCK.empty],
    [CLOCK.empty, CLOCK.over],
  ];
  const inside = stages.flatMap(([from, to]) =>
    Array.from({ length: SHOTS + 1 }, (_, k) => {
      const share = Math.min(1 - 1e-6, Math.max(1e-6, k / SHOTS));
      const clock = from + share * (to - from);
      return { clock, newtons: momentAt(glass, shown, clock).excess_n };
    }),
  );
  return [
    { clock: 0, newtons: 0 },
    { clock: CLOCK.shut, newtons: 0 },
    ...inside,
    { clock: CLOCK.over, newtons: 0 },
    { clock: 1, newtons: 0 },
  ];
}

/** What the scale shows too much or too little over the run, each stage a part of the axis with its own pace. */
export function ScaleChart({ glass, clock }: { glass: Glass; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.hourglass.chart.${key}`, o);
  const shown = figures(glass);
  const [low, high] = [1.12 * shown.dip_n, 1.12 * shown.peak_n];
  const { unit, perKg } = scaleUnit(Math.max(-low, high) / 1.12);
  const x = (at: number) => CHART.left + at * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - ((n - low) / (high - low)) * (CHART.base - CHART.top);
  const step = niceStep(((high - low) * perKg) / G0, 5);
  const [from, to] = [Math.ceil((low * perKg) / G0 / step), Math.floor((high * perKg) / G0 / step)];
  const ticks = Array.from({ length: to - from + 1 }, (_, k) => (from + k) * step);
  const digits = step < 1 ? 1 : 0;
  const marks = [
    { at: CLOCK.shut, s: 0 },
    { at: CLOCK.first, s: shown.first_s },
    { at: CLOCK.empty, s: shown.empty_s },
    { at: CLOCK.over, s: shown.over_s },
  ];
  const heads = [
    { key: "start", at: (CLOCK.shut + CLOCK.first) / 2 },
    { key: "flow", at: (CLOCK.first + CLOCK.empty) / 2 },
    { key: "end", at: (CLOCK.empty + CLOCK.over) / 2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hourglass.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("reading", { unit })}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("time")}
        </text>
        {heads.map(({ key, at }) => (
          <text key={key} x={x(at)} y={27} fontSize={9} textAnchor="middle">
            {t(`experiments.hourglass.play.stages.${key}`)}
          </text>
        ))}
        {ticks.map((v) => (
          <text key={v} x={CHART.left - 5} y={y((v * G0) / perKg) + 3} textAnchor="end">
            {formatNumber(v, digits, locale)}
          </text>
        ))}
        {marks.map(({ at, s }) => (
          <g key={at}>
            <line x1={x(at)} x2={x(at)} y1={CHART.top} y2={CHART.base} stroke="currentColor" strokeOpacity={0.35} />
            <text x={x(at)} y={CHART.base + 13} textAnchor="middle">
              {s === 0 ? "0" : `${formatNumber(s, 2, locale)} s`}
            </text>
          </g>
        ))}
      </g>
      <line x1={CHART.left} x2={CHART.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeWidth={1.2} />
      {/* The model's jolt as the hole opens: no height, so a dashed line to the chart's foot. */}
      <line
        x1={x(CLOCK.shut)}
        x2={x(CLOCK.shut)}
        y1={y(0)}
        y2={CHART.base}
        stroke={hue(HEAVY_HUE)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <polyline
        points={curveOf(glass, shown)
          .map((shot) => `${x(shot.clock).toFixed(1)},${y(shot.newtons).toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke={hue(HEAVY_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x(clock)} cy={y(momentAt(glass, shown, clock).excess_n)} r={4.5} fill={hue(HEAVY_HUE)} />
    </svg>
  );
}

/** The trick's frame: two bars of one length. */
const BARS = { width: 340, height: 142, left: 12, right: 328, tall: 18 };

/** The scale's difference times how long it lasts: too little at the start, too much afterwards, equally long bars. */
export function TrickView({ glass }: { glass: Glass }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.hourglass.sweet.${key}`);
  const f = figures(glass);
  const whole = f.kick_ns + f.dip_ns;
  const rows = [
    { key: "little", y: 18, parts: [f.kick_ns, f.dip_ns], names: ["kick", "dip"], hues: [NECK_HUE, LIGHT_HUE] },
    { key: "much", y: 86, parts: [f.flow_ns, f.peak_ns], names: ["flow", "peak"], hues: [REST_HUE, HEAVY_HUE] },
  ];
  const wide = BARS.right - BARS.left;
  const share = (part: number) => `${formatNumber((100 * part) / whole, 0, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.hourglass.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, y, parts, names, hues }) => {
        const cut = BARS.left + (wide * parts[0]) / whole;
        return (
          <g key={key} fontSize={10} className="fill-current">
            <text x={BARS.left} y={y} fontSize={11} fontWeight={700}>
              {w(key)}
            </text>
            <rect x={BARS.left} y={y + 6} width={cut - BARS.left} height={BARS.tall} fill={hue(hues[0])} />
            <rect x={cut} y={y + 6} width={BARS.right - cut} height={BARS.tall} fill={hue(hues[1])} />
            <rect x={BARS.left} y={y + 30} width={8} height={8} fill={hue(hues[0])} />
            <text x={BARS.left + 12} y={y + 38}>
              {`${w(names[0])} ${share(parts[0])}`}
            </text>
            <text x={BARS.right - 12} y={y + 38} textAnchor="end">
              {`${w(names[1])} ${share(parts[1])}`}
            </text>
            <rect x={BARS.right - 8} y={y + 30} width={8} height={8} fill={hue(hues[1])} />
          </g>
        );
      })}
    </svg>
  );
}
