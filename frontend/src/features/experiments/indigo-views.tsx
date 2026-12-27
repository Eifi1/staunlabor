/**
 * The drawings of the trousers that turn blue in the air: `VatView` (the trousers over the vat and the colour after every dip),
 * `YarnView` (one thread cut across, the blue border on its way in, and what wear takes off) and `DipsChart` (short dips add up,
 * long ones do not).
 *
 * Apart from `indigo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `indigo-sections.tsx` the text below it. Every colour and number drawn is the port's (`simulate/indigo.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, type Rgb } from "./simulate/colour";
import { figures, LONG_DIPS, MOST_DIPS, YARN_UM, type IndigoFigures, type Moment, type Vat } from "./simulate/indigo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The vat's yellow-green, undyed cotton and the outline, the same by day and night; the chart's hue for short dips. */
const LIQUID = "#c9c65a";
const BLUE_HUE = 0;
const COTTON = "#ffffff";
const INK = "#222022";

/** The scene in its own units: the beam, the tank and its surface, the trousers hung up and how far they go down. */
const SCENE = { width: 400, height: 300, beam: 16 };
const TANK = { left: 30, right: 250, rim: 156, surface: 172, floor: 288 };
const TROUSERS = { x: 140, top: 48, down: 132 };
const LEGS = "M-24,0 H24 L30,30 L32,96 H8 L2,42 H-2 L-8,96 H-32 L-30,30 Z";
/** The colours after each dip: four beside one another. */
const LADDER = { x: 264, y: 134, step: 31, row: 48, side: 24, across: 4 };

/** The trousers on their two lines, the knees worn once they are finished. */
function Trousers({ fill, knees, y }: { fill: string; knees: string | null; y: number }) {
  const { x } = TROUSERS;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M-18,2 V${SCENE.beam - y} M18,2 V${SCENE.beam - y}`} stroke="currentColor" strokeWidth={1.5} />
      <path d={LEGS} fill={fill} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M-25,9 H25 M0,9 V28" fill="none" stroke={INK} strokeWidth={1} />
      {knees && (
        <g fill={knees}>
          <ellipse cx={-19} cy={62} rx={8} ry={12} />
          <ellipse cx={19} cy={62} rx={8} ry={12} />
        </g>
      )}
    </g>
  );
}

/** The colour the cotton has after every dip, those still to come empty. */
function Ladder({ vat, done }: { vat: Vat; done: number }) {
  const locale = useLocale();
  const colours = useMemo(
    () => Array.from({ length: vat.dips }, (_, i) => css(figures({ ...vat, dips: i + 1 }).colour)),
    [vat],
  );
  return (
    <g>
      {colours.map((colour, i) => {
        const x = LADDER.x + (i % LADDER.across) * LADDER.step;
        const y = LADDER.y + Math.floor(i / LADDER.across) * LADDER.row;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={LADDER.side}
              height={LADDER.side}
              rx={3}
              fill={i < done ? colour : "none"}
              stroke="currentColor"
              strokeDasharray={i < done ? undefined : "3 3"}
            />
            <text x={x + LADDER.side / 2} y={y + 38} fontSize={12} textAnchor="middle" className="fill-current">
              {formatNumber(i + 1, 0, locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The trousers over the vat: yellow as they come out, blue in the air, darker with every dip. `sunk` is 1 in the vat. */
export function VatView({ vat, now, shown, sunk }: { vat: Vat; now: Moment; shown: IndigoFigures; sunk: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.indigo.scene.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const finished = now.phase === "done";
  const tank = { x: TANK.left, y: TANK.surface, width: TANK.right - TANK.left, height: TANK.floor - TANK.surface };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.indigo.view_vat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={50} x2={230} y1={SCENE.beam} y2={SCENE.beam} stroke="currentColor" strokeWidth={4} />
      <rect {...tank} fill={LIQUID} />
      <Trousers
        fill={css(now.colour)}
        knees={finished && shown.bare > 0 ? css(shown.worn_colour) : null}
        y={TROUSERS.top + TROUSERS.down * sunk}
      />
      <rect {...tank} fill={LIQUID} fillOpacity={0.45} />
      <path
        d={`M${TANK.left},${TANK.rim} V${TANK.floor} H${TANK.right} V${TANK.rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <g className="fill-current">
        <text x={LADDER.x} y={34} fontSize={14} fontWeight={600}>
          {p("round", { which: n(now.dip), of: n(vat.dips) })}
        </text>
        <text x={LADDER.x} y={56} fontSize={14}>
          {p(now.phase)}
        </text>
        {now.phase === "air" && (
          <text x={LADDER.x} y={78} fontSize={14}>
            {p("turned", { pc: n(100 * now.turned) })}
          </text>
        )}
        <text x={LADDER.x} y={LADDER.y - 10} fontSize={12}>
          {p("ladder")}
        </text>
      </g>
      <Ladder vat={vat} done={finished ? vat.dips : now.dip - 1} />
    </svg>
  );
}

/** The thread in its own units: its middle, its radius, and the legend beside it. */
const YARN = { width: 360, height: 236, x: 124, y: 120, r: 96, legend: 234 };
const SQUARE = 16;

/** One thread cut across: the ring the dye reaches, blue from outside in, and the flat that wear leaves. */
export function YarnView({ vat, now }: { vat: Vat; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.indigo.yarn.${key}`);
  const r = (depth: number) => (YARN.r * (YARN_UM - depth)) / YARN_UM;
  const worn = now.phase === "done" ? vat.wear_um : 0;
  const cut = YARN.y - r(worn);
  const rows: { key: string; fill: Rgb | null; note?: string }[] = [
    { key: "blue", fill: now.outside, note: `${formatNumber(now.front_um, 0, locale)} µm` },
    { key: "yellow", fill: now.inside },
    { key: "core", fill: null },
  ];
  const drawn = rows.filter(
    ({ key }) => key === "core" || (key === "blue" ? now.phase !== "dip" : now.phase !== "done" && now.turned < 1),
  );
  return (
    <svg
      viewBox={`0 0 ${YARN.width} ${YARN.height}`}
      role="img"
      aria-label={t("experiments.indigo.view_yarn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke={INK} strokeWidth={1}>
        <circle cx={YARN.x} cy={YARN.y} r={YARN.r} fill={css(now.phase === "dip" ? now.inside : now.outside)} />
        {now.phase === "air" && now.turned < 1 && (
          <circle cx={YARN.x} cy={YARN.y} r={r(now.front_um)} fill={css(now.inside)} />
        )}
        {vat.ring_um < YARN_UM && <circle cx={YARN.x} cy={YARN.y} r={r(vat.ring_um)} fill={COTTON} />}
      </g>
      {worn > 0 && (
        <g>
          <rect
            x={YARN.x - YARN.r - 2}
            y={YARN.y - YARN.r - 2}
            width={2 * YARN.r + 4}
            height={cut - YARN.y + YARN.r + 2}
            fill="var(--bg-surface-2)"
          />
          <circle cx={YARN.x} cy={YARN.y} r={YARN.r} fill="none" stroke="currentColor" strokeDasharray="4 4" />
          <line x1={YARN.x - YARN.r} x2={YARN.x + YARN.r} y1={cut} y2={cut} stroke="currentColor" strokeWidth={2} />
        </g>
      )}
      <g fontSize={13} className="fill-current">
        {now.phase === "air" && now.turned < 1 && (
          <g textAnchor="middle">
            <text x={YARN.x} y={17}>
              O₂
            </text>
            <text x={14} y={YARN.y + 4}>
              O₂
            </text>
            <text x={YARN.x} y={231}>
              O₂
            </text>
          </g>
        )}
        {drawn.map(({ key, fill, note }, i) => (
          <g key={key} transform={`translate(${YARN.legend} ${54 + 48 * i})`}>
            <rect width={SQUARE} height={SQUARE} rx={2} fill={fill ? css(fill) : COTTON} stroke="currentColor" />
            <text x={SQUARE + 6} y={13}>
              {p(key)}
            </text>
            {note && (
              <text x={SQUARE + 6} y={30}>
                {note}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The chart in its own units, up to twelve dips and twelve times one dip's dye. */
const CHART = { width: 360, height: 240, left: 36, right: 340, top: 32, bottom: 190 };
const TICKS = [0, 4, 8, 12] as const;
const SHORT: Vat = { dips: 1, dip_s: 10, air_s: 60, bath_g_l: 2, ring_um: 100, wear_um: 0 };
const LONG: Vat = { ...SHORT, dip_s: 1800 };

/** The dye after so many dips, as a multiple of one dip's. */
function timesOne(vat: Vat, dips: number): number {
  const found = figures({ ...vat, dips });
  return found.shade / found.shade_once;
}

/** Dips of ten seconds, dips of half an hour, and a fabric measured after one to four such long ones. */
export function DipsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.indigo.chart.${key}`);
  const { left, right, top, bottom } = CHART;
  const x = (dips: number) => left + (dips / MOST_DIPS) * (right - left);
  const y = (times: number) => bottom - (times / MOST_DIPS) * (bottom - top);
  const curves = useMemo(
    () => [SHORT, LONG].map((vat) => [0, ...Array.from({ length: MOST_DIPS }, (_, i) => timesOne(vat, i + 1))]),
    [],
  );
  const line = (curve: number[]) => curve.map((times, dips) => `${x(dips)},${y(times)}`).join(" ");
  const [short, long] = curves;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.indigo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${bottom} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline points={line(short)} fill="none" stroke={hue(BLUE_HUE)} strokeWidth={2.5} />
      <polyline points={line(long)} fill="none" stroke="currentColor" strokeWidth={2.5} strokeDasharray="6 4" />
      {LONG_DIPS.map((shade, i) => (
        <circle key={i} cx={x(i + 1)} cy={y(shade / LONG_DIPS[0])} r={4} fill={COTTON} stroke={INK} strokeWidth={2} />
      ))}
      <g fontSize={13} className="fill-current">
        {TICKS.map((tick) => (
          <g key={tick}>
            <text x={x(tick)} y={bottom + 18} textAnchor="middle">
              {formatNumber(tick, 0, locale)}
            </text>
            {tick > 0 && (
              <text x={left - 8} y={y(tick) + 4} textAnchor="end">
                {formatNumber(tick, 0, locale)}
              </text>
            )}
          </g>
        ))}
        <text x={left - 24} y={16}>
          {p("times")}
        </text>
        <text x={(left + right) / 2} y={bottom + 40} textAnchor="middle">
          {p("dips")}
        </text>
        <text x={x(8.2)} y={y(9.2)} textAnchor="end">
          {p("short")}
        </text>
        <text x={right} y={y(long[MOST_DIPS]) - 10} textAnchor="end">
          {p("long")}
        </text>
      </g>
    </svg>
  );
}
