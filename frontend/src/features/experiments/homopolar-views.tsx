/**
 * The drawings of the simplest motor: `SceneView` (the cell standing on the
 * magnet from the side, the copper frame turning round it, the circle its legs
 * run round, a ring if one is set, and beside it the speed over the time since
 * the circuit closed) and `TrickView` (the push at rest over the ring's wall,
 * against the friction).
 *
 * Apart from `homopolar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `homopolar-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/homopolar.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CELL_LENGTH_M,
  CELL_RADIUS_M,
  RING_M,
  contactM,
  frame,
  frictionNM,
  pushNM,
  speedRadS,
  type HomopolarFigures,
  type Motor,
} from "./simulate/homopolar";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the motor on the left standing on its table, the chart on the right. */
const SCENE = { width: 440, height: 300, cx: 112, base: 272, left: 262, right: 428, top: 40, foot: 248 };
/** At most this many pixels per millimetre; fewer where the cell on a tall magnet, or a wide frame, would not fit. */
const MOST_PX_MM = 4.2;
const COPPER = "#b45309";
const CONTACT_HUE = 0;
/** Above this many turns a second the eye sees a blur, not a wire. */
const BLUR_TURNS = 3;
const perMinute = (omega: number) => (omega * 60) / (2 * Math.PI);

/** Metres to pixels for `motor`: the cell and the magnet fit above the table, the frame beside the chart. */
function pxOf(motor: Motor): (metres: number) => number {
  const tall = (motor.thickness_m + CELL_LENGTH_M) * 1000;
  const wide = 2 * frame(motor).half_width_m * 1000;
  const k = Math.min(MOST_PX_MM, (SCENE.base - 44) / tall, (SCENE.left - 50) / wide);
  return (metres) => metres * 1000 * k;
}

/** One arm of the frame at the angle `phi` round the axis, seen from the side. */
function armPath(motor: Motor, phi: number, yTop: number, yMid: number): string {
  const f = frame(motor);
  const px = pxOf(motor);
  const s = Math.sin(phi);
  const out = SCENE.cx + px(f.half_width_m) * s;
  const touch = SCENE.cx + px(contactM(motor)) * s;
  return `M${SCENE.cx},${yTop} L${out.toFixed(1)},${yTop} L${out.toFixed(1)},${yMid} L${touch.toFixed(1)},${yMid}`;
}

/** The magnet with its two poles, a copper ring round it if set, and the cell standing on it. */
function CellAndMagnet({ motor, yMid }: { motor: Motor; yMid: number }) {
  const { t } = useTranslation();
  const { cx, base } = SCENE;
  const px = pxOf(motor);
  const r = px(motor.diameter_m / 2);
  const ring = px(motor.ring_m);
  const top = base - px(motor.thickness_m);
  const cell = px(CELL_RADIUS_M);
  const cellTop = top - px(CELL_LENGTH_M);
  return (
    <g>
      {ring > 0 && <rect x={cx - r - ring} y={top} width={2 * (r + ring)} height={base - top} fill={COPPER} />}
      <rect x={cx - r} y={top} width={2 * r} height={yMid - top} fill="#dc2626" fillOpacity={0.75} />
      <rect x={cx - r} y={yMid} width={2 * r} height={base - yMid} fill="#2563eb" fillOpacity={0.75} />
      <text x={cx + r + ring + 4} y={top + 9} fontSize={9} className="fill-current">
        N
      </text>
      <text x={cx + r + ring + 4} y={base - 2} fontSize={9} className="fill-current">
        S
      </text>
      <rect x={cx - cell} y={cellTop} width={2 * cell} height={top - cellTop} rx={3} fill="#64748b" />
      <rect x={cx - 6} y={cellTop - 3} width={12} height={4} rx={1} fill="#64748b" />
      <text x={cx} y={cellTop + 16} fontSize={11} textAnchor="middle" fill="#f8fafc">
        +
      </text>
      <text x={cx} y={(cellTop + top) / 2 + 4} fontSize={9} textAnchor="middle" fill="#f8fafc">
        {t("experiments.homopolar.scene.cell")}
      </text>
    </g>
  );
}

/** The circle the legs run round, at the magnet's middle: the flux through it drives the wire. */
function ContactCircle({ motor, yMid }: { motor: Motor; yMid: number }) {
  const hue = useChartHue();
  const rx = pxOf(motor)(contactM(motor));
  return (
    <ellipse
      cx={SCENE.cx}
      cy={yMid}
      rx={rx}
      ry={rx * 0.22}
      fill={hue(CONTACT_HUE)}
      fillOpacity={0.25}
      stroke={hue(CONTACT_HUE)}
      strokeDasharray="4 3"
    />
  );
}

/** The current's way down the front leg: an arrowhead and its letter. */
function CurrentArrow({ x, y }: { x: number; y: number }) {
  return (
    <g fill={COPPER}>
      <path d={`M${(x - 4).toFixed(1)},${y - 4} L${(x + 4).toFixed(1)},${y - 4} L${x.toFixed(1)},${y + 4} Z`} />
      <text x={x + 6} y={y + 4} fontSize={10} fontStyle="italic">
        I
      </text>
    </g>
  );
}

/**
 * The motor from the side: the cell on the magnet, the frame's two arms at
 * `angle` (the one behind the cell drawn first, faint), the swept band and the
 * faded wire once it turns too fast for the eye, the speed on top.
 */
function MotorView({ motor, omega, angle }: { motor: Motor; omega: number; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = frame(motor);
  const px = pxOf(motor);
  const yMid = SCENE.base - px(motor.thickness_m / 2);
  const yTop = SCENE.base - px(motor.thickness_m) - px(CELL_LENGTH_M) - 3;
  const blur = omega / (2 * Math.PI) > BLUR_TURNS;
  // A quarter turn on, so at rest the frame is seen broadside, its legs either side of the cell.
  const arms = [angle + Math.PI / 2, angle + (3 * Math.PI) / 2].map((phi) => ({ phi, front: Math.cos(phi) >= 0 }));
  const wire = (front: boolean) =>
    arms
      .filter((a) => a.front === front)
      .map((a) => (
        <path
          key={a.front ? "front" : "back"}
          d={armPath(motor, a.phi, yTop, yMid)}
          fill="none"
          stroke={COPPER}
          strokeWidth={2.5}
          strokeOpacity={blur ? 0.35 : front ? 1 : 0.55}
          strokeLinejoin="round"
        />
      ));
  const half = px(f.half_width_m);
  return (
    <g>
      <line x1={8} y1={SCENE.base} x2={SCENE.left - 30} y2={SCENE.base} stroke="currentColor" />
      {blur && (
        <rect x={SCENE.cx - half} y={yTop} width={2 * half} height={yMid - yTop} fill={COPPER} fillOpacity={0.18} />
      )}
      {wire(false)}
      <CellAndMagnet motor={motor} yMid={yMid} />
      <ContactCircle motor={motor} yMid={yMid} />
      {wire(true)}
      {!blur && (
        <CurrentArrow x={SCENE.cx + half * Math.sin(arms.find((a) => a.front)?.phi ?? angle)} y={(yTop + yMid) / 2} />
      )}
      <text x={SCENE.cx} y={16} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.homopolar.scene.speed", { n: formatNumber(perMinute(omega), 0, locale) })}
      </text>
    </g>
  );
}

/** The speed over the time since the circuit closed, its steady value dashed, now as a dot. */
function SpeedChart({ motor, shown, t: now }: { motor: Motor; shown: HomopolarFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The curve is the motor's, not the moment's: computed once a setting, not every frame.
  const { span, top, points } = useMemo(() => {
    const seconds = shown.rise_s === null ? 5 : Math.min(60, Math.max(2, Math.ceil(2.5 * shown.rise_s)));
    const most = Math.max(100, perMinute(shown.steady_rad_s) * 1.2);
    const line = Array.from({ length: 61 }, (_, i) => {
      const s = (seconds * i) / 60;
      const x = SCENE.left + (s / seconds) * (SCENE.right - SCENE.left);
      const y = SCENE.foot - (perMinute(speedRadS(motor, s)) / most) * (SCENE.foot - SCENE.top);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    return { span: seconds, top: most, points: line };
  }, [motor, shown]);
  const xOf = (s: number) => SCENE.left + (s / span) * (SCENE.right - SCENE.left);
  const yOf = (rpm: number) => SCENE.foot - (rpm / top) * (SCENE.foot - SCENE.top);
  const at = Math.min(now, span);
  const steady = yOf(perMinute(shown.steady_rad_s));
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={steady} x2={SCENE.right} y2={steady} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={points} fill="none" stroke={hue(1)} strokeWidth={2} />
      <circle cx={xOf(at)} cy={yOf(perMinute(speedRadS(motor, at)))} r={4} fill={hue(1)} />
      {[0, span].map((s) => (
        <text key={s} x={xOf(s)} y={SCENE.foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={SCENE.left - 4} y={yOf(top) + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={SCENE.right} y={SCENE.foot + 26} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.homopolar.chart.axis_t")}
      </text>
      <text x={SCENE.left} y={SCENE.top - 10} fontSize={9} className="fill-current">
        {t("experiments.homopolar.chart.axis_n")}
      </text>
      <text x={SCENE.right} y={steady - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t(shown.runs ? "experiments.homopolar.chart.steady" : "experiments.homopolar.chart.stands", {
          n: formatNumber(perMinute(shown.steady_rad_s), 0, locale),
        })}
      </text>
    </g>
  );
}

/**
 * The cell on the magnet with the frame turning round it at `angle`, `omega`
 * its speed now; beside it the speed over the time since the circuit closed.
 */
export function SceneView({
  motor,
  shown,
  t,
  angle,
}: {
  motor: Motor;
  shown: HomopolarFigures;
  t: number;
  angle: number;
}) {
  const { t: say } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("experiments.homopolar.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <MotorView motor={motor} omega={speedRadS(motor, t)} angle={angle} />
      <SpeedChart motor={motor} shown={shown} t={t} />
    </svg>
  );
}

/** The trick's frame in its own units; the ring's wall in mm across, the torque in µN·m up. */
const CHART = { width: 360, height: 230, left: 46, right: 340, top: 18, base: 188 };
const RINGS = 40;

/**
 * The trick: the push on the wire at rest against the friction it has to beat,
 * over the wall of a copper ring round the magnet (the legs touching its
 * outside), for the reader's motor; where the push falls under the friction,
 * the wire no longer starts.
 */
export function TrickView({ motor }: { motor: Motor }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => {
    const rings = Array.from({ length: RINGS + 1 }, (_, i) => (RING_M[1] * i) / RINGS);
    return rings.map((w) => {
      const m = { ...motor, ring_m: w };
      return { w, push: pushNM(m, 0) * 1e6, friction: frictionNM(m) * 1e6 };
    });
  }, [motor]);
  const top = Math.max(...curves.map((c) => Math.max(c.push, c.friction))) * 1.15;
  const xOf = (w: number) => CHART.left + (w / RING_M[1]) * (CHART.right - CHART.left);
  const yOf = (v: number) => CHART.base - (v / top) * (CHART.base - CHART.top);
  const line = (key: "push" | "friction") =>
    curves.map((c) => `${xOf(c.w).toFixed(1)},${yOf(c[key]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.homopolar.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10].map((mm) => (
        <text key={mm} x={xOf(mm / 1000)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[0, top / 2.3, top / 1.15].map((v) => (
        <text key={v} x={CHART.left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.homopolar.trick.axis_ring")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.homopolar.trick.axis_tau")}
      </text>
      <polyline points={line("friction")} fill="none" stroke="currentColor" strokeDasharray="5 4" strokeWidth={1.5} />
      <polyline points={line("push")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <circle cx={xOf(motor.ring_m)} cy={yOf(pushNM(motor, 0) * 1e6)} r={4} fill={hue(0)} />
      <text
        x={xOf(RING_M[1]) - 4}
        y={yOf(curves[RINGS].friction) - 6}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.homopolar.trick.friction")}
      </text>
      <text x={xOf(0) + 6} y={yOf(curves[0].push) - 6} fontSize={9} fill={hue(0)}>
        {t("experiments.homopolar.trick.push")}
      </text>
    </svg>
  );
}
