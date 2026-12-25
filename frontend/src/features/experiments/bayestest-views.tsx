/**
 * The drawings of the positive test: `CrowdView` (a thousand people as dots, a ring for every alarm, and the alarms
 * sorted under them), `CrowdKey` (what the marks mean), `CurveView` (how much an alarm is worth, by how frequent the
 * illness is) and `ArrowsView` (an alarm's step in odds, equally long from anywhere).
 *
 * Apart from `bayestest-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bayestest-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/bayestest.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, PEOPLE, SICK, type Kind, type Setup } from "./simulate/bayestest";
import { STAGE, VIEW_FRAME } from "./stage";

const SICK_HUE = 1;

/** The crowd in its own units: 50 columns of 20, filled column by column, and the alarms' bar below. */
const CROWD = { width: 560, height: 318, left: 10, top: 10, rows: 20, pitch: 10.8, bar: 268, barHeight: 20 };
const RIGHT = CROWD.width - CROWD.left;
const DOT = { healthy: 1.9, sick: 3.4, ring: 4.4 };

const xOf = (i: number) => CROWD.left + (Math.floor(i / CROWD.rows) + 0.5) * CROWD.pitch;
const yOf = (i: number) => CROWD.top + ((i % CROWD.rows) + 0.5) * CROWD.pitch;

/** Circles of one size as one path: a thousand elements would be drawn anew at every frame. */
function circles(places: readonly number[], r: number): string {
  return places
    .map(
      (i) => `M${(xOf(i) - r).toFixed(1)} ${yOf(i).toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`,
    )
    .join("");
}

/** The alarms among the first `tested`: right ones and false ones, and the places of the rings. */
export function sorted(people: readonly number[], tests: number, tested: number) {
  const seen = people.slice(0, tested).map((mark, place) => ({ sick: mark >= 3, rings: mark % 3, place }));
  const alarms = seen.filter((one) => one.rings === tests);
  const right = alarms.filter((one) => one.sick).length;
  return {
    right,
    wrong: alarms.length - right,
    alarms: alarms.map((one) => one.place),
    once: seen.filter((one) => one.rings > 0 && one.rings < tests).map((one) => one.place),
  };
}

/** The thousand, those tested so far with their rings, and what the alarms are made of. */
export function CrowdView({
  kind,
  people,
  tests,
  tested,
}: {
  kind: Kind;
  people: readonly number[];
  tests: number;
  tested: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.bayestest.words.${kind}.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const dots = useMemo(() => {
    const places = people.map((_, i) => i);
    return {
      healthy: circles(
        places.filter((i) => people[i] < 3),
        DOT.healthy,
      ),
      sick: circles(
        places.filter((i) => people[i] >= 3),
        DOT.sick,
      ),
    };
  }, [people]);
  const { right, wrong, alarms, once } = sorted(people, tests, tested);
  const total = right + wrong;
  const width = RIGHT - CROWD.left;
  const share = total > 0 ? (width * right) / total : 0;
  const front = CROWD.left + (tested / CROWD.rows) * CROWD.pitch;
  return (
    <svg
      viewBox={`0 0 ${CROWD.width} ${CROWD.height}`}
      role="img"
      aria-label={t("experiments.bayestest.view_crowd")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={dots.healthy} fill="currentColor" fillOpacity={0.55} />
      <path d={dots.sick} fill={hue(SICK_HUE)} />
      <path d={circles(once, DOT.ring)} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="2 2" />
      <path d={circles(alarms, DOT.ring)} fill="none" stroke="currentColor" strokeWidth={1.8} />
      {tested < PEOPLE && (
        <line
          x1={front}
          y1={4}
          x2={front}
          y2={CROWD.top + CROWD.rows * CROWD.pitch + 6}
          stroke={hue(SICK_HUE)}
          strokeWidth={2}
        />
      )}
      <text x={CROWD.left} y={256} fontSize={17} className="fill-current">
        {w(tests === 2 ? "alarms_2" : "alarms_1", { n: n(total) })}
      </text>
      {total > 0 && <rect x={CROWD.left} y={CROWD.bar} width={share} height={CROWD.barHeight} fill={hue(SICK_HUE)} />}
      <rect
        x={CROWD.left}
        y={CROWD.bar}
        width={width}
        height={CROWD.barHeight}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <text data-testid="right" x={CROWD.left} y={307} fontSize={17} fontWeight={600} className="fill-current">
        {w("right", { n: n(right) })}
      </text>
      <text data-testid="wrong" x={RIGHT} y={307} fontSize={17} textAnchor="end" className="fill-current">
        {w("wrong", { n: n(wrong) })}
      </text>
    </svg>
  );
}

/** What the crowd's marks mean, in words beside each mark. */
export function CrowdKey({ kind, tests }: { kind: Kind; tests: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const marks = [
    { key: "sick", r: 5, fill: hue(SICK_HUE), stroke: "none", dash: "none" },
    { key: "healthy", r: 3, fill: "currentColor", stroke: "none", dash: "none" },
    ...(tests === 2 ? [{ key: "once", r: 6, fill: "none", stroke: "currentColor", dash: "2.5 2.5" }] : []),
    { key: tests === 2 ? "twice" : "alarm", r: 6, fill: "none", stroke: "currentColor", dash: "none" },
  ];
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {marks.map(({ key, r, fill, stroke, dash }) => (
        <span key={key} className="inline-flex items-center gap-1.5">
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0">
            <circle cx={8} cy={8} r={r} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
          </svg>
          {t(`experiments.bayestest.words.${kind}.key.${key}`)}
        </span>
      ))}
    </span>
  );
}

const CHART = { width: 560, height: 244, left: 62, right: 536, top: 18, foot: 190 };
const TICKS = [1, 10, 100, 500];
const STEPS = 80;

const along = (sick: number) =>
  CHART.left + ((CHART.right - CHART.left) * Math.log(sick / SICK[0])) / Math.log(SICK[1]);
const up = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;

/** The share of right alarms from one ill of a thousand to every second one, for this many tests. */
function curve(setup: Setup, tests: number): string {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const sick = Math.min(SICK[1], SICK[0] * SICK[1] ** (i / STEPS));
    return `${along(sick).toFixed(1)},${up(figures({ ...setup, sick, tests }).alarm_right).toFixed(1)}`;
  }).join(" ");
}

/** How much an alarm of this test is worth, by how frequent what it looks for is. */
export function CurveView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const here = { x: along(setup.sick), y: up(figures(setup).alarm_right) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bayestest.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={up(share)}
            x2={CHART.right}
            y2={up(share)}
            stroke="currentColor"
            strokeOpacity={share === 0.5 ? 0.9 : 0.4}
            strokeDasharray={share === 0.5 ? "6 4" : undefined}
          />
          <text x={CHART.left - 8} y={up(share) + 5} fontSize={15} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      {TICKS.map((sick) => (
        <text key={sick} x={along(sick)} y={CHART.foot + 20} fontSize={15} textAnchor="middle" className="fill-current">
          {formatNumber(sick, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.foot + 44}
        fontSize={15}
        textAnchor="middle"
        className="fill-current"
      >
        {t(`experiments.bayestest.words.${setup.kind}.sick`)}
      </text>
      <line x1={here.x} y1={CHART.foot} x2={here.x} y2={here.y} stroke="currentColor" strokeWidth={1.2} />
      {setup.tests === 2 && (
        <polyline points={curve(setup, 1)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="2 4" />
      )}
      <polyline
        points={curve(setup, setup.tests)}
        fill="none"
        stroke={hue(SICK_HUE)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={here.x} cy={here.y} r={6} fill={hue(SICK_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The ruler of odds, from 1:1000 to 1000:1, 80 units for every tenfold. */
const RULER = { width: 560, height: 204, even: 280, decade: 80, foot: 164, first: 40, row: 48 };
const STARTS = [3, 10, 500];
const DECADES = [-3, -2, -1, 0, 1, 2, 3];

/** An alarm of a test of 99 and 99 %, as an arrow on the ruler of odds: from three, ten and 500 of a thousand. */
export function ArrowsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (odds: number) => RULER.even + RULER.decade * Math.log10(odds);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${RULER.width} ${RULER.height}`}
      role="img"
      aria-label={t("experiments.bayestest.view_arrows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STARTS.map((sick, i) => {
        const y = RULER.first + i * RULER.row;
        const one = figures({ kind: "illness", sick, sensitivity_pct: 99, specificity_pct: 99, tests: 1 });
        const from = at(sick / (PEOPLE - sick));
        const to = at(one.hits / one.false_alarms);
        return (
          <g key={sick}>
            <text x={from - 5} y={y - 14} fontSize={16} className="fill-current">
              {t("experiments.bayestest.arrows.row", { n: n(sick), p: n(100 * one.alarm_right, 1) })}
            </text>
            <line x1={RULER.even} y1={y - 8} x2={RULER.even} y2={y + 8} stroke="currentColor" strokeDasharray="3 2" />
            <circle cx={from} cy={y} r={5} fill="currentColor" />
            <line x1={from} y1={y} x2={to - 10} y2={y} stroke={hue(SICK_HUE)} strokeWidth={4} />
            <path d={`M${to} ${y}l-13 -7v14z`} fill={hue(SICK_HUE)} />
          </g>
        );
      })}
      <line x1={at(1e-3)} y1={RULER.foot} x2={at(1e3)} y2={RULER.foot} stroke="currentColor" strokeWidth={1.5} />
      {DECADES.map((power) => (
        <g key={power}>
          <line
            x1={at(10 ** power)}
            y1={RULER.foot - 5}
            x2={at(10 ** power)}
            y2={RULER.foot + 5}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <text x={at(10 ** power)} y={RULER.foot + 25} fontSize={15} textAnchor="middle" className="fill-current">
            {`${n(10 ** Math.max(0, power))}:${n(10 ** Math.max(0, -power))}`}
          </text>
        </g>
      ))}
    </svg>
  );
}
