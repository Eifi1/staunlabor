/**
 * The drawings of the page of the drop on the pane: `SceneView`, `ForcesChart`, `RunChart`.
 *
 * Apart from `rainwindow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rainwindow-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/rainwindow.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { course, SMALL_MM, WAY_MM, type Moment, type Pane, type RainwindowFigures } from "./simulate/rainwindow";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const HOLD_HUE = 1;
const WEIGHT_HUE = 3;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The scene: at the left the pane face-on, `perMm` units a millimetre, the drop's way from `from` down; at the right the drop
 *  from the side, `near` units a millimetre, about (`cx`, `cy`). */
const SCENE = {
  width: 360,
  height: 300,
  left: 8,
  right: 148,
  top: 30,
  bottom: 292,
  from: 45,
  perMm: 1.5,
  near: 8,
  cx: 262,
  cy: 160,
  half: 92,
} as const;

interface Small {
  x: number;
  y: number;
}

/** Where the small drops rest: as many as the pane shown has room for, spread evenly by the golden ratio's sister in the plane. */
function smallDrops(perCm2: number): Small[] {
  const [across, down] = [SCENE.right - SCENE.left, SCENE.bottom - SCENE.top];
  const count = Math.round((perCm2 * across * down) / (10 * SCENE.perMm) ** 2);
  return Array.from({ length: count }, (_, k) => ({
    x: SCENE.left + 3 + ((0.5 + (k + 1) * 0.7548776662) % 1) * (across - 6),
    y: SCENE.top + 3 + ((0.5 + (k + 1) * 0.569840291) % 1) * (down - 6),
  }));
}

/** The pane from the front: the small drops that still rest there and the reader's, which has run `now.way_mm` down. */
function PaneFront({ pane, start, now }: { pane: Pane; start: Moment; now: Moment }) {
  const hue = useChartHue();
  const drops = useMemo(() => smallDrops(pane.per_cm2), [pane.per_cm2]);
  const middle = (SCENE.left + SCENE.right) / 2;
  const [half, first] = [(now.width_mm / 2) * SCENE.perMm, (start.width_mm / 2) * SCENE.perMm];
  const y = SCENE.from + now.way_mm * SCENE.perMm;
  // A small drop is as wide on the pane, against its ball, as the reader's.
  const r = Math.max(1, ((SMALL_MM * start.width_mm) / start.drop_mm / 2) * SCENE.perMm);
  /** Half the width the drop had when its middle was at `at`: its square grows evenly with the way. */
  const halfAt = (at: number) =>
    y > SCENE.from ? Math.sqrt(first ** 2 + ((half ** 2 - first ** 2) * (at - SCENE.from)) / (y - SCENE.from)) : first;
  const rests = (drop: Small) => {
    const aside = Math.abs(drop.x - middle);
    if (drop.y > SCENE.from && drop.y < y) return aside > halfAt(drop.y) + r;
    const [cy, reach] = drop.y >= y ? [y, half] : [SCENE.from, first];
    return Math.hypot(aside, drop.y - cy) > reach + r;
  };
  const circles = drops
    .filter(rests)
    .map(
      (drop) =>
        `M${point(drop.x - r, drop.y)}a${r.toFixed(2)},${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)},0a${r.toFixed(2)},${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)},0`,
    )
    .join("");
  return (
    <g>
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={SCENE.bottom - SCENE.top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <path d={circles} fill={hue(WATER_HUE)} fillOpacity={0.5} data-testid="small" />
      <circle
        cx={middle}
        cy={y}
        r={half}
        fill={hue(WATER_HUE)}
        fillOpacity={0.75}
        stroke={hue(WATER_HUE)}
        strokeWidth={1.5}
        data-testid="drop"
      />
    </g>
  );
}

/** The drop from the side on the tilted pane, a curve that leaves the glass at the two edges' angles, and its weight. */
function PaneSide({ pane, shown, now }: { pane: Pane; shown: RainwindowFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [c, s] = [Math.cos(radians(pane.tilt_deg)), Math.sin(radians(pane.tilt_deg))];
  /** `u` units down the pane and `v` out of it. */
  const at = (u: number, v: number): [number, number] => [SCENE.cx + u * c + v * s, SCENE.cy + u * s - v * c];
  const p = (u: number, v: number) => point(...at(u, v));
  const a = (now.width_mm / 2) * SCENE.near;
  const [front, back] = [radians(shown.front_deg), radians(shown.back_deg)];
  // The handles that draw a circle's arc when both angles are the same.
  const handle = (angle: number) => ((4 / 3) * Math.tan(angle / 2) * a) / Math.sin(angle);
  const [hf, hb] = [handle(front), handle(back)];
  const upper = p(-a + hb * Math.cos(back), hb * Math.sin(back));
  const lower = p(a - hf * Math.cos(front), hf * Math.sin(front));
  const outline = `M${p(-a, 0)} C${upper} ${lower} ${p(a, 0)} Z`;
  // The arrow stands clear of the drop and of the angles' lines, and above the drop where the pane lies nearly flat.
  const [wx, wy] = at(0, a * Math.tan((front + back) / 4) + 18 + 24 * c);
  const edges = [
    { key: "back", u: -1, angle: back, degrees: shown.back_deg },
    { key: "front", u: 1, angle: front, degrees: shown.front_deg },
  ];
  return (
    <g>
      <polygon
        points={[p(-SCENE.half, 0), p(SCENE.half, 0), p(SCENE.half, -8), p(-SCENE.half, -8)].join(" ")}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <path d={outline} fill={hue(WATER_HUE)} fillOpacity={0.45} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      {edges.map(({ key, u, angle, degrees }) => {
        const [x, y] = at(u * Math.max(a, 24), -26);
        const tip = p(u * (a - 26 * Math.cos(angle)), 26 * Math.sin(angle));
        return (
          <g key={key}>
            <path d={`M${p(u * a, 0)} L${tip}`} stroke={hue(HOLD_HUE)} strokeWidth={2} />
            <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
              {`${formatNumber(degrees, 0, locale)}°`}
            </text>
          </g>
        );
      })}
      <path d={`M${point(wx, wy)} v26`} stroke={hue(WEIGHT_HUE)} strokeWidth={2.5} />
      <path d={`M${point(wx - 4.5, wy + 25)} h9 l-4.5,8 z`} fill={hue(WEIGHT_HUE)} />
      <text x={SCENE.width - 8} y={SCENE.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.rainwindow.scene.side")}
      </text>
    </g>
  );
}

/**
 * The pane from the front with the reader's drop among the small ones, and the drop from the side with the angles at its edges.
 * Above them the time since it let go and its speed.
 */
export function SceneView({
  pane,
  shown,
  start,
  now,
}: {
  pane: Pane;
  shown: RainwindowFigures;
  start: Moment;
  now: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rainwindow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={20} fontSize={13} className="fill-current">
        {`${formatNumber(now.at_s, 2, locale)}${NBSP}s`}
      </text>
      <text x={SCENE.width - 8} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {shown.runs
          ? `${formatNumber(100 * now.speed_m_s, 1, locale)}${NBSP}cm/s`
          : t("experiments.rainwindow.scene.stays")}
      </text>
      <PaneFront pane={pane} start={start} now={now} />
      <PaneSide pane={pane} shown={shown} now={now} />
    </svg>
  );
}

const FORCES = { width: 360, height: 216, left: 46, right: 348, top: 28, base: 168, wide: 2, high: 2.5 } as const;

/**
 * Weight and hold over the drop's size, on the pane that is set: the one grows as the cube, the other in proportion. Up to where
 * they meet a drop stays. The dashed line is the reader's drop, as long as it is less than twice as large as the largest that
 * stays.
 */
export function ForcesChart({ drop, shown }: { drop: number; shown: RainwindowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rainwindow.forces.${key}`);
  // Both axes in shares of the point where the forces meet.
  const x = (share: number) => FORCES.left + (share / FORCES.wide) * (FORCES.right - FORCES.left);
  const y = (share: number) => FORCES.base - (share / FORCES.high) * (FORCES.base - FORCES.top);
  const meet = (shown.hold_un * shown.critical_mm) / drop;
  const most = Math.cbrt(FORCES.high);
  const weight = Array.from({ length: 41 }, (_, k) => (k / 40) * most).map((d) => point(x(d), y(d ** 3)));
  const own = drop / shown.critical_mm;
  return (
    <svg
      viewBox={`0 0 ${FORCES.width} ${FORCES.height}`}
      role="img"
      aria-label={t("experiments.rainwindow.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(0)}
        y={FORCES.top}
        width={x(1) - x(0)}
        height={FORCES.base - FORCES.top}
        fill={hue(HOLD_HUE)}
        fillOpacity={0.12}
      />
      {own <= FORCES.wide && (
        <path
          d={`M${x(own)},${FORCES.top} V${FORCES.base}`}
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="4 3"
          data-testid="own"
        />
      )}
      <path d={`M${point(x(0), y(0))} L${point(x(2), y(2))}`} stroke={hue(HOLD_HUE)} strokeWidth={2.5} />
      <polyline points={weight.join(" ")} fill="none" stroke={hue(WEIGHT_HUE)} strokeWidth={2.5} />
      {own <= FORCES.wide && <circle cx={x(own)} cy={y(own)} r={4.5} fill={hue(HOLD_HUE)} />}
      {own <= most && <circle cx={x(own)} cy={y(own ** 3)} r={4.5} fill={hue(WEIGHT_HUE)} />}
      <path
        d={`M${FORCES.left},${FORCES.top} V${FORCES.base} H${FORCES.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g fontSize={12} className="fill-current">
        <text x={x(0) + 8} y={FORCES.top + 16} {...HALO}>
          {c("stays")}
        </text>
        <text x={x(1.45)} y={FORCES.top + 16} {...HALO}>
          {c("weight")}
        </text>
        <text x={x(2) - 4} y={y(1.1)} textAnchor="end" {...HALO}>
          {c("hold")}
        </text>
        <text x={x(1)} y={FORCES.base + 18} textAnchor="middle">
          {formatNumber(shown.critical_mm, 2, locale)}
        </text>
        <text x={x(2)} y={FORCES.base + 18} textAnchor="end">
          {formatNumber(2 * shown.critical_mm, 1, locale)}
        </text>
        <text x={x(0)} y={FORCES.base + 18} textAnchor="middle">
          0
        </text>
        <text x={FORCES.left - 6} y={y(1) + 4} textAnchor="end">
          {formatNumber(meet, 0, locale)}
        </text>
        <text x={8} y={17}>
          {c("force")}
        </text>
        <text x={FORCES.right} y={FORCES.height - 8} textAnchor="end">
          {c("size")}
        </text>
      </g>
    </svg>
  );
}

const RUN = { width: 360, height: 216, left: 40, right: 316, top: 30, base: 168, fastest: 25 } as const;
/** The drop of the trick's chart, and how many small ones on a cm² it meets. */
const TRICK_MM = 2.5;
const CROWDS = [0, 4, 8] as const;

/** How fast one drop on upright glass gets on its way down, with none, four and eight small drops on each cm². */
export function RunChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rainwindow.run.${key}`);
  const x = (way: number) => RUN.left + (way / WAY_MM) * (RUN.right - RUN.left);
  const y = (speed: number) => RUN.base - ((100 * speed) / RUN.fastest) * (RUN.base - RUN.top);
  const curves = useMemo(
    () =>
      CROWDS.map((per_cm2) => {
        const moments = course({ surface: "glass", drop_mm: TRICK_MM, tilt_deg: 90, per_cm2 });
        const thin = Math.ceil(moments.length / 120);
        return { per_cm2, moments: moments.filter((_, k) => k % thin === 0 || k === moments.length - 1) };
      }),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.rainwindow.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${RUN.left},${RUN.top} V${RUN.base} H${RUN.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {curves.map(({ per_cm2, moments }) => {
        const end = moments[moments.length - 1];
        return (
          <g key={per_cm2}>
            <polyline
              points={moments.map((now) => point(x(now.way_mm), y(now.speed_m_s))).join(" ")}
              fill="none"
              stroke={hue(WATER_HUE)}
              strokeOpacity={0.4 + 0.075 * per_cm2}
              strokeWidth={2.5}
            />
            <text x={RUN.right + 8} y={y(end.speed_m_s) + 4} fontSize={13} className="fill-current">
              {per_cm2}
            </text>
          </g>
        );
      })}
      <g fontSize={12} className="fill-current">
        {[0, 10, 20].map((speed) => (
          <text key={speed} x={RUN.left - 7} y={y(speed / 100) + 4} textAnchor="end">
            {formatNumber(speed, 0, locale)}
          </text>
        ))}
        {[5, 10, 15].map((way) => (
          <text key={way} x={x(10 * way)} y={RUN.base + 18} textAnchor="middle">
            {formatNumber(way, 0, locale)}
          </text>
        ))}
        <text x={8} y={17}>
          {c("speed")}
        </text>
        <text x={RUN.right} y={RUN.height - 8} textAnchor="end">
          {c("way")}
        </text>
      </g>
    </svg>
  );
}
