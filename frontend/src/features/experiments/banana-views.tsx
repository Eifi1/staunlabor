/**
 * The drawings of the banana's page: `SceneView`, `DoseLadder`, `SurplusChart`.
 *
 * Apart from `banana-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `banana-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/banana.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DOSES_USV, decays, excessBq, figures, type BananaFigures, type Meal } from "./simulate/banana";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the plate at the left, the person at the right. */
const SCENE = { width: 400, height: 262, plate: 105, person: 290, words: 230 };
/** A banana as an arc round (plate, y), from one angle to the other, and how far the next one lies above it. */
const ARC = { y: 118, r: 70, from: 0.44, to: 2.7, thick: 13, apart: 15 };
/** The person's parts, their middle at 0: each a box with round corners. */
const PARTS = [
  { x: -17, y: 25, width: 34, height: 34, round: 17 },
  { x: -22, y: 62, width: 44, height: 68, round: 12 },
  { x: -37, y: 64, width: 12, height: 62, round: 6 },
  { x: 25, y: 64, width: 12, height: 62, round: 6 },
  { x: -21, y: 124, width: 19, height: 78, round: 8 },
  { x: 2, y: 124, width: 19, height: 78, round: 8 },
] as const;
const PARTS_AREA = PARTS.reduce((sum, part) => sum + part.width * part.height, 0);
/** How long a spark takes to fade, s: slowly, so that no place of the drawing flickers. */
const FADE_S = 0.6;
/** So many decays in the person are one dot. */
const PER_DOT = 100;
const BANANA = "#f2c230";
const SPARK = "#d8341f";
/** Usual weights the drawing is made for. */
const USUAL = { banana: 118, person: 70 };

const fraction = (x: number) => x - Math.floor(x);
/** Two numbers in [0, 1) for the k-th spark, spread evenly over the square: where it stands, not when. */
const place = (k: number) => [fraction(k * 0.7548776662), fraction(k * 0.569840291)] as const;

/** A dose in the unit that suits it: nSv, µSv or mSv. */
function useDose(): (usv: number) => string {
  const locale = useLocale();
  return (usv) => {
    if (usv < 0.1) return `${formatSig(usv * 1000, locale, 2)} nSv`;
    return usv < 1000 ? `${formatSig(usv, locale, 2)} µSv` : `${formatSig(usv / 1000, locale, 2)} mSv`;
  };
}

/** A stretch of time in the unit that suits it: seconds, minutes, hours or days. */
export function timeText(seconds: number, locale: string): string {
  if (seconds < 120) return `${formatNumber(seconds, 0, locale)} s`;
  if (seconds < 7200) return `${formatNumber(seconds / 60, 0, locale)} min`;
  if (seconds < 172_800) return `${formatNumber(seconds / 3600, 1, locale)} h`;
  return `${formatNumber(seconds / 86_400, 1, locale)} d`;
}

/** Half a banana's thickness at a share of its length: full in the middle, blunt at the ends. */
const thickAt = (share: number, most: number) => 3 + (most - 3) * Math.sqrt(Math.sin(Math.PI * share));

/** The point of the k-th banana's body at a share of its length and so far across it. */
function onBanana(k: number, share: number, across: number) {
  const angle = ARC.from + (ARC.to - ARC.from) * share;
  const r = ARC.r + across;
  const x = SCENE.plate + (k % 2 === 0 ? 0 : 6) + r * Math.cos(angle);
  return [x, ARC.y - k * ARC.apart + r * Math.sin(angle)] as const;
}

function bananaPath(k: number, most: number): string {
  const steps = Array.from({ length: 25 }, (_, i) => i / 24);
  const outer = steps.map((s) => onBanana(k, s, thickAt(s, most)));
  const inner = steps.map((s) => onBanana(k, s, -thickAt(s, most))).reverse();
  return `M${[...outer, ...inner].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`;
}

/** Where the k-th dot in the person stands: a part by its area, then a place in it, clear of its edge. */
function inPerson(k: number, wide: number) {
  const [across, down] = place(k);
  let left = fraction(k * 0.6180339887) * PARTS_AREA;
  const part = PARTS.find(({ width, height }) => (left -= width * height) < 0) ?? PARTS[1];
  const x = part.x + part.width * (0.2 + 0.6 * across);
  return [SCENE.person + x * wide, part.y + part.height * (0.15 + 0.7 * down)] as const;
}

interface Spark {
  k: number;
  fresh: number;
}

/** The decays of the last moment, each with how fresh it is, 1 to 0. */
function sparksAt(times: number[], clock: number): Spark[] {
  return times
    .map((time, k) => ({ k, fresh: 1 - (clock - time) / FADE_S }))
    .filter(({ fresh }) => fresh > 0 && fresh <= 1);
}

function Dot({ at, fresh }: { at: readonly [number, number]; fresh: number }) {
  return <circle cx={at[0]} cy={at[1]} r={2.6} fill={SPARK} fillOpacity={Math.min(1, 1.6 * fresh)} />;
}

function Plate({ meal, sparks }: { meal: Meal; sparks: Spark[] }) {
  const most = ARC.thick * Math.cbrt(meal.mass_g / USUAL.banana);
  // The hindmost first, so that the lowest lies in front.
  const order = Array.from({ length: meal.count }, (_, i) => meal.count - 1 - i);
  return (
    <>
      {order.map((k) => (
        <path key={k} d={bananaPath(k, most)} fill={BANANA} stroke="currentColor" strokeWidth={1.2} />
      ))}
      {sparks.map(({ k, fresh }) => {
        const [along, across] = place(k);
        const share = 0.08 + 0.84 * along;
        const at = onBanana(k % meal.count, share, thickAt(share, most) * (1.4 * across - 0.7));
        return <Dot key={k} at={at} fresh={fresh} />;
      })}
    </>
  );
}

function Person({ wide, sparks }: { wide: number; sparks: Spark[] }) {
  return (
    <>
      {PARTS.map(({ x, y, width, height, round }) => (
        <rect
          key={`${x},${y}`}
          x={SCENE.person + x * wide}
          y={y}
          width={width * wide}
          height={height}
          rx={round * Math.min(1, wide)}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
        />
      ))}
      {sparks.map(({ k, fresh }) => (
        <Dot key={k} at={inPerson(k, wide)} fresh={fresh} />
      ))}
    </>
  );
}

/**
 * The bananas on their plate and the person beside them. Every spark on the plate is one potassium atom decaying, every
 * dot in the person a hundred; `clock` is the second of the minute, `seed` the minute. Once eaten, `halves` says how
 * many half-times of the surplus have gone by, and the plate is empty.
 */
export function SceneView({
  meal,
  clock,
  seed,
  halves,
}: {
  meal: Meal;
  clock: number;
  seed: number;
  halves: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.banana.play.${key}`, o);
  const { plate_bq, body_bq } = figures(meal);
  const plate = useMemo(() => decays(plate_bq, seed), [plate_bq, seed]);
  const body = useMemo(() => decays(body_bq / PER_DOT, seed + 1), [body_bq, seed]);
  const counted = plate.filter((time) => time <= clock).length;
  const eaten = halves !== null;
  const hours = (halves ?? 0) * meal.half_h;
  const bq = (value: number, digits: number) => `${formatNumber(value, digits, locale)} Bq`;
  const words = (x: number, line: number, text: string, strong = false) => (
    <text x={x} y={SCENE.words + 18 * line} fontSize={12.5} textAnchor="middle" fontWeight={strong ? 600 : 400}>
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.banana.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse cx={SCENE.plate} cy={202} rx={84} ry={9} fill="var(--bg-surface-2)" stroke="currentColor" />
      {!eaten && <Plate meal={meal} sparks={sparksAt(plate, clock)} />}
      <Person wide={Math.sqrt(meal.person_kg / USUAL.person)} sparks={sparksAt(body, clock)} />
      <g className="fill-current">
        <text x={10} y={18} fontSize={12.5}>
          {eaten ? p("since", { time: timeText(hours * 3600, locale) }) : `${formatNumber(clock, 0, locale)} s`}
        </text>
        {words(SCENE.plate, 0, `${p("plate")}: ${bq(eaten ? 0 : plate_bq, eaten ? 0 : 1)}`, true)}
        {!eaten && words(SCENE.plate, 1, p("counted", { count: formatNumber(counted, 0, locale) }))}
        {words(SCENE.person, 0, `${p("person")}: ${bq(body_bq, 0)}`, true)}
        {eaten && words(SCENE.person, 1, p("surplus", { bq: bq(excessBq(meal, hours), 1) }))}
      </g>
    </svg>
  );
}

/** The ladder in its own units: a row's height, and the scale from 10^low to 10^high microsieverts. */
const LADDER = { width: 400, left: 12, right: 388, top: 22, row: 31, low: -5, high: 6 };

/**
 * Doses from the surplus of the meal to the level at which blood changes, one row each on a scale of powers of ten: the
 * meal's in colour, moved by the sliders, the others where they are.
 */
export function DoseLadder({ shown }: { shown: BananaFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const dose = useDose();
  const rows = [
    { key: "meal", usv: shown.extra_usv },
    { key: "usual", usv: DOSES_USV.usual },
    { key: "own_day", usv: shown.own_day_usv },
    { key: "dental", usv: DOSES_USV.dental },
    { key: "flight", usv: DOSES_USV.flight },
    { key: "own_year", usv: shown.own_year_usv },
    { key: "head_ct", usv: DOSES_USV.head_ct },
    { key: "swiss_year", usv: DOSES_USV.swiss_year },
    { key: "blood", usv: DOSES_USV.blood },
  ];
  const x = (usv: number) =>
    LADDER.left + ((Math.log10(usv) - LADDER.low) / (LADDER.high - LADDER.low)) * (LADDER.right - LADDER.left);
  const height = LADDER.top + rows.length * LADDER.row;
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${height}`}
      role="img"
      aria-label={t("experiments.banana.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, usv }, i) => {
        const y = LADDER.top + i * LADDER.row;
        const color = key === "meal" ? hue(1) : "currentColor";
        return (
          <g key={key}>
            <text x={LADDER.left} y={y} fontSize={11.5} className="fill-current">
              {t(`experiments.banana.ladder.${key}`)}
            </text>
            <text x={LADDER.right} y={y} fontSize={11.5} textAnchor="end" fontWeight={600} className="fill-current">
              {dose(usv)}
            </text>
            <line x1={LADDER.left} y1={y + 9} x2={LADDER.right} y2={y + 9} stroke="currentColor" strokeOpacity={0.2} />
            <line x1={LADDER.left} y1={y + 9} x2={x(usv)} y2={y + 9} stroke={color} strokeWidth={2.5} />
            <circle cx={x(usv)} cy={y + 9} r={4.5} fill={color} />
          </g>
        );
      })}
    </svg>
  );
}

/** The surplus's chart: three days across, the becquerels of the page's banana up. */
const CHART = { width: 360, height: 190, left: 36, right: 348, top: 26, base: 150, hours: 72 };

/**
 * The surplus of one banana over three days, leaving with the page's half-time and with thirty days: the area under a
 * curve is the number of decays, and so the dose.
 */
export function SurplusChart({ meal }: { meal: Meal }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const start = excessBq(meal, 0);
  const x = (hours: number) => CHART.left + (hours / CHART.hours) * (CHART.right - CHART.left);
  const y = (bq: number) => CHART.base - (bq / start) * (CHART.base - CHART.top);
  const curves = [
    { key: "days", half_h: 720, color: hue(0) },
    { key: "hours", half_h: meal.half_h, color: hue(1) },
  ];
  const c = (key: string) => t(`experiments.banana.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.banana.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, half_h, color }) => {
        const points = Array.from(
          { length: 73 },
          (_, h) => `${x(h).toFixed(1)},${y(excessBq({ ...meal, half_h }, h)).toFixed(1)}`,
        );
        return (
          <g key={key}>
            <polygon
              points={`${x(0)},${CHART.base} ${points.join(" ")} ${x(CHART.hours)},${CHART.base}`}
              fill={color}
              fillOpacity={0.18}
            />
            <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={2.2} />
          </g>
        );
      })}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <g className="fill-current" fontSize={10.5}>
        <text x={CHART.left - 5} y={CHART.top + 4} textAnchor="end">
          {formatNumber(start, 1, locale)}
        </text>
        <text x={CHART.left - 5} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={6} y={12}>
          {c("axis_bq")}
        </text>
        {[24, 48, 72].map((hours) => (
          <text key={hours} x={x(hours)} y={CHART.base + 14} textAnchor={hours === 72 ? "end" : "middle"}>
            {hours} h
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {c("axis_time")}
        </text>
        <text x={x(36)} y={y(start * 0.7)} textAnchor="middle">
          {c("days")}
        </text>
        <text x={x(13)} y={y(start * 0.3)}>
          {c("hours")}
        </text>
      </g>
    </svg>
  );
}
