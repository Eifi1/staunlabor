/**
 * The drawings of the page on current from a lemon: `RowView` (the lemons in a
 * row with their plates and the lamp), `CurrentChart` (the current over the
 * number of lemons) and `SaltChart` (which dissolved salt the voltage feels).
 *
 * Apart from `voltaic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `voltaic-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/voltaic.ts`);
 * the lemons' size, the pace of the dots and the number of ions are the drawing's.
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  currentA,
  MEASURED_SLOPES_V,
  shiftV,
  type Battery,
  type Lamp,
  type Metal,
  type VoltaicFigures,
} from "./simulate/voltaic";
import { STAGE, VIEW_FRAME } from "./stage";

/** The most lemons the page lays out, six to a row. */
export const ROW_LEMONS = 12;
const PER_ROW = 6;
const SCENE = { width: 560, height: 300, lampX: 280, lampY: 44, lampR: 17, foot: 286 };
const ELECTRON_HUE = 0;
const ION_HUE = 4;
const INK = "#1f2937";
const PLATE: Record<Metal, string> = { zinc: "#94a3b8", iron: "#5b6470", nickel: "#c8c2a0", copper: "#b87333" };
const SYMBOL: Record<Metal, string> = { zinc: "Zn", iron: "Fe", nickel: "Ni", copper: "Cu" };
const LIGHT: Record<Lamp, string> = { red: "#ef4444", white: "#fef9c3", bulb: "#fbbf24", resistor: "#94a3b8" };

type Point = readonly [number, number];

/** Where a lemon lies, how large it is, and where its plates stand. */
interface Place {
  x: number;
  y: number;
  rx: number;
  ry: number;
  left: number;
  right: number;
  top: number;
}

function placesOf(lemons: number): Place[] {
  const two = lemons > PER_ROW;
  const inRow = two ? PER_ROW : lemons;
  const cell = Math.min(150, 480 / inRow);
  const rx = Math.min(64, cell * 0.43);
  const ry = rx * 0.72;
  return Array.from({ length: lemons }, (_, k) => {
    const x = SCENE.width / 2 + ((k % PER_ROW) - (inRow - 1) / 2) * cell;
    const y = two ? (k < PER_ROW ? 146 : 236) : 186;
    return { x, y, rx, ry, left: x - 0.6 * rx, right: x + 0.6 * rx, top: y - ry - 12 };
  });
}

/** The wires, each from the left plate of a lemon to the right plate of the one
 *  before it, the first by way of the lamp: the way the electrons take if the
 *  left plates give them. */
function wiresOf(places: Place[]): Point[][] {
  const first = places[0];
  const last = places[places.length - 1];
  const { lampX, lampY, lampR, width } = SCENE;
  const home: Point[] =
    last.y > first.y
      ? [
          [width - 12, lampY],
          [width - 12, last.top - 8],
          [last.right, last.top - 8],
        ]
      : [[last.right, lampY]];
  const through: Point[] = [
    [first.left, first.top],
    [first.left, lampY],
    [lampX - lampR, lampY],
    [lampX + lampR, lampY],
    ...home,
    [last.right, last.top],
  ];
  const between = places.slice(1).map((next, k): Point[] => {
    const before = places[k];
    if (next.y === before.y) {
      const over = next.top - 8;
      return [
        [next.left, next.top],
        [next.left, over],
        [before.right, over],
        [before.right, before.top],
      ];
    }
    const gutter = before.y + before.ry + 7;
    return [
      [next.left, next.top],
      [next.left, gutter],
      [width - 26, gutter],
      [width - 26, before.top - 8],
      [before.right, before.top - 8],
      [before.right, before.top],
    ];
  });
  return [through, ...between];
}

/** The point `s` along a polyline, both in the scene's units. */
function along(points: Point[], s: number): Point {
  let left = s;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const long = Math.hypot(bx - ax, by - ay);
    if (left <= long && long > 0) return [ax + ((bx - ax) * left) / long, ay + ((by - ay) * left) / long];
    left -= long;
  }
  return points[points.length - 1];
}

const lengthOf = (points: Point[]) =>
  points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);

/** A wire and the electrons on it, `phase` units on from where they stood, backwards if `back`. */
function Wire({ points, phase, back }: { points: Point[]; phase: number; back: boolean }) {
  const hue = useChartHue();
  const long = lengthOf(points);
  const count = Math.max(1, Math.round(long / 24));
  const shift = (((phase % long) + long) % long) * (back ? -1 : 1);
  return (
    <g>
      <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth={1.6} />
      {Array.from({ length: count }, (_, k) => {
        const [x, y] = along(points, (((k + 0.5) * long) / count + shift + long) % long);
        return <circle key={k} cx={x} cy={y} r={2.8} fill={hue(ELECTRON_HUE)} />;
      })}
    </g>
  );
}

/** What goes on in one lemon while a current flows: ions leaving the plate that
 *  dissolves, hydrogen ions on their way to the other, gas rising there. */
function Ions({ place, minusLeft, metal, phase }: { place: Place; minusLeft: boolean; metal: Metal; phase: number }) {
  const hue = useChartHue();
  const { x, y, rx, ry } = place;
  const sign = minusLeft ? 1 : -1;
  const minus = minusLeft ? place.left : place.right;
  const plus = minusLeft ? place.right : place.left;
  const named = rx > 60;
  const share = (k: number, of: number) => (phase / 90 + k / of) % 1;
  const label = (px: number, py: number, text: string) => (
    <text x={px} y={py} fontSize={11} fontWeight={600} textAnchor="middle" fill={INK}>
      {text}
    </text>
  );
  return (
    <g>
      {[0, 1].map((k) => {
        const p = share(k, 2);
        const [mx, my] = [minus + sign * (5 + p * rx * 0.45), y - ry * 0.32 + k * ry * 0.5];
        const [hx, hy] = [x + sign * (0.05 + p * 0.42) * rx, y - ry * 0.05 + k * ry * 0.5];
        return (
          <Fragment key={k}>
            <circle cx={mx} cy={my} r={rx * 0.055} fill={PLATE[metal]} stroke={INK} strokeWidth={0.7} />
            <circle cx={hx} cy={hy} r={rx * 0.035} fill={hue(ION_HUE)} />
          </Fragment>
        );
      })}
      {[0, 1, 2].map((k) => {
        const p = share(k, 3);
        return (
          <circle
            key={k}
            cx={plus + sign * (k % 2 ? -7 : 7)}
            cy={y + ry * (0.4 - 0.75 * p)}
            r={rx * (0.03 + 0.025 * p)}
            fill="#ffffff"
            fillOpacity={0.8}
            stroke={INK}
            strokeWidth={0.6}
          />
        );
      })}
      {named && (
        <>
          {label(minus + sign * rx * 0.3, y - ry * 0.52, `${SYMBOL[metal]}²⁺`)}
          {label(x + sign * rx * 0.3, y + ry * 0.76, "H⁺")}
          {label(plus - sign * rx * 0.22, y - ry * 0.52, "H₂")}
        </>
      )}
    </g>
  );
}

/** One lemon, cut open, its two plates standing in it. */
function LemonHalf({ place, left, right }: { place: Place; left: Metal; right: Metal }) {
  const { x, y, rx, ry } = place;
  const wide = Math.max(4, rx * 0.09);
  const plate = (px: number, metal: Metal) => (
    <rect
      x={px - wide / 2}
      y={place.top}
      width={wide}
      height={ry * 1.5 + 12}
      rx={1.5}
      fill={PLATE[metal]}
      stroke={INK}
      strokeWidth={0.8}
    />
  );
  return (
    <g>
      <path
        d={`M${x - rx * 1.12},${y} Q${x - rx},${y - ry * 0.2} ${x - rx * 0.86},${y - ry * 0.5} A${rx},${ry} 0 0 1 ${x + rx * 0.86},${y - ry * 0.5} Q${x + rx},${y - ry * 0.2} ${x + rx * 1.12},${y} Q${x + rx},${y + ry * 0.2} ${x + rx * 0.86},${y + ry * 0.5} A${rx},${ry} 0 0 1 ${x - rx * 0.86},${y + ry * 0.5} Q${x - rx},${y + ry * 0.2} ${x - rx * 1.12},${y} Z`}
        fill="#facc15"
        stroke="#a16207"
        strokeWidth={1.2}
      />
      <ellipse cx={x} cy={y} rx={rx * 0.88} ry={ry * 0.84} fill="#fef3a0" />
      {plate(place.left, left)}
      {plate(place.right, right)}
    </g>
  );
}

/** The lamp on the row: a diode or a bulb, lit or dark, or a plain resistor. `flip` turns the
 *  diode round when the plus plate is the left one: the other way it would let nothing through. */
function LampView({ lamp, lit, share, flip }: { lamp: Lamp; lit: boolean; share: number; flip: boolean }) {
  const { lampX: x, lampY: y, lampR: r } = SCENE;
  if (lamp === "resistor") {
    return <rect x={x - r} y={y - 7} width={2 * r} height={14} rx={2} fill={LIGHT.resistor} stroke="currentColor" />;
  }
  const glow = 0.25 + 0.6 * Math.sqrt(Math.min(1, share));
  return (
    <g>
      {lit && <circle cx={x} cy={y} r={r * 1.9} fill={LIGHT[lamp]} fillOpacity={glow * 0.45} />}
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.4} />
      {lamp === "bulb" ? (
        <path
          d={`M${x - r},${y} l8,0 l3,-7 l6,14 l6,-14 l3,7 l8,0`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      ) : (
        <>
          <circle cx={x} cy={y} r={r - 1} fill={LIGHT[lamp]} fillOpacity={lit ? 0.35 + glow * 0.6 : 0.12} />
          {/* The diode's own sign: it lets the current through one way only. */}
          <path
            d={`M${x + 6},${y - 7} l0,14 l-11,-7 Z M${x - 6},${y - 7} l0,14`}
            fill={lit ? INK : "none"}
            stroke={lit ? INK : "currentColor"}
            strokeWidth={1.4}
            transform={flip ? `rotate(180 ${x} ${y})` : undefined}
          />
        </>
      )}
    </g>
  );
}

/** The plates' names with their colours and poles, under the lemons. */
function Plates({ battery, negative }: { battery: Battery; negative: Metal | null }) {
  const { t } = useTranslation();
  return (
    <g fontSize={13}>
      {([battery.left, battery.right] as const).map((metal, k) => (
        <Fragment key={k}>
          <rect x={14 + k * 116} y={SCENE.foot - 11} width={9} height={13} fill={PLATE[metal]} stroke="currentColor" />
          <text x={29 + k * 116} y={SCENE.foot} className="fill-current">
            {t(`experiments.voltaic.metals.${metal}`)}
            {negative && (metal === negative ? " (−)" : " (+)")}
          </text>
        </Fragment>
      ))}
    </g>
  );
}

/**
 * The lemons in a row, cut open: the metal's ions leaving the plate that
 * dissolves, hydrogen ions on their way through the juice, gas at the other
 * plate, and round the wire the electrons, through the lamp. At the foot the
 * plates' names and what is gone from each lemon's plate so far.
 */
export function RowView({
  battery,
  shown,
  phase,
}: {
  battery: Battery;
  shown: VoltaicFigures;
  /** How far the electrons have come, in the scene's units. */
  phase: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const places = placesOf(battery.lemons);
  const { negative } = shown;
  const minusLeft = negative === null || negative === battery.left;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.voltaic.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {wiresOf(places).map((points, k) => (
        <Wire key={k} points={points} phase={phase} back={!minusLeft} />
      ))}
      {places.map((place, k) => (
        <Fragment key={k}>
          <LemonHalf place={place} left={battery.left} right={battery.right} />
          {negative && shown.current_a > 0 && (
            <Ions place={place} minusLeft={minusLeft} metal={negative} phase={phase} />
          )}
        </Fragment>
      ))}
      <LampView lamp={battery.lamp} lit={shown.lit} share={shown.current_a * 1000} flip={!minusLeft} />
      <text x={SCENE.lampX - 40} y={SCENE.lampY - 12} fontSize={14} textAnchor="end" className="fill-current">
        {`${n(shown.lamp_v, 2)} V`}
      </text>
      <text x={SCENE.lampX + 40} y={SCENE.lampY - 12} fontSize={14} className="fill-current">
        {`${n(shown.current_a * 1000, 2)} mA`}
      </text>
      <Plates battery={battery} negative={negative} />
      {negative && (
        <text x={SCENE.width - 14} y={SCENE.foot} fontSize={13} textAnchor="end" className="fill-current">
          {`${n(battery.hours, 1)} h: ${shown.dissolved_kg > 0 ? "−" : ""}${n(shown.dissolved_kg * 1e6, 2)} mg ${SYMBOL[negative]}`}
        </text>
      )}
    </svg>
  );
}

const CHART = { width: 340, height: 184, left: 40, right: 326, base: 148, top: 30 };
const DOT_HUE = 0;
const CAP_HUE = 1;

/** The current for one to twelve lemons through the lamp chosen, the row as it
 *  stands ringed, and the most that these lemons give in any row, dashed. */
export function CurrentChart({ battery, shown }: { battery: Battery; shown: VoltaicFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = shown.most_a * 1000;
  const top = most > 0 ? most * 1.2 : 1;
  const x = (k: number) => CHART.left + ((k - 0.5) / ROW_LEMONS) * (CHART.right - CHART.left);
  const y = (ma: number) => CHART.base - (ma / top) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.voltaic.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top - 6} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {most > 0 && (
        <>
          <line
            x1={CHART.left}
            y1={y(most)}
            x2={CHART.right}
            y2={y(most)}
            stroke={hue(CAP_HUE)}
            strokeWidth={1.6}
            strokeDasharray="5 4"
          />
          <text x={CHART.right} y={y(most) - 5} fontSize={10} textAnchor="end" className="fill-current">
            {t("experiments.voltaic.chart.most", { most: formatNumber(most, 2, locale) })}
          </text>
        </>
      )}
      {Array.from({ length: ROW_LEMONS }, (_, i) => i + 1).map((k) => {
        const here = k === battery.lemons;
        const at = y(currentA(battery, k) * 1000);
        return (
          <Fragment key={k}>
            <line x1={x(k)} y1={CHART.base} x2={x(k)} y2={at} stroke={hue(DOT_HUE)} strokeOpacity={0.4} />
            <circle cx={x(k)} cy={at} r={here ? 5 : 3.2} fill={hue(DOT_HUE)} />
            {here && <circle cx={x(k)} cy={at} r={8.5} fill="none" stroke="currentColor" strokeWidth={1.4} />}
            <text x={x(k)} y={CHART.base + 16} fontSize={10} textAnchor="middle" className="fill-current">
              {k}
            </text>
          </Fragment>
        );
      })}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.voltaic.chart.axis_current")}
      </text>
      <text x={CHART.left - 5} y={CHART.base + 3} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.voltaic.chart.axis_lemons")}
      </text>
    </svg>
  );
}

const SALT = { width: 340, height: 200, left: 44, right: 326, top: 26, base: 166, most: 100 };
/** Tenfolds of the salt drawn: to a thousand times as much. */
const DECADES = 3;
const ZINC_HUE = 0;
const COPPER_HUE = 1;

/**
 * What the voltage does when a salt is stirred in, up to a thousandfold: zinc
 * salt lowers it, as measured (its band the error) and as Nernst's equation has
 * it (line); copper salt leaves it alone, though it would raise it (dashed) if
 * copper ions took up the electrons.
 */
export function SaltChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (k: number) => SALT.left + (k / DECADES) * (SALT.right - SALT.left);
  const y = (mv: number) => (SALT.top + SALT.base) / 2 - (mv / SALT.most) * ((SALT.base - SALT.top) / 2);
  const [slope, error] = MEASURED_SLOPES_V[0];
  const end = (v: number) => y(v * Math.log(10) * DECADES * 1000);
  const nernst = shiftV(DECADES) * 1000;
  const c = (key: string) => t(`experiments.voltaic.trick.${key}`);
  const [x0, x1] = [x(0), x(DECADES)];
  return (
    <svg
      viewBox={`0 0 ${SALT.width} ${SALT.height}`}
      role="img"
      aria-label={t("experiments.voltaic.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SALT.left} y1={SALT.top} x2={SALT.left} y2={SALT.base} stroke="currentColor" />
      <line x1={SALT.left} y1={SALT.base} x2={SALT.right} y2={SALT.base} stroke="currentColor" />
      <path
        d={`M${x0},${y(0)} L${x1},${end(slope + error)} L${x1},${end(slope - error)} Z`}
        fill={hue(ZINC_HUE)}
        fillOpacity={0.3}
      />
      <line x1={x0} y1={y(0)} x2={x1} y2={y(nernst)} stroke={hue(ZINC_HUE)} strokeWidth={2} />
      <line x1={x0} y1={y(0)} x2={x1} y2={y(0)} stroke={hue(COPPER_HUE)} strokeWidth={2.4} />
      <line
        x1={x0}
        y1={y(0)}
        x2={x1}
        y2={y(-nernst)}
        stroke={hue(COPPER_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      <g fontSize={10} className="fill-current">
        <text x={SALT.left + 8} y={SALT.top + 12}>
          {c("daniell")}
        </text>
        <text x={x1} y={y(0) - 6} textAnchor="end">
          {c("copper")}
        </text>
        <text x={SALT.left + 8} y={SALT.base - 10}>
          {c("zinc")}
        </text>
        {[-SALT.most, 0, SALT.most].map((mv) => (
          <text key={mv} x={SALT.left - 5} y={y(mv) + 3.5} textAnchor="end">
            {formatNumber(mv, 0, locale)}
          </text>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <text key={k} x={x(k)} y={SALT.base + 13} textAnchor={k === DECADES ? "end" : "middle"}>
            {`× ${formatNumber(10 ** k, 0, locale)}`}
          </text>
        ))}
        <text x={6} y={14}>
          {c("axis_shift")}
        </text>
        <text x={SALT.right} y={SALT.height - 6} textAnchor="end">
          {c("axis_salt")}
        </text>
      </g>
    </svg>
  );
}
