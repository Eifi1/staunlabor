/**
 * The drawings of seeing with the ears: `HuntView` (the bat, the insect, the rings of the
 * calls and of their echoes, and the bar that times them), `RateChart` (how often the bat
 * calls over the distance) and `PitchView` (the trick: how far each pitch carries).
 *
 * Apart from `bat-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `bat-sections.tsx` the text below it. Every distance
 * and time drawn is the port's (`simulate/bat.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CATCH_M,
  COURSE_KHZ,
  lastCall,
  MOST_M,
  pauseS,
  pitchCourse,
  SOUND_MS,
  type Call,
  type Chase,
  type EchoFigures,
  type Hunt,
} from "./simulate/bat";
import { STAGE, VIEW_FRAME } from "./stage";

/** It is night in both themes; the call is yellow and the echo blue throughout. */
const NIGHT = {
  sky: "#141a33",
  ink: "#e8ecfa",
  bat: "#8d7a6b",
  ear: "#c9a58e",
  moth: "#d9cdb4",
  wing: "#b7a888",
} as const;
const CALL = "#ffd24a";
const ECHO = "#6cc7ff";

/** The drawing: 80 units a metre, the insect at the right, the bat as far left as it is away. */
const SCENE = { width: 560, height: 300, foot: 222, y: 104, moth: 520, perM: 80 } as const;
const BAR = { y: 256, height: 12 } as const;
const left = (metres: number) => SCENE.moth - metres * SCENE.perM;

/** The arc of a call goes ahead of the bat, so many degrees to either side. */
const BEAM = 50;

function Bat({ x, flap, calling }: { x: number; flap: number; calling: boolean }) {
  const lift = 22 + 14 * flap;
  return (
    <g data-bat transform={`translate(${x.toFixed(1)} ${SCENE.y})`} fill={NIGHT.bat}>
      <path d={`M-14,-2 Q-18,${-lift} -34,${-lift - 6} Q-32,${-lift * 0.5} -38,-4 Q-30,-6 -26,2 Z`} />
      <path d={`M-14,2 Q-10,${-lift * 0.8} -20,${-lift - 14} Q-26,${-lift * 0.6} -30,0 Z`} fillOpacity={0.75} />
      <ellipse cx={-20} cy={2} rx={13} ry={6} />
      <circle cx={-7} cy={0} r={6} />
      <path d="M-11,-4 L-12,-14 L-5,-6 Z M-6,-5 L-4,-14 L-1,-4 Z" fill={NIGHT.ear} />
      <circle cx={-5} cy={-1} r={1.1} fill={NIGHT.sky} />
      <path d={calling ? "M0,-1 L-4,2 L0,5 Z" : "M-1,2 L-4,2"} fill={NIGHT.sky} stroke={NIGHT.sky} strokeWidth={0.8} />
    </g>
  );
}

function Insect({ mm, flap }: { mm: number; flap: number }) {
  const size = 0.6 + mm / 32;
  const lift = (6 + 10 * Math.abs(flap)).toFixed(1);
  return (
    <g data-insect transform={`translate(${SCENE.moth} ${SCENE.y}) scale(${size.toFixed(2)})`}>
      <path d={`M8,-1 L14,-${lift} Q22,-${lift} 20,1 Z`} fill={NIGHT.wing} fillOpacity={0.75} />
      <path d={`M5,-1 L8,-${lift} Q18,-${lift} 14,1 Z`} fill={NIGHT.wing} />
      <ellipse cx={9} cy={1} rx={7.5} ry={2.4} fill={NIGHT.moth} />
      <path d="M3,0 L-1,-6 M4,-1 L2,-7" stroke={NIGHT.moth} strokeWidth={0.9} fill="none" />
    </g>
  );
}

const point = (cx: number, r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${(cx + r * Math.cos(rad)).toFixed(1)},${(SCENE.y + r * Math.sin(rad)).toFixed(1)}`;
};

/** One call on its way: its front ahead of the bat, and the echo's round the insect. */
function Rings({ call, since }: { call: Call; since: number }) {
  const out = SOUND_MS * since;
  const back = out - call.distance_m;
  const from = left(call.distance_m);
  const [r, echo] = [out * SCENE.perM, back * SCENE.perM];
  return (
    <g fill="none">
      {r > 1 && out < call.distance_m + 1 && (
        <path
          data-call
          d={`M${point(from, r, -BEAM)}A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${point(from, r, BEAM)}`}
          stroke={CALL}
          strokeWidth={3}
        />
      )}
      {echo > 1 && since < call.delay_s && (
        <circle
          data-echo
          cx={SCENE.moth}
          cy={SCENE.y}
          r={echo.toFixed(1)}
          stroke={ECHO}
          strokeWidth={call.heard ? 2.4 : 1.2}
          strokeDasharray={call.heard ? undefined : "4 6"}
        />
      )}
    </g>
  );
}

/** The time since the last call as a bar, a metre of it as long as a metre above. */
function TimeBar({ call, since }: { call: Call; since: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.bat.scene.${key}`, o);
  const echoed = call.heard && since >= call.delay_s;
  const shown = echoed ? call.delay_s : since;
  const [x0, whole] = [left(MOST_M), MOST_M * SCENE.perM];
  const long = Math.min(whole, (SOUND_MS * shown * SCENE.perM) / 2);
  return (
    <g fontSize={14} className="fill-current">
      <text x={x0} y={BAR.y - 9} data-since>
        {s("since", { ms: formatNumber(1000 * since, 1, locale) })}
      </text>
      <rect x={x0} y={BAR.y} width={whole} height={BAR.height} rx={3} fillOpacity={0.15} />
      <rect data-bar x={x0} y={BAR.y} width={long.toFixed(1)} height={BAR.height} rx={3} fill={echoed ? ECHO : CALL} />
      <rect x={x0} y={BAR.y} width={whole} height={BAR.height} rx={3} fill="none" stroke="currentColor" />
      {echoed && (
        <text x={SCENE.moth} y={BAR.y - 9} textAnchor="end" fontWeight={600}>
          {`${s("echo")}: ${formatNumber(1000 * call.delay_s, 1, locale)} ms`}
        </text>
      )}
      {Array.from({ length: MOST_M + 1 }, (_, m) => (
        <text key={m} x={x0 + m * SCENE.perM} y={BAR.y + 28} textAnchor="middle">
          {m === MOST_M ? `${m} m` : m}
        </text>
      ))}
    </g>
  );
}

/** The bat `clock` seconds into the chase, slowed `slow` times, so that its wings beat for the eye. */
export function HuntView({ hunt, chase, clock, slow }: { hunt: Hunt; chase: Chase; clock: number; slow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const call = lastCall(chase.calls, clock);
  const since = clock - call.at_s;
  const metres = Math.max(CATCH_M, hunt.distance_m - hunt.speed_ms * clock);
  const x = left(metres);
  const flap = Math.sin(2 * Math.PI * 1.1 * clock * slow);
  const over = chase.end_s <= clock;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bat.view_hunt")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <clipPath id="bat-night">
          <rect x={6} y={6} width={SCENE.width - 12} height={SCENE.foot - 6} rx={8} />
        </clipPath>
      </defs>
      <g clipPath="url(#bat-night)">
        <rect width={SCENE.width} height={SCENE.foot} fill={NIGHT.sky} />
        {!over && <Rings call={call} since={since} />}
        <Insect mm={hunt.prey_mm} flap={over && chase.caught ? 0.4 : Math.cos(2 * Math.PI * 2.3 * clock * slow)} />
        <Bat x={x} flap={flap} calling={since < call.length_s} />
        <g stroke={NIGHT.ink} strokeWidth={1.2}>
          <path d={`M${x.toFixed(1)},176v14M${SCENE.moth},176v14M${x.toFixed(1)},183H${SCENE.moth}`} />
        </g>
        <text data-metres x={SCENE.moth} y={209} textAnchor="end" fontSize={15} fill={NIGHT.ink}>
          {`${formatNumber(metres, 2, locale)} m`}
        </text>
      </g>
      <TimeBar call={call} since={since} />
    </svg>
  );
}

const BAT_HUE = 1;
const LIMIT_HUE = 0;
/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 26, right: 310, base: 160, top: 24 };
type Point = readonly [number, number];
const points = (line: readonly Point[]) => line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two axes with their words. */
function Axes({
  up,
  along,
  yTicks,
  xTicks,
}: {
  up: string;
  along: string;
  yTicks: readonly { y: number; text: string }[];
  xTicks: readonly { x: number; text: string }[];
}) {
  return (
    <g fontSize={9} className="fill-current">
      <path
        d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {yTicks.map(({ y, text }) => (
        <text key={text} x={CHART.left - 4} y={y + 3} textAnchor="end">
          {text}
        </text>
      ))}
      {xTicks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const MOST_RATE = 200;
const metreX = (m: number) => CHART.left + (m / MOST_M) * (CHART.right - CHART.left);
const rateY = (hz: number) => CHART.base - (hz / MOST_RATE) * (CHART.base - CHART.top);
const METRES = Array.from({ length: 119 }, (_, i) => CATCH_M + 0.05 * i);

/** How often the bat calls at each distance, and how often the echo would let it. */
export function RateChart({ hunt, shown, metres }: { hunt: Hunt; shown: EchoFigures; metres: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bat.chart.${key}`);
  const rate = (m: number) => 1 / pauseS(m, hunt.speed_ms, m <= shown.range_m);
  // The echo of a call is back after 2d/(c + v): one call each, at most.
  const limit = (m: number) => (SOUND_MS + hunt.speed_ms) / (2 * m);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bat.view_rate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_rate")}
        along={c("axis_distance")}
        yTicks={[0, 50, 100, 150, 200].map((n) => ({ y: rateY(n), text: formatNumber(n, 0, locale) }))}
        xTicks={[1, 2, 3, 4, 5, 6].map((n) => ({ x: metreX(n), text: formatNumber(n, 0, locale) }))}
      />
      <polyline
        points={points([
          [metreX(limit(MOST_RATE)), rateY(MOST_RATE)],
          ...METRES.filter((m) => limit(m) < MOST_RATE).map((m) => [metreX(m), rateY(limit(m))] as const),
        ])}
        fill="none"
        stroke={hue(LIMIT_HUE)}
        strokeWidth={1.3}
      />
      <polyline
        points={points(METRES.map((m) => [metreX(m), rateY(rate(m))] as const))}
        fill="none"
        stroke={hue(BAT_HUE)}
        strokeWidth={2.6}
      />
      <circle data-now cx={metreX(metres).toFixed(1)} cy={rateY(rate(metres)).toFixed(1)} r={4.4} fill={hue(BAT_HUE)} />
      <g fontSize={10} className="fill-current">
        <text x={metreX(1.35)} y={rateY(142)}>
          {c("limit")}
        </text>
        <text x={metreX(0.12)} y={rateY(6)}>
          {c("bat")}
        </text>
      </g>
    </svg>
  );
}

/** A gnat, a small moth and a larger one, mm, and the call's level, dB. */
const SIZES = [
  { mm: 20, hue: 2 },
  { mm: 10, hue: 1 },
  { mm: 3, hue: 0 },
] as const;
const COURSE_DB = 120;
const MOST_RANGE = 7;
/** Where most bats that hunt insects in the air call, kHz. */
const HUNTERS = [20, 60] as const;
const pitchX = (khz: number) => {
  const [low, high] = COURSE_KHZ;
  return CHART.left + (Math.log(khz / low) / Math.log(high / low)) * (CHART.right - CHART.left);
};
const rangeY = (m: number) => CHART.base - (m / MOST_RANGE) * (CHART.base - CHART.top);

/** How far away an insect is heard, over the pitch of the call: for each size one pitch carries furthest. */
export function PitchView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bat.pitch.${key}`);
  const lines = useMemo(
    () =>
      SIZES.map((size) => {
        const line = pitchCourse(size.mm, COURSE_DB);
        return { ...size, line, best: line.reduce((a, b) => (b[1] > a[1] ? b : a)) };
      }),
    [],
  );
  const [from, to] = HUNTERS.map(pitchX);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bat.view_pitch")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={from}
        y={CHART.top}
        width={to - from}
        height={CHART.base - CHART.top}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <text x={(from + to) / 2} y={CHART.top + 12} fontSize={9.5} textAnchor="middle" className="fill-current">
        {c("band")}
      </text>
      <Axes
        up={c("axis_range")}
        along={c("axis_pitch")}
        yTicks={[0, 2, 4, 6].map((n) => ({ y: rangeY(n), text: formatNumber(n, 0, locale) }))}
        xTicks={[5, 10, 20, 50, 100].map((n) => ({ x: pitchX(n), text: formatNumber(n, 0, locale) }))}
      />
      {lines.map(({ mm, hue: which, line, best }) => (
        <g key={mm}>
          <polyline
            points={points(line.map(([khz, m]) => [pitchX(khz), rangeY(m)] as const))}
            fill="none"
            stroke={hue(which)}
            strokeWidth={2.2}
          />
          <circle cx={pitchX(best[0])} cy={rangeY(best[1])} r={3.6} fill={hue(which)} />
          <text
            x={pitchX(best[0])}
            y={rangeY(best[1]) - 7}
            fontSize={10}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${formatNumber(mm, 0, locale)} mm`}
          </text>
        </g>
      ))}
    </svg>
  );
}
