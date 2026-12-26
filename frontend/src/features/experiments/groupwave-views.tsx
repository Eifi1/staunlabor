/**
 * The drawings of the page `groupwave`: `WaterView`, the group on the water with one crest marked, seen from the shore or from
 * a boat that keeps up with the group; `SpeedChart`, how fast crest and group are at every wavelength; `ThroughView`, five
 * moments of one crest's life under each other. The page (`groupwave-page.tsx`) holds the state and the play,
 * `groupwave-sections.tsx` the text. Every height and place drawn is the port's (`simulate/groupwave.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { crestM, figures, groupM, parts, PATH, water, WAVE_CM, type Part, type Setup } from "./simulate/groupwave";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const CREST_HUE = 3;
const GROUP_HUE = 4;

/** A length or a time in the unit it is read in. */
export interface Reading {
  value: number;
  unit: string;
  digits: number;
}

/** A length given in centimetres: millimetres below one, metres from a hundred on. */
export function lengthOf(cm: number): Reading {
  if (cm < 0.9995) return { value: 10 * cm, unit: "mm", digits: 1 };
  if (cm < 99.95) return { value: cm, unit: "cm", digits: 1 };
  return { value: cm / 100, unit: "m", digits: cm < 1000 ? 2 : 1 };
}

/** A time given in seconds: milliseconds below one. */
export function timeOf(s: number): Reading {
  return s < 0.9995 ? { value: 1000 * s, unit: "ms", digits: 0 } : { value: s, unit: "s", digits: 1 };
}

const NBSP = "\u00a0";

function useReading() {
  const locale = useLocale();
  return ({ value, unit, digits }: Reading) => `${formatNumber(value, digits, locale)}${NBSP}${unit}`;
}

/** The scene: the water at rest, the greatest height, the water's lower edge. */
const SCENE = { width: 560, height: 238, base: 118, up: 48, bed: 184 };
/** How many group lengths the picture shows on either side of its middle: from the shore, and keeping up with the group. */
const HALF = { shore: PATH / 2 + 0.65, boat: 0.95 };
const STEPS = 420;

type Place = (x: number, y: number) => string;

/** The water's surface and the group's outline from `from` to `to` metres, as SVG point lists. */
function surface(setup: Setup, rows: Part[], now: number, [from, to]: [number, number], steps: number, place: Place) {
  const lines = { level: [] as string[], above: [] as string[], below: [] as string[] };
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    const [level, outline] = water(setup, rows, x, now);
    lines.level.push(place(x, level));
    lines.above.push(place(x, outline));
    lines.below.push(place(x, -outline));
  }
  return { level: lines.level.join(" "), above: lines.above.join(" "), below: lines.below.join(" ") };
}

/** The group on the water at `share` of its way, 0 to 1; `ride` keeps its middle in the picture's middle. */
export function WaterView({ setup, share, ride }: { setup: Setup; share: number; ride: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const reading = useReading();
  const f = useMemo(() => figures(setup), [setup]);
  const rows = useMemo(() => parts(setup), [setup]);
  const now = share * f.run_s;
  const half = (ride ? HALF.boat : HALF.shore) * f.group_m;
  const middle = groupM(setup, now);
  const centre = ride ? middle : 0;
  const px = (x: number) => ((x - centre + half) / (2 * half)) * SCENE.width;
  const py = (y: number) => SCENE.base - SCENE.up * y;
  const place: Place = (x, y) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`;
  const lines = surface(setup, rows, now, [centre - half, centre + half], STEPS, place);
  const crest = crestM(setup, rows, now);
  const crestY = py(water(setup, rows, crest, now)[0]);
  // The words stay inside the picture where what they name comes near its edge.
  const inside = (x: number) => Math.min(SCENE.width - 76, Math.max(76, x));
  const wave = (setup.wave_cm / 100 / (2 * half)) * SCENE.width;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.groupwave.view_water")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`0,${SCENE.bed} ${lines.level} ${SCENE.width},${SCENE.bed}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.25}
      />
      {[lines.above, lines.below].map((line, i) => (
        <polyline
          key={i === 0 ? "above" : "below"}
          points={line}
          fill="none"
          stroke={hue(GROUP_HUE)}
          strokeWidth={1.8}
          strokeDasharray="6 5"
        />
      ))}
      <polyline points={lines.level} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      <line x1={px(crest)} y1={50} x2={px(crest)} y2={crestY - 7} stroke={hue(CREST_HUE)} strokeWidth={1.5} />
      <circle cx={px(crest)} cy={crestY} r={6.5} fill={hue(CREST_HUE)} />
      <path
        d={`M${px(middle).toFixed(1)},${SCENE.bed + 2} l-7,11 h14 Z`}
        fill={hue(GROUP_HUE)}
        stroke="currentColor"
        strokeWidth={0.5}
      />
      <g fontSize={15} className="fill-current">
        <text x={8} y={20}>
          {reading(timeOfRun(now, f.run_s))}
        </text>
        <text x={inside(px(crest))} y={44} textAnchor="middle">
          {t("experiments.groupwave.scene.crest")}
        </text>
        <text x={inside(px(middle))} y={SCENE.bed + 29} textAnchor="middle">
          {t("experiments.groupwave.scene.group")}
        </text>
        <text x={18 + wave} y={SCENE.height - 7}>
          {reading(lengthOf(setup.wave_cm))}
        </text>
      </g>
      <path
        d={`M10,${SCENE.height - 17} v9 M10,${SCENE.height - 12.5} h${wave.toFixed(1)} m0,-4.5 v9`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The moment in the run's own unit, so that it does not change on the way. */
function timeOfRun(now: number, run: number): Reading {
  const { unit } = timeOf(run);
  return unit === "ms" ? { value: 1000 * now, unit, digits: 0 } : { value: now, unit, digits: 1 };
}

const CHART = { width: 320, height: 196, left: 36, right: 304, top: 26, base: 156, low: 10, high: 500 };
const LENGTHS: [number, string][] = [
  [0.2, "2 mm"],
  [1, "1 cm"],
  [10, "10 cm"],
  [100, "1 m"],
  [1000, "10 m"],
];
const SPEEDS = [10, 20, 50, 100, 200, 500];

/** How fast a crest and a group are over the wavelength, both on logarithmic scales; the dots are the reader's waves. */
export function SpeedChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.groupwave.chart.${key}`);
  const { left, right, top, base, low, high } = CHART;
  const [least, most] = WAVE_CM;
  const x = (cm: number) => left + (Math.log(cm / least) / Math.log(most / least)) * (right - left);
  const y = (speed: number) => base - (Math.log(speed / low) / Math.log(high / low)) * (base - top);
  const here = figures(setup);
  const curves = useMemo(
    () =>
      Array.from({ length: 101 }, (_, i) => {
        const cm = Math.min(most, least * (most / least) ** (i / 100));
        return { cm, f: figures({ wave_cm: cm, waves: 5 }) };
      }),
    [least, most],
  );
  const line = (speed: "crest_cm_s" | "group_cm_s") =>
    curves.map(({ cm, f }) => `${x(cm).toFixed(1)},${y(f[speed]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.groupwave.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SPEEDS.map((speed) => (
        <g key={speed}>
          <line x1={left} y1={y(speed)} x2={right} y2={y(speed)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 5} y={y(speed) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(speed, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line
        x1={x(here.alike_cm)}
        y1={top}
        x2={x(here.alike_cm)}
        y2={base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={x(here.alike_cm) + 5} y={top + 12} fontSize={10} className="fill-current">
        {c("alike")}
      </text>
      <polyline points={line("group_cm_s")} fill="none" stroke={hue(GROUP_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={line("crest_cm_s")} fill="none" stroke={hue(CREST_HUE)} strokeWidth={2} />
      <text x={x(30)} y={y(68.7) - 9} fontSize={10} textAnchor="end" className="fill-current">
        {c("crest")}
      </text>
      <text x={x(100) + 8} y={y(62.5) + 16} fontSize={10} className="fill-current">
        {c("group")}
      </text>
      <circle cx={x(setup.wave_cm)} cy={y(here.group_cm_s)} r={4.5} fill={hue(GROUP_HUE)} />
      <circle cx={x(setup.wave_cm)} cy={y(here.crest_cm_s)} r={4.5} fill={hue(CREST_HUE)} />
      {LENGTHS.map(([cm, label]) => (
        <text key={cm} x={x(cm)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {label.replace(" ", NBSP)}
        </text>
      ))}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {c("speed")}
      </text>
      <text x={right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {c("wave")}
      </text>
    </svg>
  );
}

const THROUGH = { width: 320, height: 226, first: 28, apart: 42, up: 15 };
/** The five moments, as shares of a crest's life before and after it stands in the group's middle. */
const MOMENTS = [-0.46, -0.23, 0, 0.23, 0.46];

/** One crest's way through its group, five moments under each other: the dot is the crest, the bar the group's middle. */
export function ThroughView({ setup, label }: { setup: Setup; label: string }) {
  const hue = useChartHue();
  const drawn = useMemo(() => {
    const f = figures(setup);
    const rows = parts(setup);
    const life = f.life_s ?? 0;
    const moments = MOMENTS.map((share) => {
      const now = f.run_s / 2 + share * life;
      return { now, crest: crestM(setup, rows, now), group: groupM(setup, now) };
    });
    const last = moments[moments.length - 1];
    const half = Math.max(last.group + 0.6 * f.group_m, last.crest + 0.12 * f.group_m);
    const px = (x: number) => ((x + half) / (2 * half)) * THROUGH.width;
    return moments.map(({ now, crest, group }, row) => {
      const base = THROUGH.first + row * THROUGH.apart;
      const place: Place = (x, y) => `${px(x).toFixed(1)},${(base - THROUGH.up * y).toFixed(1)}`;
      return {
        base,
        line: surface(setup, rows, now, [-half, half], 320, place).level,
        crest: [px(crest), base - THROUGH.up * water(setup, rows, crest, now)[0]],
        group: px(group),
      };
    });
  }, [setup]);
  const first = drawn[0];
  const last = drawn[drawn.length - 1];
  return (
    <svg
      viewBox={`0 0 ${THROUGH.width} ${THROUGH.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={first.group}
        y1={first.base}
        x2={last.group}
        y2={last.base}
        stroke={hue(GROUP_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline
        points={drawn.map(({ crest }) => crest.map((v) => v.toFixed(1)).join(",")).join(" ")}
        fill="none"
        stroke={hue(CREST_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      {drawn.map(({ base, line, crest, group }) => (
        <g key={base}>
          <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
          <line x1={group} y1={base - 19} x2={group} y2={base + 19} stroke={hue(GROUP_HUE)} strokeWidth={3} />
          <circle cx={crest[0]} cy={crest[1]} r={4.5} fill={hue(CREST_HUE)} />
        </g>
      ))}
    </svg>
  );
}
