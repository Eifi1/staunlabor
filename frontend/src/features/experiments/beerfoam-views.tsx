/**
 * The drawings of the page of foam that falls by the clock: `FoamView`, `HalvesChart`.
 *
 * Apart from `beerfoam-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `beerfoam-sections.tsx` the text below it. The points are Leike's readings, every curve is the port's
 * (`simulate/beerfoam.ts`); only the bubbles are made up, as the caption says. Both are 360 wide, so their words stay
 * readable on a phone.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEERS, bestHalfS, heightCm, SECONDS, TIME_S, type Beer, type Setup } from "./simulate/beerfoam";
import { STAGE, VIEW_FRAME } from "./stage";

const CURVE_HUE = 2;
const FONT = 11;
const WIDTH = 360;

/** The mug and the chart on one scale: a centimetre is `cm` high in both and as wide in the mug, 7.2 cm across inside. The
 *  beer's surface is the chart's naught. */
const VIEW = { height: 262, base: 196, cm: 9.2, mugLeft: 20, mugRight: 86, mugTop: 22, mugFloor: 250 };
const PLOT = { left: 128, right: 346, top: 30 };
/** The foam and the beer keep their colours in the dark, as things do. */
const FOAM = "#fbf3df";
const BUBBLE = "#a8874a";
const BEER = "#d99a2b";
/** The bubbles drawn: how many at first, their radius at first and at the end. */
const BUBBLES = { count: 150, from: 2, to: 5 };

const minutesX = (s: number, left = PLOT.left) => left + (s / TIME_S[1]) * (PLOT.right - left);
const cmY = (cm: number) => VIEW.base - cm * VIEW.cm;
const MINUTES = [0, 1, 2, 3, 4, 5, 6] as const;

/** Bubbles scattered evenly over the foam (two irrational steps), each in its place; fewer and larger as time goes by. */
function Bubbles({ setup }: { setup: Setup }) {
  const part = setup.time_s / TIME_S[1];
  const r = BUBBLES.from + (BUBBLES.to - BUBBLES.from) * part;
  const top = cmY(heightCm(setup, setup.time_s));
  const count = Math.round(BUBBLES.count * (1 - 0.7 * part));
  const width = VIEW.mugRight - VIEW.mugLeft - 2 * r;
  return Array.from({ length: count }, (_, i) => {
    const y = VIEW.base - r - ((i * 0.5698402909980532) % 1) * 17 * VIEW.cm;
    if (y - r < top) return null;
    const x = VIEW.mugLeft + r + ((i * 0.7548776662466927) % 1) * width;
    return (
      <circle
        key={i}
        cx={x.toFixed(1)}
        cy={y.toFixed(1)}
        r={r.toFixed(2)}
        fill="none"
        stroke={BUBBLE}
        strokeWidth={0.8}
      />
    );
  });
}

function Mug({ setup }: { setup: Setup }) {
  const { mugLeft, mugRight, mugTop, mugFloor, base } = VIEW;
  const top = cmY(heightCm(setup, setup.time_s));
  return (
    <g>
      <rect x={mugLeft} y={base} width={mugRight - mugLeft} height={mugFloor - base} fill={BEER} />
      <rect x={mugLeft} y={top} width={mugRight - mugLeft} height={base - top} fill={FOAM} />
      <Bubbles setup={setup} />
      <path
        d={`M${mugLeft - 2},${mugTop} V${mugFloor + 2} H${mugRight + 2} V${mugTop}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <path
        d={`M${mugLeft - 2},90 H8 Q5,90 5,93 V197 Q5,200 8,200 H${mugLeft - 2}`}
        fill="none"
        stroke="currentColor"
      />
    </g>
  );
}

/** One reading with its error, as a bar through it. */
function Reading({ x, y, low, high, fill }: { x: number; y: number; low: number; high: number; fill: string }) {
  return (
    <g>
      <line x1={x} y1={low} x2={x} y2={high} stroke="currentColor" strokeWidth={1.2} />
      <circle cx={x} cy={y} r={3} fill={fill} />
    </g>
  );
}

/** Where the law has halved the foam, once, twice and three times; the straight line has a half and an end. */
function marksOf(setup: Setup) {
  const marks =
    setup.law === "halves"
      ? [
          { s: setup.half_s, text: "1/2" },
          { s: 2 * setup.half_s, text: "1/4" },
          { s: 3 * setup.half_s, text: "1/8" },
        ]
      : [
          { s: setup.half_s, text: "1/2" },
          { s: 2 * setup.half_s, text: "0" },
        ];
  return marks.filter(({ s }) => s <= TIME_S[1]);
}

function TimeAxis({ base, name, left }: { base: number; name: string; left?: number }) {
  const locale = useLocale();
  return (
    <g fontSize={FONT} className="fill-current">
      {MINUTES.map((m) => (
        <text key={m} x={minutesX(60 * m, left)} y={base + 16} textAnchor="middle">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={PLOT.right} y={base + 32} textAnchor="end">
        {name}
      </text>
    </g>
  );
}

/** The mug with its foam at the moment looked at, and beside it, on the same scale, the readings and the law's curve. */
export function FoamView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.beerfoam.chart.${key}`);
  const [heights, errors] = BEERS[setup.beer];
  const now = { x: minutesX(setup.time_s), y: cmY(heightCm(setup, setup.time_s)) };
  const curve = Array.from({ length: 121 }, (_, i) => 3 * i)
    .map((s) => `${minutesX(s).toFixed(1)},${cmY(heightCm(setup, s)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.beerfoam.view_foam")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Mug setup={setup} />
      {[0, 5, 10, 15].map((cm) => (
        <g key={cm}>
          <line
            x1={PLOT.left}
            y1={cmY(cm)}
            x2={PLOT.right}
            y2={cmY(cm)}
            stroke="currentColor"
            strokeOpacity={cm ? 0.2 : 1}
          />
          <text x={PLOT.left - 6} y={cmY(cm) + 4} fontSize={FONT} textAnchor="end" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={PLOT.left} y1={PLOT.top} x2={PLOT.left} y2={VIEW.base} stroke="currentColor" />
      <text x={100} y={13} fontSize={FONT} className="fill-current">
        {c("height")}
      </text>
      <TimeAxis base={VIEW.base} name={c("time")} />
      {marksOf(setup).map(({ s, text }) => (
        <g key={text}>
          <line
            x1={minutesX(s)}
            y1={PLOT.top + 2}
            x2={minutesX(s)}
            y2={VIEW.base}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="2 3"
          />
          <text x={minutesX(s)} y={PLOT.top - 2} fontSize={FONT} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.5} />
      {SECONDS.map((s, i) => (
        <Reading
          key={s}
          x={minutesX(s)}
          y={cmY(heights[i])}
          low={cmY(heights[i] - errors[i])}
          high={cmY(heights[i] + errors[i])}
          fill="currentColor"
        />
      ))}
      {/* From the foam's top across to the curve; it leaves out the axis' figures. */}
      <g stroke={hue(CURVE_HUE)} strokeWidth={1.5} strokeDasharray="4 3">
        <line x1={VIEW.mugRight + 4} y1={now.y} x2={100} y2={now.y} />
        <line x1={PLOT.left} y1={now.y} x2={now.x} y2={now.y} />
      </g>
      <circle cx={now.x} cy={now.y} r={6} fill={hue(CURVE_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The three beers on a height axis on which every halving is one equal step down; no mug stands beside it. */
const LOG = { left: 40, height: 246, top: 46, base: 200, highest: 20, lowest: 0.4 };
const logY = (cm: number) =>
  LOG.base -
  (Math.log(Math.max(LOG.lowest, cm) / LOG.lowest) / Math.log(LOG.highest / LOG.lowest)) * (LOG.base - LOG.top);
const THREE: readonly { beer: Beer; hue: number; at: number; dash?: string }[] = [
  { beer: "erdinger", hue: 2, at: 40 },
  { beer: "augustiner", hue: 4, at: 140, dash: "7 3" },
  { beer: "budvar", hue: 1, at: 250, dash: "2 3" },
];

/** All readings with the best law of halves through each beer, straight on this axis. */
export function HalvesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.beerfoam.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${LOG.height}`}
      role="img"
      aria-label={t("experiments.beerfoam.view_halves")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={13} fontSize={FONT} className="fill-current">
        {c("height")}
      </text>
      {[0.5, 1, 2, 4, 8, 16].map((cm) => (
        <g key={cm}>
          <line x1={LOG.left} y1={logY(cm)} x2={PLOT.right} y2={logY(cm)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={LOG.left - 6} y={logY(cm) + 4} fontSize={FONT} textAnchor="end" className="fill-current">
            {formatNumber(cm, cm < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <line x1={LOG.left} y1={LOG.top} x2={LOG.left} y2={LOG.base} stroke="currentColor" />
      <line x1={LOG.left} y1={LOG.base} x2={PLOT.right} y2={LOG.base} stroke="currentColor" />
      <TimeAxis base={LOG.base} name={c("time")} left={LOG.left} />
      {THREE.map(({ beer, hue: index, at, dash }) => {
        const setup: Setup = { beer, law: "halves", half_s: bestHalfS(beer, "halves"), time_s: 0 };
        const [heights, errors] = BEERS[beer];
        return (
          <g key={beer}>
            <line x1={at} y1={29} x2={at + 16} y2={29} stroke={hue(index)} strokeWidth={2.5} strokeDasharray={dash} />
            <text x={at + 20} y={33} fontSize={FONT} className="fill-current">
              {t(`experiments.beerfoam.play.beer_${beer}`)}
            </text>
            <line
              x1={LOG.left}
              y1={logY(heightCm(setup, 0))}
              x2={PLOT.right}
              y2={logY(heightCm(setup, TIME_S[1]))}
              stroke={hue(index)}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            {SECONDS.map((s, i) => (
              <Reading
                key={s}
                x={minutesX(s, LOG.left)}
                y={logY(heights[i])}
                low={logY(heights[i] - errors[i])}
                high={logY(heights[i] + errors[i])}
                fill={hue(index)}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
