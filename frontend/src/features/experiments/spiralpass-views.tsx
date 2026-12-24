/**
 * The drawings of the page of the ball that does not tumble: `FlightView`, `NoseView`, `RangeChart`, `TrickView`.
 *
 * Apart from `spiralpass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `spiralpass-sections.tsx` the text below it, and this file the drawings. Every way and every
 * angle is the port's (`simulate/spiralpass.ts`), the ways to scale; the balls are drawn larger than they are.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SPIN_RPM, type Flight, type Flights, type Moment } from "./simulate/spiralpass";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the reader's ball, the one without a spin, the one without air. */
const SPUN_HUE = 2;
const STILL_HUE = 4;
const AIRLESS_HUE = 1;

const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const f1 = (v: number) => v.toFixed(1);

/** The moment `t` seconds after the throw; past its landing the ball lies where it landed. */
function momentAt({ moments }: Flight, t: number): Moment {
  const last = moments.length - 1;
  let i = Math.min(last, Math.max(0, Math.floor(t / moments[1].t_s)));
  while (i > 0 && moments[i].t_s > t) i -= 1;
  while (i < last && moments[i + 1].t_s <= t) i += 1;
  return moments[i];
}

/** The scene: three lines of words above, the ways in the middle, the ground with its metres below. */
const SCENE = { width: 560, height: 296, left: 34, right: 526, top: 86, ground: 256 } as const;
/** The drawn ball, half as long and half as wide (the control point of its outline stands twice as far out). */
const BALL = { long: 17, wide: 10 } as const;
/** How many balls stand along the reader's way. */
const STATIONS = 9;

const OUTLINE = `M${-BALL.long},0 Q0,${-2 * BALL.wide} ${BALL.long},0 Q0,${2 * BALL.wide} ${-BALL.long},0 Z`;

/** The ball from the side, its marked nose where it points; turned towards the reader or away, it looks shorter. */
function Ball({ x, y, at, hue, faint = false }: { x: number; y: number; at: Moment; hue: string; faint?: boolean }) {
  const seen = Math.max(BALL.wide / BALL.long, Math.hypot(at.ahead, at.above));
  return (
    <g
      transform={`translate(${f1(x)},${f1(y)}) rotate(${f1(-at.pitch_deg)}) scale(${seen.toFixed(3)},1)`}
      opacity={faint ? 0.45 : 1}
    >
      <path d={OUTLINE} fill="var(--bg-surface)" stroke={hue} strokeWidth={faint ? 1.4 : 2.2} />
      <circle cx={BALL.long - 5} cy={0} r={faint ? 2.6 : 3.4} fill={hue} />
    </g>
  );
}

/** The ground with a mark every five, ten or twenty metres. */
function Ground({ k, far }: { k: number; far: number }) {
  const locale = useLocale();
  const every = far > 60 ? 20 : far > 25 ? 10 : far > 10 ? 5 : 1;
  const marks = Array.from({ length: Math.floor(far / every) + 1 }, (_, i) => i * every);
  return (
    <g>
      <line x1={14} y1={SCENE.ground} x2={546} y2={SCENE.ground} stroke="currentColor" strokeWidth={1.5} />
      {marks.map((m, i) => (
        <g key={m}>
          <line
            x1={SCENE.left + k * m}
            y1={SCENE.ground}
            x2={SCENE.left + k * m}
            y2={SCENE.ground + 5}
            stroke="currentColor"
          />
          <text x={SCENE.left + k * m} y={SCENE.ground + 28} fontSize={13} textAnchor="middle" className="fill-current">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)} m` : formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The throw from the side: the reader's ball at nine places of its way and in flight, the same throw without a spin
 * beside it, and the way without air; how far each goes stands above in its colour.
 */
export function FlightView({ flown, spun, air, now }: { flown: Flights; spun: boolean; air: boolean; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [shown, still, airless] = flown;
  const far = Math.max(shown.range_m, still.range_m, airless.range_m);
  const top = Math.max(shown.top_m, still.top_m, airless.top_m);
  const k = Math.min((SCENE.right - SCENE.left) / far, (SCENE.ground - SCENE.top - 12) / top);
  const x = (m: Moment) => SCENE.left + k * m.x_m;
  // The ball lies on the ground, not in it.
  const y = (m: Moment) => SCENE.ground - BALL.wide - k * m.y_m;
  const way = (flight: Flight) =>
    flight.moments
      .filter((_, i) => i % 4 === 0 || i === flight.moments.length - 1)
      .map((m) => `${f1(x(m))},${f1(y(m))}`)
      .join(" ");
  const s = (key: string, o?: Record<string, string>) => t(`experiments.spiralpass.scene.${key}`, o);
  const metres = (flight: Flight) => ({ m: formatNumber(flight.range_m, 1, locale) });
  const at = momentAt(shown, now);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spiralpass.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground k={k} far={far} />
      {air && (
        <polyline points={way(airless)} fill="none" stroke={hue(AIRLESS_HUE)} strokeWidth={1.8} strokeDasharray="2 5" />
      )}
      {air && spun && (
        <polyline points={way(still)} fill="none" stroke={hue(STILL_HUE)} strokeWidth={1.8} strokeDasharray="7 4" />
      )}
      <polyline points={way(shown)} fill="none" stroke={hue(SPUN_HUE)} strokeWidth={1.8} />
      {Array.from({ length: STATIONS }, (_, i) => momentAt(shown, (i / (STATIONS - 1)) * shown.time_s)).map((m) => (
        <Ball key={m.t_s} x={x(m)} y={y(m)} at={m} hue={hue(SPUN_HUE)} faint />
      ))}
      {air && spun && (
        <Ball x={x(momentAt(still, now))} y={y(momentAt(still, now))} at={momentAt(still, now)} hue={hue(STILL_HUE)} />
      )}
      <Ball x={x(at)} y={y(at)} at={at} hue={hue(SPUN_HUE)} />
      <g fontSize={15} fontWeight={600}>
        <line x1={14} x2={38} y1={17} y2={17} stroke={hue(SPUN_HUE)} strokeWidth={3} />
        <text x={46} y={22} className="fill-current">
          {s(spun ? "yours" : "yours_still", metres(shown))}
        </text>
        {air && spun && (
          <>
            <line x1={14} x2={38} y1={37} y2={37} stroke={hue(STILL_HUE)} strokeWidth={3} strokeDasharray="7 4" />
            <text x={46} y={42} className="fill-current">
              {s("still", metres(still))}
            </text>
          </>
        )}
        {air && (
          <g transform={`translate(0 ${spun ? 57 : 37})`}>
            <line x1={14} x2={38} y1={0} y2={0} stroke={hue(AIRLESS_HUE)} strokeWidth={3} strokeDasharray="3 4" />
            <text x={46} y={5} className="fill-current">
              {s("airless", metres(airless))}
            </text>
          </g>
        )}
      </g>
      <text x={546} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {s("time", { t: formatNumber(Math.min(now, shown.time_s), 1, locale) })}
      </text>
    </svg>
  );
}

/** The view along the flight: its middle is the way itself, the outer ring `reach` degrees off it. */
const NOSE = { width: 320, height: 240, cx: 140, cy: 126, r: 92 } as const;
const REACHES = [15, 30, 60, 90, 180] as const;

/** Where the nose stands in the view: its direction off the way, as far out as it is degrees off. */
function nosePlace(m: Moment, reach: number): readonly [number, number] {
  const aside = Math.hypot(m.above, m.right);
  const out = aside > 0 ? ((m.off_deg / reach) * NOSE.r) / aside : 0;
  return [NOSE.cx + out * m.right, NOSE.cy - out * m.above];
}

/** The nose's way in pieces: turned right round, it leaves the ring on one side and comes back on the other. */
function noseWay(moments: readonly Moment[], reach: number): string {
  let path = "";
  let was: readonly [number, number] | null = null;
  for (const m of moments) {
    const at = nosePlace(m, reach);
    const jumped = was === null || Math.hypot(at[0] - was[0], at[1] - was[1]) > NOSE.r;
    path += `${jumped ? "M" : "L"}${f1(at[0])},${f1(at[1])} `;
    was = at;
  }
  return path;
}

/** Where the nose points, seen by the thrower along the flight: the cross is the way, the rings degrees off it. */
export function NoseView({ flight, now }: { flight: Flight; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r } = NOSE;
  const reach = REACHES.find((deg) => flight.greatest_deg <= deg) ?? 180;
  const at = momentAt(flight, now);
  const [x, y] = nosePlace(at, reach);
  const s = (key: string) => t(`experiments.spiralpass.nose.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${NOSE.width} ${NOSE.height}`}
      role="img"
      aria-label={t("experiments.spiralpass.view_nose")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" stroke="currentColor" strokeOpacity={0.6}>
        <circle cx={cx} cy={cy} r={r} />
        <circle cx={cx} cy={cy} r={r / 2} strokeDasharray="3 4" />
        <path d={`M${cx - 7},${cy} H${cx + 7} M${cx},${cy - 7} V${cy + 7}`} strokeOpacity={1} strokeWidth={2} />
      </g>
      <path
        d={noseWay(
          flight.moments.filter((m) => m.t_s <= at.t_s),
          reach,
        )}
        fill="none"
        stroke={hue(SPUN_HUE)}
        strokeWidth={2}
      />
      <circle cx={x} cy={y} r={5} fill={hue(SPUN_HUE)} />
      <g fontSize={13} className="fill-current">
        <text x={cx} y={24} textAnchor="middle">
          {s("above")}
        </text>
        <text x={cx + r + 8} y={cy + 5}>
          {s("right")}
        </text>
        {[1, 0.5].map((part) => (
          <text
            key={part}
            x={cx - part * r * 0.707}
            y={cy + part * r * 0.707 + 4}
            textAnchor="middle"
            style={HALO}
          >{`${formatNumber(part * reach, part * reach === 7.5 ? 1 : 0, locale)}°`}</text>
        ))}
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 240, left: 40, right: 298, top: 46, base: 196 } as const;
const STEPS = [1, 2, 5, 10, 20, 25] as const;

/** How far the reader's throw goes over its spin, the least spin that keeps the nose ahead, and the reader's own. */
export function RangeChart({
  curve,
  spin,
  range,
  needed,
}: {
  curve: readonly (readonly [number, number])[];
  spin: number;
  range: number;
  needed: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const most = Math.max(range, ...curve.map(([, m]) => m));
  const every = STEPS.find((step) => (most * 1.05) / step <= 4) ?? 25;
  const high = Math.ceil((most * 1.05) / every) * every;
  const x = (rpm: number) => left + (rpm / SPIN_RPM[1]) * (right - left);
  const y = (m: number) => base - (m / high) * (base - top);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.spiralpass.chart.${key}`, o);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spiralpass.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.round(high / every) + 1 }, (_, i) => i * every).map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 250, 500, 750, 1000].map((rpm) => (
        <text key={rpm} x={x(rpm)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(rpm, 0, locale)}
        </text>
      ))}
      {needed !== null && (
        <g>
          <line x1={x(needed)} y1={top - 8} x2={x(needed)} y2={base} stroke={hue(STILL_HUE)} strokeDasharray="5 4" />
          <text x={x(needed) + 5} y={top - 2} fontSize={12} className="fill-current">
            {c("needed", { n: formatNumber(needed, 0, locale) })}
          </text>
        </g>
      )}
      <polyline
        points={curve.map(([rpm, m]) => `${f1(x(rpm))},${f1(y(m))}`).join(" ")}
        fill="none"
        stroke={hue(SPUN_HUE)}
        strokeWidth={2.2}
      />
      <circle cx={x(spin)} cy={y(range)} r={5} fill={hue(SPUN_HUE)} />
      <text x={10} y={18} fontSize={12} className="fill-current">
        {c("axis")}
      </text>
      <text x={(left + right) / 2} y={CHART.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}

/** The trick's drawing: the way in the middle, four places of the nose round it. */
const TRICK = { width: 320, height: 252, cx: 160, cy: 104, r: 54, push: 30, turn: 52 } as const;

/** Why the nose circles: wherever it stands off the way, the air pushes it further out, and spinning it yields at a
 *  right angle to that push, seen by the thrower of a ball that turns clockwise. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { cx, cy, r, push, turn } = TRICK;
  const on = (deg: number, radius: number) => {
    const a = (deg * Math.PI) / 180;
    return `${f1(cx + radius * Math.sin(a))},${f1(cy - radius * Math.cos(a))}`;
  };
  const marker = (name: string, colour: string) => (
    <marker id={`${id}${name}`} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={colour} />
    </marker>
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.spiralpass.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {marker("push", hue(STILL_HUE))}
        {marker("turn", hue(SPUN_HUE))}
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 4" />
      <path d={`M${cx - 7},${cy} H${cx + 7} M${cx},${cy - 7} V${cy + 7}`} stroke="currentColor" strokeWidth={2} />
      {[0, 90, 180, 270].map((deg) => {
        const [x, y] = on(deg, r).split(",");
        return (
          <g key={deg} fill="none" strokeWidth={2.4}>
            <path d={`M${on(deg, r)} L${on(deg, r + push)}`} stroke={hue(STILL_HUE)} markerEnd={`url(#${id}push)`} />
            <path
              d={`M${on(deg, r)} A${r},${r} 0 0 1 ${on(deg + turn, r)}`}
              stroke={hue(SPUN_HUE)}
              markerEnd={`url(#${id}turn)`}
            />
            <circle cx={x} cy={y} r={6} fill="currentColor" />
          </g>
        );
      })}
      <g fontSize={13} fontWeight={600} textAnchor="middle">
        <text x={cx} y={221} className="fill-current">
          <tspan fill={hue(STILL_HUE)}>{"\u25a0 "}</tspan>
          {t("experiments.spiralpass.trick.push")}
        </text>
        <text x={cx} y={240} className="fill-current">
          <tspan fill={hue(SPUN_HUE)}>{"\u25a0 "}</tspan>
          {t("experiments.spiralpass.trick.turn")}
        </text>
      </g>
    </svg>
  );
}
