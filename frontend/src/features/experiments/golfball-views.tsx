/**
 * The drawings of the page of the golf ball with dents: `FlightView`, `DragChart`.
 *
 * Apart from `golfball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `golfball-sections.tsx` the text below it, and this file the drawings.
 * Ways, forces and coefficients are the port's (`simulate/golfball.ts`), the ways to scale. The air
 * round the two balls is a sketch: only the place where it leaves the skin comes from a source, and
 * the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  criticalSpeedMS,
  dragCoefficient,
  DIMPLED_LEAVES_DEG,
  forcesInWeights,
  liftCoefficient,
  SMOOTH_LEAVES_DEG,
  type Flight,
  type Moment,
  type Skin,
  type SmoothLift,
} from "./simulate/golfball";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE: Record<Skin, number> = { dimpled: 2, smooth: 4 };
const SKINS = ["smooth", "dimpled"] as const;

/** Both balls' flights after one stroke. */
interface Pair {
  smooth: Flight;
  dimpled: Flight;
}

/** The moment `t` seconds after the stroke; past its landing the ball lies where it landed. */
function momentAt({ moments }: Flight, t: number): Moment {
  const last = moments.length - 1;
  let i = Math.min(last, Math.max(0, Math.floor(t / (moments[1].t_s - moments[0].t_s))));
  while (i > 0 && moments[i].t_s > t) i -= 1;
  while (i < last && moments[i + 1].t_s <= t) i += 1;
  return moments[i];
}

/** The scene: the two balls above, the two ways below. */
const SCENE = { width: 560, height: 366 };
const HALF = 280;
/** A drawn ball: its middle within its half, its radius, how far behind and before it the air is drawn. */
const BALL = { x: 172, y: 95, r: 30, behind: 146, before: 95 };
const WAYS = { left: 14, right: 546, top: 226, ground: 322 };

/** Half the wake's width at the drawing's edge, in the ball's radii: chosen, not measured. */
const WAKE: Record<Skin, number> = { smooth: 1.25, dimpled: 0.55 };
const LEAVES: Record<Skin, number> = { smooth: SMOOTH_LEAVES_DEG, dimpled: DIMPLED_LEAVES_DEG };

const f1 = (v: number) => v.toFixed(1);

/** The edge of the wake from where the air leaves the skin, above (-1) or below (1), to its end. */
function edgeOf(skin: Skin, cx: number, sink: number, side: -1 | 1) {
  const a = (LEAVES[skin] * Math.PI) / 180;
  const from = [cx + BALL.r * Math.cos(a), BALL.y + side * BALL.r * Math.sin(a)] as const;
  const bend = [from[0] - 45 * Math.sin(a), from[1] + side * 45 * Math.cos(a)] as const;
  const to = [cx - BALL.behind, BALL.y + sink + side * WAKE[skin] * BALL.r] as const;
  return { from, bend, to };
}

/** The air streaming past, three lines above and three below, round the ball and along its wake. */
function Streams({ skin, cx, sink }: { skin: Skin; cx: number; sink: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.2}>
      {([-1, 1] as const).flatMap((side) =>
        [8, 20, 34].map((gap) => {
          const come = f1(BALL.y + side * gap * 0.8);
          const over = f1(BALL.y + side * (BALL.r + gap * 0.6));
          const go = f1(BALL.y + sink + side * (WAKE[skin] * BALL.r + gap * 0.7));
          return (
            <path
              key={`${side}-${gap}`}
              d={
                `M${cx + BALL.before},${come} C${cx + 50},${come} ${cx + 45},${over} ${cx},${over} ` +
                `C${cx - 45},${over} ${cx - 70},${go} ${cx - BALL.behind},${go}`
              }
            />
          );
        }),
      )}
    </g>
  );
}

/** Swirls drifting off in the wake. */
function Swirls({ skin, cx, sink, now }: { skin: Skin; cx: number; sink: number; now: number }) {
  const half = WAKE[skin] * BALL.r;
  const room = BALL.behind - BALL.r - 14;
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.4}>
      {[0, 1, 2, 3].map((k) => {
        const far = ((k * room) / 4 + 18 * now) % room;
        const side = k % 2 === 0 ? -1 : 1;
        const x = cx - BALL.r - 8 - far;
        const y = BALL.y + sink * (far / room) + side * half * 0.42;
        return (
          <path
            key={k}
            d={`M${f1(x - half * 0.3)},${f1(y)} a${f1(half * 0.3)},${f1(half * 0.3)} 0 1 1 ${f1(half * 0.3)},${f1(half * 0.3)}`}
          />
        );
      })}
    </g>
  );
}

/** The dents in a ball's face, a few of its hundreds. */
const DENTS = [-2, -1, 0, 1, 2].flatMap((row) =>
  [-2, -1, 0, 1, 2]
    .map((k) => [11 * (k + (row % 2 === 0 ? 0 : 0.5)), 10 * row] as const)
    .filter(([x, y]) => Math.hypot(x, y) < BALL.r - 4),
);

function AirView({ skin, at, lift, now }: { skin: Skin; at: Moment; lift: SmoothLift; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const left = skin === "smooth" ? 0 : HALF;
  const cx = left + BALL.x;
  const force = forcesInWeights(skin, at, lift);
  // A ball that lifts sends the air downwards behind it.
  const sink = Math.min(16, 60 * liftCoefficient(skin, at.speed_m_s, at.spin_rad_s, lift));
  const [up, down] = [edgeOf(skin, cx, sink, -1), edgeOf(skin, cx, sink, 1)];
  const point = ([x, y]: readonly [number, number]) => `${f1(x)},${f1(y)}`;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.golfball.scene.${key}`, o);
  return (
    <g>
      <text x={left + 14} y={24} fontSize={16} fontWeight={600} fill={hue(HUE[skin])}>
        {s(skin)}
      </text>
      <Streams skin={skin} cx={cx} sink={sink} />
      <path
        d={
          `M${point(up.from)} Q${point(up.bend)} ${point(up.to)} L${point(down.to)} ` +
          `Q${point(down.bend)} ${point(down.from)} Z`
        }
        fill={hue(HUE[skin])}
        fillOpacity={0.3}
      />
      <Swirls skin={skin} cx={cx} sink={sink} now={now} />
      <circle cx={cx} cy={BALL.y} r={BALL.r} fill="var(--bg-surface)" stroke={hue(HUE[skin])} strokeWidth={2} />
      {skin === "dimpled" &&
        DENTS.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={cx + x} cy={BALL.y + y} r={3.6} fill={hue(HUE[skin])} fillOpacity={0.35} />
        ))}
      <g fontSize={15} className="fill-current">
        <text x={left + 14} y={190}>
          {s("drag", { n: formatNumber(force.drag, 1, locale) })}
        </text>
        <text x={left + 14} y={209}>
          {force.lift > 0 ? s("lift", { n: formatNumber(force.lift, 1, locale) }) : s("no_lift")}
        </text>
      </g>
    </g>
  );
}

/** A way up to a moment, every fourth step and that moment itself. */
const wayOf = (flight: Flight, k: number, until: Moment) =>
  flight.moments
    .filter((m, i) => m === until || (m.t_s < until.t_s && i % 4 === 0))
    .map((m) => `${f1(WAYS.left + k * m.x_m)},${f1(WAYS.ground - k * m.z_m)}`)
    .join(" ");

/** Both ways over the ground, to scale: whole and faint, what is flown strong, where each lands. */
function Ways({ pair, now }: { pair: Pair; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const far = Math.max(pair.smooth.carry_m, pair.dimpled.carry_m);
  const top = Math.max(pair.smooth.top_m, pair.dimpled.top_m);
  const k = Math.min((WAYS.right - WAYS.left - 16) / far, (WAYS.ground - WAYS.top) / top);
  const every = far > 120 ? 50 : 20;
  const ticks = Array.from({ length: Math.floor((WAYS.right - WAYS.left) / (k * every)) + 1 }, (_, i) => i * every);
  // The smooth ball lands first; where the two lie close its number steps aside.
  const right = Math.min(WAYS.left + k * pair.dimpled.carry_m, WAYS.right - 26);
  const label = { dimpled: right, smooth: Math.min(WAYS.left + k * pair.smooth.carry_m, right - 58) };
  const metres = (v: number) => `${formatNumber(v, 0, locale)} m`;
  return (
    <g>
      <line x1={WAYS.left} y1={WAYS.ground} x2={WAYS.right} y2={WAYS.ground} stroke="currentColor" strokeWidth={1.5} />
      {ticks.map((m) => (
        <g key={m}>
          <line
            x1={WAYS.left + k * m}
            y1={WAYS.ground}
            x2={WAYS.left + k * m}
            y2={WAYS.ground + 5}
            stroke="currentColor"
          />
          {/* The last mark's words would run over the frame. */}
          {WAYS.left + k * m < WAYS.right - 8 && (
            <text x={WAYS.left + k * m} y={WAYS.ground + 18} fontSize={12} textAnchor="middle" className="fill-current">
              {formatNumber(m, 0, locale)}
            </text>
          )}
        </g>
      ))}
      {SKINS.map((skin) => {
        const flight = pair[skin];
        const at = momentAt(flight, now);
        const colour = hue(HUE[skin]);
        return (
          <g key={skin}>
            <polyline
              points={wayOf(flight, k, flight.moments[flight.moments.length - 1])}
              fill="none"
              stroke={colour}
              strokeOpacity={0.4}
            />
            <polyline points={wayOf(flight, k, at)} fill="none" stroke={colour} strokeWidth={2.5} />
            <circle cx={WAYS.left + k * at.x_m} cy={WAYS.ground - k * at.z_m} r={5} fill={colour} />
            <text x={label[skin]} y={WAYS.ground + 37} fontSize={16} fontWeight={600} textAnchor="middle" fill={colour}>
              {metres(flight.carry_m)}
            </text>
          </g>
        );
      })}
      <text x={WAYS.right} y={24} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.golfball.scene.time", { t: formatNumber(now, 1, locale) })}
      </text>
    </g>
  );
}

/** The two balls with the air round them, as a sketch, and their two flights, to scale. */
export function FlightView({ pair, lift, now }: { pair: Pair; lift: SmoothLift; now: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.golfball.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SKINS.map((skin) => (
        <AirView key={skin} skin={skin} at={momentAt(pair[skin], now)} lift={lift} now={now} />
      ))}
      <Ways pair={pair} now={now} />
    </svg>
  );
}

/** The chart of the drag coefficient over the speed, km/h. */
const CHART = { width: 560, height: 262, left: 46, right: 546, top: 14, bottom: 212, fastest: 500, most: 0.6 };
const KMH = 3.6;

/** The two drag coefficients over the speed, the dimpled ball's at its spin now; the band is what
 *  this stroke's dimpled ball flies through, the dots are the balls now. */
export function DragChart({ pair, now }: { pair: Pair; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (kmh: number) => CHART.left + (kmh / CHART.fastest) * (CHART.right - CHART.left);
  const y = (c: number) => CHART.bottom - (c / CHART.most) * (CHART.bottom - CHART.top);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const at = { smooth: momentAt(pair.smooth, now), dimpled: momentAt(pair.dimpled, now) };
  const falls = { smooth: KMH * criticalSpeedMS("smooth"), dimpled: KMH * criticalSpeedMS("dimpled") };
  const curve = (skin: Skin, from: number, to: number) =>
    Array.from({ length: 81 }, (_, i) => from + (i / 80) * (to - from))
      .map((kmh) => `${f1(x(kmh))},${f1(y(dragCoefficient(skin, kmh / KMH, at[skin].spin_rad_s)))}`)
      .join(" ");
  const c = (key: string, o?: Record<string, string>) => t(`experiments.golfball.chart.${key}`, o);
  const slowest = x(KMH * pair.dimpled.slowest_m_s);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.golfball.view_drag")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={slowest}
        y={CHART.top}
        width={x(KMH * pair.dimpled.moments[0].speed_m_s) - slowest}
        height={CHART.bottom - CHART.top}
        className="fill-current"
        fillOpacity={0.12}
      />
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 7} y={y(v) + 5} fontSize={13} textAnchor="end" className="fill-current">
            {n(v, 1)}
          </text>
        </g>
      ))}
      {[0, 100, 200, 300, 400, 500].map((v) => (
        <text key={v} x={x(v)} y={CHART.bottom + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {n(v)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {c("axis")}
      </text>
      {SKINS.map((skin) => (
        <g key={skin} fill="none" stroke={hue(HUE[skin])} strokeWidth={2.5}>
          <polyline points={curve(skin, 25, falls[skin] - 0.01)} />
          <polyline points={curve(skin, falls[skin] + 0.01, CHART.fastest)} />
          <line
            x1={x(falls[skin])}
            y1={y(0.5)}
            x2={x(falls[skin])}
            y2={y(dragCoefficient(skin, (falls[skin] + 0.01) / KMH, at[skin].spin_rad_s))}
            strokeDasharray="4 4"
          />
        </g>
      ))}
      {SKINS.map((skin) => (
        <circle
          key={skin}
          cx={x(KMH * at[skin].speed_m_s)}
          cy={y(dragCoefficient(skin, at[skin].speed_m_s, at[skin].spin_rad_s))}
          r={6}
          fill={hue(HUE[skin])}
        />
      ))}
      <g fontSize={14} fontWeight={600}>
        <text x={x(250)} y={y(0.5) - 9} textAnchor="middle" fill={hue(HUE.smooth)}>
          {c("smooth")}
        </text>
        <text x={x(250)} y={y(0.22)} textAnchor="middle" fill={hue(HUE.dimpled)}>
          {c("dimpled")}
        </text>
      </g>
      <g fontSize={13}>
        <text x={x(falls.dimpled) + 8} y={y(0.43)} fill={hue(HUE.dimpled)}>
          {c("falls", { v: n(falls.dimpled) })}
        </text>
        <text x={x(falls.smooth) - 8} y={y(0.43)} textAnchor="end" fill={hue(HUE.smooth)}>
          {c("falls", { v: n(falls.smooth) })}
        </text>
      </g>
    </svg>
  );
}
