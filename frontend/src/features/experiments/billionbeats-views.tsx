/**
 * The drawings of the heartbeats' page: `RaceView`, `HerdChart`, `LawsChart`.
 *
 * Apart from `billionbeats-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `billionbeats-sections.tsx` the text below it. Every number drawn is the port's (`simulate/billionbeats.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FOWL,
  MAMMALS,
  figures,
  herd,
  law,
  type AnimalName,
  type Life,
  type Mammal,
  type Race,
  type RaceFigures,
} from "./simulate/billionbeats";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const NAMES = Object.keys(MAMMALS) as Mammal[];

/** The first of `steps` that divides `most` into at most five parts, and its multiples up to `most`. */
function ticksTo(most: number, steps: readonly number[]): { step: number; at: number[] } {
  const step = steps.find((s) => most / s <= 5) ?? steps[steps.length - 1];
  return { step, at: Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step) };
}

/** The race in its own units: the plot of beats over years, and under it the strip of the two pulses. */
const RACE = {
  width: 400,
  height: 348,
  left: 40,
  right: 384,
  top: 76,
  base: 226,
  strip: 300,
  row: 24,
  from: 14,
} as const;
/** How many seconds of both pulses the strip shows. */
const STRIP_S = 6;

/** The mark of the first animal, a dot, and of the second, a square. */
function Mark({ first, x, y }: { first: boolean; x: number; y: number }) {
  const hue = useChartHue();
  return first ? (
    <circle cx={x} cy={y} r={5.5} fill={hue(0)} stroke="currentColor" data-testid="mark" />
  ) : (
    <rect x={x - 5} y={y - 5} width={10} height={10} fill={hue(1)} stroke="currentColor" data-testid="mark" />
  );
}

/** The beats of the strip's seconds, a stroke each, evenly spaced as the mean pulse has them. */
function Pulse({ life, first, y }: { life: Life; first: boolean; y: number }) {
  const hue = useChartHue();
  const beats = Math.floor((STRIP_S * life.rate) / 60);
  const apart = ((RACE.right - RACE.from) * 60) / life.rate / STRIP_S;
  const strokes = Array.from({ length: beats + 1 }, (_, k) => `M${(RACE.from + k * apart).toFixed(2)},${y} v14`);
  return <path d={strokes.join(" ")} stroke={hue(first ? 0 : 1)} strokeWidth={2} fill="none" />;
}

/** Two lives, the heart's beats added up over the years; an ended life's count stays, dashed. Below: six seconds of both pulses. */
export function RaceView({ race, shown }: { race: Race; shown: RaceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const longest = Math.max(shown.one.years, shown.other.years);
  const most = Math.max(shown.one.total, shown.other.total);
  const x = (years: number) => RACE.left + (years / longest) * (RACE.right - RACE.left);
  const y = (beats: number) => RACE.base - (beats / (1.06 * most)) * (RACE.base - RACE.top);
  const along = ticksTo(longest, [1, 2, 5, 10, 25]);
  const up = ticksTo(most, [0.1, 0.2, 0.5, 1]);
  const lives = [
    { name: race.one, life: shown.one, first: true },
    { name: race.other, life: shown.other, first: false },
  ];
  const billions = (beats: number) =>
    t("experiments.billionbeats.view.count", { beats: formatNumber(beats, 2, locale) });
  return (
    <svg
      viewBox={`0 0 ${RACE.width} ${RACE.height}`}
      role="img"
      aria-label={t("experiments.billionbeats.view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lives.map(({ name, life, first }, k) => (
        <g key={first ? "one" : "other"}>
          <Mark first={first} x={18} y={16 + 20 * k} />
          <text x={32} y={21 + 20 * k} fontSize={14} className="fill-current">
            {`${t(`experiments.billionbeats.who.${name}`)}: ${billions(life.beats)}`}
          </text>
        </g>
      ))}
      <text x={8} y={62} fontSize={12} className="fill-current">
        {t("experiments.billionbeats.view.beats")}
      </text>
      <path d={`M${RACE.left},${RACE.top - 6} V${RACE.base} H${RACE.right}`} stroke="currentColor" fill="none" />
      {up.at.map((beats) => (
        <text key={beats} x={RACE.left - 6} y={y(beats) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(beats, up.step < 1 ? 1 : 0, locale)}
        </text>
      ))}
      {along.at.map((years) => (
        <text key={years} x={x(years)} y={RACE.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(years, 0, locale)}
        </text>
      ))}
      <text x={RACE.right} y={RACE.base + 35} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.billionbeats.view.years")}
      </text>
      {lives.map(({ life, first }) => (
        <g key={first ? "one" : "other"}>
          <path
            d={`M${x(life.lived)},${y(life.beats)} H${x(Math.max(race.years, life.lived))}`}
            stroke={hue(first ? 0 : 1)}
            strokeWidth={2}
            strokeDasharray="5 5"
          />
          <path d={`M${x(0)},${y(0)} L${x(life.lived)},${y(life.beats)}`} stroke={hue(first ? 0 : 1)} strokeWidth={3} />
          <Mark first={first} x={x(life.lived)} y={y(life.beats)} />
        </g>
      ))}
      <text x={8} y={RACE.strip - 12} fontSize={12} className="fill-current">
        {t("experiments.billionbeats.view.strip", { seconds: formatNumber(STRIP_S, 0, locale) })}
      </text>
      {lives.map(({ life, first }, k) => (
        <Pulse key={first ? "one" : "other"} life={life} first={first} y={RACE.strip + RACE.row * k} />
      ))}
    </svg>
  );
}

/** Mass along both charts, in tens: from a gramme to a hundred tonnes. */
const MASS = { from: -3, to: 5 } as const;
const MASS_TICKS: readonly (readonly [number, string])[] = [
  [-3, `1${NBSP}g`],
  [0, `1${NBSP}kg`],
  [3, `1${NBSP}t`],
];
const share = (kg: number) => (Math.log10(kg) - MASS.from) / (MASS.to - MASS.from);

/** The marks and the name of the axis of mass, under `base`. */
function MassAxis({ x, base, right }: { x: (kg: number) => number; base: number; right: number }) {
  const { t } = useTranslation();
  return (
    <>
      {MASS_TICKS.map(([tens, label]) => (
        <text key={label} x={x(10 ** tens)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {label}
        </text>
      ))}
      <text x={right} y={base + 35} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.billionbeats.chart.mass")}
      </text>
    </>
  );
}

/** The herd's chart in its own units: beats in tens, from 0.3 to 8 thousand millions. */
const HERD = { width: 400, height: 276, left: 40, right: 384, top: 30, base: 230, from: 0.3, to: 8 } as const;
const HERD_TICKS = [0.5, 1, 2, 4] as const;

/** Every mammal's beats in a life over its mass, the band between half and twice their mean, the fowl as a ring; the two that race marked. */
export function HerdChart({ race }: { race: Race }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { middle } = herd();
  const tens = Math.log(HERD.to / HERD.from);
  const x = (kg: number) => HERD.left + share(kg) * (HERD.right - HERD.left);
  const y = (beats: number) => HERD.base - (Math.log(beats / HERD.from) / tens) * (HERD.base - HERD.top);
  const total = (name: AnimalName) => figures({ one: name, other: name, years: 0 }).one.total;
  const mass = (name: AnimalName) => (name === "fowl" ? FOWL[0] : MAMMALS[name][0]);
  const dots = NAMES.map((name) => ({ name, x: x(mass(name)), y: y(total(name)) }));
  return (
    <svg
      viewBox={`0 0 ${HERD.width} ${HERD.height}`}
      role="img"
      aria-label={t("experiments.billionbeats.view_herd")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.billionbeats.view.beats")}
      </text>
      <rect
        x={HERD.left}
        y={y(2 * middle)}
        width={HERD.right - HERD.left}
        height={y(middle / 2) - y(2 * middle)}
        fill={hue(2)}
        fillOpacity={0.18}
      />
      <path d={`M${HERD.left},${y(middle)} H${HERD.right}`} stroke={hue(2)} strokeWidth={2} strokeDasharray="6 4" />
      <path d={`M${HERD.left},${HERD.top} V${HERD.base} H${HERD.right}`} stroke="currentColor" fill="none" />
      {dots.map((dot) => (
        <circle key={dot.name} cx={dot.x} cy={dot.y} r={3.5} className="fill-current" fillOpacity={0.55} />
      ))}
      <circle cx={x(FOWL[0])} cy={y(total("fowl"))} r={4.5} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={x(FOWL[0]) - 9} y={y(total("fowl")) + 4} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.billionbeats.who.fowl")}
      </text>
      <text x={x(mass("human")) + 9} y={y(total("human")) + 4} fontSize={12} className="fill-current">
        {t("experiments.billionbeats.who.human")}
      </text>
      <Mark first x={x(mass(race.one))} y={y(total(race.one))} />
      <Mark first={false} x={x(mass(race.other))} y={y(total(race.other))} />
      {HERD_TICKS.map((beats) => (
        <text key={beats} x={HERD.left - 6} y={y(beats) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(beats, beats < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <MassAxis x={x} base={HERD.base} right={HERD.right} />
    </svg>
  );
}

/** The laws' chart in its own units: two panels, a power of ten as tall in both, so that the slopes can be compared. */
const LAWS = { width: 400, height: 356, left: 44, right: 384, tall: 120, upper: 28, lower: 188 } as const;
const PANELS = [
  { key: "rate", top: LAWS.upper, least: 10, ticks: [10, 100, 1000], at: 1 },
  { key: "years", top: LAWS.lower, least: 1.5, ticks: [2, 20, 100], at: 2 },
] as const;
/** The powers of ten in a panel: a little over two. */
const TENS = 2.15;

/** Pulse and longest life over mass, the laws as lines and the mammals as dots: one falls about as steeply as the other climbs. */
export function LawsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (kg: number) => LAWS.left + share(kg) * (LAWS.right - LAWS.left);
  const ends = [10 ** MASS.from, 10 ** MASS.to];
  return (
    <svg
      viewBox={`0 0 ${LAWS.width} ${LAWS.height}`}
      role="img"
      aria-label={t("experiments.billionbeats.view_laws")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PANELS.map(({ key, top, least, ticks, at }, k) => {
        const base = top + LAWS.tall;
        const y = (value: number) => base - (Math.log10(value / least) / TENS) * LAWS.tall;
        return (
          <g key={key}>
            <text x={8} y={top - 12} fontSize={12} className="fill-current">
              {t(`experiments.billionbeats.chart.${key}`)}
            </text>
            <path d={`M${LAWS.left},${top} V${base} H${LAWS.right}`} stroke="currentColor" fill="none" />
            {ticks.map((value) => (
              <text
                key={value}
                x={LAWS.left - 6}
                y={y(value) + 4}
                fontSize={12}
                textAnchor="end"
                className="fill-current"
              >
                {formatNumber(value, 0, locale)}
              </text>
            ))}
            <path
              d={ends.map((kg, end) => `${end ? "L" : "M"}${x(kg)},${y(law(kg)[key])}`).join(" ")}
              stroke={hue(k)}
              strokeWidth={2.5}
            />
            {NAMES.map((name) => (
              <circle
                key={name}
                cx={x(MAMMALS[name][0])}
                cy={y(MAMMALS[name][at])}
                r={3.5}
                className="fill-current"
                fillOpacity={0.55}
              />
            ))}
          </g>
        );
      })}
      <MassAxis x={x} base={LAWS.lower + LAWS.tall} right={LAWS.right} />
    </svg>
  );
}
