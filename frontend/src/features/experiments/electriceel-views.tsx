/**
 * The drawings of the page on the battery made of cells: `SceneView`, `StackChart`, `CellView`.
 *
 * Apart from `electriceel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `electriceel-sections.tsx` the text below it, and this file the drawings. Every volt, ampere and watt is
 * the port's (`simulate/electriceel.ts`). The fish is a sketch of ours, its lines of cells one for every 200, and the
 * current's ways are drawn by eye, not computed.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELL_V, MOST, restackedW, type Eel, type EelFigures } from "./simulate/electriceel";
import { STAGE, VIEW_FRAME } from "./stage";

const CURRENT_HUE = 2;
const WATER_HUE = 0;
const SEA_HUE = 4;

/** Sea water, µS/cm: the page's second water and the chart's second curve. */
export const SEA_US_CM = 50_000;

type Point = readonly [number, number];
type Bezier = readonly [Point, Point, Point, Point];

const points = (list: readonly Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const curve = ([a, b, c, d]: Bezier) => `M${a.join(" ")} C${b.join(" ")} ${c.join(" ")} ${d.join(" ")}`;
const on = ([a, b, c, d]: Bezier, t: number): Point => {
  const s = 1 - t;
  const mix = (i: 0 | 1) => s ** 3 * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t ** 3 * d[i];
  return [mix(0), mix(1)];
};

/** A quantity with the prefix that suits it, three digits at most below a thousand. */
export function amountOf(value: number, unit: string): { value: number; unit: string; digits: number } {
  let [scaled, prefix] = [value, ""];
  if (value !== 0 && value < 0.9995) [scaled, prefix] = value >= 9.995e-4 ? [value * 1e3, "m"] : [value * 1e6, "µ"];
  return {
    value: scaled,
    unit: `${prefix}${unit}`,
    digits: value === 0 || scaled >= 99.5 ? 0 : scaled >= 9.95 ? 1 : 2,
  };
}

/** The same, written out, number and unit kept on one line. */
export function written(value: number, unit: string, locale: string): string {
  const amount = amountOf(value, unit);
  return `${formatNumber(amount.value, amount.digits, locale)}\u00a0${amount.unit}`;
}

/** The scene in its own units, and the water's surface with the fish in it and leaping. */
const SCENE = { width: 480, height: 300, swim: 96, leap: 140 } as const;

/** The fish's middle line, tail to head. */
const SWIM: Bezier = [
  [110, 194],
  [200, 178],
  [280, 204],
  [370, 188],
];
const LEAP: Bezier = [
  [95, 225],
  [190, 238],
  [272, 170],
  [322, 62],
];
/** The current's ways outside the fish, head to tail, the way the current is counted. */
const AROUND: readonly Bezier[] = [112, 268, 316].map((y): Bezier => [SWIM[3], [430, y], [50, y], SWIM[0]]);
const SKIN: Bezier = [
  [316, 64],
  [225, 85],
  [225, 185],
  [95, 216],
];
const THROUGH: Bezier = [
  [334, 66],
  [345, 150],
  [345, 300],
  [95, 238],
];

/** Half the body's thickness at `u`, 0 at the tail and 1 at the head. */
const half = (u: number) => 21 * Math.sqrt(Math.min(1, (1 - u) / 0.08)) * (0.25 + 0.75 * Math.min(1, u / 0.7));

/** The place `off` to the side of the middle line at `u`. */
function beside(line: Bezier, u: number, off: number): Point {
  const [[x0, y0], [x1, y1]] = [on(line, Math.max(0, u - 0.01)), on(line, Math.min(1, u + 0.01))];
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [x, y] = on(line, u);
  return [x - ((y1 - y0) / long) * off, y + ((x1 - x0) / long) * off];
}

/** The organ takes the tail's four fifths: the other parts of the fish sit in front. */
const ORGAN = [0.06, 0.8] as const;

/** The fish with its cells: one line across for every 200 cells of a row, one band for every 35 rows, 12 at most. */
function Fish({ line, eel }: { line: Bezier; eel: Eel }) {
  const hue = useChartHue();
  const steps = Array.from({ length: 41 }, (_, i) => i / 40);
  const outline = [
    ...steps.map((u) => beside(line, u, -half(u))),
    ...[...steps].reverse().map((u) => beside(line, u, half(u))),
  ];
  const lines = Math.max(1, Math.round(eel.cells / 200));
  const bands = Math.min(12, Math.max(1, Math.round(eel.columns / 35)));
  const along = (k: number) => ORGAN[0] + ((k + 0.5) / lines) * (ORGAN[1] - ORGAN[0]);
  const within = steps.filter((u) => u >= ORGAN[0] && u <= ORGAN[1]);
  const eye = beside(line, 0.93, -7);
  return (
    <g>
      <polygon points={points(outline)} className="fill-surface" stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: lines }, (_, k) => {
        const [a, b] = [-0.8, 0.8].map((side) => beside(line, along(k), side * half(along(k))));
        return <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={hue(CURRENT_HUE)} strokeWidth={2} />;
      })}
      {Array.from({ length: bands - 1 }, (_, k) => {
        const side = -0.8 + (1.6 * (k + 1)) / bands;
        const band = within.map((u) => beside(line, u, side * half(u)));
        return <polyline key={k} points={points(band)} fill="none" stroke="var(--bg-surface)" strokeWidth={1.2} />;
      })}
      <circle cx={eye[0]} cy={eye[1]} r={2} fill="currentColor" />
    </g>
  );
}

/** A pole's sign in a small disc. */
function Pole({ at, sign }: { at: Point; sign: "+" | "−" }) {
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={8} className="fill-surface" stroke="currentColor" strokeWidth={1.5} />
      <text x={at[0]} y={at[1] + 4.5} textAnchor="middle" fontSize={13} className="fill-current">
        {sign}
      </text>
    </g>
  );
}

/** One way of the current: its line, and dots running along it, larger for more current. */
function Way({ way, amps, phase }: { way: Bezier; amps: number; phase: number }) {
  const hue = useChartHue();
  const r = Math.min(6, 1.8 + 3 * Math.sqrt(amps));
  return (
    <g>
      <path d={curve(way)} fill="none" stroke={hue(CURRENT_HUE)} strokeWidth={1.2} strokeOpacity={0.6} />
      {Array.from({ length: 9 }, (_, i) => {
        const [x, y] = on(way, (i / 9 + phase) % 1);
        return <circle key={i} cx={x} cy={y} r={r} fill={hue(CURRENT_HUE)} />;
      })}
    </g>
  );
}

/** What the leaping fish touches: a plate that carries nothing, or an arm that reaches into the water. */
function Touched({ arm }: { arm: boolean }) {
  return (
    <rect
      x={330}
      y={44}
      width={arm ? 24 : 9}
      height={200}
      rx={arm ? 11 : 1}
      className="fill-surface"
      stroke="currentColor"
      strokeWidth={2}
    />
  );
}

/** The fish in the water or leaping out of it, its stack, and the current's ways back from head to tail. */
export function SceneView({ eel, shown, phase }: { eel: Eel; shown: EelFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.electriceel.scene.${key}`, o);
  const swims = eel.contact === "water";
  const line = swims ? SWIM : LEAP;
  const surface = swims ? SCENE.swim : SCENE.leap;
  const arm = eel.contact === "arm";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.electriceel.view_scene.${eel.contact}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={surface}
        width={SCENE.width}
        height={SCENE.height - surface}
        fill={hue(WATER_HUE)}
        fillOpacity={0.14}
      />
      <line x1={0} y1={surface} x2={SCENE.width} y2={surface} stroke={hue(WATER_HUE)} strokeWidth={2} />
      {!swims && <Touched arm={arm} />}
      {swims &&
        AROUND.map((way, i) => <Way key={i} way={way} amps={shown.current_a / AROUND.length} phase={phase + i / 27} />)}
      {!swims && <Way way={SKIN} amps={shown.current_a - shown.target_a} phase={phase} />}
      {arm && <Way way={THROUGH} amps={shown.target_a} phase={phase} />}
      <Fish line={line} eel={eel} />
      <Pole at={beside(line, 0.88, 0)} sign="+" />
      <Pole at={on(line, 0)} sign="−" />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {w("open", { v: written(shown.open_v, "V", locale) })}
        </text>
        <text x={10} y={35}>
          {w("left", { v: written(shown.eel_v, "V", locale) })}
        </text>
        <text x={SCENE.width - 10} y={18} textAnchor="end">
          {w("current", { a: written(shown.current_a, "A", locale) })}
        </text>
        {arm && (
          <text x={SCENE.width - 10} y={35} textAnchor="end">
            {w("arm", { a: written(shown.target_a, "A", locale) })}
          </text>
        )}
      </g>
    </svg>
  );
}

const PLOT = { width: 340, height: 200, left: 48, right: 328, top: 36, bottom: 160 } as const;
const cellsX = (cells: number) => PLOT.left + (Math.log10(cells) / Math.log10(MOST)) * (PLOT.right - PLOT.left);
const shareY = (share: number) => PLOT.bottom - share * (PLOT.bottom - PLOT.top);

/** The power outside for every length of a row, the fish's cells always the same in number: the current's way now, and
 *  the same fish swimming in the sea. 100 % is the most a stack of these cells can give anywhere. */
export function StackChart({ eel }: { eel: Eel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.electriceel.chart.${key}`);
  const share = useMemo(() => {
    const most = (eel.cells * eel.columns * CELL_V ** 2) / (4 * eel.cell_ohm);
    return (e: Eel, cells: number) => restackedW(e, cells) / most;
  }, [eel]);
  const line = (e: Eel) =>
    points(
      Array.from({ length: 161 }, (_, i): Point => {
        const cells = Math.min(MOST, 10 ** ((i / 160) * Math.log10(MOST)));
        return [cellsX(cells), shareY(share(e, cells))];
      }),
    );
  const { left, right, bottom } = PLOT;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.electriceel.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={left} y1={shareY(v)} x2={right} y2={shareY(v)} stroke="currentColor" strokeOpacity={0.25} />
            <text x={left - 5} y={shareY(v) + 3} textAnchor="end">
              {`${formatNumber(100 * v, 0, locale)}\u00a0%`}
            </text>
          </g>
        ))}
        {[1, 10, 100, 1000, MOST].map((cells) => (
          <text key={cells} x={cellsX(cells)} y={bottom + 14} textAnchor={cells === MOST ? "end" : "middle"}>
            {formatNumber(cells, 0, locale)}
          </text>
        ))}
        <text x={right} y={bottom + 30} textAnchor="end">
          {w("axis_cells")}
        </text>
        <text x={4} y={12}>
          {w("axis_power")}
        </text>
      </g>
      <polyline points={line(eel)} fill="none" stroke={hue(CURRENT_HUE)} strokeWidth={2.5} />
      <polyline
        points={line({ ...eel, contact: "water", water_us_cm: SEA_US_CM })}
        fill="none"
        stroke={hue(SEA_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <circle cx={cellsX(eel.cells)} cy={shareY(share(eel, eel.cells))} r={4.5} fill={hue(CURRENT_HUE)} />
      <g fontSize={10} className="fill-current">
        <line x1={left} y1={24} x2={left + 18} y2={24} stroke={hue(CURRENT_HUE)} strokeWidth={2.5} />
        <text x={left + 22} y={27}>
          {w("now")}
        </text>
        <line x1={200} y1={24} x2={218} y2={24} stroke={hue(SEA_HUE)} strokeWidth={2} strokeDasharray="6 3" />
        <text x={222} y={27}>
          {w("sea")}
        </text>
      </g>
    </svg>
  );
}

const CELL = { width: 340, height: 158, box: 72, top: 34, tall: 78 } as const;

/** One cell twice, at rest and firing: the signs on both sides of its two faces, and what is left from end to end. */
export function CellView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.electriceel.cell.${key}`);
  const states = [
    { key: "rest", centre: 85, fires: false, volts: 0 },
    { key: "fires", centre: 255, fires: true, volts: CELL_V },
  ] as const;
  const rows = [0.25, 0.5, 0.75].map((share) => CELL.top + share * CELL.tall + 5);
  return (
    <svg
      viewBox={`0 0 ${CELL.width} ${CELL.height}`}
      role="img"
      aria-label={t("experiments.electriceel.view_cell")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {states.map(({ key, centre, fires, volts }) => {
        const [left, right] = [centre - CELL.box / 2, centre + CELL.box / 2];
        // Outside and inside the face towards the tail, then inside and outside the one towards the head.
        const signs: [number, string][] = [
          [left - 12, fires ? "−" : "+"],
          [left + 12, fires ? "+" : "−"],
          [right - 12, "−"],
          [right + 12, "+"],
        ];
        return (
          <g key={key} className="fill-current" textAnchor="middle">
            <text x={centre} y={18} fontSize={12}>
              {w(key)}
            </text>
            <rect
              x={left}
              y={CELL.top}
              width={CELL.box}
              height={CELL.tall}
              rx={6}
              className="fill-surface"
              stroke="currentColor"
              strokeWidth={2}
            />
            {fires && (
              <line
                x1={left}
                y1={CELL.top + 6}
                x2={left}
                y2={CELL.top + CELL.tall - 6}
                stroke={hue(CURRENT_HUE)}
                strokeWidth={5}
              />
            )}
            {signs.map(([x, sign]) =>
              rows.map((y) => (
                <text key={`${x} ${y}`} x={x} y={y} fontSize={14}>
                  {sign}
                </text>
              )),
            )}
            <text x={centre} y={CELL.top + CELL.tall + 26} fontSize={14}>
              {`${formatNumber(volts, volts ? 2 : 0, locale)}\u00a0V`}
            </text>
          </g>
        );
      })}
      <g fontSize={10} className="fill-current">
        <text x={8} y={CELL.height - 6}>
          {w("tail")}
        </text>
        <text x={CELL.width - 8} y={CELL.height - 6} textAnchor="end">
          {w("head")}
        </text>
      </g>
    </svg>
  );
}
