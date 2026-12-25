/**
 * The drawings of the page "The one red thing pops out": `FieldView` (the letters, and where the model
 * looks), `TimesView` (the model's times over the number of things, with the visitor's own on them) and
 * `MeasuredView` (what Treisman and Gelade measured).
 *
 * Apart from `findred-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number
 * drawn is the port's (`simulate/findred.ts`) or the visitor's own time.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CARDS,
  COLOUR_THERE,
  COLUMNS,
  JOINED_GONE,
  JOINED_THERE,
  MOST_THINGS,
  ROWS,
  SIZES,
  figures,
  type Answer,
  type Search,
  type SearchFigures,
  type Thing,
} from "./simulate/findred";
import { STAGE, VIEW_FRAME } from "./stage";

const THERE_HUE = 2;
const GONE_HUE = 4;
const COLOUR_HUE = 1;

/** The field is dark in both appearances, so that red and blue stand out alike. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";
const RED = "#ff5a52";
const BLUE = "#4f9dff";

/** The field in its own units: a place's width and height, the margin, how far a letter may stand off its
 *  place's middle, half a letter, and the ring round it. */
const FIELD = { cellW: 44, cellH: 42, pad: 4, shiftX: 6, shiftY: 5, half: 9, ring: 15 } as const;
const FIELD_W = COLUMNS * FIELD.cellW + 2 * FIELD.pad;
const FIELD_H = ROWS * FIELD.cellH + 2 * FIELD.pad;

const LETTER_T = `M${-FIELD.half},${-FIELD.half} H${FIELD.half} M0,${-FIELD.half} V${FIELD.half}`;
const LETTER_L = `M${-FIELD.half},${-FIELD.half} V${FIELD.half} H${FIELD.half}`;

function middleOf({ place, dx, dy }: Thing): [x: number, y: number] {
  return [
    FIELD.pad + ((place % COLUMNS) + 0.5) * FIELD.cellW + dx * FIELD.shiftX,
    FIELD.pad + (Math.floor(place / COLUMNS) + 0.5) * FIELD.cellH + dy * FIELD.shiftY,
  ];
}

/**
 * The field: red and blue letters lying any way round; `null` for the moment before it, a cross to look
 * at. `seen` are the things already looked at (thin rings), `at` the one looked at now, or the T found.
 */
export function FieldView({
  things,
  seen = [],
  at = null,
}: {
  things: readonly Thing[] | null;
  seen?: readonly number[];
  at?: number | null;
}) {
  const { t } = useTranslation();
  const ring = (index: number, now: boolean) => {
    const thing = things?.[index];
    if (!thing) return null;
    const [cx, cy] = middleOf(thing);
    return (
      <circle
        key={now ? "at" : index}
        data-testid={now ? "at" : "seen"}
        cx={cx}
        cy={cy}
        r={FIELD.ring}
        fill="none"
        stroke={PRINT}
        strokeWidth={now ? 3 : 1}
        strokeOpacity={now ? 1 : 0.5}
      />
    );
  };
  return (
    <svg
      viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
      role="img"
      aria-label={t("experiments.findred.view_field")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={FIELD_W} height={FIELD_H} fill={PAPER} />
      {things === null && (
        <path
          data-testid="cross"
          d={`M${FIELD_W / 2 - 8},${FIELD_H / 2} h16 M${FIELD_W / 2},${FIELD_H / 2 - 8} v16`}
          stroke={PRINT}
          strokeWidth={2}
        />
      )}
      {things?.map((thing) => {
        const [x, y] = middleOf(thing);
        return (
          <path
            key={thing.place}
            data-testid={thing.target ? "target" : undefined}
            d={thing.target ? LETTER_T : LETTER_L}
            transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${thing.turn * 90})`}
            fill="none"
            stroke={thing.red ? RED : BLUE}
            strokeWidth={4.5}
          />
        );
      })}
      {seen.map((index) => ring(index, false))}
      {at !== null && ring(at, true)}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const PLOT = { width: 400, left: 36, right: 364, height: 186 } as const;

/** Two axes: seconds up, things or letters across. `top` is where the plot begins under its legend. */
function Axes({
  top,
  most,
  ticks,
  x,
  name,
  children,
}: {
  top: number;
  /** The highest time, seconds. */
  most: number;
  ticks: readonly number[];
  x: (things: number) => number;
  name: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const foot = top + PLOT.height;
  const step = most > 4 ? 2 : most > 2.5 ? 1 : 0.5;
  const rows = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <>
      <text x={6} y={14} fontSize={11} className="fill-current">
        {t("experiments.findred.chart.time")}
      </text>
      {rows.map((s) => {
        const y = foot - (s / most) * PLOT.height;
        return (
          <g key={s}>
            <line x1={PLOT.left} y1={y} x2={PLOT.right} y2={y} stroke="currentColor" opacity={s === 0 ? 1 : 0.2} />
            <text x={PLOT.left - 6} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {formatNumber(s, step < 1 ? 1 : 0, locale)}
            </text>
          </g>
        );
      })}
      {ticks.map((things) => (
        <text key={things} x={x(things)} y={foot + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {String(things)}
        </text>
      ))}
      <text x={PLOT.right} y={foot + 32} fontSize={11} textAnchor="end" className="fill-current">
        {name}
      </text>
      {children}
    </>
  );
}

/** A line's sample and its name, one under another. */
function Legend({ row, colour, dash, name }: { row: number; colour: string; dash?: string; name: string }) {
  const y = 28 + row * 16;
  return (
    <g>
      <line x1={PLOT.left} y1={y} x2={PLOT.left + 26} y2={y} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
      <text x={PLOT.left + 34} y={y + 4} fontSize={12} className="fill-current">
        {name}
      </text>
    </g>
  );
}

const GONE_DASH = "7 4";

/** The mean time of the right answers at each size of the visitor's run. */
function means(answers: readonly Answer[], there: boolean): { things: number; ms: number }[] {
  return SIZES.flatMap((things) => {
    const times = answers.filter((a) => a.right && a.there === there && a.things === things).map((a) => a.ms);
    return times.length > 0 ? [{ things, ms: times.reduce((a, b) => a + b, 0) / times.length }] : [];
  });
}

/**
 * The model's mean time over the number of things, with a T and without, the band from its soonest to
 * its latest find, and the visitor's own mean times. The upright axis fits the slowest search at this
 * length of a look, whatever the colours, so that the slopes can be compared.
 */
export function TimesView({ search, mine }: { search: Search; mine: readonly Answer[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [there, gone] = [hue(THERE_HUE), hue(GONE_HUE)];
  const top = 62;
  const foot = top + PLOT.height;
  const most = Math.ceil((search.start_ms + search.look_ms * MOST_THINGS) / 1000);
  const x = (things: number) => PLOT.left + (things / MOST_THINGS) * (PLOT.right - PLOT.left);
  const y = (ms: number) => foot - Math.min(1, ms / 1000 / most) * PLOT.height;
  const rows = Array.from({ length: MOST_THINGS - 1 }, (_, k) => {
    const things = k + 2;
    return { things, shown: figures({ ...search, things }) };
  });
  const points = (of: (shown: SearchFigures) => number) =>
    rows.map(({ things, shown }) => `${x(things).toFixed(1)},${y(of(shown)).toFixed(1)}`);
  const band = [...points((f) => f.latest_ms), ...points((f) => f.soonest_ms).reverse()].join(" ");
  const now = figures(search);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${foot + 40}`}
      role="img"
      aria-label={t("experiments.findred.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes top={top} most={most} ticks={[0, 12, 24, 36, 48]} x={x} name={t("experiments.findred.chart.things")}>
        <polygon points={band} fill={there} opacity={0.18} />
        <polyline points={points((f) => f.there_ms).join(" ")} fill="none" stroke={there} strokeWidth={3} />
        <polyline
          points={points((f) => f.gone_ms).join(" ")}
          fill="none"
          stroke={gone}
          strokeWidth={3}
          strokeDasharray={GONE_DASH}
        />
        <line x1={x(search.things)} y1={top} x2={x(search.things)} y2={foot} stroke="currentColor" opacity={0.5} />
        <circle cx={x(search.things)} cy={y(now.there_ms)} r={5} fill={there} />
        {[true, false].map((kind) =>
          means(mine, kind).map(({ things, ms }) => (
            <rect
              key={`${kind}-${things}`}
              data-testid="mine"
              x={x(things) - 5}
              y={y(ms) - 5}
              width={10}
              height={10}
              fill={kind ? there : "var(--bg-surface-2)"}
              stroke={kind ? "currentColor" : gone}
              strokeWidth={kind ? 1 : 2.5}
            />
          )),
        )}
      </Axes>
      <Legend row={0} colour={there} name={t("experiments.findred.chart.there")} />
      <Legend row={1} colour={gone} dash={GONE_DASH} name={t("experiments.findred.chart.gone")} />
    </svg>
  );
}

/** Treisman and Gelade's lines of 1980 over the letters on a card, each with its time at thirty. */
export function MeasuredView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = 78;
  const foot = top + PLOT.height;
  const most = 2.5;
  const last = CARDS[CARDS.length - 1];
  const x = (letters: number) => PLOT.left + (letters / last) * (PLOT.right - PLOT.left);
  const lines = [
    { key: "joined_gone", line: JOINED_GONE, colour: hue(GONE_HUE), dash: GONE_DASH },
    { key: "joined_there", line: JOINED_THERE, colour: hue(THERE_HUE), dash: undefined },
    { key: "colour_there", line: COLOUR_THERE, colour: hue(COLOUR_HUE), dash: undefined },
  ];
  const y = ([start, slope]: readonly number[], letters: number) =>
    foot - ((start + slope * letters) / 1000 / most) * PLOT.height;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${foot + 40}`}
      role="img"
      aria-label={t("experiments.findred.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes top={top} most={most} ticks={CARDS} x={x} name={t("experiments.findred.chart.letters")}>
        {lines.map(({ key, line, colour, dash }) => (
          <g key={key}>
            <line
              x1={x(CARDS[0])}
              y1={y(line, CARDS[0])}
              x2={x(last)}
              y2={y(line, last)}
              stroke={colour}
              strokeWidth={3}
              strokeDasharray={dash}
            />
            <text x={PLOT.right + 5} y={y(line, last) + 4} fontSize={12} className="fill-current">
              {`${formatNumber((line[0] + line[1] * last) / 1000, 1, locale)} s`}
            </text>
          </g>
        ))}
      </Axes>
      {lines.map(({ key, colour, dash }, row) => (
        <Legend key={key} row={row} colour={colour} dash={dash} name={t(`experiments.findred.trick.${key}`)} />
      ))}
    </svg>
  );
}
