/**
 * The drawings of the marmot's page: `SceneView` (the curled marmot in its burrow, its temperature and its fat on a day of the
 * winter), `TemperatureChart` (the body's temperature over the whole winter) and `FatChart` (the fat burnt: awake, as set and
 * without a single waking).
 *
 * Apart from `hibernate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hibernate-sections.tsx` the text. Every number drawn is the port's (`simulate/hibernate.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AWAKE_C, FAT_G, figures, MASS_G, moment, WINTER_D, type Den, type WinterFigures } from "./simulate/hibernate";
import { STAGE, VIEW_FRAME } from "./stage";

/** The burrow and the winter over it, and the marmot's fur, cold and warm: the same in both themes. */
const EARTH = "rgb(150 116 84)";
const SNOW = "rgb(226 236 246)";
const HAY = "rgb(206 176 92)";
const FAT = "rgb(232 186 74)";
const INK = "rgb(40 34 30)";
const COLD_FUR = [112, 140, 178] as const;
const WARM_FUR = [222, 116, 58] as const;

/** The page's words and the language numbers are written in. */
export function useMarmotWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.hibernate.${key}`, values);
  return { say, locale };
}

/** Where the winter ends for this marmot: in spring, or on the day its fat is gone. */
export const lastDay = (f: WinterFigures) => Math.min(WINTER_D, f.lasts_d);

/** The fur's colour at a body temperature. */
function furAt(bodyC: number): string {
  const share = Math.min(1, Math.max(0, (bodyC - 5) / (AWAKE_C - 5)));
  return `rgb(${COLD_FUR.map((cold, i) => Math.round(cold + share * (WARM_FUR[i] - cold))).join(" ")})`;
}

/** The burrow's middle, in the drawing's units. */
const CHAMBER = { x: 128, y: 166, rx: 108, ry: 72 } as const;

/** The marmot curled up in the hay, as large as its weight makes it. */
function Marmot({ bodyC, massG, awake }: { bodyC: number; massG: number; awake: boolean }) {
  const size = Math.cbrt(massG / MASS_G);
  return (
    <g>
      <path
        d={`M${CHAMBER.x - 74} 212Q${CHAMBER.x} 196 ${CHAMBER.x + 74} 212Q${CHAMBER.x} 216 ${CHAMBER.x - 74} 212Z`}
        fill={HAY}
      />
      <g transform={`translate(${CHAMBER.x} 208) scale(${size.toFixed(4)})`} stroke={INK} strokeWidth={1.5}>
        <ellipse cy={-32} rx={52} ry={34} fill={furAt(bodyC)} />
        <path d="M-46 -18Q-20 6 26 -4Q34 -12 22 -15Q-14 -8 -38 -30Z" fill={furAt(bodyC)} />
        <ellipse cx={30} cy={-22} rx={20} ry={15} fill={furAt(bodyC)} />
        <circle cx={26} cy={-37} r={5} fill={furAt(bodyC)} />
        {awake ? (
          <circle cx={36} cy={-26} r={2.5} fill={INK} />
        ) : (
          <path d="M31 -26q4 4 9 0" fill="none" strokeLinecap="round" />
        )}
        <circle cx={49} cy={-20} r={2.5} fill={INK} />
      </g>
    </g>
  );
}

/** The two gauges beside the burrow: their middles, their foot and height, and the thermometer's top. */
const GAUGE = { body: 292, fat: 360, base: 226, high: 180, topC: 40 } as const;
const degreesUp = (c: number) => GAUGE.base - (c / GAUGE.topC) * GAUGE.high;

function Gauges({ den, bodyC, leftG }: { den: Den; bodyC: number; leftG: number }) {
  const { say, locale } = useMarmotWords();
  const fat = (leftG / FAT_G[1]) * GAUGE.high;
  const start = (den.fat_g / FAT_G[1]) * GAUGE.high;
  return (
    <g>
      <rect
        x={GAUGE.body - 9}
        y={GAUGE.base - GAUGE.high}
        width={18}
        height={GAUGE.high}
        rx={4}
        fill="var(--bg-surface)"
        stroke="currentColor"
      />
      <rect
        x={GAUGE.body - 6}
        y={degreesUp(bodyC)}
        width={12}
        height={GAUGE.base - degreesUp(bodyC)}
        fill={furAt(bodyC)}
      />
      <path d={`M${GAUGE.body - 17} ${degreesUp(den.burrow_c)}h34`} stroke="currentColor" strokeWidth={2} />
      <rect
        x={GAUGE.fat - 18}
        y={GAUGE.base - start}
        width={36}
        height={start}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <rect x={GAUGE.fat - 17} y={GAUGE.base - fat} width={34} height={fat} fill={FAT} />
      <path d={`M${GAUGE.fat - 24} ${GAUGE.base}h48`} stroke="currentColor" strokeWidth={2} />
      <g className="fill-current" fontSize={12} textAnchor="middle">
        <text x={GAUGE.body} y={34} fontWeight={600}>
          {say("scene.body")}
        </text>
        <text x={GAUGE.fat} y={34} fontWeight={600}>
          {say("scene.fat")}
        </text>
        <text x={GAUGE.body} y={GAUGE.base + 19}>{`${formatNumber(bodyC, 1, locale)}\u00a0°C`}</text>
        <text x={GAUGE.fat} y={GAUGE.base + 19}>{`${formatNumber(leftG, 0, locale)}\u00a0g`}</text>
      </g>
    </g>
  );
}

/** The marmot under the snow on a day of its winter. */
export function SceneView({ den, f, day }: { den: Den; f: WinterFigures; day: number }) {
  const { say, locale } = useMarmotWords();
  const at = Math.min(day, lastDay(f));
  const now = moment(den, at);
  const empty = day >= f.lasts_d;
  const leftG = empty ? 0 : Math.max(0, den.fat_g - now.burnt_g);
  return (
    <svg viewBox="0 0 400 256" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <path d="M0 48H252V256H0Z" fill={EARTH} />
      <path d="M0 34Q60 26 126 33T252 32V52Q190 57 126 51T0 53Z" fill={SNOW} />
      <path d="M214 52Q222 96 190 128" fill="none" stroke={INK} strokeWidth={20} opacity={0.35} />
      <path d="M210 52Q212 66 216 78" fill="none" stroke={EARTH} strokeWidth={22} />
      <ellipse
        cx={CHAMBER.x}
        cy={CHAMBER.y}
        rx={CHAMBER.rx}
        ry={CHAMBER.ry}
        fill="var(--bg-surface)"
        stroke={INK}
        strokeWidth={2}
      />
      <Marmot bodyC={now.body_c} massG={MASS_G - den.fat_g + leftG} awake={now.phase === "awake" && !empty} />
      <g className="fill-current" fontSize={12} textAnchor="middle">
        <text x={126} y={20} fontWeight={600}>
          {say("scene.day", { day: formatNumber(Math.floor(at), 0, locale), all: formatNumber(WINTER_D, 0, locale) })}
        </text>
        <text x={CHAMBER.x} y={122} fontWeight={600}>
          {say(`scene.${empty ? "empty" : now.phase}`)}
        </text>
        <text x={CHAMBER.x} y={230}>
          {say("scene.burrow", { burrow: formatNumber(den.burrow_c, 1, locale) })}
        </text>
      </g>
      <Gauges den={den} bodyC={now.body_c} leftG={leftG} />
    </svg>
  );
}

/** Hours into a torpor at which its curve is drawn, besides its end. */
const COOLING_H = [0, 4, 8, 14, 22, 32, 48, 72];

/** The days the curves are drawn through, up to `end`: every bend of every cycle. */
function bends(den: Den, f: WinterFigures, end: number): number[] {
  if (!den.hibernates) return Array.from({ length: 21 }, (_, i) => (i * end) / 20);
  const asleep = den.torpor_d;
  const inCycle = [...COOLING_H.map((h) => h / 24).filter((d) => d < asleep), asleep, f.cycle_d - den.awake_h / 24];
  const days: number[] = [];
  for (let start = 0; start < end; start += f.cycle_d) {
    days.push(...inCycle.map((d) => start + d).filter((d) => d < end));
  }
  return [...days, end];
}

const line = (points: (readonly [number, number])[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** The charts' frame in their own units: the days along, and the height of the field. */
const CHART = { width: 340, left: 42, right: 326, top: 30, base: 150 } as const;
const across = (day: number) => CHART.left + (day / WINTER_D) * (CHART.right - CHART.left);
const upTo = (value: number, most: number) => CHART.base - (value / most) * (CHART.base - CHART.top);

/** The axes both charts share: what goes up, its marks, and the days. */
function Axes({ title, marks, most }: { title: string; marks: readonly number[]; most: number }) {
  const { say, locale } = useMarmotWords();
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={16}>
        {title}
      </text>
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map((v) => (
        <text key={v} x={CHART.left - 5} y={upTo(v, most) + 4} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {[0, 50, 100, 150, 200].map((d) => (
        <text key={d} x={across(d)} y={CHART.base + 16} textAnchor="middle">
          {d}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 32} textAnchor="middle">
        {say("chart.days")}
      </text>
    </g>
  );
}

/** The body's temperature over the winter: what is over in full colour, the rest faint, up to the day the fat is gone. */
export function TemperatureChart({ den, f, day }: { den: Den; f: WinterFigures; day: number }) {
  const { say } = useMarmotWords();
  const hue = useChartHue();
  const clip = useId();
  const path = useMemo(() => {
    const at = (d: number) => [across(d), upTo(moment(den, d).body_c, GAUGE.topC)] as const;
    return line(bends(den, f, lastDay(f)).map(at));
  }, [den, f]);
  const now = across(Math.min(day, lastDay(f)));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 192`}
      role="img"
      aria-label={say("view_temperature")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes title={say("chart.body")} marks={[0, 10, 20, 30, 40]} most={GAUGE.topC} />
      <clipPath id={clip}>
        <rect x={0} y={0} width={now} height={CHART.base + 2} />
      </clipPath>
      <path
        d={`M${CHART.left} ${upTo(den.burrow_c, GAUGE.topC)}H${CHART.right}`}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <path d={path} fill="none" stroke={hue(0)} strokeWidth={1.5} opacity={0.35} />
      <path d={path} fill="none" stroke={hue(0)} strokeWidth={2} clipPath={`url(#${clip})`} />
      <path d={`M${now} ${CHART.top}V${CHART.base}`} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The most fat the chart shows, g: a winter awake in a burrow at the freezing point stays under it. */
const MOST_G = 2200;

/** The fat burnt over the winter: awake all the time, as the sliders say, and without a single waking; and what there is. */
export function FatChart({ den }: { den: Den }) {
  const { say, locale } = useMarmotWords();
  const hue = useChartHue();
  const f = useMemo(() => figures(den), [den]);
  const curves = useMemo(() => {
    const burnt = (one: Den) =>
      line(bends(one, f, WINTER_D).map((d) => [across(d), upTo(moment(one, d).burnt_g, MOST_G)] as const));
    return { awake: burnt({ ...den, hibernates: false }), sleeping: burnt({ ...den, hibernates: true }) };
  }, [den, f]);
  const rows = [
    { key: "awake", d: curves.awake, colour: hue(1), dash: undefined },
    { key: "sleeping", d: curves.sleeping, colour: hue(0), dash: undefined },
    {
      key: "unbroken",
      d: line([
        [across(0), CHART.base],
        [across(WINTER_D), upTo(f.unbroken_g, MOST_G)],
      ]),
      colour: hue(2),
      dash: undefined,
    },
    {
      key: "reserve",
      d: `M${CHART.left} ${upTo(den.fat_g, MOST_G)}H${CHART.right}`,
      colour: "currentColor",
      dash: "5 3",
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 264`}
      role="img"
      aria-label={say("view_fat")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes title={say("chart.burnt")} marks={[0, 500, 1000, 1500, 2000]} most={MOST_G} />
      {rows.map(({ key, d, colour, dash }, i) => (
        <g key={key} fill="none" stroke={colour} strokeWidth={2} strokeDasharray={dash}>
          <path d={d} />
          <path d={`M12 ${201 + 17 * i}h24`} />
          <text x={43} y={205 + 17 * i} fontSize={11} stroke="none" className="fill-current">
            {say(`chart.${key}`, { fat: formatNumber(den.fat_g, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
