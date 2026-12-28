/**
 * The drawings of the page of the shot put: `PutView`, `AngleChart`, `MenChart`.
 *
 * Apart from `shotput-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `shotput-sections.tsx` the text below it, and this file the drawings. Every distance, height and time is the port's
 * (`simulate/shotput.ts`), to scale but for the shot, which would be a speck; the putter's body is drawn, not measured.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLE_DEG,
  ATHLETES,
  bestAngle,
  G_M_S2,
  PATH_M,
  RADIUS_M,
  START_M_S,
  type AthleteName,
  type Best,
  type Counts,
  type Put,
  type PutFigures,
} from "./simulate/shotput";
import { STAGE, VIEW_FRAME } from "./stage";

type Spot = readonly [number, number];

/** The colours: the reader's put, the best one, the push, and one for each reckoning. */
const OWN_HUE = 2;
const BEST_HUE = 3;
const PUSH_HUE = 4;
const COUNTS_HUE: Readonly<Record<Counts, number>> = { ground: 5, shoulder: 1, weight: 4, body: 2 };

const f1 = (v: number) => v.toFixed(1);
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The scene: the words above, the put in the middle, the ground and its metres below; `hand` is where the shot leaves the hand. */
const SCENE = { width: 440, height: 272, hand: 72, right: 428, ground: 234 } as const;
/** The body: from the hip to the shoulder, metres; a thigh or a shin as a share of the shoulder's height; the arm as the push begins. */
const TORSO_M = 0.58;
const LEG_SHARE = 0.36;
const BENT_M = 0.3;

/** Where the shot is, `now` seconds after it left the hand; before that, on the push's straight way, made faster evenly. */
function shotAt(put: Put, shown: PutFigures, now: number): Spot {
  const angle = radians(put.angle_deg);
  const flown = Math.min(now, shown.flight_s);
  if (flown >= 0) {
    const up = shown.speed_m_s * Math.sin(angle);
    return [shown.speed_m_s * Math.cos(angle) * flown, shown.release_m + up * flown - (G_M_S2 * flown * flown) / 2];
  }
  const since = Math.max(0, now + shown.push_s);
  const gain = (shown.speed_m_s - START_M_S) / shown.push_s;
  const left = PATH_M - START_M_S * since - (gain * since * since) / 2;
  return [-left * Math.cos(angle), shown.release_m - left * Math.sin(angle)];
}

/** A knee between hip and foot, bent forwards; a leg too short is drawn straight. */
function knee(hip: Spot, foot: Spot, length: number): Spot {
  const [dx, dy] = [foot[0] - hip[0], foot[1] - hip[1]];
  const far = Math.hypot(dx, dy);
  const out = Math.sqrt(Math.max(0, length * length - (far * far) / 4)) / far;
  return [(hip[0] + foot[0]) / 2 - dy * out, (hip[1] + foot[1]) / 2 + dx * out];
}

/** The putter: his arm along the push, his shoulder behind it, his legs stretching as the shot goes. */
function Body({ put, shown, now, k, place }: { put: Put; shown: PutFigures; now: number; k: number; place: Place }) {
  const man = ATHLETES[put.athlete];
  // With the height held his arm keeps the slope it has at his own angle.
  const slope = radians(put.counts === "shoulder" ? man.own_deg : put.angle_deg);
  const [ahead, up] = [Math.cos(slope), Math.sin(slope)];
  const hand: Spot = now < 0 ? shotAt(put, shown, now) : [0, shown.release_m];
  const pushed = 1 - Math.hypot(hand[0], hand[1] - shown.release_m) / PATH_M;
  const reach = BENT_M + (man.arm_m - BENT_M) * pushed;
  const shoulder: Spot = [hand[0] - reach * ahead, hand[1] - reach * up];
  const stands = -man.arm_m * ahead;
  const hip: Spot = [(shoulder[0] + stands) / 2 - 0.05, Math.max(0.3, shoulder[1] - TORSO_M)];
  const feet: Spot[] = [
    [stands - 0.42, 0],
    [stands + 0.22, 0],
  ];
  const path = (...spots: Spot[]) => spots.map((s) => place(s).map(f1).join(",")).join(" ");
  const [hx, hy] = place([shoulder[0] + 0.03, shoulder[1] + 0.25]);
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {feet.map((foot, i) => (
        <polyline
          key={i}
          points={path(hip, knee(hip, foot, LEG_SHARE * man.shoulder_m), foot)}
          strokeWidth={0.12 * k}
          opacity={i ? 1 : 0.6}
        />
      ))}
      <polyline points={path(hip, shoulder)} strokeWidth={0.22 * k} />
      <polyline points={path(shoulder, hand)} strokeWidth={0.09 * k} />
      <circle cx={hx} cy={hy} r={0.12 * k} fill="currentColor" stroke="none" />
    </g>
  );
}

type Place = (spot: Spot) => Spot;

/** Where the shot comes down: a small flag. */
function Flag({ x, stroke }: { x: number; stroke: string }) {
  const y = SCENE.ground;
  return (
    <g>
      <line x1={x} y1={y + 6} x2={x} y2={y - 24} stroke={stroke} strokeWidth={2} />
      <polygon points={`${f1(x)},${y - 24} ${f1(x + 11)},${y - 19} ${f1(x)},${y - 14}`} fill={stroke} />
    </g>
  );
}

/** The ground and the metres from the point under the hand. */
function Ground({ k, widest }: { k: number; widest: number }) {
  const locale = useLocale();
  const { hand, ground, width } = SCENE;
  const marks = Array.from({ length: Math.floor(widest / 5) + 1 }, (_, i) => 5 * i);
  return (
    <g>
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      {marks.map((m, i) => (
        <g key={m}>
          <line x1={hand + k * m} y1={ground} x2={hand + k * m} y2={ground + 9} stroke="currentColor" />
          <text x={hand + k * m} y={ground + 25} fontSize={12} textAnchor="middle" className="fill-current">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)}\u00a0m` : formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The two puts with their distances at the left, the speed at the right. */
function SceneLegend({ put, shown, best }: { put: Put; shown: PutFigures; best: Best }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const say = (key: string, values: Record<string, string>) => t(`experiments.shotput.scene.${key}`, values);
  const rows = [
    { key: "own", stroke: hue(OWN_HUE), dash: undefined, m: shown.range_m, at: put.angle_deg },
    { key: "best", stroke: hue(BEST_HUE), dash: "6 4", m: best.range_m, at: best.angle_deg },
  ];
  return (
    <g fontSize={12} className="fill-current">
      {rows.map(({ key, stroke, dash, m, at }, i) => (
        <g key={key} transform={`translate(0 ${16 + 18 * i})`}>
          <line x1={8} x2={32} y1={0} y2={0} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <text x={38} y={4} fontWeight={i === 0 ? 600 : undefined}>
            {say(key, { deg: formatNumber(at, 1, locale), m: formatNumber(m, 2, locale) })}
          </text>
        </g>
      ))}
      <text x={432} y={20} textAnchor="end">
        {say("speed", { v: formatNumber(shown.speed_m_s, 1, locale) })}
      </text>
    </g>
  );
}

/** The put from the side: the push, the shot's way, and the way at the best angle by the same reckoning. */
export function PutView({
  put,
  shown,
  best,
  bestShown,
  widest,
  now,
}: {
  put: Put;
  shown: PutFigures;
  best: Best;
  /** The put at the best angle. */
  bestShown: PutFigures;
  /** The farthest by any reckoning, so that the scale stays while the angle is moved. */
  widest: number;
  /** Seconds since the shot left the hand; before that, less than naught. */
  now: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (SCENE.right - SCENE.hand) / (widest + 0.6);
  const place: Place = ([x, y]) => [SCENE.hand + k * x, SCENE.ground - k * y];
  const way = (thrown: Put, by: PutFigures) =>
    Array.from({ length: 33 }, (_, i) =>
      place(shotAt(thrown, by, (i / 32) * by.flight_s))
        .map(f1)
        .join(","),
    ).join(" ");
  const [sx, sy] = place(shotAt(put, shown, now));
  const from = place(shotAt(put, shown, -shown.push_s));
  const hand = place([0, shown.release_m]);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shotput.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground k={k} widest={widest} />
      <Flag x={place([best.range_m, 0])[0]} stroke={hue(BEST_HUE)} />
      <Flag x={place([shown.range_m, 0])[0]} stroke={hue(OWN_HUE)} />
      {shown.push_s > 0 && (
        <line
          x1={from[0]}
          y1={from[1]}
          x2={hand[0]}
          y2={hand[1]}
          stroke={hue(PUSH_HUE)}
          strokeWidth={5}
          strokeOpacity={0.6}
        />
      )}
      {put.counts !== "ground" && <Body put={put} shown={shown} now={now} k={k} place={place} />}
      <g fill="none" strokeWidth={2}>
        <polyline
          points={way({ ...put, angle_deg: best.angle_deg }, bestShown)}
          stroke={hue(BEST_HUE)}
          strokeDasharray="6 4"
        />
        <polyline points={way(put, shown)} stroke={hue(OWN_HUE)} />
      </g>
      <circle
        cx={sx}
        cy={sy}
        r={Math.max(4.5, k * RADIUS_M)}
        fill="currentColor"
        stroke={hue(OWN_HUE)}
        strokeWidth={2}
      />
      <SceneLegend put={put} shown={shown} best={best} />
    </svg>
  );
}

/** One reckoning's distances at every whole degree and its best angle. */
interface Reckoning {
  counts: Counts;
  ranges: number[];
  best: Best;
}

/** The chart's frame, in its own units; `list` is where the four names under it begin. */
const CHART = { width: 330, height: 322, left: 34, right: 316, top: 32, base: 190, list: 246 } as const;

/** The distance over the angle by the four reckonings, the best angle of each marked and named below. */
export function AngleChart({ all, put, shown }: { all: Reckoning[]; put: Put; shown: PutFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, list } = CHART;
  const ranges = all.flatMap((r) => r.ranges);
  const low = 2 * Math.floor(Math.min(...ranges) / 2);
  const high = 2 * Math.ceil(Math.max(...ranges) / 2);
  const x = (deg: number) => left + ((deg - ANGLE_DEG[0]) / (ANGLE_DEG[1] - ANGLE_DEG[0])) * (right - left);
  const y = (m: number) => base - ((m - low) / (high - low)) * (base - top);
  const c = (key: string) => t(`experiments.shotput.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shotput.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: (high - low) / 2 + 1 }, (_, i) => low + 2 * i).map((m, i) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={i === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {[15, 25, 35, 45, 55].map((deg) => (
        <g key={deg}>
          <line x1={x(deg)} y1={base} x2={x(deg)} y2={base + 4} stroke="currentColor" />
          <text x={x(deg)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      {all.map(({ counts, ranges: far, best }) => {
        const on = counts === put.counts;
        return (
          <g key={counts} opacity={on ? 1 : 0.6}>
            <polyline
              points={far.map((m, i) => `${f1(x(ANGLE_DEG[0] + i))},${f1(y(m))}`).join(" ")}
              fill="none"
              stroke={hue(COUNTS_HUE[counts])}
              strokeWidth={on ? 3.4 : 1.8}
            />
            <circle cx={x(best.angle_deg)} cy={y(best.range_m)} r={on ? 5 : 4} fill={hue(COUNTS_HUE[counts])} />
          </g>
        );
      })}
      <circle cx={x(put.angle_deg)} cy={y(shown.range_m)} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {c("axis")}
        </text>
        <text x={(left + right) / 2} y={base + 34} textAnchor="middle">
          {c("foot")}
        </text>
        <text x={right} y={list} textAnchor="end">
          {c("best")}
        </text>
        {all.map(({ counts, best }, i) => (
          <g key={counts} fontWeight={counts === put.counts ? 700 : undefined}>
            <rect x={14} y={list + 9 + 17 * i} width={14} height={6} fill={hue(COUNTS_HUE[counts])} />
            <text x={34} y={list + 17 + 17 * i}>
              {t(`experiments.shotput.play.counts.${counts}`)}
            </text>
            <text x={right} y={list + 17 + 17 * i} textAnchor="end">
              {`${formatNumber(best.angle_deg, 1, locale)}°`}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const NAMES = Object.keys(ATHLETES) as AthleteName[];
/** The trick's chart: a row for each man, from 24 to 46 degrees. */
const MEN = { width: 330, height: 256, left: 34, right: 316, top: 24, row: 27, base: 156, low: 24, high: 46 } as const;

/** Each man's own angle with its scatter, beside the best one with the speed held and with his body. */
export function MenChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const men = useMemo(
    () =>
      NAMES.map((name) => ({
        name,
        held: bestAngle(name, "shoulder", 100).angle_deg,
        body: bestAngle(name, "body", 100).angle_deg,
      })),
    [],
  );
  const { left, right, top, row, base, low, high } = MEN;
  const x = (deg: number) => left + ((deg - low) / (high - low)) * (right - left);
  const body = hue(COUNTS_HUE.body);
  const held = hue(COUNTS_HUE.shoulder);
  return (
    <svg
      viewBox={`0 0 ${MEN.width} ${MEN.height}`}
      role="img"
      aria-label={t("experiments.shotput.view_men")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[25, 30, 35, 40, 45].map((deg) => (
        <g key={deg}>
          <line x1={x(deg)} y1={12} x2={x(deg)} y2={base} stroke="currentColor" strokeOpacity={0.2} />
          <text x={x(deg)} y={base + 16} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {men.map((man, i) => {
        const { own_deg, spread_deg } = ATHLETES[man.name];
        const y = top + row * i;
        return (
          <g key={man.name}>
            <text x={14} y={y + 4} fontSize={12} fontWeight={600} className="fill-current">
              {formatNumber(i + 1, 0, locale)}
            </text>
            <line
              x1={x(own_deg - spread_deg)}
              y1={y}
              x2={x(own_deg + spread_deg)}
              y2={y}
              stroke="currentColor"
              strokeWidth={2}
            />
            <circle cx={x(own_deg)} cy={y} r={5} fill="currentColor" />
            <rect x={x(man.body) - 5} y={y - 5} width={10} height={10} fill={body} />
            <circle cx={x(man.held)} cy={y} r={5} fill="none" stroke={held} strokeWidth={2.5} />
          </g>
        );
      })}
      <g fontSize={12} className="fill-current">
        {(["own", "body", "held"] as const).map((key, i) => (
          <text key={key} x={34} y={base + 48 + 18 * i}>
            {t(`experiments.shotput.men.${key}`)}
          </text>
        ))}
      </g>
      <circle cx={20} cy={base + 44} r={5} fill="currentColor" />
      <rect x={15} y={base + 57} width={10} height={10} fill={body} />
      <circle cx={20} cy={base + 80} r={5} fill="none" stroke={held} strokeWidth={2.5} />
    </svg>
  );
}
