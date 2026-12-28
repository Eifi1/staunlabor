/**
 * The drawings of the chemical garden: `GardenView`, `StepsView` and `WidthChart`.
 *
 * Apart from `chemgarden-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `chemgarden-sections.tsx` the text below it, and this file the drawings. The glass and the lens are to scale by the port's numbers
 * (`simulate/chemgarden.ts`), but for the stalk in the glass, `THICKER` times too thick; `StepsView` is a sketch.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DEPTH_M, jetRadiusM, MEASURED, MEASURED_MOL_L, stiffRadiusM, type GardenFigures } from "./simulate/chemgarden";
import { STAGE, VIEW_FRAME } from "./stage";

const LIQUID_HUE = 0;
const PIPE_HUE = 1;
const LIQUID_OPACITY = 0.4;

const VIEW = { width: 360, height: 366 } as const;
/** The glass, 22 mm wide, its water glass 100 mm deep. */
const GLASS = { left: 26, right: 92, surface: 34, foot: 334 } as const;
const AXIS = (GLASS.left + GLASS.right) / 2;
const GLASS_PX_M = (GLASS.foot - GLASS.surface) / DEPTH_M;
const THICKER = 4;
/** The drops on their way up in the glass: how far apart they are drawn. */
const APART = 44;
/** The lens on the tip, 35 pixels a millimetre. */
const LENS = { x: 252, y: 146, r: 92, tip: 188, px_m: 35_000 } as const;
const WALL = 2.5;

/** What rises above the tip in the glass: the jet, or the drops it lets go. */
function Rising({ shown, tipY, phase }: { shown: GardenFigures; tipY: number; phase: number }) {
  const hue = useChartHue();
  if (shown.drop) {
    const r = shown.drop.radius_m * GLASS_PX_M;
    const free = Math.max(0, Math.ceil((tipY - GLASS.surface) / APART));
    const heights = Array.from({ length: free }, (_, i) => tipY - (i + phase) * APART - 2 * r);
    return (
      <g fill={hue(LIQUID_HUE)}>
        {tipY - 2 * r > GLASS.surface && <circle cx={AXIS} cy={tipY - r * Math.cbrt(phase)} r={r * Math.cbrt(phase)} />}
        {heights.map((y, i) => y > GLASS.surface + r && <circle key={i} cx={AXIS} cy={y} r={r} />)}
      </g>
    );
  }
  return (
    <line
      x1={AXIS}
      y1={tipY}
      x2={AXIS}
      y2={GLASS.surface}
      stroke={hue(LIQUID_HUE)}
      strokeWidth={2.5}
      strokeOpacity={0.6}
      strokeDasharray="6 4"
      strokeDashoffset={10 * phase}
    />
  );
}

/** The grain at the foot of the glass. */
function Grain({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M-9,0 L-7,-8 L1,-12 L8,-7 L9,0 Z"
      fill="currentColor"
      stroke="none"
    />
  );
}

/** The tip under the lens: the hollow stalk, and what comes out of it. */
function Tip({ shown, phase }: { shown: GardenFigures; phase: number }) {
  const hue = useChartHue();
  const { x, y, r, tip, px_m } = LENS;
  const foot = y + r;
  if (!shown.stalk) {
    return (
      <g stroke={hue(LIQUID_HUE)} strokeWidth={5} strokeOpacity={LIQUID_OPACITY} fill="none">
        <path d={`M${x - 14},${foot} q-14,-46 4,-92 t-6,-92`} />
        <path d={`M${x + 16},${foot} q16,-46 -4,-92 t8,-92`} />
      </g>
    );
  }
  const half = shown.stalk.radius_m * px_m;
  const drop = shown.drop ? shown.drop.radius_m * px_m : 0;
  const swells = drop * Math.cbrt(phase);
  // A free drop leaves the lens within half of the time that the next one takes.
  const freeY = tip - drop - 2 * phase * (2 * r);
  return (
    <g>
      <rect x={x - half} y={tip} width={2 * half} height={foot - tip} fill="var(--bg-surface-2)" />
      <rect
        x={x - half}
        y={shown.drop ? tip : y - r}
        width={2 * half}
        height={shown.drop ? foot - tip : 2 * r}
        fill={hue(LIQUID_HUE)}
        fillOpacity={LIQUID_OPACITY}
      />
      {[-half, half - WALL].map((from) => (
        <rect key={from} x={x + from} y={tip} width={WALL} height={foot - tip} fill={hue(LIQUID_HUE)} />
      ))}
      {shown.drop ? (
        [
          { key: "swells", cy: tip - swells, radius: swells },
          { key: "free", cy: freeY, radius: drop },
        ].map(({ key, cy, radius }) => (
          <circle
            key={key}
            cx={x}
            cy={cy}
            r={radius}
            fill={hue(LIQUID_HUE)}
            fillOpacity={LIQUID_OPACITY}
            stroke={hue(LIQUID_HUE)}
            strokeWidth={1.5}
          />
        ))
      ) : (
        <line
          x1={x}
          y1={foot}
          x2={x}
          y2={y - r}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="8 14"
          strokeDashoffset={22 * phase}
        />
      )}
    </g>
  );
}

/** The lens: a round window on the tip, its scale under it. */
function Lens({ shown, phase, fromY }: { shown: GardenFigures; phase: number; fromY: number }) {
  const { t } = useTranslation();
  const clip = useId();
  const { x, y, r } = LENS;
  const mm = LENS.px_m / 1000;
  return (
    <g>
      <line
        x1={AXIS + 8}
        y1={fromY}
        x2={x - r}
        y2={y}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 4"
      />
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Tip shown={shown} phase={phase} />
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={x} y={36} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.chemgarden.scene.${shown.stalk ? "lens" : "lens_grain"}`)}
      </text>
      <path d={`M${x - mm},252 v8 M${x - mm},256 h${mm} M${x},252 v8`} stroke="currentColor" strokeWidth={2} />
      <text x={x + 8} y={260} fontSize={13} className="fill-current">
        1&nbsp;mm
      </text>
    </g>
  );
}

/** The glass with the grain and its stalk, and the tip under a lens. `phase` runs from 0 to 1 from one drop to the next. */
export function GardenView({ shown, height_m, phase }: { shown: GardenFigures; height_m: number; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tipY = GLASS.foot - height_m * GLASS_PX_M;
  const half = shown.stalk ? THICKER * shown.stalk.radius_m * GLASS_PX_M : 0;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.chemgarden.view_garden")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={GLASS.left}
        y={GLASS.surface}
        width={GLASS.right - GLASS.left}
        height={GLASS.foot - GLASS.surface}
        fill="currentColor"
        fillOpacity={0.1}
      />
      {shown.stalk && <Rising shown={shown} tipY={tipY} phase={phase} />}
      {shown.stalk && (
        <rect x={AXIS - half} y={tipY} width={2 * half} height={GLASS.foot - tipY} fill={hue(LIQUID_HUE)} />
      )}
      <Grain x={AXIS} y={GLASS.foot} size={1} />
      <path
        d={`M${GLASS.left},20 V${GLASS.foot + 2} H${GLASS.right} V20`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[0, 2, 4, 6, 8, 10].map((cm) => {
        const y = GLASS.foot - (cm / 100) * GLASS_PX_M;
        return <line key={cm} x1={GLASS.right} y1={y} x2={GLASS.right + 7} y2={y} stroke="currentColor" />;
      })}
      <text x={GLASS.right + 11} y={GLASS.surface + 4} fontSize={13} className="fill-current">
        10&nbsp;cm
      </text>
      <text x={GLASS.right + 11} y={GLASS.foot + 4} fontSize={13} className="fill-current">
        0
      </text>
      <Lens shown={shown} phase={phase} fromY={shown.stalk ? tipY : GLASS.foot - 6} />
      {(["wall", "liquid"] as const).map((key, i) => (
        <g key={key} transform={`translate(134 ${290 + 24 * i})`}>
          <rect width={16} height={12} fill={hue(LIQUID_HUE)} fillOpacity={key === "wall" ? 1 : LIQUID_OPACITY} />
          <text x={23} y={11} fontSize={13} className="fill-current">
            {t(`experiments.chemgarden.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const STEPS = { width: 360, height: 320, panel_w: 180, panel_h: 160, floor: 118 } as const;
const STEP_KEYS = ["skin", "swells", "bursts", "sets"] as const;

/** An arrow from (x, y) by (dx, dy), its head at the end. */
function Arrow({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  const length = Math.hypot(dx, dy);
  const [ux, uy] = [dx / length, dy / length];
  const [ex, ey] = [x + dx, y + dy];
  const head = `M${ex - 6 * ux - 4 * uy},${ey - 6 * uy + 4 * ux} L${ex},${ey} L${ex - 6 * ux + 4 * uy},${ey - 6 * uy - 4 * ux}`;
  return <path d={`M${x},${y} L${ex},${ey} ${head}`} fill="none" stroke="currentColor" strokeWidth={2} />;
}

/** One of the four sketches, standing on y = 0. */
function Step({ step }: { step: (typeof STEP_KEYS)[number] }) {
  const hue = useChartHue();
  const skin = { stroke: hue(LIQUID_HUE), strokeWidth: 3 };
  const liquid = { fill: hue(LIQUID_HUE), fillOpacity: LIQUID_OPACITY };
  if (step === "skin") {
    return (
      <g>
        <path d="M-20,0 A20,24 0 0 1 20,0" {...liquid} {...skin} />
        <Grain x={0} y={0} size={1.4} />
      </g>
    );
  }
  if (step === "swells") {
    return (
      <g>
        <path d="M-32,0 A32,46 0 0 1 32,0" {...liquid} {...skin} />
        <Grain x={0} y={0} size={1.2} />
        <Arrow x={-62} y={-28} dx={34} dy={6} />
        <Arrow x={62} y={-28} dx={-34} dy={6} />
        <Arrow x={-40} y={-66} dx={22} dy={26} />
        <Arrow x={40} y={-66} dx={-22} dy={26} />
      </g>
    );
  }
  const top = step === "bursts" ? -40 : -84;
  return (
    <g>
      <path d="M-32,0 C-32,-26 -20,-38 -6,-42 V-92 H6 V-42 C20,-38 32,-26 32,0 Z" {...liquid} />
      <path d={`M-32,0 C-32,-26 -20,-38 -6,-42 V${top}`} fill="none" {...skin} />
      <path d={`M32,0 C32,-26 20,-38 6,-42 V${top}`} fill="none" {...skin} />
      <Grain x={0} y={0} size={1} />
      <Arrow x={0} y={-48} dx={0} dy={-36} />
    </g>
  );
}

/** Four sketches, not to scale: the skin, the water that comes in, the hole, the jet that gets a wall. */
export function StepsView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={t("experiments.chemgarden.view_steps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STEP_KEYS.map((key, i) => (
        <g
          key={key}
          transform={`translate(${(i % 2) * STEPS.panel_w + STEPS.panel_w / 2} ${Math.floor(i / 2) * STEPS.panel_h + STEPS.floor})`}
        >
          <Step step={key} />
          <line x1={-70} x2={70} y1={1} y2={1} stroke="currentColor" />
          <text y={22} fontSize={13} textAnchor="middle" className="fill-current">
            {`${i + 1} ${t(`experiments.chemgarden.steps.${key}`)}`}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 304, left: 46, right: 346, top: 80, foot: 250 } as const;
const FLOWS = { to: 16, ticks: [0, 4, 8, 12, 16] } as const;
const WIDTHS = { to: 0.7, ticks: [0, 0.2, 0.4, 0.6] } as const;
const chartX = (flow: number) => CHART.left + ((CHART.right - CHART.left) * flow) / FLOWS.to;
const chartY = (mm: number) => CHART.foot - ((CHART.foot - CHART.top) * mm) / WIDTHS.to;
const CURVE_FLOWS = Array.from({ length: 80 }, (_, i) => (i + 1) * 0.2);
const curve = (radius: (flow: number, copper: number) => number) =>
  CURVE_FLOWS.map(
    (flow) => `${chartX(flow).toFixed(1)},${chartY(2000 * radius(flow, MEASURED_MOL_L)).toFixed(1)}`,
  ).join(" ");
/** They hang on nothing the reader sets. */
const JET_CURVE = curve(jetRadiusM);
const STIFF_CURVE = curve(stiffRadiusM);

/** How wide a stalk gets, by the flow: the free jet, a stiff pipe, and the stalks measured. */
export function WidthChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.chemgarden.chart.${key}`);
  const lines = [
    { key: "stiff", stroke: hue(PIPE_HUE), dash: "7 4", points: STIFF_CURVE },
    { key: "jet", stroke: hue(LIQUID_HUE), dash: undefined, points: JET_CURVE },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chemgarden.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {WIDTHS.ticks.map((mm) => (
        <g key={mm}>
          <line
            x1={CHART.left}
            y1={chartY(mm)}
            x2={CHART.right}
            y2={chartY(mm)}
            stroke="currentColor"
            strokeOpacity={mm === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(mm) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mm, 1, locale)}
          </text>
        </g>
      ))}
      {FLOWS.ticks.map((flow) => (
        <text
          key={flow}
          x={chartX(flow)}
          y={CHART.foot + 18}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {flow}
        </text>
      ))}
      {lines.map(({ key, stroke, dash, points }, i) => (
        <g key={key} fill="none" stroke={stroke} strokeWidth={3} strokeDasharray={dash}>
          <polyline points={points} />
          <line x1={12} y1={16 + 20 * i} x2={42} y2={16 + 20 * i} />
        </g>
      ))}
      <circle cx={27} cy={56} r={5} fill="currentColor" />
      {["stiff", "jet", "measured"].map((key, i) => (
        <text key={key} x={50} y={20 + 20 * i} fontSize={13} className="fill-current">
          {w(key)}
        </text>
      ))}
      {MEASURED.map(([flow, um]) => (
        <circle key={flow} cx={chartX(flow)} cy={chartY((2 * um) / 1000)} r={5} fill="currentColor" />
      ))}
      <text x={CHART.width / 2} y={CHART.height - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}
