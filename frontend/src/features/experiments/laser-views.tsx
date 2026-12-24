/**
 * The drawings of the light between two mirrors: `SceneView`, `PumpChart`,
 * `ModesChart`, and `Play`, the box as the scene shows it over time.
 *
 * Apart from `laser-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `laser-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/laser.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  COLUMNS,
  dark,
  figures,
  LAMP_K,
  lampPhotons,
  LIFE_STEPS,
  photonsOver,
  RED_NM,
  ROWS,
  SHARE,
  step,
  TRIP_STEPS,
  USUAL_SHARE,
  type Box,
  type Laser,
  type LaserFigures,
} from "./simulate/laser";
import { STAGE, VIEW_FRAME } from "./stage";

/** The atoms and the box keep one colour each on the whole page; the light has its own. */
const ATOM_HUE = 1;
const BOX_HUE = 2;

/** The colour of the light at 632.8 nm, as bright as a screen shows it. */
const LIGHT = (() => {
  const rgb = linearRgb(matching(RED_NM));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
})();

/** The most pumping the page sets, and the ends of its chart. */
export const MOST_P = 1.5;
/** The box's beam is counted over so many lifetimes. */
const COUNTED_LIVES = 5;
/** Steps a flash to the side is followed, and a photon past the mirror. */
const FLASH_STEPS = 9;
const BEAM_STEPS = 6;

/** A photon outside the box: where it began, which way, and for how many steps. */
interface Loose {
  /** The atom it comes from, or the row it left the mirror in. */
  from: number;
  /** Where to, 0 to 1 of a turn; 0 for the beam. */
  turn: number;
  age: number;
}

/** The box and what the picture still follows of its light. */
export interface Play {
  box: Box;
  /** The part of a step that has passed since the last one. */
  part: number;
  flashes: readonly Loose[];
  beam: readonly Loose[];
  /** The photons that left, step by step, over the lifetimes counted. */
  left: readonly number[];
}

const older = (loose: readonly Loose[], most: number) =>
  loose.filter(({ age }) => age + 1 < most).map((one) => ({ ...one, age: one.age + 1 }));

/** The play `steps` further, a part of a step included. */
export function played(play: Play, laser: Laser, steps: number): Play {
  let { box, flashes, beam } = play;
  const left = [...play.left];
  let part = play.part + steps;
  for (; part >= 1; part -= 1) {
    box = step(box, laser);
    flashes = [...older(flashes, FLASH_STEPS), ...box.flashes.map(([from, turn]) => ({ from, turn, age: 0 }))];
    beam = [...older(beam, BEAM_STEPS), ...box.out.map((from) => ({ from, turn: 0, age: 0 }))];
    left.push(box.out.length);
  }
  return { box, part, flashes, beam, left: left.slice(-COUNTED_LIVES * LIFE_STEPS) };
}

/** The box after its first lifetimes with `laser`, so that the page does not open on a dark one. */
export function opened(seed: number, laser: Laser): Play {
  return played({ box: dark(seed), part: 0, flashes: [], beam: [], left: [] }, laser, COUNTED_LIVES * LIFE_STEPS);
}

/** The photons that left a lifetime, counted in the box. */
export function countedBeam(play: Play): number {
  return (play.left.reduce((sum, n) => sum + n, 0) * LIFE_STEPS) / play.left.length;
}

/** The scene in its own units: the mirrors' faces, the first row, the rows' and columns' width. */
const SCENE = { width: 560, height: 262, left: 34, right: 454, top: 66, row: 30 };
const COLUMN = (SCENE.right - SCENE.left) / COLUMNS;
const DASH = 10;
/** Where photons of one place and row are drawn, so that a called one is seen beside its caller. */
const LANES = [0, -4, 4, -8, 8, -12, 12];

const rowY = (row: number) => SCENE.top + row * SCENE.row;

/** How far from the left mirror a photon is, in columns: to the right, then back. */
function along(place: number): number {
  const at = place % TRIP_STEPS;
  return at <= COLUMNS ? at : TRIP_STEPS - at;
}

const dash = (x: number, y: number, turn = 0) => {
  const [dx, dy] = [(Math.cos(2 * Math.PI * turn) * DASH) / 2, (Math.sin(2 * Math.PI * turn) * DASH) / 2];
  return `M${(x - dx).toFixed(1)},${(y - dy).toFixed(1)}L${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`;
};

/** Every photon as a dash: those between the mirrors, those in the beam, those that escape sideways. */
function lightPaths({ box, part, beam, flashes }: Play) {
  const seen = new Map<number, number>();
  const lane = (key: number) => {
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    return LANES[n % LANES.length];
  };
  const inside = box.light.map(([place, row]) =>
    dash(SCENE.left + along(place + 0.5 + part) * COLUMN, rowY(row) + lane(place * ROWS + row)),
  );
  const out = beam.map(({ from, age }) =>
    dash(SCENE.right + DASH + (age + part) * COLUMN, rowY(from) + lane(-1 - age * ROWS - from)),
  );
  const aside = flashes.map(({ from, turn, age }) => {
    const way = (age + part) * COLUMN;
    const x = SCENE.left + (Math.floor(from / ROWS) + 0.5) * COLUMN + Math.cos(2 * Math.PI * turn) * way;
    const y = rowY(from % ROWS) + Math.sin(2 * Math.PI * turn) * way;
    return x > SCENE.left + 6 && x < SCENE.right - 6 && y > 34 && y < 206 ? dash(x, y, turn) : "";
  });
  return { straight: [...inside, ...out].join(""), aside: aside.join("") };
}

/** The pump under the box: more and longer arrows, the harder it runs. */
function Pump({ pump, label }: { pump: number; label: string }) {
  const length = pump > 0 ? 6 + 14 * (pump / MOST_P) : 0;
  const foot = SCENE.height - 12;
  return (
    <g>
      <text x={SCENE.left - 8} y={foot + 2} fontSize={16} className="fill-current">
        {label}
      </text>
      {length > 0 && (
        <path
          d={Array.from({ length: 10 }, (_, k) => {
            const x = 128 + k * 34;
            return `M${x},${foot}V${(foot - length).toFixed(1)}m-4,5l4,-5l4,5`;
          }).join("")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/**
 * The box in slow motion: the atoms in 24 columns of five, full where they are
 * excited; the photons as dashes in the light's red, level in the beam, slanting
 * where they escape sideways; the full mirror on the left, the other on the right,
 * drawn the stronger the more it throws back; the pump's arrows below.
 */
export function SceneView({ play, laser }: { play: Play; laser: Laser }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.laser.scene.${key}`, o);
  const { straight, aside } = lightPaths(play);
  const [top, high] = [SCENE.top - 20, SCENE.row * (ROWS - 1) + 40];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.laser.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="currentColor">
        <rect x={SCENE.left - 10} y={top} width={8} height={high} rx={2} fillOpacity={0.85} />
        <rect
          x={SCENE.right + 2}
          y={top}
          width={8}
          height={high}
          rx={2}
          fillOpacity={0.85 * laser.mirror}
          stroke="currentColor"
          strokeOpacity={0.85}
        />
      </g>
      <g strokeWidth={1.2}>
        {play.box.up.map((high, atom) => (
          <circle
            key={atom}
            cx={SCENE.left + (Math.floor(atom / ROWS) + 0.5) * COLUMN}
            cy={rowY(atom % ROWS)}
            r={high ? 5 : 3.4}
            fill={high ? hue(ATOM_HUE) : "none"}
            stroke={high ? hue(ATOM_HUE) : "currentColor"}
            strokeOpacity={high ? 1 : 0.55}
          />
        ))}
      </g>
      <g fill="none" stroke={LIGHT} strokeLinecap="round">
        <path d={aside} strokeWidth={2} />
        <path d={straight} strokeWidth={2.6} />
      </g>
      <g fontSize={16} className="fill-current">
        <text x={SCENE.left - 10} y={26}>
          {s("full")}
        </text>
        <text x={SCENE.right + 10} y={26} textAnchor="end">
          {s("part", { r: formatNumber(100 * laser.mirror, 0, locale) })}
        </text>
        <text x={SCENE.width - 12} y={26} textAnchor="end">
          {s("beam")}
        </text>
      </g>
      <Pump pump={laser.pump} label={s("pump")} />
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 200, left: 32, right: 306, base: 168, top: 34 };

interface Tick {
  at: number;
  text: string;
}

/** The two axes with their numbers and words. */
function Axes({ along: under, across, high }: { along: string; across: Tick[]; high: Tick[] }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      {high.map(({ at, text }) => (
        <text key={text} x={CHART.left - 4} y={at + 3} textAnchor="end">
          {text}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {under}
      </text>
    </g>
  );
}

/** A line's colour and its words, over the chart. */
function Legend({ y, colour, text }: { y: number; colour: string; text: string }) {
  return (
    <g fontSize={9}>
      <line x1={6} y1={y - 3} x2={20} y2={y - 3} stroke={colour} strokeWidth={2.4} />
      <text x={25} y={y} className="fill-current">
        {text}
      </text>
    </g>
  );
}

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The most photons and atoms the pump's chart shows. */
const MOST_COUNT = 180;

/**
 * What the pump buys: the photons that leave a lifetime and the excited atoms, over
 * the pumping, by the rate equations for the mirror set. Up to the threshold (dotted)
 * the atoms, from there on the beam. The full dot is the pump set, the open one what
 * the box gave over the last lifetimes; dashed, the atoms the mirror asks for.
 */
export function PumpChart({ laser, shown, counted }: { laser: Laser; shown: LaserFigures; counted: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.laser.chart.${key}`);
  const x = (pump: number) => CHART.left + (pump / MOST_P) * (CHART.right - CHART.left);
  const y = (count: number) => CHART.base - (Math.min(count, MOST_COUNT) / MOST_COUNT) * (CHART.base - CHART.top);
  const line = Array.from({ length: 76 }, (_, k) => (k * MOST_P) / 75).map(
    (pump) => [pump, figures({ ...laser, pump })] as const,
  );
  const at = shown.threshold_pump !== null && shown.threshold_pump <= MOST_P ? shown.threshold_pump : null;
  const need = y(shown.threshold_atoms);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.laser.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend y={12} colour={LIGHT} text={c("beam")} />
      <Legend y={24} colour={hue(ATOM_HUE)} text={c("excited")} />
      <Axes
        along={c("axis_pump")}
        across={[0, 0.5, 1, 1.5].map((v) => ({ at: x(v), text: formatNumber(v, 1, locale) }))}
        high={[0, 50, 100, 150].map((v) => ({ at: y(v), text: formatNumber(v, 0, locale) }))}
      />
      <line x1={CHART.left} y1={need} x2={CHART.right} y2={need} stroke={hue(ATOM_HUE)} strokeDasharray="5 4" />
      {at !== null && (
        <line x1={x(at)} y1={CHART.top + 6} x2={x(at)} y2={CHART.base} stroke="currentColor" strokeDasharray="1.5 3" />
      )}
      <text
        x={at === null ? CHART.right : x(at) + (at > 1 ? -4 : 4)}
        y={at === null ? CHART.top + 34 : CHART.top + 12}
        fontSize={9}
        textAnchor={at === null || at > 1 ? "end" : "start"}
        className="fill-current"
      >
        {c(at === null ? "none" : "threshold")}
      </text>
      <polyline
        points={points(line.map(([pump, f]) => [x(pump), y(f.excited)]))}
        fill="none"
        stroke={hue(ATOM_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={points(line.map(([pump, f]) => [x(pump), y(f.beam)]))}
        fill="none"
        stroke={LIGHT}
        strokeWidth={2.4}
      />
      <circle cx={x(laser.pump)} cy={y(shown.excited)} r={3.6} fill={hue(ATOM_HUE)} />
      <circle cx={x(laser.pump)} cy={y(shown.beam)} r={4} fill={LIGHT} />
      <circle cx={x(laser.pump)} cy={y(counted)} r={5.6} fill="none" stroke={LIGHT} strokeWidth={1.4} />
    </svg>
  );
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const power = (exponent: number) =>
  exponent === 0 ? "1" : `10${exponent < 0 ? "⁻" : ""}${SUPERSCRIPTS[Math.abs(exponent)]}`;

/** The modes' chart: powers of ten of the photons, and of the pumping. */
const DECADES = { low: -4, high: 8 };

/**
 * The jump at the threshold: photons in the beam over the pumping, both in steps of
 * ten, for an ordinary laser (one flash in ten million goes into the beam by itself)
 * and for the page's box; dashed, a lamp's photons, and one photon, where half the
 * light is called.
 */
export function ModesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.laser.modes.${key}`);
  const x = (times: number) => CHART.left + ((Math.log10(times) + 1) / 2) * (CHART.right - CHART.left);
  const y = (count: number) =>
    CHART.base - ((Math.log10(count) - DECADES.low) / (DECADES.high - DECADES.low)) * (CHART.base - CHART.top + 14);
  const curve = (share: number) =>
    points(
      Array.from({ length: 201 }, (_, k) => 10 ** (k / 100 - 1)).map((times) => [
        x(times),
        y(photonsOver(times, share)),
      ]),
    );
  const lamp = lampPhotons(LAMP_K, RED_NM);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.laser.view_modes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={11} fontSize={9} className="fill-current">
        {c("axis_photons")}
      </text>
      <Axes
        along={c("axis_times")}
        across={[0.1, 1, 10].map((v) => ({ at: x(v), text: formatNumber(v, v < 1 ? 1 : 0, locale) }))}
        high={[-4, -2, 0, 2, 4, 6, 8].map((e) => ({ at: y(10 ** e), text: power(e) }))}
      />
      <g stroke="currentColor" strokeDasharray="4 4" strokeOpacity={0.8}>
        <line x1={CHART.left} y1={y(lamp)} x2={CHART.right} y2={y(lamp)} />
        <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} />
      </g>
      <polyline points={curve(SHARE)} fill="none" stroke={hue(BOX_HUE)} strokeWidth={2} />
      <polyline points={curve(USUAL_SHARE)} fill="none" stroke={LIGHT} strokeWidth={2.4} />
      <g fontSize={9} className="fill-current">
        <text x={CHART.right} y={y(lamp) - 4} textAnchor="end">
          {c("lamp")}
        </text>
        <text x={CHART.right} y={y(1) + 11} textAnchor="end">
          {c("half")}
        </text>
        <text x={x(1.15) - 10} y={y(3e6)} textAnchor="end">
          {c("usual")}
        </text>
        <text x={CHART.right} y={y(100) - 9} textAnchor="end">
          {c("box")}
        </text>
      </g>
    </svg>
  );
}
