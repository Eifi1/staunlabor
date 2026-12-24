/**
 * The drawings of bread from the air: `GasView`, `WarmthView`, `TimesView`,
 * `MeasuredView`.
 *
 * Apart from `ammonia-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ammonia-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/ammonia.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  equilibriumShare,
  figures,
  LEAST_C,
  MEASURED,
  MOST_C,
  shareAfter,
  shareOf,
  type Plant,
} from "./simulate/ammonia";
import { STAGE, VIEW_FRAME } from "./stage";

/** Nitrogen, hydrogen and ammonia keep one colour each on the whole page. */
const NITROGEN_HUE = 0;
const HYDROGEN_HUE = 1;
const AMMONIA_HUE = 2;

/** A percentage with the digits it deserves: two under one per cent. */
export const percentOf = (share: number, locale: string) => formatNumber(100 * share, share < 0.01 ? 2 : 1, locale);

/** The gas in its own units: the iron on top, 32 portions in rows, the two speeds below. */
const SCENE = {
  width: 560,
  height: 322,
  left: 10,
  right: 550,
  iron: 30,
  rows: 50,
  cell: { w: 67.5, h: 54 },
  foot: 284,
};
const COLUMNS = 8;
/** How many portions of the gas are drawn, each of one N₂ and three H₂. */
export const PORTIONS = 32;

const disc = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;

/** The atoms of the portion `k`, still apart or joined, turning with the picture's clock: drawn, not computed. */
function atomsOf(k: number, joined: boolean, clock: number) {
  const cx = SCENE.left + SCENE.cell.w * ((k % COLUMNS) + 0.5);
  const cy = SCENE.rows + SCENE.cell.h * (Math.floor(k / COLUMNS) + 0.5);
  const turn = k * 2.4 + clock * (k % 2 ? 0.9 : -0.7);
  const nitrogen: string[] = [];
  const hydrogen: string[] = [];
  if (joined) {
    for (const side of [-1, 1]) {
      const x = cx + side * 15;
      const y = cy + side * 4 * Math.sin(turn);
      for (let j = 0; j < 3; j++) {
        const a = turn * side + (2 * Math.PI * j) / 3;
        hydrogen.push(disc(x + 8.5 * Math.cos(a), y + 8.5 * Math.sin(a), 4));
      }
      nitrogen.push(disc(x, y, 6.5));
    }
    return { nitrogen, hydrogen };
  }
  const pair = (into: string[], x: number, y: number, a: number, apart: number, r: number) => {
    into.push(disc(x + apart * Math.cos(a), y + apart * Math.sin(a), r));
    into.push(disc(x - apart * Math.cos(a), y - apart * Math.sin(a), r));
  };
  pair(nitrogen, cx, cy, turn, 5, 6.5);
  for (const [j, [dx, dy]] of [[-23, -6] as const, [22, -13] as const, [20, 14] as const].entries()) {
    pair(hydrogen, cx + dx, cy + dy, -turn * 1.3 + j, 3.2, 4);
  }
  return { nitrogen, hydrogen };
}

/** Which portions are ammonia: `made` of them in a ring of places, `fallen` steps along. */
const isJoined = (k: number, made: number, fallen: number) =>
  (((k * 13 - fallen) % PORTIONS) + PORTIONS) % PORTIONS < made;

/** The gas over the iron at one moment. */
interface Moment {
  /** How long the gas is over the iron so far, s, and that of the whole pass. */
  passed_s: number;
  contact_s: number;
  /** The nitrogen and hydrogen turned so far, and what falls apart for each molecule made. */
  conversion: number;
  apart: number;
  /** The picture's own clock, and the portions that fell apart in it. */
  clock: number;
  fallen: number;
}

/**
 * The gas on its way over the iron: 32 portions, each one N₂ and three H₂ or two
 * NH₃, as many joined as the model says; above them how far the gas has come,
 * below them how fast ammonia is made and falls apart, the first bar always whole.
 */
export function GasView({ moment }: { moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.ammonia.scene.${key}`, o);
  const made = Math.round(PORTIONS * moment.conversion);
  const portions = Array.from({ length: PORTIONS }, (_, k) => {
    const joined = isJoined(k, made, moment.fallen);
    return { k, joined, ...atomsOf(k, joined, moment.clock) };
  });
  const along = SCENE.left + (moment.passed_s / moment.contact_s) * (SCENE.right - SCENE.left);
  const bars = [
    { key: "made", share: 1, y: SCENE.foot },
    { key: "apart", share: moment.apart, y: SCENE.foot + 18 },
  ];
  const [from, whole] = [150, 390];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ammonia.view_gas")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={17} className="fill-current">
        <text x={SCENE.left} y={20}>
          {s("time", {
            s: formatNumber(moment.passed_s, 2, locale),
            all: formatNumber(moment.contact_s, 2, locale),
          })}
        </text>
        <text x={SCENE.right} y={20} textAnchor="end">
          {s("share", { share: percentOf(shareOf(moment.conversion), locale) })}
        </text>
      </g>
      <line
        x1={SCENE.left}
        x2={SCENE.right}
        y1={SCENE.iron + 5}
        y2={SCENE.iron + 5}
        stroke="currentColor"
        strokeWidth={9}
        strokeDasharray="7 2"
        strokeOpacity={0.35}
      />
      <circle cx={along} cy={SCENE.iron + 5} r={7} fill={hue(AMMONIA_HUE)} stroke="currentColor" strokeWidth={1.5} />
      {portions
        .filter(({ joined }) => joined)
        .map(({ k }) => (
          <rect
            key={k}
            x={SCENE.left + SCENE.cell.w * (k % COLUMNS) + 2}
            y={SCENE.rows + SCENE.cell.h * Math.floor(k / COLUMNS) + 2}
            width={SCENE.cell.w - 4}
            height={SCENE.cell.h - 4}
            rx={8}
            fill={hue(AMMONIA_HUE)}
            fillOpacity={0.22}
            stroke={hue(AMMONIA_HUE)}
          />
        ))}
      <path d={portions.flatMap((p) => p.hydrogen).join("")} fill={hue(HYDROGEN_HUE)} />
      <path d={portions.flatMap((p) => p.nitrogen).join("")} fill={hue(NITROGEN_HUE)} />
      <g fontSize={16} className="fill-current">
        {bars.map(({ key, share, y }) => (
          <g key={key}>
            <text x={from - 8} y={y + 12} textAnchor="end">
              {s(key)}
            </text>
            <rect x={from} y={y} width={whole} height={12} fill="none" stroke="currentColor" strokeOpacity={0.4} />
            <rect x={from} y={y} width={whole * share} height={12} fill={hue(AMMONIA_HUE)} fillOpacity={0.8} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 196, left: 32, right: 310, base: 166, top: 24 };
/** The upper ends the axis of the share may have. */
const TOPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1] as const;
const heightOf = (top: number) => (share: number) => CHART.base - (share / top) * (CHART.base - CHART.top);
const warmthAt = (celsius: number) =>
  CHART.left + ((celsius - LEAST_C) / (MOST_C - LEAST_C)) * (CHART.right - CHART.left);
const WARMTHS = Array.from({ length: 81 }, (_, k) => LEAST_C + 5 * k);
const WARMTH_TICKS = [300, 400, 500, 600, 700] as const;

type Dot = readonly [x: number, y: number];
const line = (dots: readonly Dot[]) => dots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two axes with their words, the share's from 0 to `top`. */
function Axes({ along, ticks, top }: { along: string; ticks: readonly { x: number; text: string }[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = heightOf(top);
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      {[0, top / 2, top].map((share) => (
        <text key={share} x={CHART.left - 4} y={y(share) + 3} textAnchor="end">
          {formatNumber(100 * share, top < 0.02 ? 2 : top < 0.05 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={4} y={11}>
        {t("experiments.ammonia.chart.axis_share")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

/** The axis from 300 to 700 °C. */
function WarmthAxes({ top }: { top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <Axes
      along={t("experiments.ammonia.chart.axis_warmth")}
      ticks={WARMTH_TICKS.map((c) => ({ x: warmthAt(c), text: formatNumber(c, 0, locale) }))}
      top={top}
    />
  );
}

/** The most there can be, over the temperature, as far as it fits under `top`. */
function mostLine(atm: number, top: number) {
  const y = heightOf(top);
  return WARMTHS.map((c) => [c, equilibriumShare(c, atm)] as const)
    .filter(([, share]) => share <= top)
    .map(([c, share]): Dot => [warmthAt(c), y(share)]);
}
/** What a pass of `contactS` leaves, over the temperature. */
const passLine = (atm: number, contactS: number, top: number) =>
  WARMTHS.map((c): Dot => [warmthAt(c), heightOf(top)(shareAfter(c, atm, contactS))]);

/** One line of a legend at the top right: a stroke and its words. */
function Named({ row, text, colour, dashed = false }: { row: number; text: string; colour: string; dashed?: boolean }) {
  const y = CHART.top + 4 + 13 * row;
  return (
    <g fontSize={9} className="fill-current">
      <line
        x1={168}
        x2={184}
        y1={y}
        y2={y}
        stroke={colour}
        strokeWidth={2}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <text x={189} y={y + 3}>
        {text}
      </text>
    </g>
  );
}

/**
 * The ammonia over the temperature, at the reader's pressure and time: dashed the
 * most there can be, which falls with the heat, and full what is there after the
 * pass, a hill; the dot is the reader's temperature.
 */
export function WarmthView({ plant, share, best }: { plant: Plant; share: number; best: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { atm, contact_s } = plant;
  const { top, most, pass } = useMemo(() => {
    const need = Math.min(equilibriumShare(LEAST_C, atm), 4 * best);
    const top = TOPS.find((end) => end >= need) ?? 1;
    return { top, most: mostLine(atm, top), pass: passLine(atm, contact_s, top) };
  }, [atm, contact_s, best]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ammonia.view_warmth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WarmthAxes top={top} />
      <polyline points={line(most)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeDasharray="4 3" />
      <polyline points={line(pass)} fill="none" stroke={hue(AMMONIA_HUE)} strokeWidth={2.2} />
      <circle
        cx={warmthAt(plant.celsius)}
        cy={heightOf(top)(share)}
        r={4.5}
        fill={hue(AMMONIA_HUE)}
        stroke="currentColor"
      />
      <Named row={0} text={t("experiments.ammonia.chart.most")} colour="currentColor" dashed />
      <Named
        row={1}
        text={t("experiments.ammonia.chart.after", { s: formatNumber(contact_s, 2, locale) })}
        colour={hue(AMMONIA_HUE)}
      />
    </svg>
  );
}

/** The trick's three contact times, s, at its pressure. */
const TRICK = { atm: 200, times: [1, 0.2, 0.05], top: 0.4 } as const;

/**
 * The trick: at 200 atm the most there can be, and what three contact times leave,
 * each hill with its top marked: more time, a cooler best and more ammonia.
 */
export function TimesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = heightOf(TRICK.top);
  const { most, hills } = useMemo(
    () => ({
      most: mostLine(TRICK.atm, TRICK.top),
      hills: TRICK.times.map((contact_s) => {
        const { best_c, best_share } = figures({ celsius: 500, atm: TRICK.atm, contact_s });
        return { contact_s, best_c, best_share, dots: passLine(TRICK.atm, contact_s, TRICK.top) };
      }),
    }),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ammonia.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WarmthAxes top={TRICK.top} />
      <polyline points={line(most)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeDasharray="4 3" />
      <Named row={0} text={t("experiments.ammonia.chart.most")} colour="currentColor" dashed />
      {hills.map(({ contact_s, best_c, best_share, dots }, k) => (
        <g key={contact_s}>
          <polyline points={line(dots)} fill="none" stroke={hue(k + 2)} strokeWidth={2} />
          <circle cx={warmthAt(best_c)} cy={y(best_share)} r={3.6} fill={hue(k + 2)} stroke="currentColor" />
          <Named
            row={k + 1}
            text={t("experiments.ammonia.chart.hill", {
              s: formatNumber(contact_s, contact_s < 0.1 ? 2 : contact_s < 1 ? 1 : 0, locale),
              c: formatNumber(best_c, 0, locale),
            })}
            colour={hue(k + 2)}
          />
        </g>
      ))}
    </svg>
  );
}

/** Over the pressure, 10 to 1000 atm, each step to the right as many times as much. */
const PRESSURES = Array.from({ length: 61 }, (_, k) => 10 ** (1 + k / 30));
const MEASURED_RIGHT = 272;
const pressureAt = (atm: number) => CHART.left + 6 + ((Math.log10(atm) - 1) / 2) * (MEASURED_RIGHT - CHART.left - 6);

/** The equation against the measurements: the most ammonia over the pressure at four temperatures. */
export function MeasuredView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = heightOf(1);
  const curves = useMemo(
    () =>
      MEASURED.map(({ celsius }) =>
        PRESSURES.map((atm): Dot => [pressureAt(atm), heightOf(1)(equilibriumShare(celsius, atm))]),
      ),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ammonia.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        along={t("experiments.ammonia.chart.axis_pressure")}
        ticks={[10, 30, 100, 300, 1000].map((atm) => ({ x: pressureAt(atm), text: formatNumber(atm, 0, locale) }))}
        top={1}
      />
      {MEASURED.map(({ celsius, shares }, k) => (
        <g key={celsius}>
          <polyline points={line(curves[k])} fill="none" stroke={hue(k)} strokeWidth={1.6} />
          {shares.map(([atm, percent]) => (
            <circle key={atm} cx={pressureAt(atm)} cy={y(percent / 100)} r={2.8} fill={hue(k)} />
          ))}
          <text x={MEASURED_RIGHT + 5} y={curves[k][60][1] + 3} fontSize={9} className="fill-current">
            {formatNumber(celsius, 0, locale)} °C
          </text>
        </g>
      ))}
    </svg>
  );
}
