/**
 * The drawings of the page of the voice on a thread: `SceneView`, `LevelChart`, `PullChart`.
 *
 * Apart from `cupphone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `cupphone-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/cupphone.ts`).
 */

import { memo, useId, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AIR_M_S,
  airDb,
  carryDb,
  G0,
  HEIGHT_M,
  LENGTH_M,
  MEASURED,
  QUIET_DB,
  THREAD_M_S,
  type Phone,
  type PhoneFigures,
} from "./simulate/cupphone";
import { STAGE, VIEW_FRAME } from "./stage";

/** The thread and what comes over it wear one hue, the air a second. */
const THREAD_HUE = 0;
const AIR_HUE = 1;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, narrow so that its words are read on a phone: the cups' bottoms at `left` and `right`, the
 *  mouth and the ear a cup's depth outside them, the heights to scale with the ground `HEIGHT_M` under the cups. */
const SCENE = { width: 360, height: 246, left: 68, right: 292, cup: 24, axis: 125, ground: 215, skyline: 46 };
const PX_PER_M = (SCENE.ground - SCENE.axis) / HEIGHT_M;
const MOUTH_X = SCENE.left - SCENE.cup;
const EAR_X = SCENE.right + SCENE.cup;
/** The jolt in the thread: how wide, and how far it moves the marks along the thread, both enlarged. */
const JOLT = { width: 13, moves: 5 };
const MARKS = 38;
/** How much further than through the air the jolt has come. */
const FASTER = THREAD_M_S / AIR_M_S;

const alongX = (part: number) => SCENE.left + part * (SCENE.right - SCENE.left);
const hangY = (part: number, sagM: number) => SCENE.axis + PX_PER_M * sagM * 4 * part * (1 - part);

/** Someone from the side, looking to the right (`toward` 1) or to the left (-1), a cup before the face. */
function Person({ x, toward }: { x: number; toward: 1 | -1 }) {
  const { axis, ground, cup } = SCENE;
  const face = x + toward * 18;
  return (
    <g className="fill-current">
      <circle cx={x} cy={axis - 5} r={16} />
      <rect x={x - 10} y={axis + 14} width={20} height={ground - axis - 14} rx={8} />
      <line
        x1={x}
        y1={axis + 26}
        x2={face + toward * 12}
        y2={axis + 9}
        stroke="currentColor"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <polygon
        points={line([
          [face, axis - 12],
          [face + toward * cup, axis - 8],
          [face + toward * cup, axis + 8],
          [face, axis + 12],
        ])}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** Whoever holds the thread fast in the middle. */
function Holder({ sagM }: { sagM: number }) {
  const y = hangY(0.5, sagM);
  return (
    <g data-testid="hand" className="fill-current" fillOpacity={0.75}>
      <circle cx={180} cy={78} r={13} />
      <rect x={171} y={94} width={18} height={SCENE.ground - 94} rx={8} />
      <circle cx={180} cy={y} r={7} fillOpacity={1} stroke="var(--bg-surface-2)" strokeWidth={2} />
    </g>
  );
}

/** The thread, with marks that the passing jolt pushes together and apart; or lying on the ground. */
function Thread({ shown, share }: { shown: PhoneFigures; share: number }) {
  const hue = useChartHue();
  const { left, right, axis, ground } = SCENE;
  const colour = hue(THREAD_HUE);
  if (shown.sag_m === null) {
    const y = ground - 1;
    return (
      <path
        data-testid="lying"
        d={`M${left},${axis} Q${left + 6},${y} ${left + 44},${y} H${right - 44} Q${right - 6},${y} ${right},${axis}`}
        fill="none"
        stroke={colour}
        strokeWidth={2}
      />
    );
  }
  const sag = shown.sag_m;
  const jolt = share * FASTER;
  const stops = shown.outcome === "held" ? 0.5 : 1;
  const moving = jolt > 0 && jolt < stops;
  const parts = Array.from({ length: MARKS + 1 }, (_, k) => k / MARKS);
  const shift = (part: number) => {
    const away = (alongX(part) - alongX(jolt)) / JOLT.width;
    return moving ? JOLT.moves * Math.exp(-away * away) : 0;
  };
  const near = parts.filter((part) => Math.abs(alongX(part) - alongX(jolt)) < 1.6 * JOLT.width && part <= stops);
  return (
    <>
      <polyline
        points={line(parts.map((part) => [alongX(part), hangY(part, sag)]))}
        fill="none"
        stroke={colour}
        strokeWidth={1.5}
      />
      {moving && near.length > 1 && (
        <polyline
          data-testid="jolt"
          points={line(near.map((part) => [alongX(part), hangY(part, sag)]))}
          fill="none"
          stroke={colour}
          strokeWidth={9}
          strokeOpacity={0.35}
          strokeLinecap="round"
        />
      )}
      {parts.slice(1, -1).map((part) => {
        const x = alongX(part) + shift(part);
        const y = hangY(part, sag);
        return <line key={part} x1={x} y1={y - 4} x2={x} y2={y + 4} stroke={colour} strokeWidth={1.5} />;
      })}
    </>
  );
}

/** The voice in the air: three crests of a ball that grows and thins out. */
function Waves({ share }: { share: number }) {
  const hue = useChartHue();
  const id = useId();
  const reach = share * (EAR_X - MOUTH_X);
  const crests = [0, 9, 18].map((behind) => reach - behind).filter((r) => r > 3);
  return (
    <>
      <clipPath id={id}>
        <rect x={0} y={SCENE.skyline} width={SCENE.width} height={SCENE.ground - SCENE.skyline} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {crests.map((r, k) => (
          <circle
            key={k}
            data-testid={k === 0 ? "wave" : undefined}
            cx={MOUTH_X}
            cy={SCENE.axis}
            r={r}
            fill="none"
            stroke={hue(AIR_HUE)}
            strokeWidth={2.5}
            strokeOpacity={Math.max(0.18, 0.9 / (1 + 4 * share))}
          />
        ))}
      </g>
    </>
  );
}

/** Two people with cups, the thread between them, the voice on both its ways; `share` is how much of the way through the
 *  air the sound has made. */
export function SceneView({ phone, shown, share }: { phone: Phone; shown: PhoneFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, n: string) => t(`experiments.cupphone.scene.${key}`, { n });
  const { width, height, left, right, axis, ground } = SCENE;
  const overThread = shown.thread_db !== null && shown.thread_db >= QUIET_DB && share * FASTER >= 1;
  const overAir = share >= 1;
  const rows = [
    {
      hue: THREAD_HUE,
      text:
        shown.thread_db === null
          ? t("experiments.cupphone.scene.nothing")
          : s("thread", formatNumber(shown.thread_db, 0, locale)),
    },
    { hue: AIR_HUE, text: s("air", formatNumber(shown.air_db, 0, locale)) },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.cupphone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Waves share={share} />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <Person x={26} toward={1} />
      <Person x={width - 26} toward={-1} />
      {phone.thread === "held" && shown.sag_m !== null && <Holder sagM={shown.sag_m} />}
      <Thread shown={shown} share={share} />
      {overThread && (
        <circle
          data-testid="heard"
          cx={width - 26}
          cy={axis - 5}
          r={20}
          fill="none"
          stroke={hue(THREAD_HUE)}
          strokeWidth={4}
        />
      )}
      {overAir && shown.air_db >= QUIET_DB && (
        <circle cx={width - 26} cy={axis - 5} r={25} fill="none" stroke={hue(AIR_HUE)} strokeWidth={3} />
      )}
      <text x={12} y={20} fontSize={12} className="fill-current">
        {s("time", formatNumber(share * shown.air_ms, 1, locale))}
      </text>
      {rows.map((row, k) => (
        <g key={row.hue}>
          <circle cx={226} cy={16 + 18 * k} r={4.5} fill={hue(row.hue)} />
          <text x={236} y={20 + 18 * k} fontSize={12} className="fill-current">
            {row.text}
          </text>
        </g>
      ))}
      <path
        d={`M${left},${height - 18} v8 M${left},${height - 14} H${right} M${right},${height - 18} v8`}
        fill="none"
        stroke="currentColor"
      />
      <text
        x={(left + right) / 2}
        y={height - 10}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={6}
        paintOrder="stroke"
      >
        {`${formatNumber(phone.length_m, 0, locale)}\u00a0m`}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 40, right: 328, top: 30, base: 160 };

/** Words on a chart, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A line's sample and its name, above a chart. */
function Key({ x, stroke, children }: { x: number; stroke: string; children: ReactNode }) {
  return (
    <>
      <line x1={x} y1={11} x2={x + 16} y2={11} stroke={stroke} strokeWidth={2.6} />
      <Words x={x + 21} y={15}>
        {children}
      </Words>
    </>
  );
}

interface Axis {
  low: number;
  high: number;
  ticks: readonly number[];
}

/** A chart's frame, its ticks and names, and what `draw` puts in; the way across logarithmic if asked. */
function Chart({
  label,
  across,
  up,
  name,
  log = false,
  draw,
}: {
  label: string;
  across: Axis;
  up: Axis;
  /** What stands along the axis below; up the side it is always dB. */
  name: string;
  log?: boolean;
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const scale = (v: number) => (log ? Math.log(v) : v);
  const x = (v: number) =>
    left + ((scale(v) - scale(across.low)) / (scale(across.high) - scale(across.low))) * (right - left);
  const y = (v: number) => base - ((v - up.low) / (up.high - up.low)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {up.ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, v > 0 && v < 1 ? 1 : 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={15}>
        dB
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {name}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

const STEPS = 60;
/** `STEPS` places from `from` to `to`, closer together at the start, where the air's line falls steeply. */
const places = (from: number, to: number) =>
  Array.from({ length: STEPS + 1 }, (_, k) => from * (to / from) ** (k / STEPS));

/** How loud the voice arrives at every distance, over the thread and through the air; the phone's own marked. */
export function LevelChart({ phone, shown }: { phone: Phone; shown: PhoneFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cupphone.chart.${key}`);
  const { level_db: level, pull_n: pull, length_m: length, thread } = phone;
  const most = LENGTH_M[1];
  const longest = Math.min(most, shown.longest_m);
  return (
    <Chart
      label={t("experiments.cupphone.view_levels")}
      across={{ low: 0, high: most, ticks: [0, 20, 40, 60, 80, 100] }}
      up={{ low: -20, high: 100, ticks: [-20, 0, 20, 40, 60, 80, 100] }}
      name={c("axis_distance")}
      draw={(x, y) => (
        <>
          <line
            x1={CHART.left}
            y1={y(QUIET_DB)}
            x2={CHART.right}
            y2={y(QUIET_DB)}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          <polyline
            points={line(places(1, most).map((m) => [x(m), y(airDb(level, m))]))}
            fill="none"
            stroke={hue(AIR_HUE)}
            strokeWidth={2.6}
          />
          {thread === "free" && (
            <polyline
              data-testid="over-thread"
              points={line(places(LENGTH_M[0], longest).map((m) => [x(m), y(shown.cup_db + carryDb(m, pull))]))}
              fill="none"
              stroke={hue(THREAD_HUE)}
              strokeWidth={2.6}
            />
          )}
          <circle cx={x(length)} cy={y(shown.air_db)} r={5} fill={hue(AIR_HUE)} stroke="currentColor" />
          {shown.thread_db !== null && (
            <circle cx={x(length)} cy={y(shown.thread_db)} r={5} fill={hue(THREAD_HUE)} stroke="currentColor" />
          )}
          <Key x={60} stroke={hue(THREAD_HUE)}>
            {c("thread")}
          </Key>
          <Key x={200} stroke={hue(AIR_HUE)}>
            {c("air")}
          </Key>
        </>
      )}
    />
  );
}

/** The curve of the paper's figure 8 as we read it: what the far cup has over the near one, for every pull. */
export const PullChart = memo(function PullChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const readings = useMemo(() => MEASURED.map(([grams, db]) => [(grams * G0) / 1000, db] as const), []);
  return (
    <Chart
      label={t("experiments.cupphone.view_pull")}
      across={{ low: 0.09, high: 11, ticks: [0.1, 0.3, 1, 3, 10] }}
      up={{ low: -25, high: 0, ticks: [-25, -20, -15, -10, -5, 0] }}
      name={t("experiments.cupphone.chart.axis_pull")}
      log
      draw={(x, y) => (
        <>
          <polyline
            points={line(readings.map(([newton, db]) => [x(newton), y(db)]))}
            fill="none"
            stroke={hue(THREAD_HUE)}
            strokeWidth={2.6}
          />
          {readings.map(([newton, db]) => (
            <circle key={newton} cx={x(newton)} cy={y(db)} r={4} fill={hue(THREAD_HUE)} stroke="currentColor" />
          ))}
        </>
      )}
    />
  );
});
