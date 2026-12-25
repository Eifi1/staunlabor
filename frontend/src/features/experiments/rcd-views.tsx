/**
 * The drawings of the residual-current device's page: `SceneView` (both wires through one iron ring, and the other path),
 * `WaveView` (the two currents and what is left of them), `ZoneChart` (how long which current may last) and `CompareView` (the
 * same moment for a circuit breaker and for the ring).
 *
 * Apart from `rcd-page.tsx` from the first line (the size limits): the page holds the state and the play, `rcd-sections.tsx` the
 * text below it. Every number written and every curve is the port's (`simulate/rcd.ts`); how bright the ring glows is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BREAKER_A,
  BREAKER_HOLDS,
  CURVE,
  figures,
  LIMITS,
  LOAD_A,
  moment,
  PATH_KOHM,
  type Circuit,
  type CircuitFigures,
  type Moment,
  VOLTS,
} from "./simulate/rcd";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's places: out, back, and what is missing. */
const OUT_HUE = 0;
const BACK_HUE = 2;
const ASTRAY_HUE = 1;

// ── the ring ─────────────────────────────────────────────────────────────────

const SCENE = { width: 360, height: 184 } as const;
const WIRE = { out: 60, back: 110 } as const;
const RING = { x: 180, y: 85, rx: 16, ry: 48 } as const;
const CONTACT = { from: 52, to: 76 } as const;
const PATH_X = 240;
/** Where the arrows of the two currents sit, and how long the longest is each way. */
const ARROW = { x: 118, most: 28 } as const;
/** The largest instantaneous current the sliders allow, A: the arrows' full length. */
const MOST_A = Math.SQRT2 * (LOAD_A[1] + VOLTS / PATH_KOHM[0] / 1000);
/** How brightly the ring glows, by what the device makes of it. */
const GLOW = { must: 1, may: 0.6, not: 0.3 } as const;

/** One wire's current at this instant, lying on the wire: to the right if `along` is positive. */
function Arrow({ y, along, colour }: { y: number; along: number; colour: string }) {
  const length = ARROW.most * Math.min(1, Math.abs(along) / MOST_A);
  if (length < 1) return null;
  const way = Math.sign(along);
  const tip = ARROW.x + way * length;
  const head = Math.min(8, length);
  return (
    <g stroke={colour} fill={colour}>
      <line x1={ARROW.x - way * length} y1={y} x2={tip - way * head} y2={y} strokeWidth={5} />
      <path d={`M${tip},${y} l${-way * head},-7 v14 Z`} stroke="none" />
    </g>
  );
}

/** The contacts of both wires, closed or sprung open. */
function Contacts({ on }: { on: boolean }) {
  return (
    <>
      {[WIRE.out, WIRE.back].map((y) => (
        <g key={y}>
          <line x1={CONTACT.from} y1={on ? y : y - 15} x2={CONTACT.to} y2={y} stroke="currentColor" strokeWidth={3} />
          <circle cx={CONTACT.from} cy={y} r={3} className="fill-current" />
          <circle cx={CONTACT.to} cy={y} r={3} className="fill-current" />
        </g>
      ))}
    </>
  );
}

/** The other path: past the ring into the ground, or from wire to wire. Dashed until it closes. */
function OtherPath({ circuit, shown, closed }: { circuit: Circuit; shown: CircuitFigures; closed: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colour = hue(ASTRAY_HUE);
  const ground = circuit.path === "ground";
  const words = [
    t("experiments.rcd.scene.astray", { ma: formatSig(shown.astray_ma, locale, 3) }),
    t(`experiments.rcd.scene.${circuit.path}`),
  ];
  const box = ground ? { y: 124, end: 160 } : { y: 74, end: WIRE.back };
  return (
    <g>
      <g fill="none" stroke={colour} strokeWidth={2.5} strokeDasharray={closed ? undefined : "4 4"}>
        {/* Towards the ground it hops over the wire back, which it does not touch. */}
        <path
          d={
            ground
              ? `M${PATH_X},${WIRE.out} V${WIRE.back - 7} a7,7 0 0 1 0,14 V${box.y}`
              : `M${PATH_X},${WIRE.out} V${box.y}`
          }
        />
        <rect x={PATH_X - 6} y={box.y} width={12} height={22} />
        <path d={`M${PATH_X},${box.y + 22} V${box.end}`} />
        {ground && <path d="M228,160 h24 M232,165 h16 M236,170 h8" strokeDasharray="none" />}
      </g>
      {words.map((word, k) => (
        <text
          key={word}
          x={ground ? PATH_X + 16 : PATH_X}
          y={(ground ? 138 : 134) + 15 * k}
          fontSize={11}
          textAnchor={ground ? "start" : "middle"}
          className="fill-current"
        >
          {word}
        </text>
      ))}
    </g>
  );
}

/** The mains, the switch, the ring round both wires, the appliance and the other path, `ms` after that path has closed. */
export function SceneView({ circuit, ms }: { circuit: Circuit; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.rcd.scene.${key}`, o);
  const shown = figures(circuit);
  const now = moment(circuit, ms);
  const closed = ms >= 0;
  const glow = closed && now.on && shown.missing_ma > 0 ? GLOW[shown.answer] : 0;
  const amps = (rms: number) => formatNumber(now.on ? rms : 0, 2, locale);
  const half = (sweep: 0 | 1) => `M${RING.x},${RING.y - RING.ry} A${RING.rx},${RING.ry} 0 0 ${sweep} ${RING.x},133`;
  const ring = (sweep: 0 | 1) => (
    <g fill="none" strokeWidth={9}>
      <path d={half(sweep)} stroke="currentColor" strokeOpacity={0.55} />
      <path d={half(sweep)} stroke={hue(ASTRAY_HUE)} opacity={glow} />
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rcd.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ring(0)}
      <g fill="none" stroke="currentColor" strokeWidth={2.5}>
        <circle cx={20} cy={RING.y} r={11} />
        <path d="M14,85 q3,-6 6,0 t6,0" strokeWidth={1.8} />
        <path d={`M20,74 V${WIRE.out} H${CONTACT.from} M20,96 V${WIRE.back} H${CONTACT.from}`} />
        <path d={`M${CONTACT.to},${WIRE.out} H319 V68 M${CONTACT.to},${WIRE.back} H319 V102`} />
        <rect x={286} y={68} width={66} height={34} rx={4} />
      </g>
      <Contacts on={now.on} />
      <Arrow y={WIRE.out} along={now.out_a} colour={hue(OUT_HUE)} />
      <Arrow y={WIRE.back} along={-now.back_a} colour={hue(BACK_HUE)} />
      <OtherPath circuit={circuit} shown={shown} closed={closed} />
      {ring(1)}
      {/* The winding round the ring, and what it lets go. */}
      <g fill="none" stroke="currentColor" strokeWidth={1.5}>
        <path d="M174,126 v14 M180,127 v14 M186,126 v14" strokeWidth={2.5} />
        <path d="M174,140 V160 H97 M186,140 V167 H97" />
        <rect x={31} y={152} width={66} height={22} rx={4} />
        <path d={`M64,152 V${WIRE.out}`} strokeDasharray="3 3" />
      </g>
      <g fontSize={11} className="fill-current">
        <text x={RING.x} y={25} textAnchor="middle">
          {s("ring")}
        </text>
        <text x={78} y={47}>
          {s("out", { amps: amps(closed ? shown.out_a : circuit.load_a) })}
        </text>
        <text x={78} y={131}>
          {s("back", { amps: amps(closed ? shown.back_a : circuit.load_a) })}
        </text>
        <text x={319} y={89} textAnchor="middle" fontSize={10}>
          {s("load")}
        </text>
        <text x={64} y={167} textAnchor="middle" fontSize={10}>
          {s("trip")}
        </text>
        <text x={6} y={132}>
          {s("mains")}
        </text>
        <text x={352} y={15} textAnchor="end">
          {s("time", { ms: formatNumber(ms, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

// ── the two currents and their sum ───────────────────────────────────────────

const WAVE = { width: 360, height: 196, left: 40, right: 350 } as const;
const [ABOVE, BELOW] = [
  { zero: 54, half: 32 },
  { zero: 146, half: 32 },
];
/** The stretch of time in sight, and how much of it lies before the other path closes, ms. */
const SIGHT = { all: 100, before: 40 } as const;
/** The ticks to choose from for the sum, mA: the largest that fits. */
const SUM_TICKS = [200, 100, 50, 20, 10];

/** The currents through the ring, the one back counted the other way round, and under them their sum on a scale of its own. */
export function WaveView({ circuit, ms }: { circuit: Circuit; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.rcd.wave.${key}`);
  const n = (v: number) => formatNumber(v, 0, locale);
  const from = Math.max(-SIGHT.before, ms - SIGHT.all);
  const shown = figures(circuit);
  const most = 1.15 * Math.SQRT2 * Math.max(shown.missing_ma, circuit.rated_ma);
  const tick = SUM_TICKS.find((ma) => ma <= most) ?? 10;
  const x = (at: number) => WAVE.left + ((at - from) / SIGHT.all) * (WAVE.right - WAVE.left);
  const y = (band: { zero: number; half: number }, share: number) => band.zero - share * band.half;
  const instants = Array.from({ length: 2 * SIGHT.all + 1 }, (_, k) => from + k / 2).filter((at) => at <= ms);
  const line = (band: { zero: number; half: number }, share: (now: Moment) => number) =>
    instants.map((at) => `${x(at).toFixed(1)},${y(band, share(moment(circuit, at))).toFixed(1)}`).join(" ");
  const first = Math.ceil(from / 20) * 20;
  return (
    <svg
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      role="img"
      aria-label={t("experiments.rcd.view_wave")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[ABOVE, BELOW].map((band) => (
        <line
          key={band.zero}
          x1={WAVE.left}
          x2={WAVE.right}
          y1={band.zero}
          y2={band.zero}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      {[1, -1].map((side) => (
        <line
          key={side}
          x1={WAVE.left}
          x2={WAVE.right}
          y1={y(BELOW, (side * Math.SQRT2 * circuit.rated_ma) / most)}
          y2={y(BELOW, (side * Math.SQRT2 * circuit.rated_ma) / most)}
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="4 4"
        />
      ))}
      {from <= 0 && (
        <line
          x1={x(0)}
          x2={x(0)}
          y1={ABOVE.zero - ABOVE.half}
          y2={BELOW.zero + BELOW.half}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      )}
      <g fill="none" strokeWidth={2.2}>
        <polyline points={line(ABOVE, (now) => now.out_a / MOST_A)} stroke={hue(OUT_HUE)} />
        <polyline points={line(ABOVE, (now) => -now.back_a / MOST_A)} stroke={hue(BACK_HUE)} />
        <polyline points={line(BELOW, (now) => now.missing_ma / most)} stroke={hue(ASTRAY_HUE)} />
      </g>
      <g fontSize={10} className="fill-current">
        {[20, 0, -20].map((a) => (
          <text key={a} x={WAVE.left - 5} y={y(ABOVE, a / MOST_A) + 3.5} textAnchor="end">
            {n(a)}
          </text>
        ))}
        {[tick, 0, -tick].map((ma) => (
          <text key={ma} x={WAVE.left - 5} y={y(BELOW, ma / most) + 3.5} textAnchor="end">
            {n(ma)}
          </text>
        ))}
        {[0, 20, 40, 60, 80, 100].map((more) => {
          const at = first + more;
          return (
            at <= from + SIGHT.all && (
              <text key={more} x={x(at)} y={191} textAnchor={x(at) > WAVE.right - 10 ? "end" : "middle"}>
                {n(at)}
              </text>
            )
          );
        })}
      </g>
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {w("above")}
        </text>
        <text x={6} y={107}>
          {w("below")}
        </text>
      </g>
    </svg>
  );
}

// ── how long which current may last ──────────────────────────────────────────

const CHART = { width: 360, height: 242, left: 46, right: 350, top: 40, base: 206 } as const;
const MA = [2, 1000] as const;
const MS = [10, 10_000] as const;
/** The times written at the edge: where, and in which unit. */
const MS_TICKS = [
  [10, 10, "ms"],
  [100, 100, "ms"],
  [1000, 1, "s"],
  [10_000, 10, "s"],
] as const;

const share = (v: number, [low, high]: readonly [number, number]) => Math.log(v / low) / Math.log(high / low);
const along = (ma: number) => CHART.left + share(Math.min(ma, MA[1]), MA) * (CHART.right - CHART.left);
const up = (ms: number) => CHART.base - share(ms, MS) * (CHART.base - CHART.top);
const at = ([ms, ma]: readonly [number, number]) => `${along(ma).toFixed(1)},${up(ms).toFixed(1)}`;
/** Curve c1, and straight on up to the chart's edge. */
const C1 = [...CURVE.map(at), at([MS[1], CURVE[CURVE.length - 1][1]])].join(" ");

/** The longest times a device of this rating may take, as steps: from its rated current up. */
function stepsOf(ratedMa: number): string {
  const steps: string[] = [];
  let before: number = MS[1];
  for (const [times, ms] of [...LIMITS].reverse()) {
    if (times * ratedMa > MA[1]) break;
    steps.push(at([before, times * ratedMa]), at([ms, times * ratedMa]));
    before = ms;
  }
  return [...steps, at([before, MA[1]])].join(" ");
}

/** A line of the chart's key. */
function Key({ y, colour, words }: { y: number; colour: string; words: string }) {
  return (
    <>
      <line x1={6} x2={24} y1={y - 4} y2={y - 4} stroke={colour} strokeWidth={2.5} />
      <text x={30} y={y} fontSize={10} className="fill-current">
        {words}
      </text>
    </>
  );
}

/** Current and time: curve c1, the device's steps, and how far up the current of the play gets. */
export function ZoneChart({ circuit }: { circuit: Circuit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.rcd.zones.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const shown = figures(circuit);
  const x = along(shown.astray_ma);
  const end = up(shown.limit_ms ?? MS[1]);
  const steps = hue(OUT_HUE);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rcd.view_zones")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${C1} ${CHART.right},${CHART.top} ${CHART.right},${CHART.base}`}
        fill={hue(ASTRAY_HUE)}
        fillOpacity={0.14}
      />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <polyline points={C1} fill="none" stroke={hue(ASTRAY_HUE)} strokeWidth={2.5} />
      {circuit.path === "ground" && (
        <polyline points={stepsOf(circuit.rated_ma)} fill="none" stroke={steps} strokeWidth={2.5} />
      )}
      <line x1={x} x2={x} y1={end} y2={CHART.top} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 4" />
      <line x1={x} x2={x} y1={CHART.base} y2={end} stroke="currentColor" strokeWidth={3} />
      {shown.limit_ms === null ? (
        <path d={`M${x},${CHART.top - 4} l-5,9 h10 Z`} className="fill-current" />
      ) : (
        <circle cx={x} cy={end} r={5} className="fill-current" stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      )}
      <Key y={13} colour={hue(ASTRAY_HUE)} words={w("c1")} />
      {circuit.path === "ground" && <Key y={27} colour={steps} words={w("steps", { ma: n(circuit.rated_ma) })} />}
      <g fontSize={10} className="fill-current">
        {MS_TICKS.map(([ms, value, unit]) => (
          <text key={ms} x={CHART.left - 5} y={up(ms) + 3.5} textAnchor="end">
            {n(value)} {unit}
          </text>
        ))}
        {[3, 10, 30, 100, 300, 1000].map((ma) => (
          <text key={ma} x={along(ma)} y={CHART.base + 13} textAnchor={ma === 1000 ? "end" : "middle"}>
            {n(ma)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 29} fontSize={11} textAnchor="end">
          {w("along")}
        </text>
      </g>
    </svg>
  );
}

// ── the same moment, for a circuit breaker and for the ring ──────────────────

const COMPARE = { width: 360, height: 136, left: 8, right: 352 } as const;
/** The bars' full length, as a multiple of what each switch is set to. */
const BAR_TIMES = 8;
/** The page's start, of which the text beside the drawing speaks. */
const TOLD: Circuit = { load_a: 10, path_kohm: 1, rated_ma: 30, path: "ground" };

/** How much of what lets it trip each switch is given: far too little for the one, many times over for the other. */
export function CompareView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.rcd.compare.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const told = figures(TOLD);
  const wide = COMPARE.right - COMPARE.left;
  const mark = COMPARE.left + wide / BAR_TIMES;
  const bars: { key: string; y: number; times: number; colour: string; values: Record<string, string> }[] = [
    {
      key: "breaker",
      y: 26,
      times: told.breaker_pct / 100,
      colour: hue(BACK_HUE),
      values: { amps: n(told.out_a, 2), holds: n(BREAKER_A * BREAKER_HOLDS, 1) },
    },
    {
      key: "ring",
      y: 90,
      times: told.missing_ma / TOLD.rated_ma,
      colour: hue(ASTRAY_HUE),
      values: { ma: n(told.missing_ma, 0), rated: n(TOLD.rated_ma, 0) },
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${COMPARE.width} ${COMPARE.height}`}
      role="img"
      aria-label={w("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ key, y, times, colour, values }) => (
        <g key={key}>
          <text x={COMPARE.left} y={y - 9} fontSize={12} className="fill-current">
            {w(key)}
          </text>
          <rect x={COMPARE.left} y={y} width={wide} height={14} className="fill-current" fillOpacity={0.12} />
          <rect x={COMPARE.left} y={y} width={(wide * times) / BAR_TIMES} height={14} fill={colour} />
          <line x1={mark} x2={mark} y1={y - 4} y2={y + 18} stroke="currentColor" strokeWidth={2} />
          <text x={COMPARE.left} y={y + 32} fontSize={11} className="fill-current">
            {w(`${key}_says`, values)}
          </text>
        </g>
      ))}
    </svg>
  );
}
