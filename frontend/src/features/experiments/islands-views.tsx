/**
 * The drawings of the island and its kinds: `MapView` (the mainland with its hundred kinds, the island as far off
 * and as large as the sliders say, and who lives there), `CurvesView` (how many arrive and vanish a year with so
 * many there, and the crossing), `TimeView` (the number year by year beside the mean of many islands) and
 * `TrickView` (the plants of thirty Galápagos islands over their area, both by tens).
 *
 * Apart from `islands-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `islands-sections.tsx` the text below it. Every number drawn is the port's (`simulate/islands.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FARTHEST_KM,
  GALAPAGOS,
  LARGEST_KM2,
  POOL,
  SMALLEST_KM2,
  figures,
  fit,
  type Island,
  type Run,
} from "./simulate/islands";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the arrivals and the kinds there, and the losses. */
const ARRIVE_HUE = 2;
const VANISH_HUE = 4;
/** So many hues tell the kinds apart. */
const KIND_HUES = 6;

const last = <T,>(values: readonly T[]) => values[values.length - 1];

/** The map: the coast's x, the nearest and farthest an island's shores may lie, its middle's height. */
const MAP = { width: 400, height: 230, coast: 66, near: 90, right: 395, middle: 118 };
/** The smallest and the largest island's half width; they grow with the area's logarithm. */
const HALF = { small: 22, large: 85, flat: 0.85 };
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** A kind's own place on an island of half width 1: spread evenly, neighbours by number far apart. */
function placeOf(kind: number): [number, number] {
  const order = (kind * 37) % POOL;
  const out = 0.92 * Math.sqrt((order + 0.5) / POOL);
  return [out * Math.cos(order * GOLDEN), out * Math.sin(order * GOLDEN)];
}

/** The mainland at the left, every kind of the hundred a dot. */
function Mainland() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { coast } = MAP;
  return (
    <g>
      <path
        d={`M0,40 H${coast - 8} q12,24 4,48 q-10,26 2,50 q10,22 0,40 q-4,16 4,30 H0 Z`}
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {Array.from({ length: POOL }, (_, kind) => (
        <circle
          key={kind}
          cx={8 + (kind % 5) * 11}
          cy={48 + Math.floor(kind / 5) * 8}
          r={2.6}
          fill={hue(kind % KIND_HUES)}
        />
      ))}
      <text x={5} y={224} fontSize={10} className="fill-current">
        {t("experiments.islands.map.mainland")}
      </text>
    </g>
  );
}

/** The kinds on the island: a dot each in its own place, a ring round the newcomers, a cross where one vanished. */
function Kinds({ run, x, half }: { run: Run; x: number; half: number }) {
  const hue = useChartHue();
  const r = half / 14;
  const at = (kind: number) => {
    const [dx, dy] = placeOf(kind);
    return { cx: x + dx * half, cy: MAP.middle + dy * half * HALF.flat };
  };
  return (
    <g>
      {run.living.map((kind) => (
        <circle key={kind} {...at(kind)} r={r} fill={hue(kind % KIND_HUES)} />
      ))}
      {run.arrived.map((kind) => (
        <circle key={kind} {...at(kind)} r={r + 1.8} fill="none" stroke="currentColor" />
      ))}
      {run.vanished.map((kind) => {
        const { cx, cy } = at(kind);
        return (
          <path
            key={kind}
            d={`M${cx - r},${cy - r} l${2 * r},${2 * r} m0,${-2 * r} l${-2 * r},${2 * r}`}
            stroke="currentColor"
            strokeWidth={1.2}
          />
        );
      })}
    </g>
  );
}

/** The sea with the island in it: how far off, how large, and who lives there this year. */
export function MapView({ island, run }: { island: Island; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  const w = (key: string, o: Record<string, string>) => t(`experiments.islands.map.${key}`, o);
  const size = Math.log(island.area_km2 / SMALLEST_KM2) / Math.log(LARGEST_KM2 / SMALLEST_KM2);
  const half = HALF.small + size * (HALF.large - HALF.small);
  const shore = MAP.near + (island.distance_km / FARTHEST_KM) * (MAP.right - MAP.near - 2 * half);
  const x = shore + half;
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.islands.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={16} fontSize={13} fontWeight={600} className="fill-current">
        {w("year", { y: n(run.counts.length - 1) })}
      </text>
      <text x={MAP.width - 6} y={16} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {w("kinds", { n: n(last(run.counts)) })}
      </text>
      <text x={6} y={32} fontSize={10} className="fill-current">
        {w("arrived", { n: n(run.arrived.length) })}
      </text>
      <text x={MAP.width - 6} y={32} fontSize={10} textAnchor="end" className="fill-current">
        {w("vanished", { n: n(run.vanished.length) })}
      </text>
      <Mainland />
      <ellipse
        cx={x}
        cy={MAP.middle}
        rx={half}
        ry={half * HALF.flat}
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <Kinds run={run} x={x} half={half} />
      <path d={`M${MAP.coast + 3},208 H${shore} m0,-4 v8 M${MAP.coast + 3},204 v8`} stroke="currentColor" />
      <text x={(MAP.coast + 3 + shore) / 2} y={224} fontSize={10} textAnchor="middle" className="fill-current">
        {n(island.distance_km)} km
      </text>
    </svg>
  );
}

interface Box {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  foot: number;
}

/** A chart's axes with the given steps and words. */
function Axes({
  box,
  xs,
  ys,
  xWord,
  yWord,
}: {
  box: Box;
  xs: readonly { at: number; word: string }[];
  ys: readonly { at: number; word: string }[];
  xWord: string;
  yWord: string;
}) {
  return (
    <g>
      <path d={`M${box.left},${box.top} V${box.foot} H${box.right}`} fill="none" stroke="currentColor" />
      {ys.map(({ at, word }) => (
        <text key={word} x={box.left - 4} y={at + 3} fontSize={9} textAnchor="end" className="fill-current">
          {word}
        </text>
      ))}
      {xs.map(({ at, word }) => (
        <text key={word} x={at} y={box.foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {word}
        </text>
      ))}
      <text x={box.right} y={box.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {xWord}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {yWord}
      </text>
    </g>
  );
}

const CURVES: Box = { width: 400, height: 224, left: 44, right: 386, top: 36, foot: 180 };

/** The next round number over `v`, for an axis that ends there. */
function roundUp(v: number): number {
  const ten = 10 ** Math.floor(Math.log10(v));
  return ten * ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].find((step) => step * ten >= v) ?? 10);
}

/** The two straight lines over the number of kinds, their crossing, and where the island stands now. */
export function CurvesView({ island, now }: { island: Island; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.islands.curves.${key}`, o);
  const { arrive, vanish, balance, turnover } = figures(island);
  // Both lines meet below the lower of their two ends, so the axis reaches a little over that one.
  const top = roundUp(1.3 * POOL * Math.min(arrive, vanish));
  const xOf = (kinds: number) => CURVES.left + (kinds / POOL) * (CURVES.right - CURVES.left);
  const yOf = (rate: number) => CURVES.foot - (rate / top) * (CURVES.foot - CURVES.top);
  const digits = Math.max(0, 2 - Math.floor(Math.log10(top)));
  const line = (from: number, to: number, rate: (kinds: number) => number) => ({
    x1: xOf(from),
    y1: yOf(rate(from)),
    x2: xOf(to),
    y2: yOf(rate(to)),
    strokeWidth: 2.2,
  });
  const x = xOf(balance);
  return (
    <svg
      viewBox={`0 0 ${CURVES.width} ${CURVES.height}`}
      role="img"
      aria-label={t("experiments.islands.view_curves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={CURVES}
        xs={[0, 20, 40, 60, 80, 100].map((k) => ({ at: xOf(k), word: formatNumber(k, 0, locale) }))}
        ys={[0, 0.5, 1].map((k) => ({ at: yOf(k * top), word: formatNumber(k * top, k === 0 ? 0 : digits, locale) }))}
        xWord={w("axis_kinds")}
        yWord={w("axis_rate")}
      />
      <text x={CURVES.left + 4} y={26} fontSize={10} fill={hue(ARRIVE_HUE)}>
        {w("arrive")}
      </text>
      <text x={CURVES.right} y={26} fontSize={10} textAnchor="end" fill={hue(VANISH_HUE)}>
        {w("vanish")}
      </text>
      <line {...line(Math.max(0, POOL - top / arrive), POOL, (s) => arrive * (POOL - s))} stroke={hue(ARRIVE_HUE)} />
      <line {...line(0, Math.min(POOL, top / vanish), (s) => vanish * s)} stroke={hue(VANISH_HUE)} />
      <line x1={x} y1={yOf(turnover)} x2={x} y2={CURVES.foot} stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={x} cy={yOf(turnover)} r={4} className="fill-current" />
      <text
        x={Math.min(CURVES.right - 60, Math.max(CURVES.left + 40, x))}
        y={CURVES.foot + 26}
        fontSize={10}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {w("balance", { b: formatNumber(balance, 1, locale) })}
      </text>
      <path d={`M${xOf(now)},${CURVES.foot} l-5,-9 h10 Z`} fill={hue(ARRIVE_HUE)} stroke="currentColor" />
    </svg>
  );
}

const TIME: Box = { width: 400, height: 200, left: 36, right: 386, top: 24, foot: 160 };

/** The number of kinds year by year, and dashed the mean of many such islands. */
export function TimeView({ run, span }: { run: Run; span: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(...run.counts, ...run.means);
  const top = [10, 20, 50].find((v) => v >= most) ?? POOL;
  const xOf = (year: number) => TIME.left + (year / span) * (TIME.right - TIME.left);
  const yOf = (kinds: number) => TIME.foot - (kinds / top) * (TIME.foot - TIME.top);
  const stride = Math.ceil(span / 400);
  const points = (values: readonly number[]) =>
    values
      .map((v, year) => [year, v])
      .filter(([year]) => year % stride === 0 || year === values.length - 1)
      .map(([year, v]) => `${xOf(year).toFixed(1)},${yOf(v).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.islands.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={TIME}
        xs={[0, 1, 2, 3, 4, 5].map((k) => ({ at: xOf((k * span) / 5), word: formatNumber((k * span) / 5, 0, locale) }))}
        ys={[0, 0.5, 1].map((k) => ({ at: yOf(k * top), word: formatNumber(k * top, 0, locale) }))}
        xWord={t("experiments.islands.time.axis_years")}
        yWord={t("experiments.islands.time.axis_kinds")}
      />
      <polyline points={points(run.counts)} fill="none" stroke={hue(ARRIVE_HUE)} strokeWidth={2} />
      <polyline points={points(run.means)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeDasharray="5 4" />
    </svg>
  );
}

const TRICK: Box = { width: 400, height: 246, left: 44, right: 386, top: 24, foot: 206 };
/** Two islands by name, and where their words stand beside their dots. */
const NAMED = [
  { at: 24, name: "Santa Cruz", dx: -7, dy: -4, textAnchor: "end" },
  { at: 15, name: "Isabela", dx: 0, dy: 15, textAnchor: "middle" },
] as const;

/** The plants of thirty Galápagos islands over their area, both by tens, with the line through them. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { c, z } = fit(GALAPAGOS);
  const xOf = (area: number) => TRICK.left + ((Math.log10(area) + 2) / 6) * (TRICK.right - TRICK.left);
  const yOf = (kinds: number) => TRICK.foot - (Math.log10(kinds) / 3) * (TRICK.foot - TRICK.top);
  const on = (area: number) => c * area ** z;
  const w = (key: string, o?: Record<string, string>) => t(`experiments.islands.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.islands.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={TRICK}
        xs={[0.01, 1, 100, 10_000].map((a) => ({ at: xOf(a), word: formatNumber(a, a < 1 ? 2 : 0, locale) }))}
        ys={[1, 10, 100, 1000].map((s) => ({ at: yOf(s), word: formatNumber(s, 0, locale) }))}
        xWord={w("axis_area")}
        yWord={w("axis_kinds")}
      />
      <line
        x1={xOf(0.01)}
        y1={yOf(on(0.01))}
        x2={xOf(1e4)}
        y2={yOf(on(1e4))}
        stroke={hue(ARRIVE_HUE)}
        strokeWidth={2}
      />
      <path
        d={`M${xOf(1)},${yOf(on(1))} H${xOf(10)} V${yOf(on(10))}`}
        fill="none"
        stroke={hue(VANISH_HUE)}
        strokeWidth={2}
      />
      {GALAPAGOS.map(([area, kinds], k) => (
        <circle key={k} cx={xOf(area)} cy={yOf(kinds)} r={2.8} className="fill-current" />
      ))}
      {NAMED.map(({ at, name, dx, dy, textAnchor }) => (
        <text
          key={name}
          x={xOf(GALAPAGOS[at][0]) + dx}
          y={yOf(GALAPAGOS[at][1]) + dy}
          fontSize={9}
          textAnchor={textAnchor}
          className="fill-current"
        >
          {name}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.foot - 10} fontSize={10} textAnchor="end" fill={hue(VANISH_HUE)}>
        {w("tenfold", { k: formatNumber(10 ** z, 1, locale) })}
      </text>
    </svg>
  );
}
