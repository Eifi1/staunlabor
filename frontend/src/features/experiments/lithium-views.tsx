/**
 * The drawings of the battery as a rocking chair: `SceneView` (the two shelves,
 * the ions between them and the electrons on the wire), `CourseChart` (voltage
 * and current over the whole charge or use) and `TrickView` (what is left after
 * many rounds).
 *
 * Apart from `lithium-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lithium-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/lithium.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  leftAfter,
  LIMIT_V,
  LOW_V,
  moment,
  type Course,
  type Mode,
  type Moment,
  type Phone,
} from "./simulate/lithium";
import { STAGE, VIEW_FRAME } from "./stage";

const ION_HUE = 1;
const ELECTRON_HUE = 0;
const COBALT_HUE = 2;

type Spot = readonly [number, number];

/** The scene in its own units: the cell's box, the two shelves' inner edges, the wire's height. */
const SCENE = { width: 480, height: 290, top: 118, foot: 250, cobalt: 190, graphite: 290, wire: 40 };
const GAPS = 4;
const GAP = (SCENE.foot - SCENE.top) / GAPS;
/** Every gap's places: ten in the cobalt oxide, six in the graphite, counted from the middle outwards. */
const COBALT_PLACES = 10;
const GRAPHITE_PLACES = 6;
/** The ions that go across: half of the cobalt oxide's forty places, as in the model. */
const MOVERS = 20;
/** Places empty from the start: the cobalt oxide is 95 % taken in an empty cell. */
const FREE = 2;
/** How many ions are on their way at once. */
const ON_THE_WAY = 3;

const gapY = (gap: number) => SCENE.top + (gap + 0.5) * GAP;
const cobaltSpot = (i: number): Spot => [SCENE.cobalt - 10 - 16 * Math.floor(i / GAPS), gapY(i % GAPS)];
const graphiteSpot = (i: number): Spot => [
  SCENE.graphite + 14 + 26 * (GRAPHITE_PLACES - 1 - Math.floor(i / GAPS)),
  gapY(i % GAPS),
];
/** The ions that stay: the cobalt oxide's other places. */
const STAYING = Array.from({ length: GAPS * COBALT_PLACES - FREE - MOVERS }, (_, i) => cobaltSpot(FREE + MOVERS + i));

/** The point a share `part` along a way of straight pieces. */
function along(way: readonly Spot[], part: number): Spot {
  const lengths = way.slice(1).map(([x, y], i) => Math.hypot(x - way[i][0], y - way[i][1]));
  let left = part * lengths.reduce((sum, l) => sum + l, 0);
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i]) {
      const f = lengths[i] === 0 ? 0 : left / lengths[i];
      return [way[i][0] + f * (way[i + 1][0] - way[i][0]), way[i][1] + f * (way[i + 1][1] - way[i][1])];
    }
    left -= lengths[i];
  }
  return way[way.length - 1];
}

/** An ion's way: out of its gap, through the electrolyte, into the graphite's. */
function ionWay(i: number): readonly Spot[] {
  const [from, to] = [cobaltSpot(FREE + i), graphiteSpot(i)];
  return [from, [SCENE.cobalt, from[1]], [SCENE.graphite, to[1]], to];
}

const WIRE: readonly Spot[] = [
  [110, 108],
  [110, SCENE.wire],
  [370, SCENE.wire],
  [370, 108],
];

/** How far each ion, and its electron, has come at `level`: naught at home, one across. */
const progress = (level: number) =>
  Array.from({ length: MOVERS }, (_, i) =>
    Math.min(1, Math.max(0, (level * (MOVERS + ON_THE_WAY - 1) - i) / ON_THE_WAY)),
  );

/** A charged dot, its sign in it. */
function Charge({ at: [x, y], hue, plus }: { at: Spot; hue: number; plus: boolean }) {
  const colour = useChartHue();
  return (
    <g>
      <circle cx={x} cy={y} r={5.5} fill={colour(hue)} />
      <path
        d={`M${x - 3},${y}H${x + 3}${plus ? `M${x},${y - 3}V${y + 3}` : ""}`}
        stroke="var(--bg-surface)"
        strokeWidth={1.4}
      />
    </g>
  );
}

/** The cell without its ions: both stacks of sheets, the electrolyte, the wire. */
function Shelves() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sheets = Array.from({ length: GAPS + 1 }, (_, i) => SCENE.top + i * GAP);
  const names = [
    { key: "cobalt", x: 110 },
    { key: "electrolyte", x: 240 },
    { key: "graphite", x: 370 },
  ];
  return (
    <g>
      <rect x={18} y={108} width={444} height={152} rx={10} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect
        x={SCENE.cobalt}
        y={109}
        width={SCENE.graphite - SCENE.cobalt}
        height={150}
        fill={hue(ELECTRON_HUE)}
        fillOpacity={0.12}
      />
      <line x1={240} x2={240} y1={112} y2={256} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 5" />
      {sheets.map((y) => (
        <g key={y} strokeWidth={4} strokeLinecap="round">
          <line x1={28} x2={SCENE.cobalt - 2} y1={y} y2={y} stroke={hue(COBALT_HUE)} />
          <line x1={SCENE.graphite + 2} x2={452} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.65} />
        </g>
      ))}
      <polyline points={WIRE.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={92} y={100} fontSize={18} textAnchor="middle" className="fill-current">
        +
      </text>
      <text x={388} y={100} fontSize={18} textAnchor="middle" className="fill-current">
        −
      </text>
      {names.map(({ key, x }) => (
        <text key={key} x={x} y={279} fontSize={13} textAnchor="middle" className="fill-current">
          {t(`experiments.lithium.scene.${key}`)}
        </text>
      ))}
    </g>
  );
}

/**
 * The cell cut open: sheets of cobalt oxide on the left, of graphite on the
 * right, the lithium ions between them, twenty of which go across on charging
 * and come back in use, and for each an electron on the wire above; in the
 * middle of the wire the charger or the phone with the current, under it the
 * level and the voltage.
 */
export function SceneView({ mode, now }: { mode: Mode; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const parts = progress(now.level);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lithium.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Shelves />
      {STAYING.map((at) => (
        <Charge key={at.join()} at={at} hue={ION_HUE} plus />
      ))}
      {parts.map((part, i) => (
        <Charge key={i} at={along(ionWay(i), part)} hue={ION_HUE} plus />
      ))}
      {parts.map(
        (part, i) => part > 0 && part < 1 && <Charge key={i} at={along(WIRE, part)} hue={ELECTRON_HUE} plus={false} />,
      )}
      <rect
        x={178}
        y={14}
        width={124}
        height={50}
        rx={8}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <text x={240} y={35} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.lithium.scene.${mode}`)}
      </text>
      <text x={240} y={54} fontSize={14} textAnchor="middle" className="fill-current">
        {`${n(now.current_a, 2)} A`}
      </text>
      <text x={240} y={92} fontSize={16} textAnchor="middle" className="fill-current">
        {`${n(100 * now.level, 0)} % · ${n(now.volts, 2)} V`}
      </text>
    </svg>
  );
}

/** The chart in its own units: the voltage's panel over the current's. */
const CHART = { width: 480, height: 270, left: 44, right: 462, vTop: 30, vFoot: 132, aTop: 166, aFoot: 232 };
const V_TOP = 4.2;
const SAMPLES = 160;

/** Round ticks up to a course's end, in minutes, or hours where it is long. */
function timeAxis(endS: number) {
  const [unit, per] = endS > 4 * 3600 ? (["h", 3600] as const) : (["min", 60] as const);
  const span = Math.max(endS / per, 1);
  const power = 10 ** Math.floor(Math.log10(span / 5));
  const step = ([1, 2, 5, 10].find((m) => m * power >= span / 5) ?? 10) * power;
  const ticks = Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, i) => i * step);
  return { end: span * per, ticks, unit, per, digits: step < 1 ? 1 : 0 };
}

/** The voltage at the terminals and the current over the whole charge or use, with
 *  the voltage's limit, the moment 80 per cent is reached, and now. */
export function CourseChart({ phone, way, clock }: { phone: Phone; way: Course; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const axis = timeAxis(way.end_s);
  const { left, right, vTop, vFoot, aTop, aFoot } = CHART;
  const xOf = (s: number) => left + (s / axis.end) * (right - left);
  const vOf = (v: number) => vFoot - ((v - LOW_V) / (V_TOP - LOW_V)) * (vFoot - vTop);
  const most = Math.max(phone.current_a, 0.5);
  const aOf = (a: number) => aFoot - (a / most) * (aFoot - aTop);
  // The last sample a hair before the end, where the current is not yet switched off.
  const seen = useMemo(
    () =>
      way.end_s === 0
        ? []
        : Array.from({ length: SAMPLES + 1 }, (_, i) => {
            const s = Math.min(way.end_s * (1 - 1e-9), (way.end_s * i) / SAMPLES);
            return { s, now: moment(phone, way, s) };
          }),
    [phone, way],
  );
  const line = (y: (m: Moment) => number) =>
    seen.map(({ s, now }) => `${xOf(s).toFixed(1)},${y(now).toFixed(1)}`).join(" ");
  const eighty = useMemo(() => figures(phone, way).eighty_s, [phone, way]);
  const here = xOf(Math.min(clock, way.end_s));
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const label = { fontSize: 13, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lithium.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[
        [vTop, vFoot],
        [aTop, aFoot],
      ].map(([top, foot]) => (
        <polyline
          key={top}
          points={`${left},${top} ${left},${foot} ${right},${foot}`}
          fill="none"
          stroke="currentColor"
        />
      ))}
      <text x={4} y={16} {...label}>
        {t("experiments.lithium.chart.volts")}
      </text>
      <text x={4} y={156} {...label}>
        {t("experiments.lithium.chart.amps")}
      </text>
      {[3, 3.5, 4].map((v) => (
        <text key={v} x={left - 5} y={vOf(v) + 4} textAnchor="end" {...label}>
          {n(v, 1)}
        </text>
      ))}
      {[0, phone.current_a].map((a) => (
        <text key={a} x={left - 5} y={aOf(a) + 4} textAnchor="end" {...label}>
          {n(a, 1)}
        </text>
      ))}
      <line
        x1={left}
        x2={right}
        y1={vOf(LIMIT_V)}
        y2={vOf(LIMIT_V)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <text x={right} y={vOf(LIMIT_V) - 5} textAnchor="end" {...label}>
        {t("experiments.lithium.chart.limit", { v: n(LIMIT_V, 1) })}
      </text>
      {eighty !== null && eighty > 0 && (
        <g>
          <line
            x1={xOf(eighty)}
            x2={xOf(eighty)}
            y1={vOf(LIMIT_V)}
            y2={aFoot}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <text x={xOf(eighty) + 5} y={vFoot - 6} {...label}>
            {`${n(80, 0)} %`}
          </text>
        </g>
      )}
      <polyline points={line((m) => vOf(m.volts))} fill="none" stroke={hue(ION_HUE)} strokeWidth={2.4} />
      <polyline points={line((m) => aOf(m.current_a))} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={2.4} />
      <line x1={here} x2={here} y1={vTop} y2={aFoot} stroke="currentColor" strokeWidth={1.6} />
      {axis.ticks.map((tick) => (
        <text key={tick} x={xOf(tick * axis.per)} y={aFoot + 15} textAnchor="middle" {...label}>
          {n(tick, axis.digits)}
        </text>
      ))}
      <text x={right} y={CHART.height - 6} textAnchor="end" {...label}>
        {t("experiments.lithium.chart.time", { unit: axis.unit })}
      </text>
    </svg>
  );
}

/** The trick's chart: a thousand rounds, and three shares left out each round, with their label's place. */
const TRICK = { width: 480, height: 250, left: 44, right: 430, top: 24, foot: 206 };
const ROUNDS = 1000;
const SHARES = [
  { share: 0.0002, x: 250, y: 24 },
  { share: 0.001, x: 246, y: 86 },
  { share: 0.01, x: 114, y: 168 },
] as const;

/** What is left of the lithium that goes to and fro, over a thousand rounds. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = TRICK;
  const xOf = (rounds: number) => left + (rounds / ROUNDS) * (right - left);
  const yOf = (part: number) => foot - part * (foot - top);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.lithium.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={`${left},${top} ${left},${foot} ${right},${foot}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((part) => (
        <text key={part} x={left - 5} y={yOf(part) + 4} fontSize={13} textAnchor="end" className="fill-current">
          {`${n(100 * part)} %`}
        </text>
      ))}
      {[0, 250, 500, 750, 1000].map((rounds) => (
        <text key={rounds} x={xOf(rounds)} y={foot + 16} fontSize={13} textAnchor="middle" className="fill-current">
          {n(rounds)}
        </text>
      ))}
      <text x={right} y={TRICK.height - 8} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.lithium.trick.rounds")}
      </text>
      {SHARES.map(({ share, x, y }, i) => (
        <g key={share}>
          <polyline
            points={Array.from({ length: 201 }, (_, k) => {
              const rounds = (ROUNDS * k) / 200;
              return `${xOf(rounds).toFixed(1)},${yOf(leftAfter(share, rounds)).toFixed(1)}`;
            }).join(" ")}
            fill="none"
            stroke={hue(i)}
            strokeWidth={2.4}
          />
          <text x={x} y={y} fontSize={13} className="fill-current">
            {t("experiments.lithium.trick.lost", { n: n(10_000 * share), all: n(10_000) })}
          </text>
          <text x={right + 5} y={yOf(leftAfter(share, ROUNDS)) + 4} fontSize={13} className="fill-current">
            {`${n(100 * leftAfter(share, ROUNDS))} %`}
          </text>
        </g>
      ))}
    </svg>
  );
}
