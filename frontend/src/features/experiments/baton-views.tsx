/**
 * The drawings of the thrown baton: `SceneView`, `RidingView`, `TrickView`.
 *
 * The page (`baton-page.tsx`) holds the state and the play, `baton-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/baton.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { balanceM, extraMS2, omega, pointAt, type BatonFigures, type Throw } from "./simulate/baton";
import { STAGE, VIEW_FRAME } from "./stage";

const MARK_HUE = 1;
const BALL_HUE = 2;

/** The scene in its own units: its size and the room kept free, above for the two names, below for the scale. */
const SCENE = { width: 560, height: 360, pad: 22, top: 40, bottom: 36 };
/** The stick is drawn again this many times on its way, and the mark's path from this many points. */
const PICTURES = 8;
const POINTS = 120;

type Place = (point: readonly [number, number]) => { x: number; y: number };

/** The scale at which the whole flight fits, however the stick stands, and where a point of the flight is drawn. */
function layoutOf(b: Throw, shown: BatonFigures): { scale: number; at: Place } {
  const reach = Math.max(shown.balance_m, b.length_m - shown.balance_m);
  const range = b.along_m_s * shown.flight_s;
  const high = SCENE.height - SCENE.top - SCENE.bottom;
  const scale = Math.min((SCENE.width - 2 * SCENE.pad) / (range + 2 * reach), high / (shown.peak_m + 2 * reach));
  const x0 = (SCENE.width - scale * range) / 2;
  const y0 = SCENE.top + (high + scale * shown.peak_m) / 2;
  return { scale, at: ([x, y]) => ({ x: x0 + scale * x, y: y0 - scale * y }) };
}

/** The points of a path as an SVG polyline wants them. */
const line = (points: readonly { x: number; y: number }[]) =>
  points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The path of the point `s` from the ball's end, up to `until`. */
function pathOf(b: Throw, s: number, until: number, at: Place) {
  return line(Array.from({ length: POINTS + 1 }, (_, i) => at(pointAt(b, s, (until * i) / POINTS))));
}

/** How big an end is drawn: by its mass, none where there is none, smaller on a stick drawn short. */
const endRadius = (kg: number, stick: number) => (kg > 0 ? (3 + 9 * Math.sqrt(kg / 0.3)) * Math.min(1, stick / 60) : 0);

/** The stick with its two ends, from where the ball's end and the tip's are drawn. */
function Stick({ b, ball, tip }: { b: Throw; ball: { x: number; y: number }; tip: { x: number; y: number } }) {
  const long = Math.hypot(tip.x - ball.x, tip.y - ball.y);
  return (
    <g className="fill-current">
      <line x1={ball.x} y1={ball.y} x2={tip.x} y2={tip.y} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={ball.x} cy={ball.y} r={endRadius(b.ball_kg, long)} />
      <circle cx={tip.x} cy={tip.y} r={endRadius(b.tip_kg, long)} />
    </g>
  );
}

/** The mark, a ring, and the ball thrown along, a dot that fits into it. */
function Ring({ x, y }: { x: number; y: number }) {
  const hue = useChartHue();
  return <circle cx={x} cy={y} r={7.5} fill="none" stroke={hue(MARK_HUE)} strokeWidth={3.5} />;
}
function Dot({ x, y }: { x: number; y: number }) {
  const hue = useChartHue();
  return <circle cx={x} cy={y} r={4.5} fill={hue(BALL_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1} />;
}

/** The stick as it stood at every eighth of the flight so far, thin, with the mark on it. */
function Pictures({ b, clock, flightS, at }: { b: Throw; clock: number; flightS: number; at: Place }) {
  const hue = useChartHue();
  const times = Array.from({ length: PICTURES }, (_, k) => (k * flightS) / PICTURES).filter((t) => t < clock);
  return (
    <g>
      {times.map((t) => {
        const [ball, tip, mark] = [0, b.length_m, b.mark_m].map((s) => at(pointAt(b, s, t)));
        return (
          <g key={t}>
            <line
              x1={ball.x}
              y1={ball.y}
              x2={tip.x}
              y2={tip.y}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeWidth={2}
            />
            <circle cx={ball.x} cy={ball.y} r={3} className="fill-current" fillOpacity={0.35} />
            <circle cx={mark.x} cy={mark.y} r={2.5} fill={hue(MARK_HUE)} />
          </g>
        );
      })}
    </g>
  );
}

/** The length the scale's bar stands for: a metre, or ten centimetres where a metre would be too wide. */
const barOf = (scale: number) => (scale > 300 ? { m: 0.1, words: "10\u00a0cm" } : { m: 1, words: "1\u00a0m" });

/**
 * The flight from the side, to scale: the arc of a ball thrown along (dashed) and the ball on it, the stick as it stands now and at
 * every eighth of the flight before, the marked point (a ring) and its path so far.
 */
export function SceneView({ baton: b, shown, clock }: { baton: Throw; shown: BatonFigures; clock: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { scale, at } = layoutOf(b, shown);
  const now = clock ?? 0;
  const place = (s: number) => at(pointAt(b, s, now));
  const bar = barOf(scale);
  const right = SCENE.width - SCENE.pad;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.baton.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ring x={20} y={19} />
      <text x={34} y={24} fontSize={15} className="fill-current">
        {t("experiments.baton.scene.mark")}
      </text>
      <Dot x={300} y={19} />
      <text x={312} y={24} fontSize={15} className="fill-current">
        {t("experiments.baton.scene.ball")}
      </text>
      <polyline
        points={pathOf(b, shown.balance_m, shown.flight_s, at)}
        fill="none"
        stroke={hue(BALL_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      {clock !== null && <Pictures b={b} clock={clock} flightS={shown.flight_s} at={at} />}
      {clock !== null && (
        <polyline points={pathOf(b, b.mark_m, clock, at)} fill="none" stroke={hue(MARK_HUE)} strokeWidth={2.5} />
      )}
      <Stick b={b} ball={place(0)} tip={place(b.length_m)} />
      <Dot {...place(shown.balance_m)} />
      <Ring {...place(b.mark_m)} />
      <path
        d={`M${right - bar.m * scale},${SCENE.height - 14} v6 H${right} v-6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={right - bar.m * scale - 8} y={SCENE.height - 7} fontSize={15} textAnchor="end" className="fill-current">
        {bar.words}
      </text>
    </svg>
  );
}

const RIDING = { width: 320, height: 200, reach: 82 };

/**
 * The same moment seen by somebody who flies along with the ball: its place stands still, and round it the stick turns evenly; the
 * circle of the marked point, and dashed those of the two ends.
 */
export function RidingView({ baton: b, shown, clock }: { baton: Throw; shown: BatonFigures; clock: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [cx, cy] = [RIDING.width / 2, RIDING.height / 2];
  const ends = [shown.balance_m, b.length_m - shown.balance_m];
  const scale = RIDING.reach / Math.max(...ends);
  const angle = omega(b) * (clock ?? 0);
  const place = (s: number) => {
    const reach = scale * (s - shown.balance_m);
    return { x: cx + reach * Math.cos(angle), y: cy - reach * Math.sin(angle) };
  };
  return (
    <svg
      viewBox={`0 0 ${RIDING.width} ${RIDING.height}`}
      role="img"
      aria-label={t("experiments.baton.view_riding")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ends.map((reach, i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={scale * reach}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="3 4"
        />
      ))}
      <circle cx={cx} cy={cy} r={scale * shown.off_m} fill="none" stroke={hue(MARK_HUE)} strokeWidth={1.8} />
      <Stick b={b} ball={place(0)} tip={place(b.length_m)} />
      <Dot x={cx} y={cy} />
      <Ring {...place(b.mark_m)} />
    </svg>
  );
}

/** The trick's chart in its own units, and from line to line of its scale, m/s². */
const CHART = { width: 340, height: 210, left: 40, right: 326, top: 28, base: 160, step: 20 };

/** One stick's V: what each of its points needs besides gravity, with the place where that is nothing. */
function Curve({
  b,
  hue,
  dashed,
  x,
  y,
}: { b: Throw; hue: string; dashed: boolean } & Record<"x" | "y", (v: number) => number>) {
  const locale = useLocale();
  const balance = balanceM(b);
  const points = [0, balance, b.length_m].map((s) => ({ x: x(s), y: y(extraMS2(b, s)) }));
  return (
    <g>
      <polyline
        points={line(points)}
        fill="none"
        stroke={hue}
        strokeWidth={2}
        strokeDasharray={dashed ? "5 4" : undefined}
      />
      <circle cx={x(balance)} cy={CHART.base} r={3.5} fill={hue} />
      <text x={x(balance)} y={CHART.base + 16} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(100 * balance, 1, locale)}\u00a0cm`}
      </text>
    </g>
  );
}

/**
 * What every point of the stick needs besides gravity, over its place from the ball's end to the tip's: for the page's stick and, dashed,
 * for one of the same mass with two equal ends. Each falls to nothing at one place, its balance point.
 */
export function TrickView({ baton: b }: { baton: Throw }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ends = (b.ball_kg + b.tip_kg) / 2;
  const even: Throw = { ...b, ball_kg: ends, tip_kg: ends };
  const most = Math.max(extraMS2(b, 0), extraMS2(b, b.length_m));
  const lines = Math.max(1, Math.ceil(most / CHART.step));
  const x = (m: number) => CHART.left + (m / b.length_m) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / (lines * CHART.step)) * (CHART.base - CHART.top);
  const words = (key: string) => t(`experiments.baton.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.baton.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {Array.from({ length: lines + 1 }, (_, i) => i * CHART.step).map((v) => (
        <text key={v} x={CHART.left - 6} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {words("axis")}
      </text>
      <Curve b={even} hue={hue(BALL_HUE)} dashed x={x} y={y} />
      <Curve b={b} hue={hue(MARK_HUE)} dashed={false} x={x} y={y} />
      <text x={CHART.left} y={CHART.base + 36} fontSize={10} className="fill-current">
        {words("ball_end")}
      </text>
      <text x={CHART.right} y={CHART.base + 36} fontSize={10} textAnchor="end" className="fill-current">
        {words("tip_end")}
      </text>
    </svg>
  );
}
