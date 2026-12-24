/**
 * The drawings of the house on cushions' page: `HousesView`, `TracesView`, `SpectrumView`.
 *
 * Apart from `baseisolation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `baseisolation-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/baseisolation.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { scaleOf } from "./baseisolation-scale";
import {
  HOUSE_DAMPING,
  LENGTH_S,
  LONGEST_S,
  SHORTEST_S,
  STEP_S,
  most,
  spectrum,
  type Course,
  type QuakeFigures,
  type Setup,
} from "./simulate/baseisolation";
import { STAGE, VIEW_FRAME } from "./stage";

const FIXED_HUE = 0;
const ISOLATED_HUE = 2;

/** The scene in its own units: the two houses' middles, a house's half width and height (12 m wide in all), the
 *  ground's top, the slab's foot, the pit's floor and half width, the soil's foot. */
const SCENE = {
  width: 360,
  height: 214,
  fixed: 92,
  isolated: 266,
  half: 42,
  tall: 78,
  ground: 150,
  slab: 158,
  floor: 172,
  pit: 82,
  foot: 192,
} as const;
/** A house of three storeys, its foot at `foot` and its top `lean` further. */
function House({ foot, lean, hue }: { foot: number; lean: number; hue: string }) {
  const { half, tall, ground } = SCENE;
  /** The place at a share of the height: the lean grows evenly up to the roof. */
  const at = (dx: number, share: number) =>
    `${(foot + dx + lean * share).toFixed(1)},${(ground - tall * share).toFixed(1)}`;
  return (
    <g data-testid="house">
      <polygon
        points={[at(-half, 0), at(half, 0), at(half, 1), at(-half, 1)].join(" ")}
        fill={hue}
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[1 / 3, 2 / 3].map((share) => (
        <polyline
          key={share}
          points={`${at(-half, share)} ${at(half, share)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      {[0, 1, 2].flatMap((storey) =>
        [-24, 0, 24].map((dx) => (
          <polygon
            key={`${storey} ${dx}`}
            points={[
              at(dx - 6, (storey + 0.3) / 3),
              at(dx + 6, (storey + 0.3) / 3),
              at(dx + 6, (storey + 0.75) / 3),
              at(dx - 6, (storey + 0.75) / 3),
            ].join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
          />
        )),
      )}
    </g>
  );
}

/** The soil with the pit under the second house, moved by `u`; wider than the drawing, so that no edge shows. */
function Soil({ u }: { u: number }) {
  const { isolated, pit, ground, floor, foot } = SCENE;
  return (
    <g transform={`translate(${u.toFixed(1)} 0)`} data-testid="soil">
      <path
        d={`M-60,${ground} H${isolated - pit} V${floor} H${isolated + pit} V${ground} H420 V${foot} H-60 Z`}
        className="fill-current"
        fillOpacity={0.15}
      />
      <path
        d={`M-60,${ground} H${isolated - pit} V${floor} H${isolated + pit} V${ground} H420`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[-40, 0, 40, 80, 120, 160].map((x, i) => (
        <circle key={x} cx={x} cy={i % 2 ? 166 : 180} r={2.5} className="fill-current" fillOpacity={0.6} />
      ))}
    </g>
  );
}

/** Three rubber bearings between the pit's floor, moved by `u`, and the slab, further by `slab`. */
function Bearings({ u, slab, hue }: { u: number; slab: number; hue: string }) {
  const { isolated, half, ground, slab: under, floor } = SCENE;
  const foot = isolated + u;
  return (
    <g>
      {[-34, 0, 34].map((dx) => (
        <polygon
          key={dx}
          points={`${foot + dx - 6},${floor} ${foot + dx + 6},${floor} ${foot + slab + dx + 6},${under} ${foot + slab + dx - 6},${under}`}
          fill={hue}
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
      <rect
        x={foot + slab - half - 6}
        y={ground}
        width={2 * half + 12}
        height={under - ground}
        className="fill-current"
      />
    </g>
  );
}

/** The two houses on the same ground at sample `index`, the movements enlarged, and what each has felt so far. */
export function HousesView({ run, shown, index }: { run: Course; shown: QuakeFigures; index: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.baseisolation.scene.${key}`, values);
  const scale = scaleOf(run, shown);
  const u = scale * run.ground_cm[index];
  const slab = scale * run.slab_cm[index];
  const soFar = (values: number[]) => formatNumber(most(values.slice(0, index + 1)), 2, locale);
  const houses = [
    { key: "fixed", x: SCENE.fixed, felt: soFar(run.fixed_g) },
    { key: "isolated", x: SCENE.isolated, felt: soFar(run.isolated_g) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.baseisolation.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Soil u={u} />
      <Bearings u={u} slab={slab} hue={hue(ISOLATED_HUE)} />
      <House foot={SCENE.fixed + u} lean={scale * run.fixed_cm[index]} hue={hue(FIXED_HUE)} />
      <House foot={SCENE.isolated + u + slab} lean={scale * run.isolated_cm[index]} hue={hue(ISOLATED_HUE)} />
      {houses.map(({ key, x, felt }) => (
        <g key={key}>
          <text x={x} y={17} fontSize={12.5} fontWeight={700} textAnchor="middle" className="fill-current">
            {s(key)}
          </text>
          <text x={x} y={35} fontSize={12} textAnchor="middle" className="fill-current" data-testid={`felt-${key}`}>
            {s("felt", { felt })}
          </text>
        </g>
      ))}
      <text x={10} y={207} fontSize={11.5} className="fill-current">
        {s("soil", { felt: soFar(run.ground_g) })}
      </text>
      <text x={350} y={207} fontSize={11.5} textAnchor="end" className="fill-current">
        {`${formatNumber(index * STEP_S, 1, locale)} s`}
      </text>
    </svg>
  );
}

/** The three traces: where they run, the first one's words and middle, from one to the next, a trace's reach. */
const TRACES = { width: 360, height: 196, left: 10, right: 350, words: 13, middle: 36, pitch: 58, reach: 17 } as const;

/** What the ground, the house on its foundation and the one on bearings are pushed with, to one scale; written so far. */
export function TracesView({ run, index }: { run: Course; index: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const { left, right, words, middle, pitch, reach } = TRACES;
  const last = run.ground_g.length - 1;
  const rows = useMemo(() => {
    const courses = [run.ground_g, run.fixed_g, run.isolated_g];
    const top = Math.max(...courses.map(most));
    return courses.map((values, row) =>
      values
        // Every second sample: two to a unit of the drawing are enough.
        .flatMap((v, i) =>
          i % 2
            ? []
            : [
                `${(left + ((right - left) * i) / last).toFixed(1)},${(middle + pitch * row - (reach * v) / top).toFixed(1)}`,
              ],
        )
        .join(" "),
    );
  }, [run, left, right, last, middle, pitch, reach]);
  const now = left + ((right - left) * index) / last;
  const names = [
    { key: "ground", stroke: "currentColor", values: run.ground_g },
    { key: "fixed", stroke: hue(FIXED_HUE), values: run.fixed_g },
    { key: "isolated", stroke: hue(ISOLATED_HUE), values: run.isolated_g },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRACES.width} ${TRACES.height}`}
      role="img"
      aria-label={t("experiments.baseisolation.view_traces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={now} height={TRACES.height} />
      </clipPath>
      {names.map(({ key, stroke, values }, row) => (
        <g key={key}>
          <text x={left} y={words + pitch * row} fontSize={11} className="fill-current">
            {t(`experiments.baseisolation.traces.${key}`, { most: formatNumber(most(values), 2, locale) })}
          </text>
          <line
            x1={left}
            y1={middle + pitch * row}
            x2={right}
            y2={middle + pitch * row}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <polyline points={rows[row]} fill="none" stroke={stroke} strokeWidth={1} strokeOpacity={0.25} />
          <polyline points={rows[row]} fill="none" stroke={stroke} strokeWidth={1.2} clipPath={`url(#${clip})`} />
        </g>
      ))}
      <line x1={now} y1={18} x2={now} y2={176} stroke="currentColor" strokeWidth={1} strokeDasharray="3 3" />
      {[0, 10, 20, 30, LENGTH_S].map((s) => (
        <text
          key={s}
          x={left + ((right - left) * s) / LENGTH_S}
          y={190}
          fontSize={10.5}
          textAnchor={s === 0 ? "start" : s === LENGTH_S ? "end" : "middle"}
          className="fill-current"
        >
          {`${s} s`}
        </text>
      ))}
    </svg>
  );
}

/** The spectrum's two panels: where they run, each one's top and foot, the axis' numbers. */
const CHART = {
  width: 360,
  height: 254,
  left: 34,
  right: 348,
  panels: [
    { top: 22, foot: 98 },
    { top: 124, foot: 200 },
  ],
} as const;
const TICKS_S = [0.1, 0.2, 0.5, 1, 2, 5] as const;

/** The least of 1, 2, 5 times a power of ten that `v` fits under. */
function roundTop(v: number): number {
  const ten = 10 ** Math.floor(Math.log10(v));
  return ten * ([1, 2, 5, 10].find((k) => k * ten >= v) ?? 10);
}

/**
 * The quake's response spectrum: the greatest push and the greatest way over the ground, by an oscillator's own
 * beat, for the house's damping and for the bearings'; and where the two houses stand.
 */
export function SpectrumView({
  setup,
  run,
  shown,
  label,
}: {
  setup: Setup;
  run: Course;
  shown: QuakeFigures;
  label: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, panels } = CHART;
  const stiff = useMemo(() => spectrum(run.ground_g, HOUSE_DAMPING), [run]);
  const soft = useMemo(() => spectrum(run.ground_g, setup.bearing_damping), [run, setup.bearing_damping]);
  const x = (s: number) => left + ((right - left) * Math.log(s / SHORTEST_S)) / Math.log(LONGEST_S / SHORTEST_S);
  const rows = [
    { key: "accel", of: "accel_g", fixed: shown.fixed_g, isolated: shown.isolated_g },
    { key: "way", of: "way_cm", fixed: shown.fixed_cm, isolated: shown.room_cm },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, of, fixed, isolated }, i) => {
        const { top, foot } = panels[i];
        const high = roundTop(Math.max(fixed, isolated, ...stiff.map((p) => p[of]), ...soft.map((p) => p[of])));
        const y = (v: number) => foot - ((foot - top) * v) / high;
        const line = (points: typeof stiff) =>
          points.map((p) => `${x(p.period_s).toFixed(1)},${y(p[of]).toFixed(1)}`).join(" ");
        return (
          <g key={key}>
            <text x={6} y={top - 9} fontSize={11} className="fill-current">
              {t(`experiments.baseisolation.chart.${key}`)}
            </text>
            {[0, 0.5, 1].map((share) => (
              <g key={share}>
                <line
                  x1={left}
                  y1={y(share * high)}
                  x2={right}
                  y2={y(share * high)}
                  stroke="currentColor"
                  strokeOpacity={share === 0 ? 1 : 0.2}
                />
                <text x={left - 4} y={y(share * high) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
                  {formatNumber(share * high, high < 1 ? 2 : high < 5 ? 1 : 0, locale)}
                </text>
              </g>
            ))}
            {TICKS_S.map((s) => (
              <line key={s} x1={x(s)} y1={foot} x2={x(s)} y2={foot + 4} stroke="currentColor" />
            ))}
            <polyline points={line(stiff)} fill="none" stroke={hue(FIXED_HUE)} strokeWidth={2} />
            <polyline points={line(soft)} fill="none" stroke={hue(ISOLATED_HUE)} strokeWidth={2} />
            {[
              { period: setup.house_s, v: fixed, colour: hue(FIXED_HUE) },
              { period: shown.slow_s, v: isolated, colour: hue(ISOLATED_HUE) },
            ].map(({ period, v, colour }) => (
              <circle
                key={colour}
                cx={x(period)}
                cy={y(v)}
                r={5}
                fill={colour}
                stroke="currentColor"
                strokeWidth={1.5}
              />
            ))}
          </g>
        );
      })}
      {TICKS_S.map((s) => (
        <text key={s} x={x(s)} y={215} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(s, s < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={230} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.baseisolation.chart.foot")}
      </text>
      {(["fixed", "isolated"] as const).map((key, i) => (
        <g key={key}>
          <circle cx={i ? 190 : 14} cy={244} r={4.5} fill={hue(i ? ISOLATED_HUE : FIXED_HUE)} />
          <text x={i ? 199 : 23} y={248} fontSize={11} className="fill-current">
            {t(`experiments.baseisolation.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
