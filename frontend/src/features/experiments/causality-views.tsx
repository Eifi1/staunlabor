/**
 * The drawings of the page "Did it push?": `FilmView` (the two balls), `ShareChart` (how many say "pushed" at every wait, the study's dots, the
 * limit and the reader's own answers) and `GroupsChart` (the same films before three groups).
 *
 * Apart from `causality-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `causality-sections.tsx` the text below it. Every number drawn is the port's (`simulate/causality.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLES_DEG,
  BALL_CM,
  GROUPS,
  JUDGED,
  share,
  WAIT_MS,
  WAITS_MS,
  WAY_CM,
  type Answer,
  type LaunchFigures,
  type Places,
  type Setup,
} from "./simulate/causality";
import { STAGE, VIEW_FRAME } from "./stage";

/** The film: 27 units a centimetre, the red ball's resting place at `x`, `y`; the balls in their own colours, light and dark. */
const FILM = { width: 360, height: 176, x: 200, y: 146, cm: 27 } as const;
const BLUE = "#2f6fde";
const RED = "#d8382f";

/** The two balls; `path` draws where the red one will go, for a film that is not running. */
export function FilmView({ places, path }: { places: Places; path: number | null }) {
  const { t } = useTranslation();
  const r = (BALL_CM / 2) * FILM.cm;
  const x = (cm: number) => FILM.x + cm * FILM.cm;
  const angle = ((path ?? 0) * Math.PI) / 180;
  const along = (cm: number) =>
    `${x(cm * Math.cos(angle)).toFixed(1)},${(FILM.y - cm * Math.sin(angle) * FILM.cm).toFixed(1)}`;
  return (
    <svg
      viewBox={`0 0 ${FILM.width} ${FILM.height}`}
      role="img"
      aria-label={t("experiments.causality.view_film")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {path !== null && (
        <path
          d={`M${along(BALL_CM / 2)} L${along(WAY_CM)}`}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeDasharray="4 5"
          data-testid="path"
        />
      )}
      <circle cx={x(places.blue_cm)} cy={FILM.y} r={r} fill={BLUE} data-testid="blue" />
      <circle cx={x(places.red_cm)} cy={FILM.y - places.red_up_cm * FILM.cm} r={r} fill={RED} data-testid="red" />
    </svg>
  );
}

const CHART = { width: 360, height: 244, left: 42, right: 346, top: 56, foot: 204 } as const;
const STEPS = 90;
const FONT = 11;
const x = (ms: number) => CHART.left + (ms / WAIT_MS[1]) * (CHART.right - CHART.left);
const y = (part: number) => CHART.foot - part * (CHART.foot - CHART.top);
/** The model's curve for one angle and group, over all waits. */
const curve = (angle_deg: number, group: number) =>
  Array.from({ length: STEPS + 1 }, (_, i) => {
    const wait_ms = (WAIT_MS[1] * i) / STEPS;
    return `${x(wait_ms).toFixed(1)},${y(share({ wait_ms, angle_deg, group })).toFixed(1)}`;
  }).join(" ");

/** The two charts' frame: the share upwards, the wait to the right, the line at one half. */
function Axes({ label, testId, children }: { label: string; testId: string; children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-testid={testId}
      data-no-dock
    >
      <g className="fill-current" fontSize={FONT}>
        {[0, 0.5, 1].map((part) => (
          <g key={part}>
            <line
              x1={CHART.left}
              y1={y(part)}
              x2={CHART.right}
              y2={y(part)}
              stroke="currentColor"
              strokeOpacity={part === 1 ? 0.2 : 0.8}
              strokeDasharray={part === 0.5 ? "2 4" : undefined}
            />
            <text x={CHART.left - 5} y={y(part) + 4} textAnchor="end">
              {`${formatNumber(100 * part, 0, locale)}\u00a0%`}
            </text>
          </g>
        ))}
        {[0, 50, 100, 150, 200, 250].map((ms) => (
          <text key={ms} x={x(ms)} y={CHART.foot + 15} textAnchor="middle">
            {formatNumber(ms, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.foot + 32} textAnchor="end">
          {t("experiments.causality.chart.axis")}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** The mark of the reader's own answers. */
function Diamond({ at, up }: { at: number; up: number }) {
  return <path d={`M${at},${up - 6} l6,6 l-6,6 l-6,-6 Z`} fill="none" stroke="currentColor" strokeWidth={2} />;
}

const LEGEND = { columns: [14, 186], rows: [16, 36] } as const;

/** The chart's marks and their words, two by two. */
function Legend({ own }: { own: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [a, b] = LEGEND.columns;
  const [first, second] = LEGEND.rows;
  const word = (key: string, at: number, up: number) => (
    <text x={at + 22} y={up + 4} fontSize={FONT}>
      {t(`experiments.causality.chart.${key}`)}
    </text>
  );
  return (
    <g className="fill-current">
      <line x1={a} y1={first} x2={a + 16} y2={first} stroke={hue(0)} strokeWidth={2.4} />
      {word("model", a, first)}
      <circle cx={b + 8} cy={first} r={3.6} fill={hue(1)} />
      {word("study", b, first)}
      <line x1={a + 8} y1={second - 7} x2={a + 8} y2={second + 7} stroke="currentColor" strokeWidth={1.6} />
      {word("limit", a, second)}
      {own && (
        <>
          <Diamond at={b + 8} up={second} />
          {word("own", b, second)}
        </>
      )}
    </g>
  );
}

/** The share that says "pushed" over the wait, for the angle and the group set; the reader's answers only where they belong, straight on. */
export function ShareChart({
  setup,
  shown,
  own,
}: {
  setup: Setup;
  shown: LaunchFigures;
  own: readonly Answer[] | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { angle_deg, group, wait_ms } = setup;
  const row = (ANGLES_DEG as readonly number[]).indexOf(angle_deg);
  const answers = angle_deg === 0 ? own : null;
  return (
    <Axes label={t("experiments.causality.view_chart")} testId="share-chart">
      <Legend own={answers !== null} />
      {shown.limit_ms !== null && (
        <line
          x1={x(shown.limit_ms)}
          y1={CHART.top}
          x2={x(shown.limit_ms)}
          y2={CHART.foot}
          stroke="currentColor"
          strokeWidth={1.6}
          data-testid="limit"
        />
      )}
      <polyline points={curve(angle_deg, group)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
      {row >= 0 &&
        WAITS_MS.map((ms, i) => (
          <circle key={ms} cx={x(ms)} cy={y(JUDGED[group][row][i] / 100)} r={3.6} fill={hue(1)} data-testid="study" />
        ))}
      {answers &&
        WAITS_MS.map((ms) => {
          const here = answers.filter((answer) => answer.wait_ms === ms);
          const pushed = here.filter((answer) => answer.pushed).length;
          return (
            <g key={ms} data-testid="own">
              <Diamond at={x(ms)} up={y(pushed / here.length)} />
            </g>
          );
        })}
      <circle cx={x(wait_ms)} cy={y(shown.share)} r={5.5} fill={hue(0)} stroke="currentColor" strokeWidth={1.6} />
    </Axes>
  );
}

/** The same films, straight on, before the three groups. */
export function GroupsChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <Axes label={t("experiments.causality.view_groups")} testId="groups-chart">
      {GROUPS.map((group, i) => (
        <g key={group}>
          <line x1={150} y1={13 + 16 * i} x2={166} y2={13 + 16 * i} stroke={hue(i)} strokeWidth={2.4} />
          <text x={172} y={17 + 16 * i} fontSize={FONT} className="fill-current">
            {t("experiments.causality.trick.group", { share: String(group) })}
          </text>
          <polyline points={curve(0, group)} fill="none" stroke={hue(i)} strokeWidth={2.4} />
          {WAITS_MS.map((ms, k) => (
            <circle key={ms} cx={x(ms)} cy={y(JUDGED[group][0][k] / 100)} r={3.4} fill={hue(i)} />
          ))}
        </g>
      ))}
    </Axes>
  );
}
