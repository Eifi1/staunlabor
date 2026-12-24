/**
 * The drawings of the clock's escapement: `SceneView` (the movement from the
 * front: the pendulum, the anchor over the escape wheel with its second hand,
 * the weight), `SwingChart` (the swing's size over the hours), and the trick's
 * `PhaseView` and `PlaceChart`.
 *
 * Apart from `escapement-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `escapement-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/escapement.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANCHOR_DROP_RAD,
  MOST_PLACE_DEG,
  averagedEscapementSDay,
  steady,
  swingAt,
  type Clock,
  type State,
} from "./simulate/escapement";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the pivot, the wheel's centre and radius, the rod's length, the weight's place. */
const SCENE = { width: 360, height: 300, px: 150, py: 24, wy: 78, r: 38, rod: 226, bob: 14, wx: 306 };
const TEETH = 30;
const BOB_HUE = 0;
const WHEEL_HUE = 2;
const WEIGHT_HUE = 3;
const toDeg = (rad: number) => (rad * 180) / Math.PI;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** The escape wheel's turn: half a tooth a beat, and for the anchor its recoil while the pendulum swings on past φ₀. */
export function wheelDeg(clock: Clock, s: State): number {
  const ahead = (s.beats * 360) / TEETH / 2;
  if (clock.kind !== "anchor" || !clock.hooked) return ahead;
  return ahead - Math.max(0, toDeg(-s.side * s.theta_rad - ANCHOR_DROP_RAD));
}

/** The wheel's outline: thirty teeth leaning against its turn. */
function wheelPath(cx: number, cy: number, turnDeg: number): string {
  const points: string[] = [];
  for (let i = 0; i < TEETH; i++) {
    const tip = toRad(turnDeg + (i * 360) / TEETH);
    const root = tip + toRad(9);
    points.push(
      `${(cx + (SCENE.r + 7) * Math.sin(tip)).toFixed(1)},${(cy - (SCENE.r + 7) * Math.cos(tip)).toFixed(1)}`,
    );
    points.push(`${(cx + SCENE.r * Math.sin(root)).toFixed(1)},${(cy - SCENE.r * Math.cos(root)).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The anchor's two arms from its pivot to the pallets over the wheel, turned with the pendulum. */
function anchorPath(theta: number): string {
  const { px, py } = SCENE;
  const arm = [
    [-27, 30],
    [-34, 16],
    [0, 0],
    [34, 16],
    [27, 30],
  ];
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return arm.map(([x, y]) => `${(px + x * c - y * s).toFixed(1)},${(py + x * s + y * c).toFixed(1)}`).join(" ");
}

/**
 * The movement from the front: the pendulum hanging behind the escape wheel
 * from the anchor's pivot, at its true angle; the anchor turning with it; the
 * wheel going on half a tooth a beat (for the anchor, slipping back while the
 * pendulum swings on), its arbor carrying the second hand; the last swing's
 * size dashed; the weight on its cord at the side, or unhooked on the floor.
 */
export function SceneView({ clock, s, swingDeg }: { clock: Clock; s: State; swingDeg: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { px, py, wy, rod, wx } = SCENE;
  const bx = px + rod * Math.sin(s.theta_rad);
  const by = py + rod * Math.cos(s.theta_rad);
  const turn = wheelDeg(clock, s);
  const guide = swingDeg !== null && swingDeg > 0.2 ? toRad(swingDeg) : null;
  const hand = toRad(turn);
  const weightTop = clock.hooked ? 120 : SCENE.height - 52;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.escapement.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={20} y1={py - 10} x2={SCENE.width - 20} y2={py - 10} stroke="currentColor" strokeWidth={3} />
      {guide !== null &&
        [-1, 1].map((sign) => (
          <line
            key={sign}
            x1={px}
            y1={py}
            x2={px + sign * rod * Math.sin(guide)}
            y2={py + rod * Math.cos(guide)}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="4 4"
          />
        ))}
      <line x1={px} y1={py} x2={bx} y2={by} stroke={hue(BOB_HUE)} strokeWidth={2.5} strokeOpacity={0.8} />
      <ellipse cx={bx} cy={by} rx={SCENE.bob + 4} ry={SCENE.bob} fill={hue(BOB_HUE)} />
      <circle cx={px} cy={wy} r={SCENE.r + 13} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <polygon points={wheelPath(px, wy, turn)} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={1.6} />
      <line
        x1={px}
        y1={wy}
        x2={px + 30 * Math.sin(hand)}
        y2={wy - 30 * Math.cos(hand)}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <polyline points={anchorPath(s.theta_rad)} fill="none" stroke="currentColor" strokeWidth={4} />
      <circle cx={px} cy={py} r={4} className="fill-current" />
      <line
        x1={wx}
        y1={py - 10}
        x2={wx}
        y2={weightTop}
        stroke={hue(WEIGHT_HUE)}
        strokeWidth={1.5}
        strokeDasharray={clock.hooked ? undefined : "3 3"}
      />
      <rect x={wx - 13} y={weightTop} width={26} height={52} rx={4} fill={hue(WEIGHT_HUE)} />
      <text x={wx - 18} y={weightTop + 30} fontSize={12} textAnchor="end" className="fill-current">
        {clock.hooked ? `${formatNumber(clock.weight_kg, 2, locale)} kg` : t("experiments.escapement.scene.unhooked")}
      </text>
      <text x={10} y={SCENE.height - 26} fontSize={13} className="fill-current">
        {`θ = ${formatNumber(toDeg(s.theta_rad), 1, locale)}°`}
      </text>
      <text x={10} y={SCENE.height - 9} fontSize={12} className="fill-current">
        {t("experiments.escapement.scene.beats", { n: String(s.beats) })}
      </text>
    </svg>
  );
}

/** A turn of the swing: when (s) and how far out (°). */
export type Turn = readonly [number, number];

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 190, left: 34, right: 308, top: 14, base: 156 };
const STEPS = [1, 2, 3, 5, 8, 12, 20, 30, 45, 60];

/**
 * The swing's size over the clock's time: the live pendulum's turns as a line,
 * Hoyng's averaged settling from the last change dashed on from there, the
 * steady swing as a faint line, now as a mark. Hours once the window passes
 * two, else minutes.
 */
export function SwingChart({
  clock,
  turns,
  from,
  now,
  horizonS,
  steadyDeg,
}: {
  clock: Clock;
  turns: readonly Turn[];
  from: Turn;
  now: number;
  horizonS: number;
  steadyDeg: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = Math.max(now * 1.05, from[0] + horizonS, 60);
  const hours = end > 7200;
  const unit = hours ? 3600 : 60;
  const ahead = Array.from({ length: 121 }, (_, i) => from[0] + ((end - from[0]) * i) / 120);
  const averaged = ahead.map((time) => [time, toDeg(swingAt(clock, toRad(from[1]), time - from[0]))] as const);
  const most = Math.max(from[1], steadyDeg ?? 0, ...turns.map(([, d]) => d), ...averaged.map(([, d]) => d));
  const top = STEPS.find((v) => v >= most * 1.08) ?? STEPS[STEPS.length - 1];
  const x = (time: number) => CHART.left + (time / end) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - (Math.min(deg, top) / top) * (CHART.base - CHART.top);
  const line = (points: readonly (readonly [number, number])[]) =>
    points.map(([time, deg]) => `${x(time).toFixed(1)},${y(deg).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.escapement.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {steadyDeg !== null && (
        <line
          x1={CHART.left}
          y1={y(steadyDeg)}
          x2={CHART.right}
          y2={y(steadyDeg)}
          stroke="currentColor"
          strokeOpacity={0.35}
        />
      )}
      <polyline points={line(averaged)} fill="none" stroke={hue(BOB_HUE)} strokeOpacity={0.7} strokeDasharray="4 3" />
      {turns.length > 1 && <polyline points={line(turns)} fill="none" stroke={hue(BOB_HUE)} strokeWidth={2} />}
      <line x1={x(now)} y1={CHART.top} x2={x(now)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.3} />
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t(hours ? "experiments.escapement.chart.axis_h" : "experiments.escapement.chart.axis_min")} ${formatNumber(end / unit, 1, locale)}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.escapement.chart.axis_swing")}
      </text>
    </svg>
  );
}

/** The trick's drawings, in their own units. */
const TRICK = { width: 320, height: 190, left: 40, right: 308, top: 16, base: 156 };

/**
 * Why the middle: the swing as a point going round a circle, across the angle
 * and up the speed (`θ` and `θ'/ω₀`), a turn a swing. A push changes the speed
 * alone, straight up: at the middle that is straight out from the centre, the
 * swing grows and keeps its time; before the middle the point lands further
 * round, the beat comes early; after it, less far round, the beat comes late.
 */
export function PhaseView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cx = 120;
  const cy = 112;
  const r = 58;
  const lift = 22;
  const at = [
    { a: -1, key: "before", hueAt: 1 },
    { a: 0, key: "middle", hueAt: 0 },
    { a: 1, key: "after", hueAt: 3 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.escapement.view_phase")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={cx - r - 20} y1={cy} x2={cx + r + 20} y2={cy} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={cx} y1={cy + r + 8} x2={cx} y2={cy - r - 6} stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      {at.map(({ a, key, hueAt }) => {
        const x0 = cx + r * Math.sin(a);
        const y0 = cy - r * Math.cos(a);
        return (
          <g key={key}>
            <line x1={cx} y1={cy} x2={x0} y2={y0 - lift} stroke={hue(hueAt)} strokeDasharray="3 3" />
            <line x1={x0} y1={y0} x2={x0} y2={y0 - lift} stroke={hue(hueAt)} strokeWidth={2.5} />
            <circle cx={x0} cy={y0} r={3.5} fill={hue(hueAt)} />
            <text x={x0} y={y0 - lift - 6} fontSize={9} textAnchor="middle" className="fill-current">
              {t(`experiments.escapement.trick.${key}`)}
            </text>
          </g>
        );
      })}
      <text x={cx + r + 22} y={cy + 4} fontSize={10} className="fill-current">
        θ
      </text>
      <text x={cx + 5} y={cy + r + 6} fontSize={10} className="fill-current">
        θ′/ω₀
      </text>
      <text x={TRICK.width - 8} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.escapement.trick.round")}
      </text>
    </svg>
  );
}

/** The places the chart asks the port at, °. */
const PLACES = Array.from({ length: 21 }, (_, i) => -MOST_PLACE_DEG + (i * 2 * MOST_PLACE_DEG) / 20);

/**
 * What the push's place does to the rate, for the page's weight and Q: the
 * deadbeat's escapement part a day, stepped by the port at 21 places (dots,
 * joined), Hoyng's averaged `−ε·tan ψ₁` dashed over them (they agree to a
 * thousandth), the anchor's part as a faint level; naught at the middle.
 */
export function PlaceChart({ clock }: { clock: Clock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { weight_kg: weightKg, q } = clock;
  const found = useMemo(() => {
    const deadbeat = (place: number): Clock => ({
      weight_kg: weightKg,
      kind: "deadbeat",
      place_deg: place,
      q,
      hooked: true,
    });
    const stepped = PLACES.map((p) => [p, steady(deadbeat(p))?.escapement_s_day ?? null] as const);
    const rule = PLACES.map((p) => [p, averagedEscapementSDay(deadbeat(p))] as const);
    const anchor = steady({ ...deadbeat(0), kind: "anchor" })?.escapement_s_day ?? null;
    return { stepped, rule, anchor };
  }, [weightKg, q]);
  const values = [...found.stepped, ...found.rule].map(([, v]) => Math.abs(v ?? 0));
  const most = Math.max(0.5, ...values, Math.abs(found.anchor ?? 0)) * 1.1;
  const x = (p: number) => TRICK.left + ((p + MOST_PLACE_DEG) / (2 * MOST_PLACE_DEG)) * (TRICK.right - TRICK.left);
  const mid = (TRICK.top + TRICK.base) / 2;
  const y = (v: number) => mid - (v / most) * (mid - TRICK.top);
  const line = (points: readonly (readonly [number, number | null])[]) =>
    points
      .filter(([, v]) => v !== null)
      .map(([p, v]) => `${x(p).toFixed(1)},${y(v ?? 0).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.escapement.view_places")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={mid} x2={TRICK.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={x(0)} y1={TRICK.top} x2={x(0)} y2={TRICK.base} stroke="currentColor" strokeOpacity={0.3} />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {found.anchor !== null && (
        <g>
          <line
            x1={TRICK.left}
            y1={y(found.anchor)}
            x2={TRICK.right}
            y2={y(found.anchor)}
            stroke={hue(WEIGHT_HUE)}
            strokeDasharray="1 3"
          />
          <text x={TRICK.right - 2} y={y(found.anchor) - 4} fontSize={9} textAnchor="end" className="fill-current">
            {t("experiments.escapement.trick.anchor")}
          </text>
        </g>
      )}
      <polyline points={line(found.stepped)} fill="none" stroke={hue(BOB_HUE)} strokeWidth={2} />
      {found.stepped.map(([p, v]) =>
        v === null ? null : <circle key={p} cx={x(p)} cy={y(v)} r={2.5} fill={hue(BOB_HUE)} />,
      )}
      <polyline points={line(found.rule)} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {`+${formatNumber(most, 1, locale)}`}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-most, 1, locale)}
      </text>
      {[-MOST_PLACE_DEG, 0, MOST_PLACE_DEG].map((p) => (
        <text key={p} x={x(p)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(p, 0, locale)}°`}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.escapement.trick.axis_place")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.escapement.trick.axis_rate")}
      </text>
    </svg>
  );
}
