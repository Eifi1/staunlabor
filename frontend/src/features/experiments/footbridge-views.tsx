/**
 * The drawings of the swaying footbridge's page: `BridgeView`, `CrowdChart`, `SteadyChart`.
 *
 * Apart from `footbridge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `footbridge-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/footbridge.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OMEGA, PEOPLE, figures, steadyM, swayM, together, type Setup, type State } from "./simulate/footbridge";
import { STAGE, VIEW_FRAME } from "./stage";

const ONE_WAY = 2;
const OTHER_WAY = 4;
const SWAY = 1;

/** The bridge from above and the dial of the steps, in the drawing's own units. The sway is drawn ten times
 *  too big against the deck's width: 22 units a metre across, 220 for the sway. */
const SCENE = { width: 560, height: 250, left: 16, right: 396, mid: 128, half: 44, sway: 220 };
const DIAL = { cx: 480, cy: 128, r: 56 };
/** The span's length, m, and how fast its walkers are drawn, m/s: for the eye only, the model knows no places. */
const SPAN_M = 81;
const PACE_M_S = 1.3;
const EDGE = Array.from({ length: 25 }, (_, i) => i / 24);

const part = (x: number) => x - Math.floor(x);

/** A dot at each place, as one path: a line of no length with a round end. */
const dots = (places: readonly (readonly [number, number])[]) =>
  places.map(([x, y]) => `M${x.toFixed(1)},${y.toFixed(1)}h0`).join("");

/** Where on the drawing a point of the deck lies: `along` the span, `across` it, the middle shifted by `sway` m. */
function onDeck(along: number, across: number, sway: number): [number, number] {
  const x = SCENE.left + along * (SCENE.right - SCENE.left);
  return [x, SCENE.mid - across - SCENE.sway * sway * Math.sin(Math.PI * along)];
}

/** The deck's edge at `across`, bent by `sway`. */
const edge = (across: number, sway: number) =>
  EDGE.map((u) =>
    onDeck(u, across, sway)
      .map((c) => c.toFixed(1))
      .join(","),
  ).join(" ");

/** The walkers on the deck, coloured by the side they push to at this moment; all of one colour while the
 *  time is run ahead, when single steps could not be followed. */
function Walkers({ state, clock, sway, ahead }: { state: State; clock: number; sway: number; ahead: boolean }) {
  const hue = useChartHue();
  const places = state.phases.map((phase, i) => {
    const way = i % 2 ? 1 : -1;
    const along = part(i * 0.6180339887 + (way * PACE_M_S * clock) / SPAN_M);
    const across = (part(i * 0.7548776662) - 0.5) * 1.7 * SCENE.half;
    return onDeck(along, across + (ahead ? 0 : 2 * Math.sin(phase)), sway);
  });
  const pushes = (up: boolean) => places.filter((_, i) => Math.sin(state.phases[i]) >= 0 === up);
  const drawn = { fill: "none", strokeWidth: 6, strokeLinecap: "round" } as const;
  if (ahead) return <path d={dots(places)} stroke="currentColor" {...drawn} />;
  return (
    <>
      <path d={dots(pushes(true))} stroke={hue(ONE_WAY)} {...drawn} />
      <path d={dots(pushes(false))} stroke={hue(OTHER_WAY)} {...drawn} />
    </>
  );
}

/** The dial: every walker at the place of the step, turned with the bridge, so that whoever pushes exactly
 *  along with the sway stands at the top; the arrow is their mean, as long as the rim if all agree. */
function Dial({ state }: { state: State }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, r } = DIAL;
  const bridge = Math.atan2(state.x_m, state.v_m_s / OMEGA) + Math.PI / 2;
  const angles = state.phases.map((phase) => phase - bridge);
  const n = angles.length;
  const mean = Math.atan2(
    angles.reduce((sum, a) => sum + Math.sin(a), 0) / n,
    angles.reduce((sum, a) => sum + Math.cos(a), 0) / n,
  );
  const long = r * together(state);
  const places = angles.map((a, i) => {
    const out = r * (0.72 + 0.24 * part(i * 0.7548776662));
    return [cx + out * Math.sin(a), cy - out * Math.cos(a)] as const;
  });
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" />
      <path
        d={dots(places)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={cx + long * Math.sin(mean)}
        y2={cy - long * Math.cos(mean)}
        stroke={hue(SWAY)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <text x={cx} y={cy - r - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.footbridge.scene.along")}
      </text>
      <text x={cx} y={cy + r + 22} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.footbridge.scene.against")}
      </text>
    </g>
  );
}

/**
 * The span from above with its walkers, bent sideways as far as the bridge has swung, between the dashed
 * lines it swings to at present; beside it the dial of the steps. While the time is run ahead the deck is
 * drawn at rest between those lines.
 */
export function BridgeView({ state, clock, ahead }: { state: State; clock: number; ahead: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sway = ahead ? 0 : state.x_m;
  const most = swayM(state);
  const { half } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.footbridge.view_bridge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${edge(half, sway)} ${edge(-half, sway).split(" ").reverse().join(" ")}`}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[most, -most].map((side, i) => (
        <polyline
          key={i}
          points={edge(i ? -half : half, side)}
          fill="none"
          stroke={hue(SWAY)}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      ))}
      <Walkers state={state} clock={clock} sway={sway} ahead={ahead} />
      <text x={SCENE.left} y={22} fontSize={14} className="fill-current">
        {t("experiments.footbridge.scene.now", {
          n: String(state.phases.length),
          mm: formatNumber(1000 * most, 0, locale),
        })}
      </text>
      <g fontSize={13}>
        <circle cx={22} cy={236} r={4} fill={hue(ONE_WAY)} />
        <text x={30} y={240} className="fill-current">
          ↑
        </text>
        <circle cx={54} cy={236} r={4} fill={hue(OTHER_WAY)} />
        <text x={62} y={240} className="fill-current">
          ↓
        </text>
        <text x={82} y={240} className="fill-current">
          {t("experiments.footbridge.scene.push")}
        </text>
      </g>
      <Dial state={state} />
    </svg>
  );
}

/** One second of the play: when, how many walked, how far the bridge swung to each side, m. */
export interface Moment {
  t: number;
  people: number;
  sway_m: number;
}

/** The chart over time: the people above, the sway below, one time for both. */
const CHART = { width: 320, height: 190, left: 34, right: 308, crowd: [18, 48], sway: [70, 156] } as const;

/** What has happened so far: how many walked, with the critical number dashed, and how far the bridge swung. */
export function CrowdChart({ moments, critical }: { moments: readonly Moment[]; critical: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, crowd, sway } = CHART;
  const from = moments[0]?.t ?? 0;
  const last = moments[moments.length - 1];
  const until = Math.max(from + 60, last?.t ?? 0);
  const top = 20 * Math.max(1, Math.ceil(moments.reduce((most, m) => Math.max(most, m.sway_m), 0) * 50));
  const x = (time: number) => left + ((time - from) / (until - from)) * (right - left);
  const yPeople = (n: number) => crowd[1] - (n / PEOPLE[1]) * (crowd[1] - crowd[0]);
  const ySway = (m: number) => sway[1] - ((1000 * m) / top) * (sway[1] - sway[0]);
  const line = (y: (m: Moment) => number) => moments.map((m) => `${x(m.t).toFixed(1)},${y(m).toFixed(1)}`).join(" ");
  const minutes = (time: number) => formatNumber(time / 60, 1, locale);
  const word = { fontSize: 9, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.footbridge.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[crowd[1], sway[1]].map((y) => (
        <line key={y} x1={left} y1={y} x2={right} y2={y} stroke="currentColor" />
      ))}
      <line x1={left} y1={sway[0]} x2={right} y2={sway[0]} stroke="currentColor" strokeOpacity={0.25} />
      {critical <= PEOPLE[1] && (
        <line
          x1={left}
          y1={yPeople(critical)}
          x2={right}
          y2={yPeople(critical)}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <polyline points={line((m) => yPeople(m.people))} fill="none" stroke={hue(ONE_WAY)} strokeWidth={2} />
      <polyline points={line((m) => ySway(m.sway_m))} fill="none" stroke={hue(SWAY)} strokeWidth={2} />
      <text x={4} y={11} {...word}>
        {t("experiments.footbridge.chart.people")}
      </text>
      <text x={right} y={11} textAnchor="end" {...word}>
        {last ? String(last.people) : ""}
      </text>
      <text x={4} y={63} {...word}>
        {t("experiments.footbridge.chart.sway")}
      </text>
      <text x={left - 4} y={sway[0] + 4} textAnchor="end" {...word}>
        {top}
      </text>
      <text x={left - 4} y={sway[1] + 1} textAnchor="end" {...word}>
        0
      </text>
      <text x={left} y={sway[1] + 12} {...word}>
        {minutes(from)}
      </text>
      <text x={right} y={sway[1] + 12} textAnchor="end" {...word}>
        {minutes(until)}
      </text>
      <text x={right} y={CHART.height - 6} textAnchor="end" {...word}>
        {t("experiments.footbridge.chart.time")}
      </text>
    </svg>
  );
}

/** The trick's chart: the sway that remains over the number of people, for the bridge as it opened and with a
 *  third more damping. */
const STEADY = { width: 320, height: 184, left: 34, right: 300, base: 144, top: 22, most_mm: 125 };
const DAMPINGS = [
  { damping: 0.0075, dash: undefined, at: 225 },
  { damping: 0.01, dash: "6 3", at: 268 },
] as const;

export function SteadyChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = STEADY;
  const x = (n: number) => left + (n / PEOPLE[1]) * (right - left);
  const y = (m: number) => base - ((1000 * m) / STEADY.most_mm) * (base - top);
  const curves = useMemo(
    () =>
      DAMPINGS.map(({ damping, dash, at }) => {
        const of = (people: number): Setup => ({ people, damping, spread_hz: 0.1 });
        const { least } = figures(of(at));
        const steps = Array.from({ length: PEOPLE[1] - least + 1 }, (_, i) => least + i);
        const course = steps.filter((n) => n < least + 6 || n % 5 === 0).map((n) => [n, steadyM(of(n))] as const);
        return { damping, dash, at, least, course, mark: steadyM(of(at)) };
      }),
    [],
  );
  const word = { fontSize: 9, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${STEADY.width} ${STEADY.height}`}
      role="img"
      aria-label={t("experiments.footbridge.view_steady")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0.1)} x2={right} y2={y(0.1)} stroke="currentColor" strokeOpacity={0.25} />
      {curves.map(({ damping, dash, at, least, course, mark }, i) => (
        <g key={damping}>
          <polyline
            points={[[0, 0], [least - 1, 0], ...course]
              .map(([n, m]) => `${x(n).toFixed(1)},${y(m).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(SWAY)}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={x(at) + (i ? 5 : -6)} y={y(mark) + (i ? 9 : 0)} textAnchor={i ? "start" : "end"} {...word}>
            {`${formatNumber(100 * damping, i ? 0 : 2, locale)} %`}
          </text>
          <text x={x(least)} y={base + 12} textAnchor="middle" {...word}>
            {least}
          </text>
        </g>
      ))}
      <text x={left - 4} y={y(0.1) + 3} textAnchor="end" {...word}>
        100
      </text>
      <text x={left - 4} y={base + 1} textAnchor="end" {...word}>
        0
      </text>
      <text x={right} y={base + 12} textAnchor="end" {...word}>
        {PEOPLE[1]}
      </text>
      <text x={4} y={12} {...word}>
        {t("experiments.footbridge.chart.remains")}
      </text>
      <text x={right} y={STEADY.height - 6} textAnchor="end" {...word}>
        {t("experiments.footbridge.chart.people")}
      </text>
    </svg>
  );
}
