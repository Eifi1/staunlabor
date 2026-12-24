/**
 * The drawings of the differential's page: `SceneView`, `SmallGearView`, `ClimbChart`.
 *
 * Apart from `differential-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `differential-sections.tsx`
 * the text below it, `differential-gears.tsx` the gears in space, and this file
 * the car and the two drawings of the trick. Every number drawn is the port's
 * (`simulate/differential.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GearTrain } from "./differential-gears";
import { HUES, type Angles } from "./differential-motion";
import {
  MU_DRY,
  start,
  TYRE_RADIUS_M,
  TYRE_WIDTH_M,
  WHEELBASE_M,
  type Bend,
  type Drive,
  type Start,
} from "./simulate/differential";
import { STAGE, VIEW_FRAME } from "./stage";

/** The whole drawing, the car's share of it, and the car in it: the rear axle's middle, pixels a metre. */
const VIEW = { width: 560, height: 300, road: 280 };
const CAR = { x: 140, y: 192, scale: 27, ahead: 8, behind: 6, body: 4.1, overhang: 0.75 };
/** A paint mark a quarter turn of a wheel, eight ribs round a tyre. */
const MARK = Math.PI / 2;
const RIBS = 8;
/** Pixels a newton for the pushes, and between the road's dashes, metres. */
const PUSH_SCALE = 0.026;
const DASH_M = 2;
/** The words in the car's drawing: large enough to read where a phone shows it at 320 pixels. */
const WORDS = { fontSize: 17, textAnchor: "middle", className: "fill-current" } as const;

/** Where a point `y` metres right of the axle's middle comes to after the car's `s` metres on `kappa`. */
function onTrack(kappa: number, y: number, s: number): [number, number] {
  if (kappa === 0) return [CAR.x + y * CAR.scale, CAR.y - s * CAR.scale];
  const a = kappa * s;
  const right = y * Math.cos(a) + (1 - Math.cos(a)) / kappa;
  const forward = Math.sin(a) / kappa - y * Math.sin(a);
  return [CAR.x + right * CAR.scale, CAR.y - forward * CAR.scale];
}

/** One rear wheel's track, ahead and behind, with the marks a dab of paint on the tyre left behind it. */
function Track({ y, kappa, rolls, turned, colour }: TrackProps) {
  const points = Array.from({ length: 57 }, (_, i) => {
    const s = -CAR.behind + (i * (CAR.ahead + CAR.behind)) / 56;
    return onTrack(kappa, y, s)
      .map((v) => v.toFixed(1))
      .join(",");
  }).join(" ");
  // What the car goes on while the wheel turns by one mark: on a locked axle not what the tyre rolls.
  const apart = (MARK * TYRE_RADIUS_M) / rolls;
  const last = ((turned % MARK) / MARK) * apart;
  const marks = Array.from({ length: Math.floor((CAR.behind - last) / apart) + 1 }, (_, k) =>
    onTrack(kappa, y, -(last + k * apart)),
  );
  return (
    <g>
      <polyline points={points} fill="none" stroke={colour} strokeOpacity={0.45} strokeWidth={2} />
      {marks.map(([x, at], k) => (
        <circle key={k} cx={x} cy={at} r={2.6} fill={colour} />
      ))}
    </g>
  );
}

interface TrackProps {
  y: number;
  kappa: number;
  /** How far the tyre rolls for a metre of the car. */
  rolls: number;
  turned: number;
  colour: string;
}

/** A wheel from above, its ribs running back over it as it turns. */
function Wheel({ x, y, angle, turned, colour }: WheelProps) {
  const [w, long] = [TYRE_WIDTH_M * CAR.scale * 1.5, 2 * TYRE_RADIUS_M * CAR.scale];
  const ribs = Array.from({ length: RIBS }, (_, k) => turned + (k * 2 * Math.PI) / RIBS).filter((a) => Math.cos(a) > 0);
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(2)})`}>
      <rect
        x={-w / 2}
        y={-long / 2}
        width={w}
        height={long}
        rx={2}
        fill="var(--bg-surface)"
        stroke={colour}
        strokeWidth={2}
      />
      {ribs.map((a, k) => (
        <line
          key={k}
          x1={-w / 2}
          x2={w / 2}
          y1={(-long / 2) * Math.sin(a)}
          y2={(-long / 2) * Math.sin(a)}
          stroke={colour}
        />
      ))}
    </g>
  );
}

interface WheelProps {
  x: number;
  y: number;
  angle: number;
  turned: number;
  colour: string;
}

/** The car's body, its axles and its four wheels. */
function CarFromAbove({ drive, angles, bent }: { drive: Drive; angles: Angles; bent: Bend | null }) {
  const hue = useChartHue();
  const half = (drive.track_m / 2) * CAR.scale;
  const front = CAR.y - WHEELBASE_M * CAR.scale;
  const middle = (angles.left + angles.right) / 2;
  return (
    <g>
      <rect
        x={CAR.x - half + 5}
        y={front - CAR.overhang * CAR.scale}
        width={2 * half - 10}
        height={CAR.body * CAR.scale}
        rx={12}
        fill="var(--bg-surface)"
        fillOpacity={0.85}
        stroke="currentColor"
      />
      <line x1={CAR.x - half} y1={front} x2={CAR.x + half} y2={front} stroke="currentColor" />
      <line x1={CAR.x - half} y1={CAR.y} x2={CAR.x} y2={CAR.y} stroke={hue(HUES.left)} strokeWidth={3} />
      <line x1={CAR.x} y1={CAR.y} x2={CAR.x + half} y2={CAR.y} stroke={hue(HUES.right)} strokeWidth={3} />
      <line x1={CAR.x} y1={front} x2={CAR.x} y2={CAR.y} stroke={hue(HUES.cage)} strokeWidth={3} />
      <rect x={CAR.x - 7} y={CAR.y - 7} width={14} height={14} rx={3} fill={hue(HUES.cage)} />
      <Wheel x={CAR.x - half} y={front} angle={bent?.front_left_deg ?? 0} turned={middle} colour="currentColor" />
      <Wheel x={CAR.x + half} y={front} angle={bent?.front_right_deg ?? 0} turned={middle} colour="currentColor" />
      <Wheel x={CAR.x - half} y={CAR.y} angle={0} turned={angles.left} colour={hue(HUES.left)} />
      <Wheel x={CAR.x + half} y={CAR.y} angle={0} turned={angles.right} colour={hue(HUES.right)} />
    </g>
  );
}

/** The bend: the rear wheels' tracks with their marks, the lines from the wheels to the one centre. */
function BendRoad({ drive, bent, angles }: { drive: Drive; bent: Bend; angles: Angles }) {
  const hue = useChartHue();
  const half = drive.track_m / 2;
  const front = CAR.y - WHEELBASE_M * CAR.scale;
  const centre = bent.curvature === 0 ? null : CAR.x + CAR.scale / bent.curvature;
  return (
    <g>
      <Track
        y={-half}
        kappa={bent.curvature}
        rolls={bent.left_rad_s / bent.cage_rad_s}
        turned={angles.left}
        colour={hue(HUES.left)}
      />
      <Track
        y={half}
        kappa={bent.curvature}
        rolls={bent.right_rad_s / bent.cage_rad_s}
        turned={angles.right}
        colour={hue(HUES.right)}
      />
      {centre !== null && (
        <g stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 4">
          <line x1={CAR.x} y1={CAR.y} x2={centre} y2={CAR.y} />
          <line x1={CAR.x - half * CAR.scale} y1={front} x2={centre} y2={CAR.y} />
          <line x1={CAR.x + half * CAR.scale} y1={front} x2={centre} y2={CAR.y} />
          <circle cx={centre} cy={CAR.y} r={4} className="fill-current" strokeDasharray="none" />
        </g>
      )}
    </g>
  );
}

/** The slope: the road's edges, dashed, and the ice under the rear wheels that stand on it. */
function SlopeRoad({ drive, way }: { drive: Drive; way: number }) {
  const { t } = useTranslation();
  const half = (drive.track_m / 2) * CAR.scale;
  const sides = [-1, 1].filter((s) => drive.ice === "both" || drive.ice === (s < 0 ? "left" : "right"));
  const dash = DASH_M * CAR.scale;
  return (
    <g>
      {[-1, 1].map((s) => (
        <line
          key={s}
          x1={CAR.x + s * 122}
          y1={-dash}
          x2={CAR.x + s * 122}
          y2={VIEW.height}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeWidth={3}
          strokeDasharray={`${dash / 2} ${dash / 2}`}
          strokeDashoffset={-((way % DASH_M) * CAR.scale)}
        />
      ))}
      {sides.map((s) => (
        <g key={s}>
          <rect
            x={CAR.x + s * half - 19}
            y={CAR.y - 22}
            width={38}
            height={46}
            rx={12}
            fill="currentColor"
            fillOpacity={0.15}
            stroke="currentColor"
            strokeOpacity={0.6}
          />
        </g>
      ))}
      {sides.length > 0 && (
        <text x={CAR.x + (sides.length === 2 ? 0 : sides[0] * half)} y={CAR.y + 42} {...WORDS}>
          {t("experiments.differential.play.ice_short")}
        </text>
      )}
    </g>
  );
}

/** What each rear wheel pushes the car with, an arrow beside it with its newtons. */
function Pushes({ drive, begun }: { drive: Drive; begun: Start }) {
  const locale = useLocale();
  const hue = useChartHue();
  const half = (drive.track_m / 2) * CAR.scale;
  return (
    <g>
      {([-1, 1] as const).map((s) => {
        const push = s < 0 ? begun.left_n : begun.right_n;
        const colour = hue(s < 0 ? HUES.left : HUES.right);
        const x = CAR.x + s * (half + 54);
        const tip = CAR.y - 6 - push * PUSH_SCALE;
        return (
          <g key={s}>
            {push > 0 && (
              <>
                <line x1={x} y1={CAR.y} x2={x} y2={tip} stroke={colour} strokeWidth={4} />
                <path d={`M${x - 6},${tip} L${x},${tip - 9} L${x + 6},${tip} Z`} fill={colour} />
              </>
            )}
            <text x={x} y={CAR.y + 20} {...WORDS}>
              {`${formatNumber(push, 0, locale)} N`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** What stands under the car: how far the wheels roll for ten metres of it, or what the slope asks. */
function RoadWords({ drive, bent, begun }: { drive: Drive; bent: Bend | null; begun: Start }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.differential.play.${key}`, o);
  const slope = 100 * drive.slope;
  const foot = bent
    ? p("per_ten")
    : p("asks", {
        slope: formatNumber(slope, Math.abs(slope - Math.round(slope)) < 1e-6 ? 0 : 1, locale),
        need: formatNumber(begun.need_n, 0, locale),
      });
  return (
    <g {...WORDS}>
      {/* Straight on, both tracks run up through these words: the halo keeps them legible. */}
      <text x={CAR.x} y={22} paintOrder="stroke" stroke="var(--bg-surface-2)" strokeWidth={5}>
        {p("above")}
      </text>
      <text x={CAR.x} y={VIEW.height - 10} paintOrder="stroke" stroke="var(--bg-surface-2)" strokeWidth={5}>
        {foot}
      </text>
      {bent &&
        ([-1, 1] as const).map((s) => (
          <text
            key={s}
            x={CAR.x + s * ((drive.track_m / 2) * CAR.scale + 44)}
            y={CAR.y + 28}
            paintOrder="stroke"
            stroke="var(--bg-surface-2)"
            strokeWidth={5}
          >
            {`${formatNumber(10 * (s < 0 ? bent.left_way : bent.right_way), 1, locale)} m`}
          </text>
        ))}
    </g>
  );
}

/**
 * The car from above, turning round its centre with the paint marks its rear
 * tyres leave, or on its slope with the ice and the pushes; beside it the gears
 * of its rear axle from behind, turning as fast as the wheels do.
 */
export function SceneView({ drive, bent, begun, angles, way }: SceneProps) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.differential.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* An <svg> of its own cuts the tracks off at the road's edge, before the gears. */}
      <svg x={0} y={0} width={VIEW.road} height={VIEW.height}>
        {bent ? <BendRoad drive={drive} bent={bent} angles={angles} /> : <SlopeRoad drive={drive} way={way} />}
        <CarFromAbove drive={drive} angles={angles} bent={bent} />
        {!bent && <Pushes drive={drive} begun={begun} />}
        <RoadWords drive={drive} bent={bent} begun={begun} />
      </svg>
      <line x1={VIEW.road} y1={12} x2={VIEW.road} y2={VIEW.height - 12} stroke="currentColor" strokeOpacity={0.3} />
      <g transform={`translate(${(VIEW.road + VIEW.width) / 2},150)`}>
        <GearTrain angles={angles} turning={bent ?? begun} />
      </g>
    </svg>
  );
}

export interface SceneProps {
  drive: Drive;
  /** The bend, or null on the slope. */
  bent: Bend | null;
  begun: Start;
  angles: Angles;
  /** How far the car has come, metres. */
  way: number;
}

/** The trick's three moments: how far the left rim, the pin and the right rim go. */
const MOMENTS = [
  { key: "straight", left: 1, right: 1 },
  { key: "bend", left: 1.1, right: 0.9 },
  { key: "held", left: 2, right: 0 },
] as const;
const RACK = { width: 360, height: 190, panel: 120, base: 140, unit: 44, gap: 30, r: 17 };

/** One moment: the two rims as toothed bars, the small gear between them, and how far each goes. */
function Moment({ at, left, right, name }: { at: number; left: number; right: number; name: string }) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = (at + 0.5) * RACK.panel;
  const pin = (left + right) / 2;
  const bars = [
    { x: x - RACK.gap, way: left, colour: hue(HUES.left) },
    { x, way: pin, colour: hue(HUES.cage) },
    { x: x + RACK.gap, way: right, colour: hue(HUES.right) },
  ];
  const spin = (left - right) * 40;
  return (
    <g>
      <circle cx={x} cy={RACK.base} r={RACK.r} fill="none" stroke={hue(HUES.cage)} strokeWidth={2} />
      {Array.from({ length: 10 }, (_, k) => (k * Math.PI) / 5 + (spin * Math.PI) / 180).map((a, k) => (
        <line
          key={k}
          x1={x + RACK.r * Math.cos(a)}
          y1={RACK.base + RACK.r * Math.sin(a)}
          x2={x + (RACK.r + 5) * Math.cos(a)}
          y2={RACK.base + (RACK.r + 5) * Math.sin(a)}
          stroke={hue(HUES.cage)}
          strokeWidth={2}
        />
      ))}
      {bars.map((bar, k) => {
        const tip = RACK.base - bar.way * RACK.unit;
        return (
          <g key={k}>
            <circle cx={bar.x} cy={RACK.base} r={3} fill={bar.colour} />
            {bar.way > 0 && (
              <>
                <line x1={bar.x} y1={RACK.base} x2={bar.x} y2={tip} stroke={bar.colour} strokeWidth={3} />
                <path d={`M${bar.x - 5},${tip} L${bar.x},${tip - 8} L${bar.x + 5},${tip} Z`} fill={bar.colour} />
              </>
            )}
            <text x={bar.x} y={tip - 13} fontSize={11} textAnchor="middle" className="fill-current">
              {formatNumber(bar.way, 1, locale)}
            </text>
          </g>
        );
      })}
      <text x={x} y={RACK.height - 10} fontSize={11} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Why the cage is the average: the small gear between the two rims, straight on, in the bend, one wheel held. */
export function SmallGearView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RACK.width} ${RACK.height}`}
      role="img"
      aria-label={t("experiments.differential.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MOMENTS.map((m, k) => (
        <Moment key={m.key} at={k} left={m.left} right={m.right} name={t(`experiments.differential.trick.${m.key}`)} />
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 200, left: 36, right: 346, base: 166, top: 26, most: 50 };

/** The steepest slope against the grip under one wheel, the other on dry asphalt: open and locked. */
export function ClimbChart({ drive }: { drive: Drive }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (mu: number) => CHART.left + (mu / MU_DRY) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - ((100 * share) / CHART.most) * (CHART.base - CHART.top);
  const at = (mu_ice: number) => start({ ...drive, ice: "left", mu_ice });
  const [low, high, now] = [at(0.01), at(MU_DRY), at(drive.mu_ice)];
  const lines = [
    { key: "locked", from: low.steepest_locked, to: high.steepest_locked, dot: now.steepest_locked, dy: -12 },
    { key: "open", from: low.steepest_open, to: high.steepest_open, dot: now.steepest_open, dy: 18 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.differential.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CHART.left},${CHART.top} L${CHART.left},${CHART.base} L${CHART.right},${CHART.base}`}
        fill="none"
        stroke="currentColor"
      />
      {lines.map((line) => {
        const colour = hue(line.key === "open" ? HUES.left : HUES.cage);
        const middle = 0.45;
        const between = line.from + ((line.to - line.from) * middle) / MU_DRY;
        return (
          <g key={line.key}>
            <line x1={x(0.01)} y1={y(line.from)} x2={x(MU_DRY)} y2={y(line.to)} stroke={colour} strokeWidth={2.5} />
            <circle cx={x(drive.mu_ice)} cy={y(line.dot)} r={4.5} fill={colour} />
            <text x={x(middle)} y={y(between) + line.dy} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.differential.play.axle_${line.key}`)}
            </text>
          </g>
        );
      })}
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {t("experiments.differential.chart.slope")}
        </text>
        {[0, 25, 50].map((v) => (
          <text key={v} x={CHART.left - 5} y={y(v / 100) + 4} textAnchor="end">
            {v}
          </text>
        ))}
        {[0.1, 0.9].map((mu) => (
          <text key={mu} x={x(mu)} y={CHART.base + 14} textAnchor={mu > 0.5 ? "end" : "middle"}>
            {formatNumber(mu, 1, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 8} textAnchor="middle">
          {t("experiments.differential.chart.grip")}
        </text>
      </g>
    </svg>
  );
}
