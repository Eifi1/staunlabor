/**
 * The drawings of the candle on the balance: `SceneView` (the candle in the
 * open, under a catcher or a glass, beside it the balance over the time or the
 * oxygen left) and `TrickView` (a gram of wax and what it becomes, atom by atom).
 *
 * Apart from `candle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `candle-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/candle.ts`); how many molecules rise is this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_OXYGEN, CANDLE, perGram, type Candle, type CandleFigures, type Way } from "./simulate/candle";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the balance on the left, the chart on the right. */
const SCENE = { width: 400, height: 284, left: 226, right: 388, top: 30, foot: 240 };
/** The balance's pan and body, the candle on it, the catcher over it. */
const PAN = { x: 96, y: 222, half: 62 };
const WICK = 7;
const TALLEST = 96;
const CATCHER = { top: 34, foot: 62, half: 40 };
const GLASS = { top: 46, half: 50 };
const LINE_HUE = 0;
const OTHER_HUE = 1;
/** Carbon, hydrogen and oxygen, in every drawing the same. */
const ATOM_HUES = { carbon: 3, hydrogen: 2, oxygen: 1 } as const;

/** A change of weight with its sign, a true minus and nothing before a naught. */
function signed(value: number, digits: number, locale: string): string {
  const text = formatNumber(value, digits, locale);
  return Number(value.toFixed(digits)) > 0 ? `+${text}` : text;
}

/** Digits a weight needs: a closed glass deals in hundredths of a gram. */
const digitsOf = (way: Way) => (way === "closed" ? 3 : 2);

/** How far the fumes have risen, 0 to 1, for each of the molecules drawn; no clock of their own, so a pause holds them. */
const RISING = Array.from({ length: 8 }, (_, i) => ({
  start: i / 8,
  side: ((i * 5) % 8) / 3.5 - 1,
  water: i % 2 === 1,
}));

/** Two atoms to either side of a third: carbon dioxide straight, water bent. */
function Molecule({ x, y, water }: { x: number; y: number; water: boolean }) {
  const hue = useChartHue();
  const [middle, outer] = water ? [ATOM_HUES.oxygen, ATOM_HUES.hydrogen] : [ATOM_HUES.carbon, ATOM_HUES.oxygen];
  const drop = water ? 2.6 : 0;
  return (
    <g>
      <circle cx={x - 4} cy={y + drop} r={water ? 2 : 2.8} fill={hue(outer)} />
      <circle cx={x + 4} cy={y + drop} r={water ? 2 : 2.8} fill={hue(outer)} />
      <circle cx={x} cy={y} r={water ? 2.8 : 2.4} fill={hue(middle)} />
    </g>
  );
}

/** The fumes: up and away in the open, up into the catcher, or about under the glass. */
function Fumes({ way, wick, phase }: { way: Way; wick: number; phase: number }) {
  const top = { open: 26, caught: CATCHER.foot + 6, closed: GLASS.top + 12 }[way];
  const spread = { open: 44, caught: 26, closed: 34 }[way];
  const from = wick - 26;
  return (
    <g>
      {RISING.map(({ start, side, water }) => {
        const way01 = (start + phase) % 1;
        const x = PAN.x + side * spread * way01;
        return <Molecule key={start} x={x} y={from - way01 * (from - top)} water={water} />;
      })}
    </g>
  );
}

/** What stands round the candle: nothing, the catcher on its two posts, filling up, or the glass. */
function Around({ way, share }: { way: Way; share: number }) {
  const { x, y } = PAN;
  if (way === "open") return null;
  if (way === "closed") {
    const { top, half } = GLASS;
    return (
      <path
        d={`M${x - half},${y} V${top + 30} Q${x - half},${top} ${x},${top} Q${x + half},${top} ${x + half},${top + 30} V${y} Z`}
        className="fill-current"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={2}
      />
    );
  }
  const { top, foot, half } = CATCHER;
  const full = share * (foot - top);
  return (
    <g>
      <rect x={x - half} y={foot - full} width={2 * half} height={full} className="fill-current" fillOpacity={0.3} />
      <path
        d={`M${x - half},${y} V${top} H${x + half} V${y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        data-testid="catcher"
      />
      <line x1={x - half} y1={foot} x2={x + half} y2={foot} stroke="currentColor" strokeDasharray="4 3" />
    </g>
  );
}

/** The balance with its reading, the candle as tall as what is left of it, the flame while it burns. */
function Balance({ candle, shown, phase }: { candle: Candle; shown: CandleFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y, half } = PAN;
  const tall = (shown.left_g / CANDLE[1]) * TALLEST;
  const wick = y - tall - WICK;
  const digits = digitsOf(candle.way);
  const lit = !shown.out && candle.time_s > 0;
  const grams = (value: number) => formatNumber(value, digits, locale);
  return (
    <g>
      <text x={x} y={18} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.candle.scene.fumes", { co2: grams(shown.co2_g), water: grams(shown.water_g) })}
      </text>
      <Around way={candle.way} share={shown.burnt_g / candle.candle_g} />
      <rect x={x - 11} y={y - tall} width={22} height={tall} rx={2} className="fill-current" fillOpacity={0.45} />
      {tall > 0 && <line x1={x} y1={y - tall} x2={x} y2={wick} stroke="currentColor" strokeWidth={1.5} />}
      {lit && (
        <g>
          <path
            d={`M${x},${wick - 24} C${x + 9},${wick - 10} ${x + 7},${wick + 3} ${x},${wick + 3} C${x - 7},${wick + 3} ${x - 9},${wick - 10} ${x},${wick - 24} Z`}
            fill="#f6b73c"
            data-testid="flame"
          />
          <Fumes way={candle.way} wick={wick} phase={phase} />
        </g>
      )}
      <line x1={x - half} y1={y} x2={x + half} y2={y} stroke="currentColor" strokeWidth={3} />
      <path
        d={`M${x - half + 6},${y + 6} H${x + half - 6} L${x + half},${y + 40} H${x - half} Z`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text
        x={x}
        y={y + 29}
        fontSize={17}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        data-testid="reading"
      >
        {`${signed(shown.shown_g, digits, locale)} g`}
      </text>
      <text x={x} y={y + 55} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.candle.scene.balance")}
      </text>
    </g>
  );
}

/** The step of a scale that has at most `most` steps up to `reach`: 1, 2 or 5 times a power of ten. */
function niceStep(reach: number, most: number): number {
  const power = 10 ** Math.floor(Math.log10(reach / most));
  return [1, 2, 5, 10].map((k) => k * power).find((step) => reach / step <= most) ?? 10 * power;
}

const digitsFor = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));

/** The chart's frame: the time along the foot, the title over it. */
function Axes({ end, unit, title }: { end: number; unit: string; title: string }) {
  const locale = useLocale();
  const { left, right, top, foot } = SCENE;
  const step = niceStep(end, 4);
  const stops = Array.from({ length: Math.floor(end / step + 1e-9) + 1 }, (_, i) => i * step);
  return (
    <g>
      <text x={left - 26} y={top - 14} fontSize={10} className="fill-current">
        {title}
      </text>
      <line x1={left} y1={top} x2={left} y2={foot} stroke="currentColor" />
      {stops.map((at) => (
        <text
          key={at}
          x={left + (at / end) * (right - left)}
          y={foot + 14}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(at, digitsFor(step), locale)}
        </text>
      ))}
      <text x={right} y={foot + 28} fontSize={9} textAnchor="end" className="fill-current">
        {unit}
      </text>
    </g>
  );
}

/** The balance over the hours, in the open and with the fumes caught: the one set drawn through, the other dashed. */
function WeightChart({ candle, shown }: { candle: Candle; shown: CandleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = SCENE;
  const most = candle.candle_g * perGram(candle.wax).oxygen;
  const least = -candle.candle_g;
  const xOf = (s: number) => left + (s / shown.end_s) * (right - left);
  const yOf = (g: number) => foot - ((g - least) / (most - least)) * (foot - top);
  const step = niceStep(most, 4);
  const stops = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  const c = (key: string) => t(`experiments.candle.chart.${key}`);
  const lines = [
    { way: "caught", to: most, label: c("caught"), y: yOf(most / 2) - 30 },
    { way: "open", to: least, label: c("open"), y: yOf(least / 2) + 14 },
  ] as const;
  return (
    <g>
      <Axes end={shown.end_s / 3600} unit={c("hours")} title={c("weight")} />
      {[...stops, -step]
        .filter((g) => g >= least)
        .map((g) => (
          <g key={g}>
            <line
              x1={left}
              y1={yOf(g)}
              x2={right}
              y2={yOf(g)}
              stroke="currentColor"
              strokeOpacity={g === 0 ? 0.7 : 0.12}
            />
            <text x={left - 5} y={yOf(g) + 3} fontSize={9} textAnchor="end" className="fill-current">
              {signed(g, digitsFor(step), locale)}
            </text>
          </g>
        ))}
      {lines.map(({ way, to, label, y }) => {
        const set = candle.way === way;
        const colour = hue(way === "caught" ? OTHER_HUE : LINE_HUE);
        return (
          <g key={way}>
            <line
              x1={left}
              y1={yOf(0)}
              x2={right}
              y2={yOf(to)}
              stroke={colour}
              strokeOpacity={0.7}
              strokeDasharray="3 3"
            />
            {set && (
              <g>
                <line
                  x1={left}
                  y1={yOf(0)}
                  x2={xOf(Math.min(candle.time_s, shown.end_s))}
                  y2={yOf(shown.shown_g)}
                  stroke={colour}
                  strokeWidth={2.6}
                />
                <circle cx={xOf(Math.min(candle.time_s, shown.end_s))} cy={yOf(shown.shown_g)} r={4.5} fill={colour} />
              </g>
            )}
            <text x={left + 8} y={y} fontSize={10} fontWeight={set ? 600 : 400} fill={colour}>
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The oxygen under the glass over the seconds, down to where the flame goes out; what is left stays. */
function OxygenChart({ candle, shown }: { candle: Candle; shown: CandleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = SCENE;
  const fresh = 100 * AIR_OXYGEN;
  const xOf = (s: number) => left + (s / shown.end_s) * (right - left);
  const yOf = (percent: number) => foot - (percent / 25) * (foot - top);
  const now = Math.min(candle.time_s, shown.end_s);
  const colour = hue(LINE_HUE);
  const c = (key: string) => t(`experiments.candle.chart.${key}`);
  return (
    <g>
      <Axes end={shown.end_s} unit={c("seconds")} title={c("oxygen")} />
      <rect
        x={left}
        y={yOf(candle.limit_pct)}
        width={right - left}
        height={foot - yOf(candle.limit_pct)}
        className="fill-current"
        fillOpacity={0.08}
      />
      {[0, 5, 10, 15, 20, 25].map((percent) => (
        <g key={percent}>
          <line
            x1={left}
            y1={yOf(percent)}
            x2={right}
            y2={yOf(percent)}
            stroke="currentColor"
            strokeOpacity={percent === 0 ? 0.7 : 0.12}
          />
          <text x={left - 5} y={yOf(percent) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {percent}
          </text>
        </g>
      ))}
      <line
        x1={left}
        y1={yOf(fresh)}
        x2={right}
        y2={yOf(candle.limit_pct)}
        stroke={colour}
        strokeOpacity={0.7}
        strokeDasharray="3 3"
      />
      <line x1={left} y1={yOf(fresh)} x2={xOf(now)} y2={yOf(shown.oxygen_pct)} stroke={colour} strokeWidth={2.6} />
      <circle cx={xOf(now)} cy={yOf(shown.oxygen_pct)} r={4.5} fill={colour} />
      <text
        x={(left + right) / 2}
        y={yOf(candle.limit_pct / 2) + 3}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("rest")}
      </text>
    </g>
  );
}

/**
 * The candle on the balance, as tall as what is left of it, in the open, under
 * the catcher or under the glass, with the reading since it was lit and the
 * fumes' weight over it; beside it the balance over the hours, or the oxygen
 * under the glass over the seconds. `phase` moves the fumes.
 */
export function SceneView({ candle, shown, phase = 0 }: { candle: Candle; shown: CandleFigures; phase?: number }) {
  const { t } = useTranslation();
  const Chart = candle.way === "closed" ? OxygenChart : WeightChart;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.candle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Balance candle={candle} shown={shown} phase={phase} />
      <Chart candle={candle} shown={shown} />
    </svg>
  );
}

/** The trick's two bars, one over the other. */
const BARS = { width: 360, height: 200, left: 12, right: 348, tall: 30, in: 34, out: 116 };

type Atom = keyof typeof ATOM_HUES;

/**
 * The trick: a gram of wax and the oxygen it takes, and under it the carbon
 * dioxide and the water it becomes, as long as they are heavy, each in the
 * colours of its atoms. Both bars are equally long, and most of both is oxygen.
 */
export function TrickView({ candle }: { candle: Candle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const one = perGram(candle.wax);
  const all = 1 + one.oxygen;
  const gap = 4;
  const scale = (BARS.right - BARS.left - gap) / all;
  const tr = (key: string, grams: number) =>
    t(`experiments.candle.trick.${key}`, { g: formatNumber(grams, 2, locale) });
  const bars: { y: number; parts: { key: string; grams: number; atoms: [Atom, number][] }[] }[] = [
    {
      y: BARS.in,
      parts: [
        {
          key: "wax",
          grams: 1,
          atoms: [
            ["carbon", one.carbon],
            ["hydrogen", one.hydrogen],
            ["oxygen", one.own_oxygen],
          ],
        },
        { key: "air", grams: one.oxygen, atoms: [["oxygen", one.oxygen]] },
      ],
    },
    {
      y: BARS.out,
      parts: [
        {
          key: "co2",
          grams: one.co2,
          atoms: [
            ["carbon", one.carbon],
            ["oxygen", one.co2 - one.carbon],
          ],
        },
        {
          key: "water",
          grams: one.water,
          atoms: [
            ["hydrogen", one.hydrogen],
            ["oxygen", one.water - one.hydrogen],
          ],
        },
      ],
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.candle.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ y, parts }) =>
        parts.map(({ key, grams, atoms }, k) => {
          const from = k === 0 ? BARS.left : BARS.left + parts[0].grams * scale + gap;
          const starts = atoms.map((_, i) => from + atoms.slice(0, i).reduce((sum, [, g]) => sum + g, 0) * scale);
          return (
            <g key={key}>
              {atoms.map(([atom, g], i) => (
                <rect key={atom} x={starts[i]} y={y} width={g * scale} height={BARS.tall} fill={hue(ATOM_HUES[atom])} />
              ))}
              <text
                x={k === 0 ? BARS.left : BARS.right}
                y={y - 7}
                fontSize={11}
                textAnchor={k === 0 ? "start" : "end"}
                className="fill-current"
              >
                {tr(key, grams)}
              </text>
            </g>
          );
        }),
      )}
      {(["in", "out"] as const).map((bar) => (
        <text
          key={bar}
          x={BARS.right}
          y={BARS[bar] + BARS.tall + 14}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {tr(bar, all)}
        </text>
      ))}
      {(Object.keys(ATOM_HUES) as Atom[]).map((atom, i) => (
        <g key={atom}>
          <rect x={BARS.left + i * 112} y={BARS.height - 21} width={10} height={10} fill={hue(ATOM_HUES[atom])} />
          <text x={BARS.left + 15 + i * 112} y={BARS.height - 12} fontSize={10} className="fill-current">
            {t(`experiments.candle.trick.atoms.${atom}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
