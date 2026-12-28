/**
 * The drawings of steering eight minutes late: `SceneView`, `DelayChart` and `WaysChart`, and how they spell a time (`spell`).
 *
 * Apart from `delayedrover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `delayedrover-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/delayedrover.ts`); the rover's way is to scale, the rover and the rock are not.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DAYS, figures, oneWayS, waysAt, type DelayFigures, type Drive, type Setup } from "./simulate/delayedrover";
import { STAGE, VIEW_FRAME } from "./stage";

/** The pictures' colour and the stop's, the same in every drawing. */
const PICTURE_HUE = 0;
const STOP_HUE = 1;
const GROUND = "var(--bg-surface-2)";
/** Behind words that a line may run through. */
const HALO = { stroke: GROUND, strokeWidth: 4, paintOrder: "stroke" } as const;

const DAY_MS = 86_400_000;
const NOON_2000 = Date.UTC(2000, 0, 1, 12);

const dateOf = (day: number, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    NOON_2000 + day * DAY_MS,
  );

/** A time as one says it: 1.3 s, 45 s, 7 min 58 s, 2 h 05 min. */
export function spell(seconds: number, locale: string): string {
  const two = (value: number) => String(value).padStart(2, "0");
  if (seconds < 9.95) return `${formatNumber(seconds, 1, locale)}\u00a0s`;
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole}\u00a0s`;
  if (whole < 3600) return `${Math.floor(whole / 60)}\u00a0min ${two(whole % 60)}\u00a0s`;
  const minutes = Math.round(seconds / 60);
  return `${Math.floor(minutes / 60)}\u00a0h ${two(minutes % 60)}\u00a0min`;
}

/** The scene: the screen on the Earth above, the signals between, the rover below; the rover's nose starts at `start`, the rock stands at
 *  `rock`. */
const VIEW = { width: 400, height: 304, start: 60, rock: 330, screen: 94, there: 262, top: 108, foot: 178 } as const;
/** As many pictures are drawn on their way at once. */
const PICTURES = 4;
/** Where a signal's way takes less than this on the page, s, the pictures stand still: they would only flicker. */
const LEAST_WAY_S = 1;

const across = (m: number, rock_m: number) => VIEW.start + ((VIEW.rock - VIEW.start) * m) / rock_m;

/** The rover, its nose at `x`, on the ground at `y`; at the rock it stands tilted. */
function Rover({ x, y, tilted }: { x: number; y: number; tilted: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y})${tilted ? " rotate(9)" : ""}`} className="fill-current">
      <rect x={-37} y={-19} width={33} height={9} rx={2} />
      <path d="M-11,-19 V-31" stroke="currentColor" strokeWidth={2.5} />
      <rect x={-15} y={-37} width={12} height={7} rx={1.5} />
      {[-32, -19, -6].map((wheel) => (
        <circle key={wheel} cx={wheel} cy={-5} r={5} stroke={GROUND} strokeWidth={1.5} />
      ))}
    </g>
  );
}

/** One of the two places: the ground, what the camera makes out, the rover and, if it is to be seen, the rock. */
function Ground({ y, x, setup, rock_m, rock }: { y: number; x: number; setup: Setup; rock_m: number; rock: boolean }) {
  const hue = useChartHue();
  const nose = across(x, rock_m);
  // As far as the camera sees, at most to the rock, which hides what is behind it.
  const sees = Math.min(VIEW.rock + 6, across(x + setup.sight_m, rock_m));
  // Up to a rounding: at the drive's last moment the picture's place is worked out through the delay.
  const hit = x > rock_m - 1e-6;
  return (
    <g>
      {!hit && (
        <path
          d={`M${(nose - 4).toFixed(1)},${y - 33} L${sees.toFixed(1)},${y} H${nose.toFixed(1)} Z`}
          fill={hue(PICTURE_HUE)}
          fillOpacity={0.22}
        />
      )}
      <line x1={12} y1={y} x2={388} y2={y} stroke="currentColor" strokeWidth={1.5} />
      {rock && (
        <path
          d={`M${VIEW.rock},${y} l5,-15 l11,-6 l12,7 l4,14 Z`}
          fill="currentColor"
          fillOpacity={0.55}
          stroke="currentColor"
        />
      )}
      <Rover x={nose} y={y} tilted={hit} />
    </g>
  );
}

/** The signals between the two: pictures rising at the left, the stop going down at the right. */
function Signals({ shown, t, command }: { shown: DelayFigures; t: number; command: number | null }) {
  const { t: say } = useTranslation();
  const hue = useChartHue();
  const { top, foot } = VIEW;
  const at = (share: number) => foot - (foot - top) * share;
  const gone = shown.one_way_s / shown.pace < LEAST_WAY_S ? 0.5 / PICTURES : t / shown.one_way_s;
  return (
    <g>
      <g stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 4">
        <line x1={24} y1={top} x2={24} y2={foot} />
        <line x1={376} y1={top} x2={376} y2={foot} />
      </g>
      {Array.from({ length: PICTURES }, (_, k) => (
        <circle key={k} cx={24} cy={at((gone + k / PICTURES) % 1)} r={4.5} fill={hue(PICTURE_HUE)} />
      ))}
      {command !== null && (
        <rect x={369} y={at(1 - command) - 7} width={14} height={14} fill={hue(STOP_HUE)} stroke="currentColor" />
      )}
      <g className="fill-current">
        <text x={36} y={(top + foot) / 2 + 4}>
          {`↑ ${say("experiments.delayedrover.scene.pictures")}`}
        </text>
        <text x={363} y={(top + foot) / 2 + 4} textAnchor="end">
          {`${say("experiments.delayedrover.scene.stop")} ↓`}
        </text>
      </g>
    </g>
  );
}

/** The drive `t` seconds after the start: what the screen shows, what is on its way, and what is. */
export function SceneView({ setup, shown, now, t }: { setup: Setup; shown: DelayFigures; now: Drive; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => say(`experiments.delayedrover.scene.${key}`, values);
  const { rock_m } = shown;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={say("experiments.delayedrover.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <rect x={6} y={6} width={388} height={96} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <Ground y={VIEW.screen} x={now.screen_m} setup={setup} rock_m={rock_m} rock={now.rock_seen} />
      <Ground y={VIEW.there} x={now.rover_m} setup={setup} rock_m={rock_m} rock />
      <Signals shown={shown} t={t} command={now.command} />
      <g className="fill-current">
        <text x={14} y={24} fontWeight={700}>
          {w("screen")}
        </text>
        <text x={14} y={204} fontWeight={700}>
          {w(`there_${setup.place}`)}
        </text>
        <text x={200} y={128} textAnchor="middle">
          {w("way", { t: spell(shown.one_way_s, locale) })}
        </text>
        <text x={200} y={168} textAnchor="middle">
          {w("clock", { t: spell(t, locale) })}
        </text>
        <path
          d={`M${VIEW.start},270 v8 M${VIEW.rock},270 v8 M${VIEW.start},274 H${VIEW.rock}`}
          stroke="currentColor"
          strokeWidth={1.5}
          fill="none"
        />
        <text x={(VIEW.start + VIEW.rock) / 2} y={294} textAnchor="middle">
          {`${formatNumber(rock_m, Number.isInteger(rock_m) ? 0 : 1, locale)}\u00a0m`}
        </text>
      </g>
    </svg>
  );
}

const YEARS = { width: 400, height: 220, left: 34, right: 384, top: 44, foot: 180, most_min: 25 } as const;
/** The delay is drawn from day to day in steps of this many. */
const STEP_D = 11;
const dayX = (day: number) => YEARS.left + ((YEARS.right - YEARS.left) * (day - DAYS[0])) / (DAYS[1] - DAYS[0]);
const minuteY = (s: number) => YEARS.foot - ((YEARS.foot - YEARS.top) * s) / 60 / YEARS.most_min;

/** The delay from Mars over ten years, the day set as a dot; for the Moon only its one number. */
export function DelayChart({ setup, shown }: { setup: Setup; shown: DelayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(
    () =>
      Array.from({ length: Math.floor((DAYS[1] - DAYS[0]) / STEP_D) + 1 }, (_, i) => DAYS[0] + STEP_D * i)
        .map((day) => `${dayX(day).toFixed(1)},${minuteY(oneWayS("mars", day)).toFixed(1)}`)
        .join(" "),
    [],
  );
  const said: Record<string, string> = { date: dateOf(setup.day, locale), t: spell(shown.one_way_s, locale) };
  return (
    <svg
      viewBox={`0 0 ${YEARS.width} ${YEARS.height}`}
      role="img"
      aria-label={t("experiments.delayedrover.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <g className="fill-current">
        {[0, 10, 20].map((min) => (
          <g key={min}>
            <line
              x1={YEARS.left}
              y1={minuteY(60 * min)}
              x2={YEARS.right}
              y2={minuteY(60 * min)}
              stroke="currentColor"
              strokeOpacity={min ? 0.2 : 1}
            />
            <text x={YEARS.left - 7} y={minuteY(60 * min) + 4} textAnchor="end">
              {min}
            </text>
          </g>
        ))}
        <text x={10} y={22}>
          min
        </text>
        {[2026, 2028, 2030, 2032, 2034, 2036].map((year) => {
          const x = dayX((Date.UTC(year, 0, 1, 12) - NOON_2000) / DAY_MS);
          return (
            <g key={year}>
              <line x1={x} y1={YEARS.foot} x2={x} y2={YEARS.foot + 5} stroke="currentColor" />
              <text x={Math.min(x, 380)} y={YEARS.foot + 21} textAnchor="middle">
                {year}
              </text>
            </g>
          );
        })}
        <text x={390} y={22} textAnchor="end" fontWeight={700}>
          {t(`experiments.delayedrover.chart.${setup.place}`, said)}
        </text>
      </g>
      <polyline points={curve} fill="none" stroke={hue(PICTURE_HUE)} strokeWidth={2.5} />
      {setup.place === "mars" && (
        <circle
          cx={dayX(setup.day)}
          cy={minuteY(shown.one_way_s)}
          r={6}
          fill={hue(STOP_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

const WAYS = {
  width: 400,
  height: 300,
  left: 40,
  right: 384,
  top: 80,
  foot: 250,
  most_min: 25,
  most_m_h: 160,
} as const;
const delayX = (min: number) => WAYS.left + ((WAYS.right - WAYS.left) * min) / WAYS.most_min;
const speedY = (mH: number) => WAYS.foot - ((WAYS.foot - WAYS.top) * mH) / WAYS.most_m_h;
/** Every quarter of a minute, from nearly none. */
const DELAYS_MIN = Array.from({ length: 101 }, (_, i) => Math.max(0.01, i / 4));

/** What three ways to drive make on average, over the delay, with the page's rover; the dots stand at the page's day. */
export function WaysChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { one_way_s } = figures(setup);
  const at = (min: number) => waysAt(60 * min, setup.speed_cm_s, setup.sight_m);
  const here = at(one_way_s / 60);
  const rows = [
    { key: "creep", of: "creep_m_h", colour: hue(PICTURE_HUE), dash: undefined, y: 18, below: false },
    // The lowest curve has its number below, or the one above would run through it.
    { key: "stopgo", of: "stopgo_m_h", colour: hue(STOP_HUE), dash: undefined, y: 36, below: true },
    { key: "auto", of: "auto_m_h", colour: "currentColor", dash: "7 4", y: 54, below: false },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${WAYS.height}`}
      role="img"
      aria-label={t("experiments.delayedrover.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <g className="fill-current">
        {[0, 50, 100, 150].map((mH) => (
          <g key={mH}>
            <line
              x1={WAYS.left}
              y1={speedY(mH)}
              x2={WAYS.right}
              y2={speedY(mH)}
              stroke="currentColor"
              strokeOpacity={mH ? 0.2 : 1}
            />
            <text x={WAYS.left - 7} y={speedY(mH) + 4} textAnchor="end">
              {mH}
            </text>
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25].map((min) => (
          <g key={min}>
            <line x1={delayX(min)} y1={WAYS.foot} x2={delayX(min)} y2={WAYS.foot + 5} stroke="currentColor" />
            <text x={delayX(min)} y={WAYS.foot + 20} textAnchor="middle">
              {min}
            </text>
          </g>
        ))}
        <text x={(WAYS.left + WAYS.right) / 2} y={WAYS.height - 8} textAnchor="middle">
          {t("experiments.delayedrover.ways.axis")}
        </text>
      </g>
      {rows.map(({ key, of, colour, dash, y }) => (
        <g key={key}>
          <line x1={10} y1={y - 4} x2={34} y2={y - 4} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <text x={41} y={y} className="fill-current">
            {t(`experiments.delayedrover.ways.${key}`)}
          </text>
          <polyline
            points={DELAYS_MIN.map((min) => `${delayX(min).toFixed(1)},${speedY(at(min)[of]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
        </g>
      ))}
      {rows.map(({ key, of, colour, below }) => (
        <g key={key}>
          <circle cx={delayX(one_way_s / 60)} cy={speedY(here[of])} r={5} fill={colour} stroke="currentColor" />
          <text
            x={delayX(one_way_s / 60) + (below ? -9 : 9)}
            y={speedY(here[of]) + (below ? 15 : -7)}
            textAnchor={below ? "end" : "start"}
            className="fill-current"
            {...HALO}
          >
            {formatNumber(here[of], 0, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
