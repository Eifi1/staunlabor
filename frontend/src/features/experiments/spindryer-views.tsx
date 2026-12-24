/**
 * The drawings of the walking washing machine's page: `SceneView`, `ForceChart`, `TrickView`.
 *
 * Apart from `spindryer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `spindryer-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/spindryer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MOST_RPM, steady, type Mount, type Setup, type State } from "./simulate/spindryer";
import { STAGE, VIEW_FRAME } from "./stage";

const BOLTED_HUE = 4;
const SPRING_HUE = 0;
const LUMP_HUE = 2;
const HOLD_HUE = 1;

const rpmOf = (omega: number) => (omega * 60) / (2 * Math.PI);

/** The scene in its own units: the floor's height, units to a metre, the cabinet and the drum in it. */
const SCENE = { width: 560, height: 260, floor: 236, perM: 240, half: 72, top: 26, cy: 138, tub: 54, drum: 48 };
/** The tub's swing is drawn four times as large as it is, and no wider than the cabinet. */
const SWING_TIMES = 4;
const MOST_SWING = 17;
/** Above this many turns a second on the screen the lump is drawn as the ring the eye sees. */
const BLUR_TURNS = 4;
/** How far each way the machine can walk before it stands at the wall, m. */
export const WALL_M = 0.8;

/** An arc of the drum's wall, `half` to each side of `angle` (y up). */
function arc(cx: number, cy: number, r: number, angle: number, half: number): string {
  const at = (a: number) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy - r * Math.sin(a)).toFixed(1)}`;
  return `M${at(angle - half)} A${r},${r} 0 0 0 ${at(angle + half)}`;
}

/** A spring from one point to another, eight teeth. */
function coil(x1: number, y1: number, x2: number, y2: number): string {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const long = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / long) * 4, (dx / long) * 4];
  return Array.from({ length: 10 }, (_, i) => {
    const side = i === 0 || i === 9 ? 0 : i % 2 ? 1 : -1;
    return `${(x1 + (dx * i) / 9 + side * nx).toFixed(1)},${(y1 + (dy * i) / 9 + side * ny).toFixed(1)}`;
  }).join(" ");
}

/** What holds the tub: springs from above and dampers below, or four bolts. */
function Mounting({ mount, cx, x, y }: { mount: Mount; cx: number; x: number; y: number }) {
  const { cy, half, top, floor, tub } = SCENE;
  const edge = tub * Math.SQRT1_2;
  return (
    <g stroke="currentColor" fill="none" aria-hidden>
      {[-1, 1].map((side) =>
        mount === "springs" ? (
          <g key={side}>
            <polyline points={coil(cx + side * (half - 6), top + 6, x + side * edge, y - edge)} strokeWidth={1.6} />
            <line x1={cx + side * (half - 6)} y1={floor - 12} x2={x + side * edge} y2={y + edge} strokeWidth={2} />
            <line
              x1={cx + side * (half - 6)}
              y1={floor - 12}
              x2={cx + side * (half - 19)}
              y2={floor - 34}
              strokeWidth={6}
              strokeOpacity={0.45}
            />
          </g>
        ) : (
          [-1, 1].map((up) => (
            <line
              key={`${side}${up}`}
              x1={cx + side * (half - 3)}
              y1={cy + up * 80}
              x2={cx + side * edge}
              y2={cy + up * edge}
              strokeWidth={7}
            />
          ))
        ),
      )}
    </g>
  );
}

/** The tub with its drum, the wash round its wall and the lump on one side. */
function Tub({ x, y, setup, angle, blurred }: { x: number; y: number; setup: Setup; angle: number; blurred: boolean }) {
  const hue = useChartHue();
  const wide = 5 + 5 * Math.min(2, setup.unbalance_kg);
  const r = SCENE.drum - 2 - wide / 2;
  return (
    <g>
      <circle cx={x} cy={y} r={SCENE.tub} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2.5} />
      <circle cx={x} cy={y} r={SCENE.drum - 5} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={8} />
      <circle cx={x} cy={y} r={SCENE.drum} fill="none" stroke="currentColor" strokeWidth={1.2} />
      {setup.unbalance_kg > 0 &&
        (blurred ? (
          <circle cx={x} cy={y} r={r} fill="none" stroke={hue(LUMP_HUE)} strokeOpacity={0.4} strokeWidth={wide} />
        ) : (
          <path d={arc(x, y, r, angle, 0.45)} fill="none" stroke={hue(LUMP_HUE)} strokeWidth={wide} />
        ))}
      <circle cx={x} cy={y} r={2.5} className="fill-current" />
    </g>
  );
}

/**
 * The machine from the front on its floor, between two walls: the cabinet
 * where the run has it, dashed where it stood at first; in it the tub with its
 * drum, the lump turning. Too fast for the eye the lump is a ring, and the
 * tub's swing is drawn as paler rims round it.
 */
export function SceneView({ setup, machine, speed }: { setup: Setup; machine: State; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, floor, half, top, cy, tub } = SCENE;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.spindryer.scene.${key}`, values);
  const rpm = rpmOf(machine.omega);
  const blurred = (rpm / 60) * speed > BLUR_TURNS;
  const cx = width / 2 + machine.place * SCENE.perM;
  const units = (m: number) => m * SCENE.perM * SWING_TIMES;
  const shown = Math.min(MOST_SWING, units(machine.swing));
  const now = Math.hypot(machine.x, machine.y);
  const scale = now > 0 ? Math.min(MOST_SWING, units(now)) / now : 0;
  const [x, y] = blurred ? [cx, cy] : [cx + machine.x * scale, cy - machine.y * scale];
  const cm = Math.round(Math.abs(machine.place) * 100);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.spindryer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={floor} width={width} height={height - floor} className="fill-current" fillOpacity={0.15} />
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" />
      {[0, width - 10].map((at) => (
        <rect key={at} x={at} y={top} width={10} height={floor - top} className="fill-current" fillOpacity={0.3} />
      ))}
      <rect
        x={width / 2 - half}
        y={top}
        width={2 * half}
        height={floor - top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      {[-1, 1].map((side) => (
        <rect key={side} x={cx + side * (half - 14) - 7} y={floor - 6} width={14} height={6} className="fill-current" />
      ))}
      <rect
        x={cx - half}
        y={top}
        width={2 * half}
        height={floor - 6 - top}
        rx={5}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <Mounting mount={setup.mount} cx={cx} x={x} y={y} />
      {blurred &&
        shown > 0.5 &&
        [0, 1, 2, 3].map((k) => (
          <circle
            key={k}
            cx={cx + shown * Math.cos((k * Math.PI) / 2)}
            cy={cy + shown * Math.sin((k * Math.PI) / 2)}
            r={tub}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.35}
          />
        ))}
      <Tub x={x} y={y} setup={setup} angle={machine.angle} blurred={blurred} />
      <text x={8} y={17} fontSize={13} className="fill-current">
        {s("rpm", { rpm: formatNumber(rpm, 0, locale) })}
      </text>
      <text x={width - 8} y={17} fontSize={13} textAnchor="end" className="fill-current">
        {cm === 0 ? s("place") : s(machine.place < 0 ? "left" : "right", { cm: formatNumber(cm, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart in its own units; its top is this many times what the feet hold. */
const CHART = { width: 320, height: 188, left: 34, right: 310, base: 158, top: 34 };
const CHART_TOP = 2.2;

/**
 * The force that reaches the cabinet over the spin speed, at an even speed:
 * the bolted tub's, the sprung one's, the one that is set strong and the other
 * pale; the line the feet hold, and where the machine is now.
 */
export function ForceChart({ setup, rpm }: { setup: Setup; rpm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.spindryer.chart.${key}`, values);
  const hold = figures(setup, 0).hold_n;
  const most = CHART_TOP * hold;
  const x = (n: number) => CHART.left + (n / MOST_RPM) * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (Math.min(force, most) / most) * (CHART.base - CHART.top);
  const now = steady(setup, rpm).force_n;
  const curve = (mount: Mount) =>
    Array.from({ length: MOST_RPM / 5 + 1 }, (_, i) => 5 * i)
      .map((n) => `${x(n).toFixed(1)},${y(steady({ ...setup, mount }, n).force_n).toFixed(1)}`)
      .join(" ");
  const hues: [Mount, number, number][] = [
    ["bolted", BOLTED_HUE, CHART.left],
    ["springs", SPRING_HUE, 180],
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spindryer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("up")}
      </text>
      {hues.map(([mount, index, at]) => (
        <g key={mount} opacity={mount === setup.mount ? 1 : 0.55}>
          <polyline points={curve(mount)} fill="none" stroke={hue(index)} strokeWidth={2} />
          <line x1={at} y1={21} x2={at + 14} y2={21} stroke={hue(index)} strokeWidth={2.5} />
          <text x={at + 18} y={24} fontSize={9} className="fill-current">
            {c(mount)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(hold)}
        x2={CHART.right}
        y2={y(hold)}
        stroke={hue(HOLD_HUE)}
        strokeDasharray="4 3"
        strokeWidth={1.5}
      />
      <text
        x={CHART.right}
        y={y(hold) - 5}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {c("hold", { n: formatNumber(hold, 0, locale) })}
      </text>
      <circle cx={x(rpm)} cy={y(now)} r={4.5} fill={hue(setup.mount === "bolted" ? BOLTED_HUE : SPRING_HUE)} />
      <text x={CHART.left - 4} y={CHART.top + 6} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      {[500, 1000, 1500].map((n) => (
        <g key={n}>
          <line x1={x(n)} y1={CHART.base} x2={x(n)} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x(n)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("along")}
      </text>
    </svg>
  );
}

/** The trick's three drums: a panel's width, the axis' height, the tub's radius, units to a millimetre. */
const TRICK = { panel: 107, height: 154, cy: 58, tub: 28, perMm: 1.4 };
/** The speeds drawn before and after the tub's own. */
const SLOW_RPM = 75;
const FAST_RPM = 1400;

/**
 * Where the drum and the common centre of mass are, slow, in the tub's own
 * time and fast: the lump always to the right, the drum turning anticlockwise,
 * so what lags behind hangs downwards. The cross is the axis at rest.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { panel, height, cy, tub, perMm } = TRICK;
  const p = (key: string, values: Record<string, string>) => t(`experiments.spindryer.trick.${key}`, values);
  const offset = 1000 * steady({ ...setup, mount: "bolted" }, 0).centre_m * perMm;
  return (
    <svg
      viewBox={`0 0 ${3 * panel} ${height}`}
      role="img"
      aria-label={t("experiments.spindryer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[SLOW_RPM, figures(setup, 0).own_rpm, FAST_RPM].map((rpm, i) => {
        const at = steady(setup, rpm);
        const cx = panel * (i + 0.5);
        const swing = 1000 * at.swing_m * perMm;
        const [x, y] = [cx + swing * Math.cos(at.lag), cy + swing * Math.sin(at.lag)];
        return (
          <g key={rpm}>
            <circle cx={x} cy={y} r={tub} fill="none" stroke="currentColor" strokeWidth={2} />
            <path d={arc(x, y, tub - 5, 0, 0.5)} fill="none" stroke={hue(LUMP_HUE)} strokeWidth={7} />
            <path d={`M${cx - 7},${cy} H${cx + 7} M${cx},${cy - 7} V${cy + 7}`} stroke="currentColor" />
            <circle cx={x + offset} cy={y} r={3.5} fill={hue(BOLTED_HUE)} />
            <text x={cx} y={height - 20} fontSize={10} textAnchor="middle" className="fill-current">
              {p("rpm", { rpm: formatNumber(rpm, 0, locale) })}
            </text>
            <text x={cx} y={height - 7} fontSize={9} textAnchor="middle" className="fill-current">
              {p("centre", { mm: formatNumber(1000 * at.centre_m, i === 2 ? 2 : 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
