/**
 * The drawings of how blood loads and unloads oxygen: `BloodView` (haemoglobin
 * on its way round between the lung and the tissue), `CurveView` (the taken
 * seats over the oxygen pressure, with what is handed over between the two),
 * `ClimbView` (pressure and load over the height) and `TrickView` (what is handed
 * over, against the tissue's pressure, by three carriers).
 *
 * Apart from `oxygen-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `oxygen-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/oxygen.ts`); which seat empties first is the drawing's own.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MYOGLOBIN } from "./oxygen-carriers";
import {
  FULL_ML,
  givenMl,
  lone,
  lungMmhg,
  saturation,
  severinghaus,
  shiftedP50,
  type Blood,
  type OxygenFigures,
} from "./simulate/oxygen";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the blood's curve, seats on their own, the oxygen, myoglobin. */
const BLOOD_HUE = 4;
const LONE_HUE = 2;
const AIR_HUE = 0;
const MUSCLE_HUE = 3;

/** The loop the blood runs, in the drawing's units: two straights and two half
 *  circles, the left one in the lung, the right one in the tissue. */
const LOOP = { left: 94, right: 246, cy: 120, r: 48, band: 27 };
const STRAIGHT = LOOP.right - LOOP.left;
const ARC = Math.PI * LOOP.r;
const ROUND = 2 * (STRAIGHT + ARC);
const MOLECULES = 20;
/** One dot in the lung and the tissue for so many mmHg of oxygen. */
const MMHG_A_DOT = 2;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** Where a molecule is after `u` of a round from the lung's end on, and how much
 *  of what it hands over it has handed over there: evenly along the tissue, and
 *  loaded again evenly along the lung. */
function onLoop(u: number): { x: number; y: number; unloaded: number } {
  const { left, right, cy, r } = LOOP;
  let s = u * ROUND;
  if (s < STRAIGHT) return { x: left + s, y: cy - r, unloaded: 0 };
  s -= STRAIGHT;
  if (s < ARC) return { x: right + r * Math.sin(s / r), y: cy - r * Math.cos(s / r), unloaded: s / ARC };
  s -= ARC;
  if (s < STRAIGHT) return { x: right - s, y: cy + r, unloaded: 1 };
  s -= STRAIGHT;
  return { x: left - r * Math.sin(s / r), y: cy + r * Math.cos(s / r), unloaded: 1 - s / ARC };
}

/** Blood's red: bright with every seat taken, dark with none. */
function red(taken: number): string {
  const mix = (dark: number, bright: number) => Math.round(dark + (bright - dark) * taken);
  return `rgb(${mix(84, 214)}, ${mix(14, 40)}, ${mix(34, 44)})`;
}

/** Places for the oxygen's dots around the half circle at `cx`, outside the blood's
 *  band, in the shape `inside` tells: a spiral of seeds, so that any number of
 *  them is spread evenly. */
function places(cx: number, side: -1 | 1, inside: (x: number, y: number) => boolean): [number, number][] {
  const found: [number, number][] = [];
  for (let i = 0; i < 4000 && found.length < 80; i++) {
    const x = cx + 100 * (((i * GOLDEN) % 1) - 0.5) * 2;
    const y = LOOP.cy + 100 * (((i * GOLDEN * GOLDEN * 1.3247) % 1) - 0.5) * 2;
    const toLoop =
      (x - cx) * side > 0
        ? Math.abs(Math.hypot(x - cx, y - LOOP.cy) - LOOP.r)
        : Math.abs(Math.abs(y - LOOP.cy) - LOOP.r);
    const free = found.every(([a, b]) => Math.hypot(a - x, b - y) > 8);
    if (inside(x, y) && toLoop > LOOP.band / 2 + 3 && free) found.push([x, y]);
  }
  return found;
}
// Its right edge ends before the words in the middle of the loop.
const LUNG = { cx: 61, cy: 120, rx: 56, ry: 94 };
const TISSUE = { x: 236, y: 26, width: 96, height: 188 };
const LUNG_PLACES = places(LOOP.left, -1, (x, y) => ((x - LUNG.cx) / 51) ** 2 + ((y - LUNG.cy) / 89) ** 2 < 1);
const TISSUE_PLACES = places(
  LOOP.right,
  1,
  (x, y) => x > TISSUE.x + 6 && x < TISSUE.x + TISSUE.width - 6 && y > TISSUE.y + 6 && y < TISSUE.y + TISSUE.height - 6,
);

/** One molecule: four seats, white with oxygen, hollow without; joined where they
 *  help one another, apart where each is on its own. */
function Molecule({ x, y, joined, taken }: { x: number; y: number; joined: boolean; taken: boolean[] }) {
  const d = joined ? 4.4 : 5.8;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {joined && <rect x={-9.4} y={-9.4} width={18.8} height={18.8} rx={7} fill="#000" fillOpacity={0.28} />}
      {taken.map((full, k) => (
        <circle
          key={k}
          cx={k % 2 ? d : -d}
          cy={k < 2 ? -d : d}
          r={3.3}
          fill={full ? "#fff" : "none"}
          stroke="#fff"
          strokeWidth={1.1}
        />
      ))}
    </g>
  );
}

/**
 * Twenty molecules on their way round, `turned` of a round on: through the lung
 * at the left, where seats fill, along the top to the tissue at the right, where
 * they empty, and back. The dots around them are the oxygen's pressure.
 */
export function BloodView({ b, shown, turned }: { b: Blood; shown: OxygenFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The overview may show the drawing twice: each its own gradient.
  const gradient = useId();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.oxygen.blood.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { left, right, cy, r, band } = LOOP;
  const middle = (left + right) / 2;
  const dots = (list: [number, number][], mmhg: number) =>
    list
      .slice(0, Math.round(mmhg / MMHG_A_DOT))
      .map(([x, y], k) => <circle key={k} cx={x} cy={y} r={2.1} fill={hue(AIR_HUE)} />);
  return (
    <svg
      viewBox="0 0 340 236"
      role="img"
      aria-label={t("experiments.oxygen.view_blood")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={0} y1={cy - r} x2={0} y2={cy + r}>
          <stop offset="0" stopColor={red(shown.loaded)} />
          <stop offset="1" stopColor={red(shown.left)} />
        </linearGradient>
      </defs>
      <ellipse {...LUNG} fill={hue(AIR_HUE)} fillOpacity={0.12} stroke={hue(AIR_HUE)} strokeWidth={1.5} />
      <rect {...TISSUE} rx={22} fill={hue(MUSCLE_HUE)} fillOpacity={0.12} stroke={hue(MUSCLE_HUE)} strokeWidth={1.5} />
      {dots(LUNG_PLACES, shown.lung_mmhg)}
      {dots(TISSUE_PLACES, shown.tissue_mmhg)}
      <path
        d={`M${left},${cy - r} H${right} A${r},${r} 0 0 1 ${right},${cy + r} H${left} A${r},${r} 0 0 1 ${left},${cy - r} Z`}
        fill="none"
        stroke={`url(#${gradient})`}
        strokeWidth={band}
      />
      {Array.from({ length: MOLECULES }, (_, k) => {
        const at = onLoop((k / MOLECULES + turned) % 1);
        const share = shown.loaded + (shown.left - shown.loaded) * at.unloaded;
        const taken = [0, 1, 2, 3].map((j) => (0.5 + (4 * k + j) * GOLDEN) % 1 < share);
        return <Molecule key={k} x={at.x} y={at.y} joined={b.hill > 1} taken={taken} />;
      })}
      <g className="fill-current" fontSize={11}>
        <text x={8} y={15}>
          {v("lung", { p: n(shown.lung_mmhg, 0) })}
        </text>
        <text x={332} y={15} textAnchor="end">
          {v("tissue", { p: n(shown.tissue_mmhg, 0) })}
        </text>
        <text x={middle} y={cy - 18} textAnchor="middle">
          {v("loaded", { share: n(100 * shown.loaded, 0) })}
        </text>
        <text x={middle} y={cy + 26} textAnchor="middle">
          {v("left", { share: n(100 * shown.left, 0) })}
        </text>
      </g>
      <text x={middle} y={cy + 4} fontSize={13} fontWeight={600} textAnchor="middle" fill={hue(AIR_HUE)}>
        {v("given", { ml: n(shown.given_ml, 0) })}
      </text>
    </svg>
  );
}

/** The charts' frames in their own units. */
interface Box {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  foot: number;
}
const WIDE: Box = { width: 400, height: 240, left: 36, right: 388, top: 20, foot: 206 };
const SMALL: Box = { width: 340, height: 206, left: 34, right: 328, top: 20, foot: 174 };

const scale = (box: Box, wide: number, high: number) => ({
  xOf: (x: number) => box.left + (x / wide) * (box.right - box.left),
  yOf: (y: number) => box.foot - (y / high) * (box.foot - box.top),
});

/** The points of a curve over `from` to `to`, for a polyline. */
function traced(s: ReturnType<typeof scale>, from: number, to: number, of: (x: number) => number): string {
  return Array.from({ length: 121 }, (_, i) => from + ((to - from) * i) / 120)
    .map((x) => `${s.xOf(x).toFixed(1)},${s.yOf(of(x)).toFixed(1)}`)
    .join(" ");
}

/** The frame of a chart: its two axes, their ticks and words. */
function Axes({
  box,
  s,
  xs,
  ys,
  xWord,
  yWord,
}: {
  box: Box;
  s: ReturnType<typeof scale>;
  xs: number[];
  ys: number[];
  xWord: string;
  yWord: string;
}) {
  const locale = useLocale();
  return (
    <g className="fill-current" fontSize={9}>
      <line x1={box.left} y1={box.foot} x2={box.right} y2={box.foot} stroke="currentColor" />
      <line x1={box.left} y1={box.top} x2={box.left} y2={box.foot} stroke="currentColor" />
      {ys.map((y) => (
        <text key={y} x={box.left - 4} y={s.yOf(y) + 3} textAnchor="end">
          {formatNumber(y, 0, locale)}
        </text>
      ))}
      {xs.map((x) => (
        <text key={x} x={s.xOf(x)} y={box.foot + 12} textAnchor="middle">
          {formatNumber(x, 0, locale)}
        </text>
      ))}
      <text x={box.right} y={box.height - 4} textAnchor="end">
        {xWord}
      </text>
      <text x={4} y={11}>
        {yWord}
      </text>
    </g>
  );
}

/**
 * The share of the seats taken over the oxygen pressure: the carrier in the
 * lung, dashed in more acid tissue, and with each seat on its own; the standard
 * curve of human blood as dots. The band is what is handed over between the
 * lung's point and the tissue's.
 */
export function CurveView({ b, shown }: { b: Blood; shown: OxygenFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.oxygen.curve.${key}`);
  const box = WIDE;
  const s = scale(box, 150, 100);
  const inTissue = shiftedP50(b);
  const high = s.yOf(100 * shown.loaded);
  const low = s.yOf(100 * shown.left);
  // Beside the lung's line there is room for the tissue's word only so far apart.
  const gap = s.xOf(shown.lung_mmhg) - s.xOf(shown.tissue_mmhg);
  const apart = gap > 33;
  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t("experiments.oxygen.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={box.left}
        y={high}
        width={box.right - box.left}
        height={Math.max(0, low - high)}
        fill={hue(AIR_HUE)}
        fillOpacity={0.18}
      />
      <Axes
        box={box}
        s={s}
        xs={[0, 25, 50, 75, 100, 125, 150]}
        ys={[0, 25, 50, 75, 100]}
        xWord={w("axis_p")}
        yWord={w("axis_s")}
      />
      {b.hill > 1 && (
        <polyline
          points={traced(s, 0, 150, (p) => 100 * saturation(p, b.p50_mmhg, 1))}
          fill="none"
          stroke={hue(LONE_HUE)}
          strokeWidth={1.6}
        />
      )}
      {inTissue > b.p50_mmhg && (
        <polyline
          points={traced(s, 0, 150, (p) => 100 * saturation(p, inTissue, b.hill))}
          fill="none"
          stroke={hue(BLOOD_HUE)}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      )}
      <polyline
        points={traced(s, 0, 150, (p) => 100 * saturation(p, b.p50_mmhg, b.hill))}
        fill="none"
        stroke={hue(BLOOD_HUE)}
        strokeWidth={2.4}
      />
      {Array.from({ length: 15 }, (_, i) => 10 * (i + 1)).map((p) => (
        <circle
          key={p}
          cx={s.xOf(p)}
          cy={s.yOf(100 * severinghaus(p))}
          r={1.9}
          className="fill-current"
          stroke="none"
        />
      ))}
      {[
        ["lung", shown.lung_mmhg, high],
        ["tissue", shown.tissue_mmhg, low],
      ].map(([key, p, y]) => (
        <g key={key}>
          <line
            x1={s.xOf(Number(p))}
            y1={Number(y)}
            x2={s.xOf(Number(p))}
            y2={box.foot}
            stroke="currentColor"
            strokeOpacity={0.6}
          />
          <circle cx={s.xOf(Number(p))} cy={Number(y)} r={5} fill={hue(BLOOD_HUE)} stroke="currentColor" />
          <text
            x={s.xOf(Number(p)) + (key === "tissue" && !apart ? -2 : 2)}
            y={box.foot - 5}
            fontSize={gap > 40 ? 9 : 7.6}
            textAnchor={key === "tissue" && !apart ? "end" : "start"}
            className="fill-current"
          >
            {w(String(key))}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * The height's price: the oxygen pressure in the lung over the height, as a
 * share of sea level's at rest, and the share of the seats still taken there;
 * at the reader's breath and with the reader's carrier.
 */
export function ClimbView({ b, shown }: { b: Blood; shown: OxygenFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const box = SMALL;
  const sea = lungMmhg(0, 1);
  const pressure = (km: number) => (100 * lungMmhg(1000 * km, b.breathing)) / sea;
  const load = (km: number) => 100 * saturation(lungMmhg(1000 * km, b.breathing), b.p50_mmhg, b.hill);
  const s = scale(box, 9, 1.04 * Math.max(100, pressure(0)));
  const x = s.xOf(b.height_m / 1000);
  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t("experiments.oxygen.view_climb")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={box}
        s={s}
        xs={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]}
        ys={[0, 25, 50, 75, 100]}
        xWord={t("experiments.oxygen.climb.axis_km")}
        yWord={t("experiments.oxygen.climb.axis_share")}
      />
      <polyline
        points={traced(s, 0, 9, pressure)}
        fill="none"
        stroke={hue(AIR_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline points={traced(s, 0, 9, load)} fill="none" stroke={hue(BLOOD_HUE)} strokeWidth={2.4} />
      <line x1={x} y1={box.top} x2={x} y2={box.foot} stroke="currentColor" strokeOpacity={0.4} />
      <circle cx={x} cy={s.yOf((100 * shown.lung_mmhg) / sea)} r={4} fill={hue(AIR_HUE)} />
      <circle cx={x} cy={s.yOf(100 * shown.loaded)} r={5} fill={hue(BLOOD_HUE)} />
    </svg>
  );
}

/**
 * The trick: what a litre hands over against the tissue's pressure, by the
 * reader's carrier, by the same with each seat on its own, and by muscle's
 * myoglobin, all loaded in the reader's lung.
 */
export function TrickView({ b }: { b: Blood }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.oxygen.trick.${key}`);
  const box = SMALL;
  const s = scale(box, 100, FULL_ML);
  const lung = lungMmhg(b.height_m, b.breathing);
  const to = Math.min(100, lung);
  const line = (carrier: Blood) => traced(s, 0, to, (p) => givenMl(carrier, lung, p));
  const word = (key: string, y: number, color: string) => (
    <text x={box.right} y={y} fontSize={9} textAnchor="end" fill={color}>
      {w(key)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t("experiments.oxygen.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={box}
        s={s}
        xs={[0, 20, 40, 60, 80, 100]}
        ys={[0, 50, 100, 150, 200]}
        xWord={w("axis_p")}
        yWord={w("axis_ml")}
      />
      <polyline points={line({ ...b, ...MYOGLOBIN })} fill="none" stroke={hue(MUSCLE_HUE)} strokeWidth={1.8} />
      <polyline points={line(lone(b))} fill="none" stroke={hue(LONE_HUE)} strokeWidth={1.8} />
      <polyline points={line(b)} fill="none" stroke={hue(BLOOD_HUE)} strokeWidth={2.4} />
      {word("blood", box.top + 10, hue(BLOOD_HUE))}
      {word("lone", box.top + 23, hue(LONE_HUE))}
      {word("myoglobin", box.top + 36, hue(MUSCLE_HUE))}
      <circle
        cx={s.xOf(Math.min(b.tissue_mmhg, to))}
        cy={s.yOf(givenMl(b, lung, Math.min(b.tissue_mmhg, lung)))}
        r={5}
        fill={hue(BLOOD_HUE)}
      />
    </svg>
  );
}
