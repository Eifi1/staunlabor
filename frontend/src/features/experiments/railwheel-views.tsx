/**
 * The drawings of the self-steering wheels' page: `SceneView`, `OffsetChart`, `TrickView`.
 *
 * Apart from `railwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `railwheel-sections.tsx` the text below it. Every offset drawn is the port's (`simulate/railwheel.ts`);
 * offsets and the taper are drawn far larger than true, and the captions say so. Everywhere an offset to the left, the
 * bend's outside, is positive: left seen from behind, up seen from above and in the chart.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ENTRY_M, run, RUN_M, STEP_M, type Run, type Setup } from "./simulate/railwheel";
import { STAGE, VIEW_FRAME } from "./stage";

const WHEEL_HUE = 2;
const FLANGE_HUE = 4;
const BALANCE_HUE = 1;
/** The ground the axle's middle is marked on. */
const GROUND = "var(--bg-surface-2)";

/** The scene in its own units: seen from behind above, from above below; `mm` is a millimetre of offset. */
const SCENE = { width: 360, height: 340, mm: 1.6 } as const;
const BEHIND = { cx: 180, rail: 128, half: 100, head: 6, tread: 34 } as const;
const ABOVE = { left: 24, right: 334, start: 236, half: 34, drop: 44 } as const;
/** How much of the drawn path's slant the axle turns by, so that it does not lie across the track. */
const YAW = 0.25;

/** The offset at `x` metres, between its two nearest steps. */
function offsetAt({ offsets }: Run, x: number): number {
  const at = Math.min(offsets.length - 1, Math.max(0, x / STEP_M));
  const i = Math.min(offsets.length - 2, Math.floor(at));
  return offsets[i] + (offsets[i + 1] - offsets[i]) * (at - i);
}

/** The taper as drawn: steeper than true, never so steep that a wheel comes to a point. */
const drawnSlope = (taper: number) => 0.36 * Math.tanh(taper * 11);

/** One wheel from behind, in the axle's frame: the tread from the flange outwards, and the flange inside it. */
function WheelBehind({
  side,
  r,
  slope,
  play,
  touching,
}: {
  side: 1 | -1;
  r: number;
  slope: number;
  play: number;
  touching: boolean;
}) {
  const hue = useChartHue();
  const { half, head, tread } = BEHIND;
  const inner = half - head - play;
  const at = (u: number) => r - slope * (u - half);
  const [a, b] = [at(inner), at(half + tread)];
  const rim = Math.max(a, r) + 9;
  const x = (u: number) => side * u;
  const corners = [
    [x(inner), -a],
    [x(half + tread), -b],
    [x(half + tread), b],
    [x(inner), a],
  ];
  return (
    <g>
      <polygon
        points={corners.map(([u, v]) => `${u.toFixed(1)},${v.toFixed(1)}`).join(" ")}
        fill={hue(WHEEL_HUE)}
        fillOpacity={0.35}
        stroke={hue(WHEEL_HUE)}
        strokeWidth={1.5}
      />
      <rect
        x={side > 0 ? inner - 8 : -inner}
        y={-rim}
        width={8}
        height={2 * rim}
        rx={3}
        fill={touching ? hue(FLANGE_HUE) : hue(WHEEL_HUE)}
      />
    </g>
  );
}

/** A rail's cross-section: head, web and foot, its top at the scene's rail height. */
function RailBehind({ x }: { x: number }) {
  const { rail, head } = BEHIND;
  return (
    <g className="fill-current" fillOpacity={0.6}>
      <rect x={x - head} y={rail} width={2 * head} height={7} rx={1.5} />
      <rect x={x - 2} y={rail + 7} width={4} height={11} />
      <rect x={x - 9} y={rail + 18} width={18} height={4} />
    </g>
  );
}

/** The pair from behind on its two rails, shifted and tilted, with the two rolling radii and the offset. */
function Behind({ setup, y }: { setup: Setup; y: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const v = (key: string) => t(`experiments.railwheel.view.${key}`);
  const { cx, rail, half } = BEHIND;
  const r = 26 + 38 * setup.radius_m;
  const slope = drawnSlope(setup.taper);
  const shift = -y * 1000 * SCENE.mm;
  const play = setup.play_m * 1000 * SCENE.mm;
  // Off to the left, the left wheel stands on more of its cone: the axle rises there.
  const [left, right] = [r - slope * shift, r + slope * shift];
  const tilt = (Math.atan2(left - right, 2 * half) * 180) / Math.PI;
  const touches = (side: 1 | -1) => side * y >= setup.play_m - 1e-9;
  const radius = (side: 1 | -1) => n((setup.radius_m + side * setup.taper * y) * 1000, 2);
  const wheel = { r, slope, play };
  return (
    <g>
      <RailBehind x={cx - half} />
      <RailBehind x={cx + half} />
      <line x1={cx} y1={rail - 30} x2={cx} y2={rail + 6} stroke="currentColor" strokeDasharray="3 3" />
      <g
        transform={`translate(${(cx + shift).toFixed(2)},${(rail - (left + right) / 2).toFixed(2)}) rotate(${tilt.toFixed(2)})`}
      >
        <rect x={-half} y={-4} width={2 * half} height={8} className="fill-current" />
        <WheelBehind side={-1} {...wheel} touching={touches(1)} />
        <WheelBehind side={1} {...wheel} touching={touches(-1)} />
        <circle r={5} fill={GROUND} stroke="currentColor" strokeWidth={2} />
      </g>
      <text x={cx} y={14} fontSize={11} textAnchor="middle" className="fill-current">
        {v("behind")}
      </text>
      <text x={cx} y={rail + 20} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${Math.abs(y) < 5e-5 ? "" : y > 0 ? "← " : "→ "}${n(Math.abs(y) * 1000, 1)} mm`}
      </text>
      <text x={cx - half} y={rail + 38} fontSize={11} textAnchor="middle" className="fill-current">
        {`${v("left")} ${radius(1)} mm`}
      </text>
      <text x={cx + half} y={rail + 38} fontSize={11} textAnchor="middle" className="fill-current">
        {`${v("right")} ${radius(-1)} mm`}
      </text>
    </g>
  );
}

/** Where a point `x` metres along the track and `off` drawing units to its left lies, and the track's slant there. */
function placeOnTrack(setup: Setup, x: number, off: number): { px: number; py: number; slant: number } {
  const { left, right, start, drop } = ABOVE;
  const long = (right - left) / RUN_M;
  const depth = setup.track === "bend" ? drop * (1 - Math.exp(-900 / setup.bend_m)) : 0;
  const into = Math.max(0, x - ENTRY_M) / (RUN_M - ENTRY_M);
  const slant = Math.atan((2 * depth * into) / ((RUN_M - ENTRY_M) * long));
  return {
    px: left + x * long + off * Math.sin(slant),
    py: start + depth * into * into - off * Math.cos(slant),
    slant,
  };
}

/** The line `off(x)` beside the track's middle, from the start to `end` metres, a point every `every` metres. */
function lineAlong(setup: Setup, off: (x: number) => number, end = RUN_M, every = 1): string {
  const count = Math.max(1, Math.ceil(end / every));
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = (end * i) / count;
    const { px, py } = placeOnTrack(setup, x, off(x));
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ");
}

/** The track from above, its bend, the way the pair's middle has taken, and the pair on it. */
function Above({ setup, rolled, x }: { setup: Setup; rolled: Run; x: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { half } = ABOVE;
  const drawn = (at: number) => offsetAt(rolled, at) * 1000 * SCENE.mm;
  const here = placeOnTrack(setup, x, drawn(x));
  const long = (ABOVE.right - ABOVE.left) / RUN_M;
  const yaw = Math.atan((YAW * (drawn(x + 0.2) - drawn(x - 0.2))) / (0.4 * long));
  const turn = ((here.slant - yaw) * 180) / Math.PI;
  const slope = drawnSlope(setup.taper);
  const wheel = (side: 1 | -1) => {
    const [inner, outer] = [side * (half - 5), side * (half + 5)];
    const [a, b] = [8 * (1 + slope), 8 * (1 - slope)];
    return `${-a},${inner} ${a},${inner} ${b},${outer} ${-b},${outer}`;
  };
  return (
    <g>
      <text x={12} y={322} fontSize={11} className="fill-current">
        {t("experiments.railwheel.view.above")}
      </text>
      {[half, -half].map((off) => (
        <polyline
          key={off}
          points={lineAlong(setup, () => off)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeWidth={3}
        />
      ))}
      <polyline points={lineAlong(setup, () => 0)} fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <polyline points={lineAlong(setup, drawn, x, 0.5)} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={2} />
      <g transform={`translate(${here.px.toFixed(2)},${here.py.toFixed(2)}) rotate(${turn.toFixed(2)})`}>
        <line y1={-half} y2={half} stroke="currentColor" strokeWidth={3} />
        <polygon points={wheel(-1)} fill={hue(WHEEL_HUE)} />
        <polygon points={wheel(1)} fill={hue(WHEEL_HUE)} />
      </g>
    </g>
  );
}

/** The pair `x` metres along its track: from behind, and below it from above with the way it has come. */
export function SceneView({ setup, rolled, x }: { setup: Setup; rolled: Run; x: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.railwheel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Behind setup={setup} y={offsetAt(rolled, x)} />
      <Above setup={setup} rolled={rolled} x={x} />
    </svg>
  );
}

const CHART = { width: 340, height: 186, left: 34, right: 328, top: 24, base: 152 } as const;

/** The offset over the way, the flanges' limits, the balance in the bend where it lies within them, and the pair now. */
export function OffsetChart({
  setup,
  rolled,
  balance,
  x,
}: {
  setup: Setup;
  rolled: Run;
  balance: number | null;
  x: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.railwheel.chart.${key}`);
  const { left, right, top, base } = CHART;
  const most = setup.play_m * 1.2;
  // The play in mm, rounded to a tenth: 0.0035 m times 1000 is not quite 3.5.
  const limit = Math.round(setup.play_m * 1e4) / 10;
  const px = (at: number) => left + (at / RUN_M) * (right - left);
  const py = (y: number) => (top + base) / 2 - (y / most) * ((base - top) / 2);
  const points = rolled.offsets
    .filter((_, i) => i % 5 === 0)
    .map((y, i) => `${px(i * 5 * STEP_M).toFixed(1)},${py(y).toFixed(1)}`)
    .join(" ");
  const shown = setup.track === "bend" && balance !== null && balance < setup.play_m;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.railwheel.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.track === "bend" && (
        <rect
          x={px(ENTRY_M)}
          y={top}
          width={right - px(ENTRY_M)}
          height={base - top}
          className="fill-current"
          fillOpacity={0.07}
        />
      )}
      {[-1, 0, 1].map((side) => (
        <g key={side}>
          <line
            x1={left}
            x2={right}
            y1={py(side * setup.play_m)}
            y2={py(side * setup.play_m)}
            stroke={side === 0 ? "currentColor" : hue(FLANGE_HUE)}
            strokeWidth={side === 0 ? 0.8 : 1.5}
          />
          <text x={left - 5} y={py(side * setup.play_m) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(side * limit, Number.isInteger(limit) ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      {shown && (
        <line
          x1={px(ENTRY_M)}
          x2={right}
          y1={py(balance)}
          y2={py(balance)}
          stroke={hue(BALANCE_HUE)}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      )}
      <polyline points={points} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={2} />
      <circle cx={px(x)} cy={py(offsetAt(rolled, x))} r={4.5} fill={hue(WHEEL_HUE)} />
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("offset")}
      </text>
      {[0, 50, 100, 150].map((at) => (
        <text
          key={at}
          x={px(at)}
          y={base + 14}
          fontSize={11}
          textAnchor={at === 150 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(at, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 29} fontSize={11} textAnchor="middle" className="fill-current">
        {c("way")}
      </text>
    </svg>
  );
}

/** The trick's three pairs: the taper each has, a row apart. */
const PAIRS = [
  { key: "cone", taper: 0.05 },
  { key: "cylinder", taper: 0 },
  { key: "reversed", taper: -0.05 },
] as const;
const TRICK = { width: 340, height: 246, row: 80, left: 124, right: 328, long: 40, start: 0.003 } as const;

/** Three pairs set down 3 mm off the middle of a straight track: each from behind, and the way it takes over 40 m. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const px = (at: number) => TRICK.left + (at / TRICK.long) * (TRICK.right - TRICK.left);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.railwheel.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PAIRS.map(({ key, taper }, i) => {
        const { offsets } = run({ ...setup, taper, track: "straight", start_m: TRICK.start });
        const middle = 48 + i * TRICK.row;
        const unit = 17 / (setup.play_m * 1000);
        const points = offsets
          .slice(0, TRICK.long / STEP_M + 1)
          .filter((_, j) => j % 4 === 0)
          .map((y, j) => `${px(j * 4 * STEP_M).toFixed(1)},${(middle - y * 1000 * unit).toFixed(1)}`)
          .join(" ");
        const [wide, narrow] = [18 + drawnSlope(taper) * 22, 18 - drawnSlope(taper) * 22];
        return (
          <g key={key}>
            <text x={12} y={middle - 27} fontSize={11} className="fill-current">
              {t(`experiments.railwheel.trick.${key}`)}
            </text>
            <line x1={24} x2={96} y1={middle} y2={middle} stroke="currentColor" strokeWidth={3} />
            {[-1, 1].map((side) => {
              const [inner, outer] = [60 + side * 22, 60 + side * 42];
              const corners = `${inner},${middle - wide} ${outer},${middle - narrow} ${outer},${middle + narrow} ${inner},${middle + wide}`;
              return <polygon key={side} points={corners} fill={hue(WHEEL_HUE)} fillOpacity={0.6} />;
            })}
            {[-17, 17].map((off) => (
              <line
                key={off}
                x1={TRICK.left}
                x2={TRICK.right}
                y1={middle + off}
                y2={middle + off}
                stroke={hue(FLANGE_HUE)}
                strokeWidth={1.5}
              />
            ))}
            <line
              x1={TRICK.left}
              x2={TRICK.right}
              y1={middle}
              y2={middle}
              stroke="currentColor"
              strokeDasharray="3 4"
            />
            <polyline points={points} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={2.5} />
          </g>
        );
      })}
    </svg>
  );
}
