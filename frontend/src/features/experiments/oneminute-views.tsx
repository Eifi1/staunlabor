/**
 * The drawings of the page "How long is a minute?": `PressesView` (the visitor's own presses beside the study's), `ClocksView` (the
 * model: the clock outside and the inner one, and where the presses fall) and `PaceView` (the trick: the inner clock's two paces).
 *
 * Apart from `oneminute-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/oneminute.ts`) or the visitor's own press.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NEAR, STUDY, studied, type OneminuteFigures, type Setup } from "./simulate/oneminute";
import { STAGE, VIEW_FRAME } from "./stage";

const WAITING_HUE = 2;
const BUSY_HUE = 4;
const LEFT = 16;
const RIGHT = 384;
/** The time axis goes to twice the time asked for. */
const SPAN = 2;
/** From the inner clock's to the bell's edge, in standard deviations. */
const TAIL = 4;

/** Where a moment lies on an axis from naught to twice the time asked for; what is later, at its end. */
const xOf = (seconds: number, target: number) =>
  LEFT + (Math.min(SPAN * target, Math.max(0, seconds)) / (SPAN * target)) * (RIGHT - LEFT);

/** The seconds outside along a drawing's foot, and their name. */
function SecondsAxis({ target, y }: { target: number; y: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={12} className="fill-current">
      <line x1={LEFT} y1={y} x2={RIGHT} y2={y} stroke="currentColor" opacity={0.6} />
      {[0, 0.5, 1, 1.5, 2].map((share) => {
        const seconds = share * target;
        const x = xOf(seconds, target);
        const anchor = share === 0 ? "start" : share === SPAN ? "end" : "middle";
        return (
          <g key={share}>
            <line x1={x} y1={y} x2={x} y2={y + 5} stroke="currentColor" opacity={0.6} />
            <text x={share === 0 ? x - 4 : share === SPAN ? x + 4 : x} y={y + 18} textAnchor={anchor}>
              {formatNumber(seconds, Number.isInteger(seconds) ? 0 : 1, locale)}
            </text>
          </g>
        );
      })}
      <text x={(LEFT + RIGHT) / 2} y={y + 35} textAnchor="middle">
        {t("experiments.oneminute.chart.outside")}
      </text>
    </g>
  );
}

const PRESSES = { width: 400, height: 184, first: 44, apart: 56, foot: 142 } as const;

/** The visitor's presses at this time asked for, waiting above and with sums below, and where the study's people would have pressed. */
export function PressesView({
  target,
  waiting,
  busy,
}: {
  target: number;
  waiting: readonly number[];
  busy: readonly number[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oneminute.chart.${key}`);
  const study = studied(target);
  const rows = [
    { key: "waiting", presses: waiting, studied_s: study.waiting_s, colour: hue(WAITING_HUE) },
    { key: "busy", presses: busy, studied_s: study.busy_s, colour: hue(BUSY_HUE) },
  ];
  const asked = xOf(target, target);
  return (
    <svg
      viewBox={`0 0 ${PRESSES.width} ${PRESSES.height}`}
      role="img"
      aria-label={t("experiments.oneminute.view_presses")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={asked} y1={12} x2={asked} y2={PRESSES.foot} stroke="currentColor" strokeWidth={2} />
      {rows.map(({ key, presses, studied_s, colour }, row) => {
        const y = PRESSES.first + row * PRESSES.apart;
        const x = xOf(studied_s, target);
        return (
          <g key={key}>
            <text x={LEFT} y={y - 18} fontSize={12} className="fill-current">
              {c(key)}
            </text>
            <line x1={LEFT} y1={y} x2={RIGHT} y2={y} stroke="currentColor" opacity={0.25} />
            <path
              data-testid="studied"
              d={`M${x.toFixed(2)},${y + 8}l-6,11h12z`}
              fill="none"
              stroke={colour}
              strokeWidth={2}
            />
            {presses.map((press, i) => (
              <circle
                key={i}
                data-testid="press"
                cx={xOf(press, target)}
                cy={y}
                r={6}
                fill={colour}
                fillOpacity={0.75}
                stroke="var(--bg-surface-2)"
              />
            ))}
          </g>
        );
      })}
      <SecondsAxis target={target} y={PRESSES.foot} />
    </svg>
  );
}

const CLOCKS = { width: 400, height: 288, bar: 14, outside: 34, inner: 82, crest: 128, foot: 246 } as const;

/** One clock's bar: how many seconds it has counted. */
function ClockBar({ name, seconds, target, y, colour }: ClockBarProps) {
  const locale = useLocale();
  return (
    <g>
      <text x={LEFT} y={y - 7} fontSize={12} className="fill-current">
        {`${name}: ${formatNumber(seconds, 0, locale)}\u00a0s`}
      </text>
      <rect
        x={LEFT}
        y={y}
        width={RIGHT - LEFT}
        height={CLOCKS.bar}
        rx={3}
        fill="none"
        stroke="currentColor"
        opacity={0.3}
      />
      <rect
        data-testid="clock"
        x={LEFT}
        y={y}
        width={xOf(seconds, target) - LEFT}
        height={CLOCKS.bar}
        rx={3}
        fill={colour}
      />
    </g>
  );
}

interface ClockBarProps {
  name: string;
  seconds: number;
  target: number;
  y: number;
  colour: string;
}

/** The bell of the presses, drawn as high whether it is wide or narrow. */
function bell(shown: OneminuteFigures, target: number): string {
  const points: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const z = -TAIL + (2 * TAIL * i) / 80;
    const seconds = shown.press_s + z * shown.scatter_s;
    if (seconds > SPAN * target) break;
    const y = CLOCKS.foot - Math.exp(-(z ** 2) / 2) * (CLOCKS.foot - CLOCKS.crest);
    points.push(`${xOf(seconds, target).toFixed(2)},${y.toFixed(2)}`);
  }
  const [first, last] = [points[0], points[points.length - 1]].map((p) => p.split(",")[0]);
  return [`${first},${CLOCKS.foot}`, ...points, `${last},${CLOCKS.foot}`].join(" ");
}

/** The two clocks `clock` seconds after the start; once the inner one has reached the time asked for, the press falls. */
export function ClocksView({ setup, shown, clock }: { setup: Setup; shown: OneminuteFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oneminute.chart.${key}`);
  const target = setup.target_s;
  const asked = xOf(target, target);
  const press = xOf(shown.press_s, target);
  const near = xOf(target * (1 - NEAR), target);
  return (
    <svg
      viewBox={`0 0 ${CLOCKS.width} ${CLOCKS.height}`}
      role="img"
      aria-label={t("experiments.oneminute.view_clocks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={near}
        y={CLOCKS.crest - 8}
        width={xOf(target * (1 + NEAR), target) - near}
        height={CLOCKS.foot - CLOCKS.crest + 8}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <polygon data-testid="bell" points={bell(shown, target)} fill={hue(WAITING_HUE)} fillOpacity={0.45} />
      <ClockBar name={c("clock_outside")} seconds={clock} target={target} y={CLOCKS.outside} colour="currentColor" />
      <ClockBar
        name={c("clock_inner")}
        seconds={(clock * setup.inner_s) / 60}
        target={target}
        y={CLOCKS.inner}
        colour={hue(WAITING_HUE)}
      />
      <line
        x1={asked}
        y1={CLOCKS.outside - 4}
        x2={asked}
        y2={CLOCKS.foot}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {clock >= shown.press_s && (
        <g data-testid="pressed" stroke={hue(BUSY_HUE)} fill={hue(BUSY_HUE)}>
          <line x1={press} y1={CLOCKS.outside + CLOCKS.bar} x2={press} y2={CLOCKS.foot} strokeWidth={2} />
          <circle cx={press} cy={CLOCKS.outside + CLOCKS.bar / 2} r={6} stroke="var(--bg-surface-2)" />
        </g>
      )}
      <SecondsAxis target={target} y={CLOCKS.foot} />
    </svg>
  );
}

const PACE = { width: 400, height: 306, left: 34, right: 386, top: 88, bottom: 258, most: 90, asked: 60 } as const;

/** How many seconds the inner clock has counted, over the seconds outside: only waiting, with a task beside it, and rightly. */
export function PaceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xAt = (seconds: number) => PACE.left + (seconds / PACE.most) * (PACE.right - PACE.left);
  const yAt = (seconds: number) => PACE.bottom - (seconds / PACE.most) * (PACE.bottom - PACE.top);
  const [waiting, busy] = STUDY[PACE.asked];
  const study = studied(PACE.asked);
  const lines = [
    { key: "waiting", inner: waiting, colour: hue(WAITING_HUE), press: study.waiting_s },
    { key: "right", inner: PACE.asked, colour: "currentColor", dash: "5 4" },
    { key: "busy", inner: busy, colour: hue(BUSY_HUE), press: study.busy_s },
  ];
  return (
    <svg
      viewBox={`0 0 ${PACE.width} ${PACE.height}`}
      role="img"
      aria-label={t("experiments.oneminute.view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {lines.map(({ key, colour, dash }, k) => (
        <g key={key}>
          <line
            x1={10}
            y1={14 + k * 18}
            x2={30}
            y2={14 + k * 18}
            stroke={colour}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={37} y={18 + k * 18} fontSize={12} className="fill-current">
            {t(`experiments.oneminute.trick.${key}`)}
          </text>
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        <text x={10} y={PACE.top - 10}>
          {t("experiments.oneminute.chart.inside")}
        </text>
        {[0, 30, 60, 90].map((seconds) => (
          <g key={seconds}>
            <line
              x1={PACE.left}
              y1={yAt(seconds)}
              x2={PACE.right}
              y2={yAt(seconds)}
              stroke="currentColor"
              opacity={seconds === PACE.asked ? 0.8 : 0.25}
            />
            <text x={PACE.left - 6} y={yAt(seconds) + 4} textAnchor="end">
              {seconds}
            </text>
          </g>
        ))}
        {[0, 30, 90].map((seconds) => (
          <text key={seconds} x={xAt(seconds)} y={PACE.bottom + 18} textAnchor="middle">
            {seconds}
          </text>
        ))}
        <text x={(PACE.left + PACE.right) / 2} y={PACE.bottom + 36} textAnchor="middle">
          {t("experiments.oneminute.chart.outside")}
        </text>
      </g>
      {lines.map(({ key, inner, colour, dash, press }) => {
        const end = Math.min(PACE.most, (PACE.most * 60) / inner);
        return (
          <g key={key}>
            <line
              data-testid="course"
              x1={xAt(0)}
              y1={yAt(0)}
              x2={xAt(end)}
              y2={yAt((end * inner) / 60)}
              stroke={colour}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            {press !== undefined && (
              <>
                <line
                  x1={xAt(press)}
                  y1={yAt(PACE.asked)}
                  x2={xAt(press)}
                  y2={PACE.bottom + 5}
                  stroke={colour}
                  strokeWidth={1.5}
                />
                <circle cx={xAt(press)} cy={yAt(PACE.asked)} r={4.5} fill={colour} />
                <text
                  x={xAt(press)}
                  y={PACE.bottom + 18}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  className="fill-current"
                >
                  {formatNumber(press, 0, locale)}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
