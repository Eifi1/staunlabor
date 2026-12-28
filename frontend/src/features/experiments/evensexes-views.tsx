/**
 * The drawings of the page on as many males as females: `HerdView` (a hundred young of a generation and how the next generation's young
 * are shared among them), `CourseChart` (the share of males, generation by generation), `WorthChart` (what a son and a daughter bring).
 *
 * Apart from `evensexes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `evensexes-sections.tsx` the text below it. Every number drawn is the port's (`simulate/evensexes.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GENERATIONS, prospects } from "./simulate/evensexes";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues, as on the page of the first girl: females, males. */
export const FEMALE_HUE = 0;
export const MALE_HUE = 1;

/** A hundred young: four rows of 25 at the most for one sex, and the two bars between them. */
const HERD = { width: 340, height: 232, left: 20, pitch: 12.5, row: 25, r: 4.6 } as const;
const PLACES = { malesText: 16, males: 30, maleBar: 80, middle: 118, femaleBar: 128, females: 164, femalesText: 224 };
const BAR = { width: 300, height: 24 } as const;

/** How many of a hundred young are males, at least one of either sex, and how many of these become fathers, at least one. */
function hundred(share: number, fathersPct: number) {
  const males = Math.min(99, Math.max(1, Math.round(100 * share)));
  return { males, females: 100 - males, fathers: Math.max(1, Math.round((males * fathersPct) / 100)) };
}

const placeOf = (i: number, top: number) => ({
  x: HERD.left + HERD.pitch * (i % HERD.row),
  y: top + HERD.pitch * Math.floor(i / HERD.row),
});

/** The next generation's young as one bar, cut into as many equal pieces as there are parents of this sex. */
function Shares({ parents, y, hue, name }: { parents: number; y: number; hue: string; name: string }) {
  const width = BAR.width / parents;
  const gap = Math.min(2, 0.25 * width);
  return (
    <g data-testid={name}>
      {Array.from({ length: parents }, (_, i) => (
        <rect
          key={i}
          x={HERD.left + i * width + gap / 2}
          y={y}
          width={width - gap}
          height={BAR.height}
          fill={hue}
          fillOpacity={0.75}
        />
      ))}
    </g>
  );
}

export function HerdView({ share, fathersPct }: { share: number; fathersPct: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const { males, females, fathers } = hundred(share, fathersPct);
  const [male, female] = [hue(MALE_HUE), hue(FEMALE_HUE)];
  const v = (key: string, values?: Record<string, string>) => t(`experiments.evensexes.view.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${HERD.width} ${HERD.height}`}
      role="img"
      aria-label={v("herd")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: males }, (_, i) => {
        const { x, y } = placeOf(i, PLACES.males);
        return (
          <rect
            key={i}
            data-testid={i < fathers ? "father" : "bachelor"}
            x={x - HERD.r + 0.7}
            y={y - HERD.r + 0.7}
            width={2 * HERD.r - 1.4}
            height={2 * HERD.r - 1.4}
            fill={i < fathers ? male : "none"}
            stroke={male}
            strokeWidth={1.4}
          />
        );
      })}
      <Shares parents={fathers} y={PLACES.maleBar} hue={male} name="shares-males" />
      <Shares parents={females} y={PLACES.femaleBar} hue={female} name="shares-females" />
      {Array.from({ length: females }, (_, i) => {
        const { x, y } = placeOf(i, PLACES.females);
        return <circle key={i} data-testid="female" cx={x} cy={y} r={HERD.r} fill={female} />;
      })}
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={HERD.width / 2} y={PLACES.malesText} fontWeight={600}>
          {v("males", { males: n(males), fathers: n(fathers) })}
        </text>
        <text x={HERD.width / 2} y={PLACES.middle}>
          {v("shared")}
        </text>
        <text x={HERD.width / 2} y={PLACES.femalesText} fontWeight={600}>
          {v("females", { females: n(females) })}
        </text>
      </g>
    </svg>
  );
}

const COURSE = { width: 340, height: 186, left: 38, right: 324, top: 14, foot: 146 } as const;

/** The share of males among the young up to this generation, and where the balance lies. */
export function CourseChart({
  shares,
  generation,
  balance,
}: {
  shares: readonly number[];
  generation: number;
  balance: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (at: number) => COURSE.left + (at / GENERATIONS) * (COURSE.right - COURSE.left);
  const y = (share: number) => COURSE.foot - share * (COURSE.foot - COURSE.top);
  const so = shares.slice(0, generation + 1);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.evensexes.view.course")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${COURSE.left},${COURSE.top} V${COURSE.foot} H${COURSE.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <line
        x1={COURSE.left}
        x2={COURSE.right}
        y1={y(balance)}
        y2={y(balance)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline
        points={so.map((share, at) => `${x(at).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(MALE_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(generation)} cy={y(so[generation])} r={3.5} fill={hue(MALE_HUE)} />
      <g fontSize={10.5} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={COURSE.left - 5} y={y(share) + 4} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        {[0, GENERATIONS / 2, GENERATIONS].map((at) => (
          <text key={at} x={x(at)} y={COURSE.foot + 16} textAnchor="middle">
            {formatNumber(at, 0, locale)}
          </text>
        ))}
        <text x={(COURSE.left + COURSE.right) / 2} y={COURSE.foot + 33} textAnchor="middle">
          {t("experiments.evensexes.view.generation")}
        </text>
      </g>
    </svg>
  );
}

const WORTH = { width: 340, height: 196, left: 34, right: 324, top: 14, foot: 156, most: 10 } as const;
/** The shares of males drawn, %, without the ends, where one sex is worth without limit. */
const DRAWN = Array.from({ length: 181 }, (_, i) => 5 + i / 2);

/** What a son and a daughter bring for the means of one daughter, by the share of males: the two cross at the balance. */
export function WorthChart({ cost }: { cost: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (pct: number) => WORTH.left + (pct / 100) * (WORTH.right - WORTH.left);
  const y = (young: number) => WORTH.foot - (young / WORTH.most) * (WORTH.foot - WORTH.top);
  const line = (young: (pct: number) => number) =>
    DRAWN.filter((pct) => young(pct) <= WORTH.most)
      .map((pct) => `${x(pct).toFixed(1)},${y(young(pct)).toFixed(1)}`)
      .join(" ");
  const son = (pct: number) => prospects(pct / 100, cost, 100).son / cost;
  const daughter = (pct: number) => prospects(pct / 100, cost, 100).daughter;
  const balance = 100 * prospects(0.5, cost, 100).balance;
  return (
    <svg
      viewBox={`0 0 ${WORTH.width} ${WORTH.height}`}
      role="img"
      aria-label={t("experiments.evensexes.view.worth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${WORTH.left},${WORTH.top} V${WORTH.foot} H${WORTH.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <polyline points={line(son)} fill="none" stroke={hue(MALE_HUE)} strokeWidth={2} />
      <polyline points={line(daughter)} fill="none" stroke={hue(FEMALE_HUE)} strokeWidth={2} />
      <circle cx={x(balance)} cy={y(daughter(balance))} r={4} fill="currentColor" />
      <g fontSize={10.5} className="fill-current">
        <text x={x(balance)} y={y(daughter(balance) + 2.2)} textAnchor="middle" fontWeight={600}>
          {t("experiments.evensexes.view.percent", { value: formatNumber(balance, 0, locale) })}
        </text>
        {[0, 5, 10].map((young) => (
          <text key={young} x={WORTH.left - 5} y={y(young) + 4} textAnchor="end">
            {formatNumber(young, 0, locale)}
          </text>
        ))}
        {[0, 50, 100].map((pct) => (
          <text key={pct} x={x(pct)} y={WORTH.foot + 16} textAnchor="middle">
            {formatNumber(pct, 0, locale)}
          </text>
        ))}
        <text x={(WORTH.left + WORTH.right) / 2} y={WORTH.foot + 33} textAnchor="middle">
          {t("experiments.evensexes.view.males_pct")}
        </text>
      </g>
    </svg>
  );
}
