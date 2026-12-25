/**
 * The drawings of the whip's page: `WhipView`, `SpeedChart`, `GainChart`. The page (`whipcrack-page.tsx`) holds the state
 * and the play, `whipcrack-sections.tsx` the text below it. Every number drawn is the port's (`simulate/whipcrack.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SOUND_M_S, strandMS, type Whip, type WhipFigures } from "./simulate/whipcrack";
import { STAGE, VIEW_FRAME } from "./stage";

const TIP_HUE = 1;
const LOOP_HUE = 4;

/** The scene in its own units: the hand's place, the cord's drawn length, the two strands' heights, the loop between. */
const SCENE = { width: 560, height: 218, handX: 280, length: 252, moving: 100, resting: 140, thick: 10, thin: 1.4 };
const NOSE = (SCENE.resting - SCENE.moving) / 2;
/** How long the shock's two lines are drawn, and how far to the right words may reach, so that the lines miss them. */
const SHOCK = 60;
const WORDS_END = { tip: 505, loop: 495 };

/** A piece of the cord on one level, tapering from `from` to `to`, each given by its place and its distance to the tip. */
function Strand({
  whip,
  y,
  from,
  to,
  fill,
}: {
  whip: Whip;
  y: number;
  from: [number, number];
  to: [number, number];
  fill: string;
}) {
  const [a, b] = [halfWidth(whip, from[1]), halfWidth(whip, to[1])];
  const points = [
    [from[0], y - a],
    [to[0], y - b],
    [to[0], y + b],
    [from[0], y + a],
  ];
  return <polygon points={points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(2)}`).join(" ")} fill={fill} />;
}

/** Whether the loop has reached the speed of sound; exactly there, but for the last bits of a place put in by a check. */
export const cracks = (now: WhipFigures) => now.loop_m_s >= SOUND_M_S * (1 - 1e-9);

/** Half the cord's drawn thickness `left` metres before the tip. */
function halfWidth(whip: Whip, left: number): number {
  const share = whip.tip_share + ((1 - whip.tip_share) * left) / whip.length_m;
  return Math.max(SCENE.thin, SCENE.thick * share) / 2;
}

/** The two lines of the shock behind the loop: they open by the angle whose sine is sound's speed over the loop's. */
function Shock({ noseX, speed }: { noseX: number; speed: number }) {
  const sine = Math.min(1, SOUND_M_S / speed);
  const back = SHOCK * Math.sqrt(1 - sine * sine);
  const middle = (SCENE.moving + SCENE.resting) / 2;
  return (
    <polyline
      points={[
        [noseX - back, middle - SHOCK * sine],
        [noseX, middle],
        [noseX - back, middle + SHOCK * sine],
      ]
        .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
        .join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
    />
  );
}

/** The hand at the grip, and the arrow and the words of its pull. */
function Hand({ pull }: { pull: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { handX, resting } = SCENE;
  const word =
    pull > 0
      ? t("experiments.whipcrack.scene.pulls", { v: formatNumber(pull, 1, locale) })
      : t("experiments.whipcrack.scene.holds");
  return (
    <g>
      <rect x={handX - 22} y={resting - 8} width={22} height={16} rx={6} fill="currentColor" />
      {pull > 0 && (
        <path d={`M${handX - 28},${resting} h-20 m6,-5 l-6,5 l6,5`} fill="none" stroke="currentColor" strokeWidth={2} />
      )}
      <text x={handX - (pull > 0 ? 54 : 28)} y={resting + 5} fontSize={13} textAnchor="end" className="fill-current">
        {word}
      </text>
    </g>
  );
}

/**
 * The cord from the side, seen from the hand: below, the part that lies still already; above, the part that still moves;
 * between them the loop, running to the right. Always drawn equally long, its thickness and the loop far too large.
 */
export function WhipView({ whip, left, now, ms }: { whip: Whip; left: number; now: WhipFigures; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { handX, moving, resting } = SCENE;
  const metre = SCENE.length / whip.length_m;
  const gone = whip.length_m - left;
  const loopX = handX + gone * metre;
  const tipX = loopX - left * metre;
  const s = (key: string, v: number, digits: number) =>
    t(`experiments.whipcrack.scene.${key}`, { v: formatNumber(v, digits, locale) });
  const speed = (v: number) => (v < 100 ? 1 : 0);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.whipcrack.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Strand whip={whip} y={resting} from={[handX, whip.length_m]} to={[loopX, left]} fill="currentColor" />
      <path
        d={`M${loopX},${resting} a${NOSE},${NOSE} 0 0 0 0,${-2 * NOSE}`}
        fill="none"
        stroke={hue(LOOP_HUE)}
        strokeWidth={Math.max(2.5, 2 * halfWidth(whip, left))}
      />
      <Strand whip={whip} y={moving} from={[loopX, left]} to={[tipX, 0]} fill={hue(TIP_HUE)} />
      <circle cx={tipX} cy={moving} r={4.5} fill={hue(TIP_HUE)} />
      {cracks(now) && <Shock noseX={loopX + NOSE} speed={now.loop_m_s} />}
      <Hand pull={whip.pull_m_s} />
      <text
        x={tipX < handX ? tipX - 4 : Math.min(tipX, WORDS_END.tip)}
        y={60}
        fontSize={14}
        fontWeight={600}
        textAnchor={tipX < handX ? "start" : "end"}
        className="fill-current"
      >
        {s("tip", now.tip_m_s, speed(now.tip_m_s))}
      </text>
      <text
        x={Math.min(loopX + NOSE, WORDS_END.loop)}
        y={184}
        fontSize={14}
        fontWeight={600}
        textAnchor="end"
        className="fill-current"
      >
        {s("loop", now.loop_m_s, speed(now.loop_m_s))}
      </text>
      <text x={8} y={20} fontSize={13} className="fill-current">
        {s("time", ms, 1)}
      </text>
      <text x={8} y={SCENE.height - 9} fontSize={13} className="fill-current">
        {s("length", whip.length_m, 1)}
      </text>
      {cracks(now) && (
        <text x={SCENE.width - 8} y={22} fontSize={18} fontWeight={700} textAnchor="end" className="fill-current">
          {t("experiments.whipcrack.scene.crack")}
        </text>
      )}
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 320, height: 200, left: 34, right: 306, top: 26, base: 164 };
const POINTS = 80;

/** A place on a logarithmic axis from `from` to `to`, drawn between `a` and `b`. */
const onLog = (v: number, [from, to]: [number, number], a: number, b: number) =>
  a + (Math.log(v / from) / Math.log(to / from)) * (b - a);

/** The scales of a chart of `whip`: across, how much cord still moves, from all of it to the loop's height; up, 1 to `top`. */
function scales(whip: Whip, top: number) {
  const x = (left: number) => onLog(left, [whip.length_m, whip.loop_m], CHART.left, CHART.right);
  // The loop may start at rest: below 1 the curve runs along the foot.
  const y = (v: number) => onLog(Math.max(1, v), [1, top], CHART.base, CHART.top);
  const line = (value: (left: number) => number) =>
    Array.from({ length: POINTS + 1 }, (_, k) => whip.length_m * (whip.loop_m / whip.length_m) ** (k / POINTS))
      .map((left) => `${x(left).toFixed(1)},${y(value(left)).toFixed(1)}`)
      .join(" ");
  return { x, y, line };
}

/** The axes: the powers of ten up the side, all of the cord, 1 m and 10 cm along the foot, and what the foot counts. */
function Frame({
  whip,
  top,
  name,
  up,
  children,
}: {
  whip: Whip;
  top: number;
  name: string;
  up: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y } = scales(whip, top);
  const ups = Array.from({ length: Math.round(Math.log10(top)) + 1 }, (_, k) => 10 ** k);
  const alongs = [whip.length_m, ...[1, 0.1].filter((v) => v < whip.length_m / 1.5 && v >= whip.loop_m)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ups.map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 7} y={y(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {alongs.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(v)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(v, v < 1 || v % 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.whipcrack.chart.left")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {up}
      </text>
      {children}
    </svg>
  );
}

/** What the two curves are, along the chart's head. */
function Legend({ entries }: { entries: [number, string][] }) {
  const hue = useChartHue();
  return (
    <>
      {entries.map(([colour, word], k) => (
        <g key={word}>
          <rect x={120 + 100 * k} y={5} width={8} height={8} fill={hue(colour)} />
          <text x={132 + 100 * k} y={12} fontSize={9} className="fill-current">
            {word}
          </text>
        </g>
      ))}
    </>
  );
}

/** The tip's and the loop's speed over the cord that still moves, the speed of sound, and this moment on both. */
export function SpeedChart({ whip, left, now }: { whip: Whip; left: number; now: WhipFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.whipcrack.chart.${key}`);
  const top = Math.max(1000, 10 ** Math.ceil(Math.log10(now.end_tip_m_s)));
  const { x, y, line } = scales(whip, top);
  const pull = whip.pull_m_s;
  return (
    <Frame whip={whip} top={top} name={t("experiments.whipcrack.view_chart")} up="m/s">
      <Legend
        entries={[
          [TIP_HUE, c("tip")],
          [LOOP_HUE, c("loop")],
        ]}
      />
      <line
        x1={CHART.left}
        y1={y(SOUND_M_S)}
        x2={CHART.right}
        y2={y(SOUND_M_S)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <text x={CHART.left + 4} y={y(SOUND_M_S) + 11} fontSize={9} className="fill-current">
        {c("sound")}
      </text>
      <polyline points={line((at) => strandMS(whip, at) - pull)} fill="none" stroke={hue(TIP_HUE)} strokeWidth={2} />
      <polyline
        points={line((at) => strandMS(whip, at) / 2 - pull)}
        fill="none"
        stroke={hue(LOOP_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(left)} cy={y(now.tip_m_s)} r={4} fill={hue(TIP_HUE)} />
      <circle cx={x(left)} cy={y(now.loop_m_s)} r={4} fill={hue(LOOP_HUE)} />
    </Frame>
  );
}

/** The trick's two cords: the page's own at its start, and the same one everywhere as thick. */
const THIN: Whip = { length_m: 3, tip_share: 0.05, hand_m_s: 10, pull_m_s: 5, loop_m: 0.1 };
const EVEN: Whip = { ...THIN, tip_share: 1 };
const GAIN_TOP = 100;

/** How many times faster the moving strand is than at its start, over the cord that still moves: thinning, and even. */
export function GainChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.whipcrack.chart.${key}`);
  const { x, y, line } = scales(THIN, GAIN_TOP);
  const gain = (whip: Whip, left: number) => strandMS(whip, left) / strandMS(whip, whip.length_m);
  const cords: [Whip, number, number][] = [
    [THIN, TIP_HUE, 0],
    [EVEN, LOOP_HUE, 1],
  ];
  return (
    <Frame whip={THIN} top={GAIN_TOP} name={t("experiments.whipcrack.view_trick")} up={c("gain")}>
      <Legend
        entries={[
          [TIP_HUE, c("thinning")],
          [LOOP_HUE, c("even")],
        ]}
      />
      {cords.map(([whip, colour, digits]) => {
        const end = gain(whip, whip.loop_m);
        return (
          <g key={colour}>
            <polyline points={line((at) => gain(whip, at))} fill="none" stroke={hue(colour)} strokeWidth={2} />
            <circle cx={x(whip.loop_m)} cy={y(end)} r={4} fill={hue(colour)} />
            <text
              x={CHART.right - 10}
              y={y(end) - 5}
              fontSize={11}
              fontWeight={600}
              textAnchor="end"
              className="fill-current"
            >
              {`× ${formatNumber(end, digits, locale)}`}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}
