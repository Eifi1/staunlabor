/**
 * The drawings of the transformer's page: `SceneView`, `TurnsChart`, `TrickView`.
 *
 * Apart from `transformer-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `transformer-sections.tsx` the text below it, and
 * this file the drawings. Every number drawn is the port's (`simulate/transformer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  battery,
  FREQ_HZ,
  mains,
  moment,
  VOLTS,
  type MainsFigures,
  type Moment,
  type Setup,
  type Source,
} from "./simulate/transformer";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 1;
const LAMP_HUE = 2;
const FLUX_HUE = 3;

/** The most turns the page's right coil takes: the turns chart's end. */
export const MOST_TURNS = 2400;

/** The scene in its own units: the ring, its thickness, both circuits' middles, and how far a millimetre of gap shows. */
const SCENE = { width: 560, height: 300, middle: 150, source: 60, lamp: 500, perMm: 1.8 };
const RING = { left: 170, right: 390, top: 60, bottom: 240, cut: 280, thick: 36 };
/** The windings: where they begin and end on the leg, and how far they stand out beside it. */
const COIL = { top: 96, bottom: 204, out: 9 };
/** The lamp's power at which it is drawn at its brightest, in watts. */
const BRIGHT_W = 0.12;

/** How many windings are drawn for `turns`: 3 for ten, 22 for the most. The count is not the coil's. */
const drawnTurns = (turns: number) =>
  Math.round(Math.min(22, Math.max(3, 3 + (19 * Math.log(turns / 10)) / Math.log(MOST_TURNS / 10))));

/** How thick the flux is drawn: by its size's logarithm, since the battery's is some fifty times the other's. */
const fluxWidth = (uwb: number) => 1.9 * Math.asinh(Math.abs(uwb) / 20);

/** The iron: two halves, the right one moved away by the gap. */
function Iron({ shift }: { shift: number }) {
  const { left, right, top, bottom, cut, thick } = RING;
  const [upper, lower] = [top + thick, bottom - thick];
  const half = (outer: number, inner: number, end: number) =>
    `M${end},${top} H${outer} V${bottom} H${end} V${lower} H${inner} V${upper} H${end} Z`;
  return (
    <g fill="currentColor" fillOpacity={0.2} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
      <path d={half(left, left + thick, cut)} />
      <path d={half(right + shift, right + shift - thick, cut + shift)} />
    </g>
  );
}

/** The flux through the iron's middle, with an arrow on each of the ring's long sides; it turns with the flux's sign. */
function Flux({ uwb, shift }: { uwb: number; shift: number }) {
  const hue = useChartHue();
  const { left, right, top, bottom, thick } = RING;
  const [x1, x2, y1, y2] = [left + thick / 2, right + shift - thick / 2, top + thick / 2, bottom - thick / 2];
  const wide = fluxWidth(uwb);
  const size = wide > 0.6 ? 5 + wide * 0.7 : 0;
  const way = uwb >= 0 ? 1 : -1;
  const arrow = (x: number, y: number, to: number) =>
    `M${x + to * size},${y} L${x - to * size},${y - size} V${y + size} Z`;
  return (
    <g>
      <rect
        x={x1}
        y={y1}
        width={x2 - x1}
        height={y2 - y1}
        rx={8}
        fill="none"
        stroke={hue(FLUX_HUE)}
        strokeWidth={wide}
      />
      <path d={`${arrow(244, y1, way)} ${arrow(244, y2, -way)}`} fill={hue(FLUX_HUE)} />
    </g>
  );
}

/** A coil round one of the ring's legs, its two ends led to `to`. */
function Coil({ leg, turns, to, hueAt }: { leg: number; turns: number; to: number; hueAt: number }) {
  const hue = useChartHue();
  const [x1, x2] = [leg - COIL.out, leg + RING.thick + COIL.out];
  const count = drawnTurns(turns);
  const pitch = (COIL.bottom - COIL.top) / count;
  const near = to < leg ? x1 : x2;
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d={`M${near},${COIL.top} H${to} V${SCENE.middle - 22} M${near},${COIL.bottom} H${to} V${SCENE.middle + 22}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      {Array.from({ length: count }, (_, i) => {
        const y = COIL.top + (i + 0.5) * pitch;
        return <path key={i} d={`M${x1},${y + 1.5} L${x2},${y - 1.5}`} stroke={hue(hueAt)} strokeWidth={3} />;
      })}
    </g>
  );
}

/** What drives the left coil: a circle with a wave for alternating voltage, or a battery's two plates. */
function SourceSign({ source }: { source: Source }) {
  const { source: x, middle: y } = SCENE;
  if (source === "mains") {
    return (
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <circle cx={x} cy={y} r={22} />
        <path d={`M${x - 13},${y} q6.5,-15 13,0 t13,0`} />
      </g>
    );
  }
  return (
    <g stroke="currentColor" strokeWidth={2} fill="none">
      <path d={`M${x},${y - 22} V${y - 5} M${x},${y + 5} V${y + 22} M${x - 20},${y - 5} H${x + 20}`} />
      <path d={`M${x - 11},${y + 5} H${x + 11}`} strokeWidth={5} />
    </g>
  );
}

/** The lamp on the right coil, as bright as its power makes it. */
function Lamp({ watts }: { watts: number }) {
  const hue = useChartHue();
  const { lamp: x, middle: y } = SCENE;
  const lit = Math.min(1, Math.sqrt(watts / BRIGHT_W));
  return (
    <g>
      <circle cx={x} cy={y} r={36} fill={hue(LAMP_HUE)} fillOpacity={0.35 * lit} />
      <circle cx={x} cy={y} r={22} fill="var(--bg-surface-2)" />
      <circle cx={x} cy={y} r={22} fill={hue(LAMP_HUE)} fillOpacity={lit} stroke="currentColor" strokeWidth={2} />
      <path d={`M${x - 15},${y - 15} l30,30 m0,-30 l-30,30`} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** A current in thousandths of an ampere: a steady one with three figures, a changing one with fixed decimals. */
function milliamps(a: number, steady: boolean, locale: string): string {
  const ma = a * 1000;
  if (steady) return `${formatSig(ma, locale, 3)} mA`;
  return `${formatNumber(ma, Math.abs(ma) < 100 ? 1 : 0, locale)} mA`;
}

/** What stands beside the drawing: the voltages and currents, the turns, the gap and the time. */
function SceneWords({ setup, source, now, steady, t: time }: SceneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.transformer.play.${key}`, o);
  const alternating = source === "mains";
  const shift = setup.gap_mm * SCENE.perMm;
  const lampVolts = alternating ? formatSig(steady.lamp_v, locale, 3) : formatNumber(now.lamp_v, 2, locale);
  const turns = (n: number) => p("turns", { n: formatNumber(n, 0, locale) });
  return (
    <g className="fill-current" textAnchor="middle" fontSize={15}>
      <text x={SCENE.source} y={56}>
        {p(alternating ? "alternating" : "battery")}
      </text>
      <text x={SCENE.lamp} y={56}>
        {p("lamp")}
      </text>
      <g fontSize={19} fontWeight={600}>
        <text x={SCENE.source} y={82}>{`${formatNumber(VOLTS, 0, locale)} V`}</text>
        <text x={SCENE.lamp} y={82}>{`${lampVolts} V`}</text>
      </g>
      <text x={SCENE.source} y={228}>
        {milliamps(alternating ? steady.i1_a : now.i1_a, alternating, locale)}
      </text>
      <text x={SCENE.lamp} y={228}>
        {milliamps(alternating ? steady.i2_a : now.i2_a, alternating, locale)}
      </text>
      <text x={RING.left + 18} y={262}>
        {turns(setup.n1)}
      </text>
      <text x={RING.right + shift - 18} y={262}>
        {turns(setup.n2)}
      </text>
      {setup.gap_mm > 0 && (
        <text x={RING.cut + shift / 2} y={SCENE.middle + 5}>
          {`${formatNumber(setup.gap_mm, 1, locale)} mm`}
        </text>
      )}
      <text x={SCENE.width / 2} y={290} fontSize={13}>
        {p("time", { ms: formatNumber(time * 1000, alternating ? 0 : 1, locale) })}
      </text>
    </g>
  );
}

interface SceneProps {
  setup: Setup;
  source: Source;
  now: Moment;
  /** The figures on alternating voltage. */
  steady: MainsFigures;
  /** The time of `now`, in seconds. */
  t: number;
}

/**
 * The iron ring with its two coils: the source on the left, the lamp on the right,
 * and the flux through both, turning on alternating voltage and growing to a
 * standstill on the battery.
 */
export function SceneView(props: SceneProps) {
  const { t } = useTranslation();
  const { setup, source, now, steady } = props;
  const shift = setup.gap_mm * SCENE.perMm;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.transformer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Iron shift={shift} />
      <Flux uwb={now.flux_uwb} shift={shift} />
      <Coil leg={RING.left} turns={setup.n1} to={SCENE.source} hueAt={LEFT_HUE} />
      <Coil leg={RING.right + shift - RING.thick} turns={setup.n2} to={SCENE.lamp} hueAt={LAMP_HUE} />
      <SourceSign source={source} />
      <Lamp watts={source === "mains" ? steady.lamp_w : now.lamp_v ** 2 / setup.load_ohm} />
      <SceneWords {...props} />
    </svg>
  );
}

const CHART = { width: 320, height: 186, left: 40, right: 308, base: 146, top: 24 };

/** The lamp's voltage over the right coil's turns: what the turns promise, and what is left with this lamp and this gap. */
export function TurnsChart({ setup, shown }: { setup: Setup; shown: MainsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.transformer.chart.${key}`);
  const most = (VOLTS * MOST_TURNS) / setup.n1;
  const x = (n: number) => CHART.left + (n / MOST_TURNS) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / most) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 61 }, (_, i) => Math.max(1, (i / 60) * MOST_TURNS)).map(
    (n2) => `${x(n2).toFixed(1)},${y(mains({ ...setup, n2 }).lamp_v).toFixed(1)}`,
  );
  const [now, at] = [x(Math.min(MOST_TURNS, setup.n2)), y(shown.lamp_v)];
  const keyLine = (row: number, dashes?: string) => (
    <path
      d={`M${CHART.left + 8},${CHART.top + 6 + row * 14} h18`}
      stroke={dashes ? "currentColor" : hue(LAMP_HUE)}
      strokeWidth={dashes ? 1.5 : 2.5}
      strokeDasharray={dashes}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.transformer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${x(0)},${y(0)} L${x(MOST_TURNS)},${y(most)}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(LAMP_HUE)} strokeWidth={2.5} />
      <path d={`M${now},${at} V${CHART.base}`} stroke="currentColor" strokeDasharray="2 3" />
      <circle cx={now} cy={at} r={4.5} fill={hue(LAMP_HUE)} stroke="currentColor" />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {keyLine(0, "4 3")}
      {keyLine(1)}
      <g fontSize={10} className="fill-current">
        <text x={CHART.left + 31} y={CHART.top + 9}>
          {c("promised")}
        </text>
        <text x={CHART.left + 31} y={CHART.top + 23}>
          {c("lamp")}
        </text>
        <text x={4} y={12}>
          {c("axis_volts")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 5} y={y(part * most) + 3} textAnchor="end">
            {formatSig(part * most, locale, 3)}
          </text>
        ))}
        {[0, 600, 1200, 1800, 2400].map((n) => (
          <text key={n} x={x(n)} y={CHART.base + 13} textAnchor={n === MOST_TURNS ? "end" : "middle"}>
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("axis_turns")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's four plots: two columns, two rows. */
const TRICK = { width: 340, height: 236, at: [44, 214], wide: 112, rows: [46, 146], high: 58 } as const;
/** How long each source is watched, in seconds: two swings, and until the battery's lamp is out. */
const WATCHED = { mains: 2 / FREQ_HZ, battery: 1 } as const;

/** One plot: a curve over time from naught, its largest value written at its height. */
function Plot({ x, y, values, most, both, hueAt }: PlotProps) {
  const locale = useLocale();
  const hue = useChartHue();
  const { wide, high } = TRICK;
  const zero = both ? y + high / 2 : y + high;
  const up = both ? high / 2 : high;
  const points = values.map(
    (v, i) => `${(x + (i / (values.length - 1)) * wide).toFixed(1)},${(zero - (v / most) * up).toFixed(1)}`,
  );
  const marks = both ? [1, 0, -1] : [1, 0];
  return (
    <g>
      <path d={`M${x},${y} V${y + high} M${x},${zero} H${x + wide}`} stroke="currentColor" strokeWidth={1} />
      <polyline points={points.join(" ")} fill="none" stroke={hue(hueAt)} strokeWidth={2.5} />
      <g fontSize={10} className="fill-current" textAnchor="end">
        {marks.map((mark) => (
          <text key={mark} x={x - 4} y={zero - mark * up + 3}>
            {formatSig(mark * most, locale, 3)}
          </text>
        ))}
      </g>
    </g>
  );
}

interface PlotProps {
  x: number;
  y: number;
  values: number[];
  most: number;
  /** Whether the values swing to both sides of naught. */
  both: boolean;
  hueAt: number;
}

/** The flux above, the lamp's voltage under it: on alternating voltage at the left, from the battery at the right. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transformer.play.${key}`);
  const w = (key: string) => t(`experiments.transformer.sweet.${key}`);
  const [steady, once] = [mains(setup), battery(setup)];
  const [upper, lower] = TRICK.rows;
  const column = (source: Source, x: number) => {
    const both = source === "mains";
    const run = Array.from({ length: 161 }, (_, i) => moment(setup, source, (i / 160) * WATCHED[source]));
    return (
      <g key={source}>
        <Plot
          x={x}
          y={upper}
          values={run.map((m) => m.flux_uwb)}
          most={both ? steady.flux_uwb : once.flux_uwb}
          both={both}
          hueAt={FLUX_HUE}
        />
        <Plot
          x={x}
          y={lower}
          values={run.map((m) => m.lamp_v)}
          most={both ? Math.SQRT2 * steady.lamp_v : once.flash_v}
          both={both}
          hueAt={LAMP_HUE}
        />
        <g fontSize={10} className="fill-current">
          <text x={x + TRICK.wide / 2} y={14} fontSize={12} fontWeight={600} textAnchor="middle">
            {p(both ? "alternating" : "battery")}
          </text>
          <text x={x + TRICK.wide / 2} y={upper - 10} textAnchor="middle">
            {w("flux")}
          </text>
          <text x={x + TRICK.wide / 2} y={lower - 10} textAnchor="middle">
            {w("volts")}
          </text>
          <text x={x + TRICK.wide} y={lower + TRICK.high + 16} textAnchor="end">
            {both ? "40 ms" : "1 s"}
          </text>
        </g>
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.transformer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {column("mains", TRICK.at[0])}
      {column("battery", TRICK.at[1])}
    </svg>
  );
}
