/**
 * The drawings of the floating train's page: `SceneView`, `ForceChart`, `TrickView`.
 *
 * Apart from `maglev-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `maglev-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/maglev.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { currentShare, figures, G, MOST_KMH, type MaglevFigures, type Setup } from "./simulate/maglev";
import { STAGE, VIEW_FRAME } from "./stage";

const LIFT_HUE = 0;
const DRAG_HUE = 4;
const AIR_HUE = 2;

/** From one coil to the next, m. */
const COIL_M = 0.05;

/** An arrow from a point, `dx` and `dy` long; too short for a head it is not drawn. */
function Arrow({ x, y, dx, dy, colour }: { x: number; y: number; dx: number; dy: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 3) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(8, long * 0.6);
  const [bx, by] = [x + dx - ux * head, y + dy - uy * head];
  const side = head * 0.5;
  return (
    <g stroke={colour} fill={colour} aria-hidden>
      <line x1={x} y1={y} x2={bx} y2={by} strokeWidth={3} />
      <path
        stroke="none"
        d={`M${x + dx},${y + dy} L${bx - uy * side},${by + ux * side} L${bx + uy * side},${by - ux * side} Z`}
      />
    </g>
  );
}

/** Which way the bars of the array are magnetised, one after the other: down, back, up, forward. */
const TURNS: [number, number][] = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];

/** The magnets, bar by bar, each with the way it is magnetised; `x` and `y` are the first one's upper left corner. */
function Magnets({ x, y, bar, high, count }: { x: number; y: number; bar: number; high: number; count: number }) {
  const long = Math.min(bar, high) * 0.62;
  return (
    <g aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const [dx, dy] = TURNS[i % 4];
        const [cx, cy] = [x + bar * (i + 0.5), y + high / 2];
        return (
          <g key={i}>
            <rect x={x + bar * i} y={y} width={bar} height={high} fill="var(--bg-surface)" stroke="currentColor" />
            <Arrow
              x={cx - (dx * long) / 2}
              y={cy - (dy * long) / 2}
              dx={dx * long}
              dy={dy * long}
              colour="currentColor"
            />
          </g>
        );
      })}
    </g>
  );
}

/** One wire of a coil, cut through: the stronger the current, the fuller its colour; a dot towards us, a cross away. */
function Wire({ x, y, r, share }: { x: number; y: number; r: number; share: number }) {
  const hue = useChartHue();
  const strong = Math.min(1, Math.abs(share));
  const arm = r * 0.45;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.6} />
      {strong > 0.02 && <circle cx={x} cy={y} r={r} fill={hue(share > 0 ? 1 : 3)} fillOpacity={strong} />}
      {strong > 0.15 &&
        (share > 0 ? (
          <circle cx={x} cy={y} r={r * 0.28} fill="var(--text-primary)" />
        ) : (
          <path
            d={`M${x - arm},${y - arm} L${x + arm},${y + arm} M${x - arm},${y + arm} L${x + arm},${y - arm}`}
            stroke="var(--text-primary)"
            strokeWidth={1.4}
          />
        ))}
    </g>
  );
}

/** The scene in its own units: units to a metre, the track's top, the wires' middle, the magnets' height as drawn. */
const SCENE = {
  width: 560,
  height: 250,
  perM: 500,
  track: 190,
  wires: 200,
  magnet: 34,
  body: 46,
  wheel: 22,
  /** The weight, as an arrow. */
  weight: 38,
};
/** The magnets stand between the wheels, on so many metres at most. */
const ARRAY_M = 0.8;

/** The magnets' own field under the array, two lines in each half wave: `sin(kx)·e^(−kd)` the same all along. */
function FieldLines({ start, bottom, bars, wave }: { start: number; bottom: number; bars: number; wave: number }) {
  const long = wave * SCENE.perM;
  const lines: string[] = [];
  // The first half wave begins in the middle of the first bar, which points down.
  for (let half = 0; 0.125 + (half + 1) / 2 <= bars / 4; half += 1) {
    const from = start + long * (0.125 + half / 2);
    for (const level of [0.4, 0.75]) {
      const edge = Math.asin(level);
      const points = Array.from({ length: 25 }, (_, i) => {
        const phase = edge + ((Math.PI - 2 * edge) * i) / 24;
        const deep = (Math.log(Math.sin(phase) / level) * long) / (2 * Math.PI);
        return `${(from + (phase / (2 * Math.PI)) * long).toFixed(1)},${(bottom + Math.max(0, deep)).toFixed(1)}`;
      });
      lines.push(points.join(" "));
    }
  }
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.45} aria-hidden>
      {lines.map((points) => (
        <polyline key={points} points={points} />
      ))}
    </g>
  );
}

/** What the magnets carry of the weight and how they brake, as arrows in the car's floor. */
function Forces({ shown, floor, words }: { shown: MaglevFigures; floor: number; words: (key: string) => string }) {
  const hue = useChartHue();
  const { weight } = SCENE;
  const brake = (shown.carried * shown.drag_n * weight) / Math.max(1, shown.lift_n);
  return (
    <g>
      <Arrow x={340} y={floor - 4} dx={0} dy={-weight * shown.carried} colour={hue(LIFT_HUE)} />
      <Arrow x={215} y={floor - 14} dx={-brake} dy={0} colour={hue(DRAG_HUE)} />
      {shown.carried > 0 && (
        <>
          <text x={350} y={floor - 10} fontSize={13} className="fill-current">
            {words("lifts")}
          </text>
          <text x={222} y={floor - 10} fontSize={13} className="fill-current">
            {words("brakes")}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * A slice of the train's floor from the side, running to the right: the wheels,
 * the array of magnets with its field below, and the wires of the track's coils
 * cut through, each with the current it carries just there. The car stands in
 * the picture and the track runs back under it, `way` metres so far; the
 * currents' pattern stays with the magnets.
 */
export function SceneView({ setup, speed, way }: { setup: Setup; speed: number; way: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, perM, track, wires, magnet, body, wheel } = SCENE;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.maglev.scene.${key}`, values);
  const shown = figures(setup, speed);
  const bottom = wires - (shown.gap_cm / 100) * perM;
  const floor = bottom - magnet;
  const bar = (setup.wave_m / 4) * perM;
  const bars = Math.floor((ARRAY_M * perM) / bar + 1e-6);
  const start = (width - bars * bar) / 2;
  const step = COIL_M * perM;
  const shift = (way * perM) % step;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const share = (x: number) =>
    x < start || x > start + bars * bar ? 0 : currentShare(setup, speed, (x - start) / perM - setup.wave_m / 8);
  const turned = (way * perM) / wheel;
  const risen = bottom - (wires - 0.03 * perM);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.maglev.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={track} width={width} height={height - track} className="fill-current" fillOpacity={0.12} />
      <line x1={0} y1={track} x2={width} y2={track} stroke="currentColor" />
      <FieldLines start={start} bottom={bottom} bars={bars} wave={setup.wave_m} />
      {Array.from({ length: Math.ceil(width / step) + 2 }, (_, i) => i * step - shift).map((x, i) => (
        <Wire key={i} x={x} y={wires} r={7} share={share(x)} />
      ))}
      <rect
        x={-5}
        y={floor - body}
        width={width + 10}
        height={body}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <Magnets x={start} y={floor} bar={bar} high={magnet} count={bars} />
      {[40, width - 40].map((cx) => (
        <g key={cx} transform={`translate(${cx} ${track - wheel + risen}) rotate(${(turned * 180) / Math.PI})`}>
          <circle r={wheel - 1} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={3} />
          <path d={`M${3 - wheel},0 H${wheel - 3} M0,${3 - wheel} V${wheel - 3}`} stroke="currentColor" />
        </g>
      ))}
      <Forces shown={shown} floor={floor} words={s} />
      <text x={8} y={18} fontSize={14} className="fill-current">
        {s("speed", { speed: n(speed, speed < 100 ? 1 : 0) })}
      </text>
      <text x={width - 8} y={18} fontSize={14} textAnchor="end" className="fill-current">
        {s("gap", { gap: n(shown.gap_cm, 1) })}
      </text>
      <text
        x={width / 2}
        y={height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {s("track")}
      </text>
    </svg>
  );
}

/** The chart in its own units, and the slowest speed on it, km/h. */
const CHART = { width: 320, height: 196, left: 14, right: 310, base: 164, top: 40 };
const CHART_FROM = 0.2;
const CHART_POINTS = 240;

/**
 * What the magnets carry and how strongly they brake over the speed, on a
 * logarithmic scale, with the air for comparison; all against the weight.
 */
export function ForceChart({ setup, speed }: { setup: Setup; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.maglev.chart.${key}`);
  const weight = 1000 * setup.mass_t * G;
  const now = figures(setup, speed);
  const most = Math.max(1.3, (1.08 * now.hump_n) / weight);
  const { left, right, base, top } = CHART;
  const span = Math.log(MOST_KMH / CHART_FROM);
  const x = (v: number) => left + (Math.log(v / CHART_FROM) / span) * (right - left);
  const y = (force: number) => base - (force / weight / most) * (base - top);
  const points = Array.from({ length: CHART_POINTS + 1 }, (_, i) => {
    const v = Math.min(MOST_KMH, CHART_FROM * Math.exp((span * i) / CHART_POINTS));
    return { v, f: figures(setup, v) };
  });
  const lines = [
    { key: "lift", index: LIFT_HUE, at: left, of: (f: MaglevFigures) => f.lift_n },
    { key: "drag", index: DRAG_HUE, at: 120, of: (f: MaglevFigures) => f.drag_n },
    { key: "air", index: AIR_HUE, at: 228, of: (f: MaglevFigures) => f.air_n },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.maglev.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("up")}
      </text>
      <line x1={left} y1={y(weight)} x2={right} y2={y(weight)} stroke="currentColor" strokeDasharray="4 3" />
      <text x={right} y={y(weight) - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("weight")}
      </text>
      {lines.map(({ key, index, at, of }) => (
        <g key={key}>
          <polyline
            points={points.map(({ v, f }) => `${x(v).toFixed(1)},${y(of(f)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(index)}
            strokeWidth={2}
          />
          <line x1={at} y1={23} x2={at + 12} y2={23} stroke={hue(index)} strokeWidth={2.5} />
          <text x={at + 16} y={26} fontSize={9} className="fill-current">
            {c(key)}
          </text>
          {speed >= CHART_FROM && <circle cx={x(speed)} cy={y(of(now))} r={4} fill={hue(index)} />}
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[1, 10, 100].map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 3} stroke="currentColor" />
          <text x={x(v)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("along")}
      </text>
    </svg>
  );
}

/** The trick's three speeds: a panel's width, the magnets' top and height, the wires' middle, where the arrows start. */
const TRICK = { panel: 107, height: 176, top: 10, bar: 23, high: 23, wires: 47, from: 122, arrow: 48 };
/** The three speeds, as multiples of the one at which the lift is half its limit. */
const TRICK_TIMES = [1 / 3, 1, 8] as const;

/**
 * One wave of the magnets at three speeds: where along it the current is
 * strongest, and what comes of it as an arrow up and one back, both against the
 * most the lift can be at this height.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { panel, height, top, bar, high, wires, from, arrow } = TRICK;
  const w = (key: string, values: Record<string, string>) => t(`experiments.maglev.trick.${key}`, values);
  const half = figures(setup, 0).transition_kmh;
  return (
    <svg
      viewBox={`0 0 ${3 * panel} ${height}`}
      role="img"
      aria-label={t("experiments.maglev.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TRICK_TIMES.map((times, i) => {
        const speed = times * half;
        const lifts = figures(setup, speed).lift_share;
        const brakes = Math.sqrt(lifts * (1 - lifts));
        const start = panel * (i + 0.5) - 2 * bar;
        const cx = panel * (i + 0.5) + 12;
        const percent = (value: number) => formatNumber(100 * value, 0, locale);
        return (
          <g key={times}>
            <Magnets x={start} y={top} bar={bar} high={high} count={4} />
            {Array.from({ length: 8 }, (_, j) => (
              <Wire
                key={j}
                x={start + bar * (j / 2 + 0.25)}
                y={wires}
                r={5}
                share={currentShare(setup, speed, (setup.wave_m * (j / 2 + 0.25 - 0.5)) / 4)}
              />
            ))}
            <Arrow x={cx} y={from} dx={0} dy={-arrow * lifts} colour={hue(LIFT_HUE)} />
            <Arrow x={cx} y={from} dx={-arrow * brakes} dy={0} colour={hue(DRAG_HUE)} />
            <circle cx={cx} cy={from} r={2.5} className="fill-current" />
            {[
              w("speed", { speed: formatNumber(speed, speed < 10 ? 1 : 0, locale) }),
              w("lifts", { n: percent(lifts) }),
              w("brakes", { n: percent(brakes) }),
            ].map((line, row) => (
              <text
                key={row}
                x={panel * (i + 0.5)}
                y={height - 32 + 13 * row}
                fontSize={10}
                textAnchor="middle"
                className="fill-current"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
