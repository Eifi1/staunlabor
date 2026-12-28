/**
 * The drawings of the load that hangs still: `TrolleyView`, `SwingChart`, `PartsChart`, `WaitChart`.
 *
 * The page (`craneload-page.tsx`) holds the state and the play, `craneload-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/craneload.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, figures, leftShare, type Setup } from "./simulate/craneload";
import { STAGE, VIEW_FRAME } from "./stage";

const LOAD_HUE = 0;
const TROLLEY_HUE = 1;
const OTHER_HUE = 2;

/** The scene in its own units: the trolley's place, the rail, the rope's length as drawn, the floor, an arrow at the full speed. */
const SCENE = { width: 560, height: 420, x: 280, rail: 72, rope: 240, floor: 400, arrow: 65 };
/** A ground of their own behind words that the posts pass. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 5, strokeLinejoin: "round" } as const;
/** A post of the hall every so many metres. */
const POST_M = 5;

/** An arrow to the right from `x`, `length` long; none that is shorter than its head. */
function Arrow({ x, y, length, colour }: { x: number; y: number; length: number; colour: string }) {
  if (length < 8) return null;
  const tip = x + length;
  return (
    <g>
      <line x1={x} y1={y} x2={tip - 6} y2={y} stroke={colour} strokeWidth={4} />
      <polygon points={`${tip},${y} ${tip - 10},${y - 6} ${tip - 10},${y + 6}`} fill={colour} />
    </g>
  );
}

/** Where marks `every` metres apart stand in the picture, with the trolley `way` metres on its way and always in the middle. */
function marksAt(way: number, scale: number, every: number): number[] {
  const first = Math.ceil((way - SCENE.x / scale) / every);
  const last = Math.floor((way + (SCENE.width - SCENE.x) / scale) / every);
  return Array.from({ length: last - first + 1 }, (_, k) => SCENE.x + ((first + k) * every - way) * scale);
}

/** The rail, the hall's posts and the floor with a mark every metre: what slides by under the trolley. */
function Hall({ way, scale }: { way: number; scale: number }) {
  const { width, rail, floor } = SCENE;
  return (
    <g>
      {marksAt(way, scale, POST_M).map((x, k) => (
        <rect key={k} x={x - 5} y={rail} width={10} height={floor - rail} fill="currentColor" fillOpacity={0.14} />
      ))}
      <rect x={0} y={rail - 5} width={width} height={10} fill="currentColor" fillOpacity={0.55} />
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" />
      {marksAt(way, scale, 1).map((x, k) => (
        <line key={k} x1={x} y1={floor} x2={x} y2={floor + 10} stroke="currentColor" />
      ))}
    </g>
  );
}

/**
 * The crane from the side, the picture moving with the trolley: the rail and the floor slide by, a mark every metre. Trolley and load each
 * with their speed as an arrow; a dashed plumb line where the load would
 * hang at rest. Rope and swing to scale, trolley and load drawn larger.
 */
export function TrolleyView({ setup, clock }: { setup: Setup; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Before the first push everything stands still.
  const now = at(setup, clock ?? -1);
  const scale = SCENE.rope / setup.rope_m;
  const x = SCENE.x + scale * now.ahead_m;
  const y = SCENE.rail + 14 + Math.sqrt(SCENE.rope ** 2 - (scale * now.ahead_m) ** 2);
  const arrow = (speed: number) => (SCENE.arrow * speed) / setup.speed_m_s;
  const loadSpeed = Math.max(0, now.load_m_s);
  const says = (key: string, speed: number) =>
    t(`experiments.craneload.scene.${key}`, { speed: formatNumber(speed, 2, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.craneload.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Hall way={now.trolley_m} scale={scale} />
      <line
        x1={SCENE.x}
        y1={SCENE.rail + 14}
        x2={SCENE.x}
        y2={SCENE.rail + 14 + SCENE.rope}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 5"
      />
      <line x1={SCENE.x} y1={SCENE.rail + 14} x2={x} y2={y} stroke="currentColor" strokeWidth={2.5} />
      <rect x={SCENE.x - 30} y={SCENE.rail - 8} width={60} height={24} rx={4} fill={hue(TROLLEY_HUE)} />
      <Arrow x={SCENE.x} y={SCENE.rail - 24} length={arrow(now.trolley_m_s)} colour={hue(TROLLEY_HUE)} />
      <text x={SCENE.x} y={26} fontSize={16} textAnchor="middle" className="fill-current tabular-nums">
        {says("trolley", now.trolley_m_s)}
      </text>
      <rect x={x - 24} y={y - 18} width={48} height={36} rx={3} fill={hue(LOAD_HUE)} />
      <Arrow x={x} y={y + 30} length={arrow(loadSpeed)} colour={hue(LOAD_HUE)} />
      <text x={x} y={y + 54} fontSize={16} textAnchor="middle" className="fill-current tabular-nums" {...HALO}>
        {says("load", loadSpeed)}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units; the words of the lines stand above it. */
const CHART = { width: 320, height: 216, left: 38, right: 310, top: 58, base: 184 };

interface Mark {
  at: number;
  text: string;
}

/** The lines' names above a chart, one under the other, each with a piece of its line. */
function Names({ lines }: { lines: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <g>
      {lines.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A chart's two axes with their marks, and what is written along them. */
function Axes({ up, along, name }: { up: readonly Mark[]; along: readonly Mark[]; name: string }) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {up.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {along.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 27} fontSize={10.5} textAnchor="end" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** The scales of a chart of swings: `span` seconds along, `most` metres to either side, marks in centimetres. */
function swingScales(span: number, most: number, locale: string) {
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (m: number) => middle - (m / most) * ((CHART.base - CHART.top) / 2 - 4);
  const step = [1, 2, 5].find((s) => span / s <= 7) ?? 5;
  return {
    x,
    y,
    up: [most, 0, 0 - most].map((m) => ({ at: y(m), text: formatNumber(100 * m, 0, locale) })),
    along: Array.from({ length: Math.floor(span / step) + 1 }, (_, k) => ({
      at: x(k * step),
      text: formatNumber(k * step, 0, locale),
    })),
  };
}

const STEPS = 240;
/** `of` drawn from `from` to `to` seconds. */
function lineOf(
  of: (s: number) => number,
  from: number,
  to: number,
  { x, y }: { x: (s: number) => number; y: (m: number) => number },
) {
  return Array.from({ length: STEPS + 1 }, (_, k) => {
    const s = from + (k / STEPS) * (to - from);
    return `${x(s).toFixed(1)},${y(of(s)).toFixed(1)}`;
  }).join(" ");
}

/** The moments of the pushes, as dotted uprights. */
function Pushes({ moments, x }: { moments: readonly number[]; x: (s: number) => number }) {
  return (
    <g>
      {moments.map((s, k) => (
        <line key={k} x1={x(s)} y1={CHART.top} x2={x(s)} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      ))}
    </g>
  );
}

const pushesOf = (setup: Setup) => Array.from({ length: setup.pushes }, (_, k) => k * setup.wait_s);

/**
 * How far the load is ahead of the trolley or behind it, over the run, and dashed the same after one single push. Dotted uprights are the
 * pushes, the whole one the moment in the picture. `until`: draw no further than this, while the reader still has to choose the moment.
 */
export function SwingChart({ setup, clock, until }: { setup: Setup; clock: number; until: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { end_s: end, one_go_m: most } = figures(setup);
  const scales = swingScales(end, most, locale);
  const { x, y, up, along } = scales;
  const upTo = until ?? end;
  const single = setup.pushes === 1;
  const words = "experiments.craneload.chart";
  const lines = [{ name: t(`${words}.now`), colour: hue(LOAD_HUE) }];
  const dashed = { name: t(`${words}.one`), colour: hue(OTHER_HUE), dashed: true };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.craneload.view_swing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names lines={single ? lines : [...lines, dashed]} />
      <text x={4} y={CHART.top - 9} fontSize={10.5} className="fill-current">
        {t(`${words}.ahead`)}
      </text>
      <Axes up={up} along={along} name={t(`${words}.time`)} />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <Pushes moments={pushesOf(setup).filter((s) => s <= upTo)} x={x} />
      {!single && (
        <polyline
          points={lineOf((s) => at({ ...setup, pushes: 1 }, s).ahead_m, 0, end, scales)}
          fill="none"
          stroke={hue(OTHER_HUE)}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      )}
      <polyline
        points={lineOf((s) => at(setup, s).ahead_m, 0, upTo, scales)}
        fill="none"
        stroke={hue(LOAD_HUE)}
        strokeWidth={2.5}
      />
      <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The trick: the swing of each of the two pushes by itself, dashed, and the two together, which is naught from the second push on. */
export function PartsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { half_s: half, one_go_m: oneGo } = figures(setup);
  const halves: Setup = { ...setup, pushes: 2, wait_s: half };
  const end = 4 * half;
  const scales = swingScales(end, oneGo / 2, locale);
  const words = "experiments.craneload.chart";
  const part = (k: number) => lineOf((s) => at(halves, s).parts_m[k], k * half, end, scales);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.craneload.view_parts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.first`), colour: hue(TROLLEY_HUE), dashed: true },
          { name: t(`${words}.second`), colour: hue(OTHER_HUE), dashed: true },
          { name: t(`${words}.both`), colour: hue(LOAD_HUE) },
        ]}
      />
      <Axes up={scales.up} along={scales.along} name={t(`${words}.axes`)} />
      <Pushes moments={pushesOf(halves)} x={scales.x} />
      <polyline points={part(0)} fill="none" stroke={hue(TROLLEY_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      <polyline points={part(1)} fill="none" stroke={hue(OTHER_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      <polyline
        points={lineOf((s) => at(halves, s).ahead_m, 0, end, scales)}
        fill="none"
        stroke={hue(LOAD_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}

/**
 * What is left of the swing by the wait, in half swings, for two and for three pushes. The dot is the reader's own setting, as long as it
 * has more than one push and waits no longer than a whole swing.
 */
export function WaitChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { half_s: half, share } = figures(setup);
  const x = (halves: number) => CHART.left + (halves / 2) * (CHART.right - CHART.left);
  const y = (left: number) => CHART.base - left * (CHART.base - CHART.top);
  const line = (pushes: number) => lineOf((halves) => leftShare(pushes, halves / 2), 0, 2, { x, y });
  const words = "experiments.craneload.chart";
  const own = setup.wait_s / half;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.craneload.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.two`), colour: hue(LOAD_HUE) },
          { name: t(`${words}.three`), colour: hue(OTHER_HUE), dashed: true },
        ]}
      />
      <text x={4} y={CHART.top - 9} fontSize={10.5} className="fill-current">
        {t(`${words}.left`)}
      </text>
      <Axes
        up={[0, 0.5, 1].map((left) => ({ at: y(left), text: formatNumber(100 * left, 0, locale) }))}
        along={[0, 0.5, 1, 1.5, 2].map((halves) => ({ at: x(halves), text: formatNumber(halves, 1, locale) }))}
        name={t(`${words}.wait`)}
      />
      <polyline points={line(3)} fill="none" stroke={hue(OTHER_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={line(2)} fill="none" stroke={hue(LOAD_HUE)} strokeWidth={2.5} />
      {setup.pushes > 1 && own <= 2 && (
        <circle cx={x(own)} cy={y(share)} r={4.5} fill="currentColor" stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      )}
    </svg>
  );
}
