/**
 * The drawings of the page of the wheel half as fast as its jet: `SceneView`, `BucketView`, `ShareChart`, `TrickView`.
 *
 * Apart from `pelton-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pelton-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every speed and share drawn is the port's (`simulate/pelton.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { TURNS_DEG, figures, type Wheel, type WheelFigures } from "./simulate/pelton";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const WHEEL_HUE = 4;
const LIMIT_HUE = 1;

/** The scene in its own units: the wheel's middle and the radius the jet meets, the nozzle's mouth, the ground. */
const SCENE = { width: 560, height: 300, cx: 280, cy: 104, r: 74, mouth: 92, ground: 280 } as const;
/** How far the jet moves in the drawing, units a second: every other speed is drawn in proportion to it. */
const DRAWN_SPEED = 210;
/** The buckets round the rim, the drops on their way to the ground and how long one falls, seconds. */
const BUCKETS = 16;
const DROPS = 18;
const FALL_S = 1.1;

/** How far the wheel has turned after a point of its rim has gone `way`, counted in the jet's drawn way, degrees. */
const turnedBy = (way: number) => (way * DRAWN_SPEED * 180) / (Math.PI * SCENE.r);

/** The wheel: a disc, its spokes and the ring of buckets, their hollow side against the jet, flatter as they turn less. */
function Rim({ turned, turnDeg }: { turned: number; turnDeg: number }) {
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const deep = 3 + (17 * (turnDeg - TURNS_DEG[0])) / (TURNS_DEG[1] - TURNS_DEG[0]);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r - 13} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: BUCKETS }, (_, k) => (
        <g key={k} transform={`rotate(${((k * 360) / BUCKETS - turned).toFixed(2)} ${cx} ${cy})`}>
          {k % 4 === 0 && (
            <line x1={cx} y1={cy + 10} x2={cx} y2={cy + r - 13} stroke="currentColor" strokeOpacity={0.4} />
          )}
          <path
            d={`M${cx - 2},${cy + r - 13} V${cy + r - 10} Q${cx + deep},${cy + r} ${cx - 2},${cy + r + 11}`}
            fill="none"
            stroke={hue(WHEEL_HUE)}
            strokeWidth={4}
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={7} className="fill-current" />
    </g>
  );
}

/** The water after the bucket: drops that keep the speed they have left along the jet and fall to the ground. */
function Drops({ along, clock }: { along: number; clock: number }) {
  const hue = useChartHue();
  const { cx, cy, r, ground } = SCENE;
  const from = cy + r + 16;
  return (
    <g fill={hue(WATER_HUE)}>
      {Array.from({ length: DROPS }, (_, k) => {
        const fallen = (clock / FALL_S + k / DROPS) % 1;
        const x = cx + along * DRAWN_SPEED * FALL_S * fallen;
        return <circle key={k} cx={x} cy={from + (ground - 3 - from) * fallen ** 2} r={k % 2 ? 2.6 : 3.4} />;
      })}
    </g>
  );
}

/**
 * The wheel from the side: the jet from the nozzle, the buckets that run before it, and the water that leaves them. The
 * jet, the buckets and the drops move in proportion to their speeds; falling is drawn far too strong, and what leaves to
 * the sides is not seen from here.
 */
export function SceneView({
  wheel,
  shown,
  clock,
  way,
}: {
  wheel: Wheel;
  shown: WheelFigures;
  /** Seconds the water has run. */
  clock: number;
  /** The seconds weighed with the buckets' share of the jet's speed. */
  way: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const speed = (key: string, v: number) => t(`experiments.pelton.scene.${key}`, { v: formatNumber(v, 0, locale) });
  const { width, height, cx, cy, r, mouth, ground } = SCENE;
  const jet = cy + r;
  const wide = 5 + wheel.jet_mm * 0.05;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.pelton.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <line x1={mouth} y1={jet} x2={cx} y2={jet} stroke={hue(WATER_HUE)} strokeWidth={wide} strokeOpacity={0.45} />
      <line
        x1={mouth}
        y1={jet}
        x2={cx}
        y2={jet}
        stroke={hue(WATER_HUE)}
        strokeWidth={wide * 0.4}
        strokeDasharray="14 10"
        strokeDashoffset={-((clock * DRAWN_SPEED) % 24)}
      />
      <path
        d={`M0,${jet - 13} H${mouth - 34} L${mouth},${jet - wide / 2 - 2} V${jet + wide / 2 + 2} L${mouth - 34},${jet + 13} H0 Z`}
        className="fill-current"
      />
      <Drops along={shown.along_m_s / shown.jet_m_s} clock={clock} />
      <Rim turned={turnedBy(way)} turnDeg={wheel.turn_deg} />
      <text x={8} y={22} fontSize={14} className="fill-current">
        {speed("jet", shown.jet_m_s)}
      </text>
      <text x={8} y={42} fontSize={14} className="fill-current">
        {speed("bucket", shown.bucket_m_s)}
      </text>
      <text x={width - 8} y={22} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
        {speed("after", shown.leaves_m_s)}
      </text>
    </svg>
  );
}

/** The cut through a bucket in its own units: its edge, the halves' radius, and how long the jet's speed is drawn. */
const CUT = { width: 320, height: 300, x: 150, y: 130, r: 30, jet: 90 } as const;

/** An arrow from a point by a way, dashed for a speed seen from the bucket; a dot where there is hardly any way. */
function Arrow({
  from,
  by,
  tone,
  dashed = false,
}: {
  from: readonly [number, number];
  by: readonly [number, number];
  tone: string;
  dashed?: boolean;
}) {
  const length = Math.hypot(by[0], by[1]);
  if (length < 5) return <circle cx={from[0]} cy={from[1]} r={4} fill={tone} />;
  const [ux, uy] = [by[0] / length, by[1] / length];
  const [x, y] = [from[0] + by[0], from[1] + by[1]];
  const head = Math.min(9, length);
  const [bx, by2] = [x - ux * head, y - uy * head];
  return (
    <g>
      <line
        x1={from[0]}
        y1={from[1]}
        x2={bx}
        y2={by2}
        stroke={tone}
        strokeWidth={2.5}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <path d={`M${x},${y} L${bx - uy * 4.5},${by2 + ux * 4.5} L${bx + uy * 4.5},${by2 - ux * 4.5} Z`} fill={tone} />
    </g>
  );
}

/**
 * A bucket cut open, from above: the edge in its middle splits the jet, each half follows the hollow and leaves it.
 * Dashed, how the water leaves seen from the bucket; solid, seen from the ground, with the bucket's own speed added.
 */
export function BucketView({ wheel, shown }: { wheel: Wheel; shown: WheelFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, x, y, r, jet } = CUT;
  const turn = (wheel.turn_deg * Math.PI) / 180;
  const share = (v: number) => (v / shown.jet_m_s) * jet;
  // Where the hollow ends: its two halves are arcs that start along the jet.
  const [endX, endY] = [x + r * Math.sin(turn), r * (1 - Math.cos(turn))];
  const water = hue(WATER_HUE);
  const lines = [
    { key: "ground", tone: water, dash: undefined },
    { key: "bucket", tone: hue(LIMIT_HUE), dash: "4 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.pelton.view_bucket")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-1, 1].map((side) => (
        <g key={side}>
          <path
            d={`M${x},${y} A${r},${r} 0 0 ${side < 0 ? 0 : 1} ${endX},${y + side * endY}`}
            fill="none"
            stroke={hue(WHEEL_HUE)}
            strokeWidth={6}
          />
          <Arrow
            from={[endX, y + side * (endY + 6)]}
            by={[share(shown.along_m_s - shown.bucket_m_s), side * share(shown.across_m_s)]}
            tone={hue(LIMIT_HUE)}
            dashed
          />
          <Arrow
            from={[endX, y + side * endY]}
            by={[share(shown.along_m_s), side * share(shown.across_m_s)]}
            tone={water}
          />
        </g>
      ))}
      <Arrow from={[x - 8 - jet, y]} by={[jet, 0]} tone={water} />
      {shown.bucket_m_s > 0 && <Arrow from={[x + r + 8, y]} by={[share(shown.bucket_m_s), 0]} tone={hue(WHEEL_HUE)} />}
      <text x={x - 8 - jet} y={y - 8} fontSize={11} className="fill-current">
        {t("experiments.pelton.cut.jet")}
      </text>
      <text x={x + r + 8} y={y - 8} fontSize={11} className="fill-current">
        {t("experiments.pelton.cut.bucket")}
      </text>
      {lines.map(({ key, tone, dash }, i) => (
        <g key={key}>
          <line
            x1={10}
            y1={272 + 16 * i}
            x2={36}
            y2={272 + 16 * i}
            stroke={tone}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={42} y={276 + 16 * i} fontSize={11} className="fill-current">
            {t(`experiments.pelton.cut.seen_${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units, under three lines of legend. */
const CHART = { width: 320, height: 214, left: 34, right: 308, top: 56, base: 184 } as const;

/**
 * What the wheel catches over the buckets' speed: the reader's bucket, highest at half; a flat board; and the push, which
 * only falls. The dot is the reader's speed.
 */
export function ShareChart({ wheel, shown }: { wheel: Wheel; shown: WheelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const x = (pct: number) => left + (pct / 100) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const line = (at: (pct: number) => number) =>
    Array.from({ length: 51 }, (_, i) => `${x(2 * i).toFixed(1)},${y(at(2 * i)).toFixed(1)}`).join(" ");
  const most = figures({ ...wheel, speed_pct: 0 }).force_n;
  const caughtBy = (turn_deg: number) => (speed_pct: number) => figures({ ...wheel, turn_deg, speed_pct }).caught;
  const curves = [
    { key: "yours", dash: undefined, tone: hue(WHEEL_HUE), points: line(caughtBy(wheel.turn_deg)) },
    { key: "board", dash: "7 4", tone: hue(LIMIT_HUE), points: line(caughtBy(TURNS_DEG[0])) },
    {
      key: "push",
      dash: "2 3",
      tone: hue(WATER_HUE),
      points: line((speed_pct) => figures({ ...wheel, speed_pct }).force_n / most),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.pelton.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, dash, tone, points }, i) => (
        <g key={key}>
          <line
            x1={34}
            y1={11 + 13 * i}
            x2={58}
            y2={11 + 13 * i}
            stroke={tone}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={64} y={14 + 13 * i} fontSize={9.5} className="fill-current">
            {t(`experiments.pelton.chart.${key}`)}
          </text>
          <polyline points={points} fill="none" stroke={tone} strokeWidth={2} strokeDasharray={dash} />
        </g>
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 5} y={y(share) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[0, 25, 50, 75, 100].map((pct) => (
        <text key={pct} x={x(pct)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(pct, 0, locale)}
        </text>
      ))}
      <text x={right} y={height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pelton.chart.axis")}
      </text>
      <circle cx={x(wheel.speed_pct)} cy={y(shown.caught)} r={5} className="fill-current" />
    </svg>
  );
}

/** The trick's drawing in its own units: a row's height, where no speed stands, how long the jet's speed is drawn. */
const TRICK = { width: 320, height: 222, row: 56, zero: 170, jet: 120, speeds: [25, 50, 75] } as const;

/**
 * The water turned right round by buckets at a quarter, half and three quarters of the jet's speed: back as fast as it
 * came, seen from the bucket; forwards with the bucket; and what the two leave, seen from the ground.
 */
export function TrickView({ start }: { start: Wheel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, row, zero, jet, speeds } = TRICK;
  const tones = { back: hue(LIMIT_HUE), carried: hue(WHEEL_HUE), rest: hue(WATER_HUE) };
  const pct = (v: number) => `${formatNumber(v, 0, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.pelton.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {speeds.map((speed_pct, i) => {
        const { along_m_s, bucket_m_s, jet_m_s } = figures({ ...start, turn_deg: 180, kept_pct: 100, speed_pct });
        const long = (v: number) => (v / jet_m_s) * jet;
        const [back, rest] = [long(along_m_s - bucket_m_s), long(along_m_s)];
        const y = 14 + i * row;
        return (
          <g key={speed_pct}>
            <text x={8} y={y} fontSize={11} fontWeight={600} className="fill-current">
              {t("experiments.pelton.trick.row", { pct: pct(speed_pct) })}
            </text>
            <line x1={zero} y1={y + 6} x2={zero} y2={y + 41} stroke="currentColor" strokeOpacity={0.4} />
            <Arrow from={[zero, y + 12]} by={[back, 0]} tone={tones.back} dashed />
            <Arrow from={[zero + back, y + 23]} by={[long(bucket_m_s), 0]} tone={tones.carried} />
            <Arrow from={[zero, y + 35]} by={[rest, 0]} tone={tones.rest} />
            <text x={width - 8} y={y + 39} fontSize={11} textAnchor="end" className="fill-current">
              {pct((100 * Math.abs(along_m_s)) / jet_m_s)}
            </text>
          </g>
        );
      })}
      {(["back", "carried", "rest"] as const).map((key, i) => (
        <g key={key}>
          <line
            x1={8}
            y1={186 + 14 * i}
            x2={32}
            y2={186 + 14 * i}
            stroke={tones[key]}
            strokeWidth={2.5}
            strokeDasharray={key === "back" ? "4 3" : undefined}
          />
          <text x={38} y={190 + 14 * i} fontSize={10.5} className="fill-current">
            {t(`experiments.pelton.trick.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
