/**
 * The drawings of the page on the door that shuts gently: `DoorView` (the door from above with its spring and brake, dashed the same
 * door with the fitting brake), `AngleView` (both doors' angle over time) and `TrickView` (the blow and the wait over the strength of
 * the brake). Every number drawn is the port's (`simulate/doorcloser.ts`). The page (`doorcloser-page.tsx`) holds the state and the
 * play, `doorcloser-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OPEN_DEG, angle, figures, oilFor, type Door, type DoorFigures } from "./simulate/doorcloser";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the reader's door, of the one with the fitting brake, and of the swing door in the trick's chart. */
const HUES = { own: 0, fitting: 1, swing: 2 } as const;
/** From this speed on the page calls it a slam, m/s. */
export const SLAM_M_S = 0.1;

/** The door from above in its own units: the hinge, the leaf's length, and the drawing's height for each kind of door. */
const PLAN = { width: 360, hx: 100, hy: 165, leaf: 130, height: { frame: 190, swing: 310 } } as const;
/** The brake: where it holds on the wall and on the leaf, from the hinge, and the length of its tube. */
const BRAKE = { wallX: -30, wallY: -8, onLeaf: 46, tube: 38 } as const;

const leafPoint = (deg: number, along: number): [number, number] => {
  const turn = (deg * Math.PI) / 180;
  return [PLAN.hx + along * Math.cos(turn), PLAN.hy - along * Math.sin(turn)];
};

/** The tube on the wall and the rod that comes out of it, up to the leaf. */
function Brake({ deg }: { deg: number }) {
  const [ax, ay] = [PLAN.hx + BRAKE.wallX, PLAN.hy + BRAKE.wallY];
  const [px, py] = leafPoint(deg, BRAKE.onLeaf);
  const reach = Math.hypot(px - ax, py - ay);
  const [tx, ty] = [ax + ((px - ax) * BRAKE.tube) / reach, ay + ((py - ay) * BRAKE.tube) / reach];
  return (
    <g stroke="currentColor" strokeLinecap="round">
      <line x1={ax} y1={ay} x2={px} y2={py} strokeWidth={2} />
      <line x1={ax} y1={ay} x2={tx} y2={ty} strokeWidth={8} strokeLinecap="butt" />
      <circle cx={ax} cy={ay} r={3} fill="currentColor" />
      <circle cx={px} cy={py} r={3} fill="currentColor" />
    </g>
  );
}

function Leaf({ deg, colour, dashed = false }: { deg: number; colour: string; dashed?: boolean }) {
  const [x, y] = leafPoint(deg, PLAN.leaf);
  return (
    <line
      x1={PLAN.hx}
      y1={PLAN.hy}
      x2={x.toFixed(2)}
      y2={y.toFixed(2)}
      stroke={colour}
      strokeWidth={dashed ? 3 : 7}
      strokeDasharray={dashed ? "7 5" : undefined}
    />
  );
}

/** The way the leaf's edge can go: a quarter circle, for a swing door a half. */
function edgeWay(kind: Door["kind"]): string {
  const [x0, y0] = leafPoint(OPEN_DEG, PLAN.leaf);
  const [x1, y1] = leafPoint(kind === "swing" ? -OPEN_DEG : 0, PLAN.leaf);
  return `M${x0},${y0} A${PLAN.leaf},${PLAN.leaf} 0 0 1 ${x1},${y1}`;
}

/** The same door with the brake that fits it. */
const fitted = (door: Door): Door => ({ ...door, oil_nms: oilFor(door, 1) });

/** The door `t_s` after it was let go, seen from above. */
export function DoorView({ door, shown, t_s }: { door: Door; shown: DoorFigures; t_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const deg = angle(door, t_s);
  const height = PLAN.height[door.kind];
  const latch = PLAN.hx + PLAN.leaf;
  const slammed = shown.slam_s !== null && t_s >= shown.slam_s && shown.slam_m_s >= SLAM_M_S;
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${height}`}
      role="img"
      aria-label={t("experiments.doorcloser.view_door")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={edgeWay(door.kind)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" />
      <g className="fill-current" fillOpacity={0.55}>
        <rect x={12} y={PLAN.hy - 6} width={PLAN.hx - 18} height={12} />
        <rect x={latch + 6} y={PLAN.hy - 6} width={PLAN.width - 12 - latch - 6} height={12} />
        {/* The stop the door meets in its frame. */}
        {door.kind === "frame" && <rect x={latch - 6} y={PLAN.hy + 6} width={24} height={6} />}
      </g>
      <Leaf deg={angle(fitted(door), t_s)} colour={hue(HUES.fitting)} dashed />
      <Leaf deg={deg} colour={hue(HUES.own)} />
      <Brake deg={deg} />
      <circle cx={PLAN.hx} cy={PLAN.hy} r={5} fill="currentColor" />
      {slammed && (
        <path
          d={`M${latch + 4},${PLAN.hy - 14} l8,-12 M${latch - 8},${PLAN.hy - 16} l0,-14 M${latch + 12},${PLAN.hy - 9} l14,-6`}
          stroke={hue(HUES.own)}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      <g fontSize={15} textAnchor="end" className="fill-current">
        <text x={346} y={26}>
          {/* Plus naught: a hair past the middle reads 0, not −0. */}
          {`${formatNumber(Math.round(deg) + 0, 0, locale)}°`}
        </text>
        <text x={346} y={47}>
          {`${formatNumber(t_s, 1, locale)}${NBSP}s`}
        </text>
      </g>
    </svg>
  );
}

/** The angle's chart in its own units. */
const CHART = { width: 360, height: 218, left: 42, right: 346, top: 28, base: 178 } as const;
const STEPS_S = [0.5, 1, 2, 5, 10, 20, 50];
/** Points of a curve: enough for the longest swinging the chart holds. */
const POINTS = 600;

/** How long the chart and the run go on, s: a quarter longer than both doors take, but not for ever. */
export function spanOf(shown: DoorFigures): number {
  const wait = Math.max(shown.shut_s ?? Infinity, shown.critical_s);
  return Math.min(1.25 * wait, 20 * shown.critical_s);
}

/** Both doors' angle from letting go to `spanOf`, and where the reader's door is now. */
export function AngleView({ door, shown, t_s }: { door: Door; shown: DoorFigures; t_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = spanOf(shown);
  const lowest = door.kind === "swing" ? -OPEN_DEG : 0;
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - ((deg - lowest) / (OPEN_DEG - lowest)) * (CHART.base - CHART.top);
  const [own, fitting] = useMemo(() => {
    const place = (k: number, deg: number) =>
      `${(CHART.left + (k / POINTS) * (CHART.right - CHART.left)).toFixed(2)},${(
        CHART.base -
        ((deg - lowest) / (OPEN_DEG - lowest)) * (CHART.base - CHART.top)
      ).toFixed(2)}`;
    return [door, fitted(door)].map((which) =>
      Array.from({ length: POINTS + 1 }, (_, k) => place(k, angle(which, (k / POINTS) * span))).join(" "),
    );
  }, [door, lowest, span]);
  const step = STEPS_S.find((s) => span / s <= 6) ?? STEPS_S[STEPS_S.length - 1];
  const times = Array.from({ length: Math.floor(span / step) + 1 }, (_, k) => k * step);
  const now = Math.min(t_s, span);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.doorcloser.view_curve")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.doorcloser.chart.angle")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.doorcloser.chart.time")}
        </text>
        {(lowest < 0 ? [-90, -45, 0, 45, 90] : [0, 30, 60, 90]).map((deg) => (
          <text key={deg} x={CHART.left - 6} y={y(deg) + 4} textAnchor="end">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        {times.map((s) => (
          <text key={s} x={x(s)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(s, step < 1 ? 1 : 0, locale)}
          </text>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {lowest < 0 && (
        <line x1={CHART.left} x2={CHART.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      )}
      <polyline points={own} fill="none" stroke={hue(HUES.own)} strokeWidth={2.5} strokeLinejoin="round" />
      <polyline points={fitting} fill="none" stroke={hue(HUES.fitting)} strokeWidth={2} strokeDasharray="6 4" />
      <circle cx={x(now)} cy={y(angle(door, now))} r={5} fill={hue(HUES.own)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The trick's two charts, one over the other, in their own units. */
const TRICK = { width: 360, height: 294, left: 40, right: 346, most: 3 } as const;
const BLOW = { top: 30, base: 120, most: 130, ticks: [0, 50, 100] } as const;
const WAIT = { top: 165, base: 255, most: 32, ticks: [0, 10, 20, 30] } as const;
/** The door the page starts with, which the texts beside the chart speak of. */
const START: Door = { kind: "frame", mass_kg: 60, spring_nm: 12, oil_nms: 0 };
const trickX = (zeta: number) => TRICK.left + (zeta / TRICK.most) * (TRICK.right - TRICK.left);
type Panel = typeof BLOW | typeof WAIT;
const panelY = (panel: Panel, value: number) => panel.base - (value / panel.most) * (panel.base - panel.top);

/** The blow, cm/s, and both doors' wait, s, over the brake as a share of the fitting one. */
function trickCurves() {
  const line = (panel: Panel, kind: Door["kind"], to: number, of: (f: DoorFigures) => number | null) =>
    Array.from({ length: Math.round(100 * to) + 1 }, (_, k) => k / 100)
      .map((zeta): [number, number | null] => [zeta, of(figures({ ...START, kind, oil_nms: oilFor(START, zeta) }))])
      .filter((point): point is [number, number] => point[1] !== null && point[1] <= panel.most)
      .map(([zeta, value]) => `${trickX(zeta).toFixed(1)},${panelY(panel, value).toFixed(1)}`)
      .join(" ");
  return {
    blow: line(BLOW, "frame", TRICK.most, (f) => 100 * f.slam_m_s),
    framed: line(WAIT, "frame", TRICK.most, (f) => f.shut_s),
    // From the fitting brake on both doors take the same time.
    swing: line(WAIT, "swing", 1, (f) => f.shut_s),
  };
}

function PanelAxes({ panel }: { panel: Panel }) {
  const locale = useLocale();
  return (
    <>
      <path d={`M${TRICK.left},${panel.top} V${panel.base} H${TRICK.right}`} fill="none" stroke="currentColor" />
      <line
        x1={trickX(1)}
        x2={trickX(1)}
        y1={panel.top}
        y2={panel.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      {panel.ticks.map((value) => (
        <text
          key={value}
          x={TRICK.left - 6}
          y={panelY(panel, value) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(value, 0, locale)}
        </text>
      ))}
    </>
  );
}

/** Above, how fast the edge is at the blow; below, how long the door takes: both over the strength of the brake. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(() => trickCurves(), []);
  const name = (key: string) => t(`experiments.doorcloser.chart.${key}`);
  const legend = [
    ["framed", undefined, 226],
    ["swing", "5 3", 243],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.doorcloser.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PanelAxes panel={BLOW} />
      <PanelAxes panel={WAIT} />
      <g fontSize={11} className="fill-current">
        <text x={8} y={18}>
          {name("blow")}
        </text>
        <text x={8} y={153}>
          {name("wait")}
        </text>
        {[0, 1, 2, 3].map((zeta) => (
          <text key={zeta} x={trickX(zeta)} y={WAIT.base + 15} textAnchor="middle">
            {zeta}
          </text>
        ))}
        <text x={TRICK.right} y={TRICK.height - 7} textAnchor="end">
          {name("ratio")}
        </text>
        {legend.map(([key, dash, at]) => (
          <g key={key}>
            <line
              x1={232}
              x2={256}
              y1={at - 4}
              y2={at - 4}
              stroke={hue(key === "swing" ? HUES.swing : HUES.own)}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={262} y={at}>
              {name(key)}
            </text>
          </g>
        ))}
      </g>
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        <polyline points={curves.blow} stroke={hue(HUES.own)} />
        <polyline points={curves.framed} stroke={hue(HUES.own)} />
        <polyline points={curves.swing} stroke={hue(HUES.swing)} strokeDasharray="5 3" />
      </g>
    </svg>
  );
}
