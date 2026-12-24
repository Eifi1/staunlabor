/**
 * The drawings of the hydraulic press's page: `SceneView`, `PushChart`, `TrickView`.
 *
 * Apart from `press-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `press-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/press.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bubbleMl, pushN, TOP_M, type Press, type PressFigures } from "./simulate/press";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: a centimetre of a piston's width, the floor of the oil, the pump's
 *  middle and its piston's way, the lift's middle, its piston at the bottom and its way for 20 cm,
 *  the platform above the piston. */
const SCENE = { width: 560, height: 290, cm: 5.5, floor: 262 };
const PUMP = { x: 144, walls: 134, top: 142, way: 66, rod: 82, chamber: 214 };
const LIFT = { x: 400, walls: 158, rest: 230, way: 60, rod: 82, ruler: 500 };
const PIPE = { top: 238, bottom: 250 };
const TANK = { left: 12, right: 82, top: 178 };
const OIL_HUE = 3;
const PUSH_HUE = 1;
const AIR_HUE = 2;

/** Two figures that count, whatever the size: 34, 3.5, 0.17. */
export function twoFigures(value: number, locale: string): string {
  const digits = value > 0 ? Math.min(6, Math.max(0, 1 - Math.floor(Math.log10(value)))) : 0;
  return formatNumber(value, digits, locale);
}

/** Where the pump is: its piston down 0 to 1 of its stroke, on the way down or back up. */
export interface Stroke {
  down: number;
  rising: boolean;
}

/** The air's volume and which valve is open at this moment of a stroke: on the way down the lift's
 *  once the air is squeezed, on the way up the tank's once it has swollen back. */
function valvesOf(press: Press, shown: PressFigures, { down, rising }: Stroke) {
  const squeezed = press.air_ml - shown.lost_ml;
  const at = Math.min(1, Math.max(0, rising ? 1 - down : down)) * press.stroke_m;
  const gone = press.air_ml - bubbleMl(press, at);
  const flows = shown.lifts && at > 0 && gone >= shown.lost_ml;
  return {
    air: rising ? squeezed + gone : press.air_ml - gone,
    toLift: flows && !rising,
    fromTank: flows && rising && down > 0,
  };
}

/** A ball valve in the pipe: a seat and a ball to its right, off the seat while oil flows. */
function Valve({ x, open }: { x: number; open: boolean }) {
  const hue = useChartHue();
  const middle = (PIPE.top + PIPE.bottom) / 2;
  return (
    <g>
      <path
        d={`M${x},${PIPE.top - 5} V${middle - 3} M${x},${middle + 3} V${PIPE.bottom + 5}`}
        stroke="currentColor"
        strokeWidth={3}
      />
      <circle
        cx={x + (open ? 13 : 6)}
        cy={middle}
        r={5}
        fill={open ? hue(PUSH_HUE) : "currentColor"}
        stroke="currentColor"
      />
    </g>
  );
}

/** A finger on the pump's knob, its tip at `y`. */
function Finger({ y }: { y: number }) {
  return (
    <g fill="currentColor" fillOpacity={0.55} aria-hidden>
      <rect x={PUMP.x - 6} y={y - 34} width={12} height={34} rx={6} />
      <rect x={PUMP.x - 10} y={y - 52} width={42} height={24} rx={8} />
    </g>
  );
}

/** The car on its platform, the platform's top at `y`. */
function CarOnLift({ y }: { y: number }) {
  const { x } = LIFT;
  return (
    <g aria-hidden>
      <path
        d={`M${x - 62},${y - 9} v-13 q2,-6 14,-7 l14,-15 h42 l18,15 q26,2 32,9 v11 z`}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[x - 34, x + 34].map((cx) => (
        <circle key={cx} cx={cx} cy={y - 8} r={8} fill="currentColor" />
      ))}
      <rect x={x - 74} y={y} width={148} height={6} fill="currentColor" />
    </g>
  );
}

/** The oil's push under a piston: arrows of one length, as many as the piston is wide. */
function Pushes({ x, wide, y }: { x: number; wide: number; y: number }) {
  const many = Math.max(1, Math.floor(wide / 11));
  return (
    <g stroke="currentColor" strokeWidth={1.5}>
      {Array.from({ length: many }, (_, k) => {
        const at = x + (k - (many - 1) / 2) * (wide / many);
        return <line key={k} x1={at} y1={y + 17} x2={at} y2={y + 3} markerEnd="url(#press-head)" />;
      })}
    </g>
  );
}

/** The pump: its cylinder over the chamber with the air's bubble, the piston and the finger on it. */
function Pump({ press, down, air }: { press: Press; down: number; air: number }) {
  const hue = useChartHue();
  const wide = press.narrow_m * 100 * SCENE.cm;
  const y = PUMP.top + down * PUMP.way;
  const [left, right] = [PUMP.x - wide / 2, PUMP.x + wide / 2];
  return (
    <g>
      <rect x={left} y={y} width={wide} height={PUMP.chamber - y + 1} fill={hue(OIL_HUE)} fillOpacity={0.5} />
      <path
        d={`M${left - 1.5},${PUMP.walls} V${PUMP.chamber} H118 V${PIPE.top} M118,${PIPE.bottom} V${SCENE.floor} H170 V${PIPE.bottom} M170,${PIPE.top} V${PUMP.chamber} H${right + 1.5} V${PUMP.walls}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <rect x={left} y={y - 6} width={wide} height={6} fill="currentColor" />
      <line x1={PUMP.x} y1={y - 6} x2={PUMP.x} y2={y - PUMP.rod} stroke="currentColor" strokeWidth={2.5} />
      <rect x={PUMP.x - 10} y={y - PUMP.rod} width={20} height={5} rx={2} fill="currentColor" />
      <Finger y={y - PUMP.rod} />
      {air > 0 && (
        <circle
          cx={PUMP.x}
          cy={PIPE.top}
          r={5 * Math.cbrt(air)}
          fill="var(--bg-surface-2)"
          stroke={hue(AIR_HUE)}
          strokeWidth={2}
        />
      )}
    </g>
  );
}

/** The wide cylinder, its piston carrying the platform and the car, and the ruler for 20 cm. */
function Lift({ press, height }: { press: Press; height: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const wide = press.wide_m * 100 * SCENE.cm;
  const y = LIFT.rest - (height / TOP_M) * LIFT.way;
  const [left, right] = [LIFT.x - wide / 2, LIFT.x + wide / 2];
  const ground = LIFT.rest - LIFT.rod;
  return (
    <g>
      <rect x={left} y={y} width={wide} height={SCENE.floor - y} fill={hue(OIL_HUE)} fillOpacity={0.5} />
      <path
        d={`M${left - 1.5},${LIFT.walls} V${PIPE.top} M${left - 1.5},${PIPE.bottom} V${SCENE.floor} H${right + 1.5} V${LIFT.walls}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <Pushes x={LIFT.x} wide={wide} y={y} />
      <rect x={left} y={y - 8} width={wide} height={8} fill="currentColor" />
      <rect x={LIFT.x - 6} y={y - LIFT.rod} width={12} height={LIFT.rod - 8} fill="currentColor" />
      <CarOnLift y={y - LIFT.rod} />
      <path
        d={`M${LIFT.ruler},${ground} v${-LIFT.way} M${LIFT.ruler - 4},${ground} h8 M${LIFT.ruler - 4},${ground - LIFT.way} h8`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={LIFT.ruler} cy={y - LIFT.rod} r={4} fill={hue(PUSH_HUE)} />
      <text x={LIFT.ruler + 9} y={ground + 5} fontSize={16} className="fill-current">
        {formatNumber(0, 0, locale)}
      </text>
      <text x={LIFT.ruler + 9} y={ground - LIFT.way + 5} fontSize={16} className="fill-current">
        {`${formatNumber(TOP_M * 100, 0, locale)} cm`}
      </text>
    </g>
  );
}

/**
 * The machine cut open: the tank, the finger on the narrow piston, the air's
 * bubble under it, the two ball valves, the pipe, and the wide piston with the
 * car. The pistons' widths are to one scale, the car's rise larger than they are.
 */
export function SceneView({
  press,
  shown,
  stroke,
  height,
}: {
  press: Press;
  shown: PressFigures;
  stroke: Stroke;
  height: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { air, toLift, fromTank } = valvesOf(press, shown, stroke);
  const liftLeft = LIFT.x - (press.wide_m * 100 * SCENE.cm) / 2;
  const platform = LIFT.rest - LIFT.rod - (height / TOP_M) * LIFT.way;
  const p = (key: string) => t(`experiments.press.play.${key}`);
  const oil = { fill: hue(OIL_HUE), fillOpacity: 0.5 };
  const pipe = { height: PIPE.bottom - PIPE.top, y: PIPE.top };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.press.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="press-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <rect x={TANK.left} y={TANK.top + 14} width={TANK.right - TANK.left} height={70} {...oil} />
      <rect x={TANK.right} width={118 - TANK.right} {...pipe} {...oil} />
      <rect x={118} y={PUMP.chamber} width={52} height={SCENE.floor - PUMP.chamber} {...oil} />
      <rect x={170} width={liftLeft - 170} {...pipe} {...oil} />
      <path
        d={`M${TANK.left},${TANK.top} V${SCENE.floor} H${TANK.right} V${PIPE.bottom} H118 M118,${PIPE.top} H${TANK.right} V${TANK.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <path
        d={`M170,${PIPE.top} H${liftLeft - 1.5} M170,${PIPE.bottom} H${liftLeft - 1.5}`}
        stroke="currentColor"
        strokeWidth={3}
      />
      <Valve x={92} open={fromTank} />
      <Valve x={184} open={toLift} />
      <Pump press={press} down={stroke.down} air={air} />
      <Pushes x={PUMP.x} wide={press.narrow_m * 100 * SCENE.cm} y={PUMP.top + stroke.down * PUMP.way} />
      <Lift press={press} height={height} />
      <g fontSize={17} className="fill-current">
        <text x={TANK.left} y={TANK.top - 8}>
          {p("tank")}
        </text>
        <text x={186} y={44} fontWeight={600}>
          {`${twoFigures(shown.force_n, locale)} N`}
        </text>
        <text x={Math.min(318, liftLeft - 8)} y={platform + 6} textAnchor="end">
          {`${formatNumber(press.load_kg, 0, locale)} kg`}
        </text>
        <text x={(178 + liftLeft) / 2} y={PIPE.top - 12} textAnchor="middle">
          {`${twoFigures(shown.pressure_pa / 1e5, locale)} bar`}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 40, right: 308, base: 142, top: 34 };

/**
 * The push on the narrow piston along one stroke: how it climbs while the air
 * is squeezed, then stays at what the car asks for. The areas are the finger's
 * work: what goes into the air, and what lifts the car.
 */
export function PushChart({ press, shown, stroke }: { press: Press; shown: PressFigures; stroke: Stroke }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.press.chart.${key}`);
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (force / (shown.force_n * 1.15)) * (CHART.base - CHART.top);
  const at = (share: number) => `${x(share).toFixed(1)},${y(pushN(press, share * press.stroke_m)).toFixed(1)}`;
  const opens = shown.lost_share;
  const climb = opens > 0 ? Array.from({ length: 61 }, (_, i) => at((i / 60) * opens)) : [`${x(0)},${y(0)}`];
  const flat = shown.lifts ? [`${x(opens)},${y(shown.force_n)}`, `${x(1)},${y(shown.force_n)}`] : [];
  const need = y(shown.force_n);
  const now = stroke.rising ? null : stroke.down;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.press.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={[...climb, `${x(opens)},${CHART.base}`].join(" ")} fill={hue(AIR_HUE)} fillOpacity={0.4} />
      {shown.lifts && (
        <rect
          x={x(opens)}
          y={need}
          width={x(1) - x(opens)}
          height={CHART.base - need}
          fill={hue(OIL_HUE)}
          fillOpacity={0.45}
        />
      )}
      <line x1={CHART.left} y1={need} x2={CHART.right} y2={need} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={[...climb, ...flat].join(" ")} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.5} />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {now !== null && now > 0 && (
        <circle cx={x(now)} cy={y(pushN(press, now * press.stroke_m))} r={4.5} fill={hue(PUSH_HUE)} />
      )}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_force")}
        </text>
        <rect x={136} y={4} width={9} height={9} fill={hue(AIR_HUE)} fillOpacity={0.6} />
        <text x={149} y={12}>
          {c("into_air")}
        </text>
        <rect x={226} y={4} width={9} height={9} fill={hue(OIL_HUE)} fillOpacity={0.6} />
        <text x={239} y={12}>
          {c("into_lift")}
        </text>
        <text x={CHART.left - 5} y={need + 3} textAnchor="end">
          {twoFigures(shown.force_n, locale)}
        </text>
        <text x={CHART.left - 5} y={CHART.base + 3} textAnchor="end">
          0
        </text>
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={x(share)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(share * press.stroke_m * 100, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("axis_way")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units: the wide piston's middle and radius, the narrow one's middle. */
const TRICK = { width: 320, height: 190, cy: 84, narrow: 62, wide: 212, r: 76 };

/** Both pistons from above, to one scale, a dot for every narrow piston's worth of area. */
export function TrickView({ shown }: { shown: PressFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const many = Math.round(shown.ratio);
  const push = `${twoFigures(shown.force_n, locale)} N`;
  const small = TRICK.r / Math.sqrt(shown.ratio);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.press.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[
        { cx: TRICK.narrow, r: small },
        { cx: TRICK.wide, r: TRICK.r },
      ].map(({ cx, r }) => (
        <circle
          key={cx}
          cx={cx}
          cy={TRICK.cy}
          r={r}
          fill={hue(OIL_HUE)}
          fillOpacity={0.3}
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
      <circle cx={TRICK.narrow} cy={TRICK.cy} r={1.4} fill="currentColor" />
      {Array.from({ length: many }, (_, k) => {
        const r = TRICK.r * Math.sqrt((k + 0.5) / many) * 0.985;
        const a = k * 2.399963229728653;
        return (
          <circle
            key={k}
            cx={(TRICK.wide + r * Math.cos(a)).toFixed(1)}
            cy={(TRICK.cy + r * Math.sin(a)).toFixed(1)}
            r={1.4}
            fill="currentColor"
          />
        );
      })}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={TRICK.narrow} y={TRICK.height - 8}>{`1 × ${push}`}</text>
        <text x={TRICK.wide} y={TRICK.height - 8}>{`${formatNumber(many, 0, locale)} × ${push}`}</text>
      </g>
    </svg>
  );
}
