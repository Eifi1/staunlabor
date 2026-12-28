/**
 * The drawings of throttle in the air: `SceneView`, `CloseView`, `TrickView`.
 *
 * The page (`motojump-page.tsx`) holds the state and the play, `motojump-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/motojump.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, moment, type Jump, type JumpFigures, type Moment } from "./simulate/motojump";
import { STAGE, VIEW_FRAME } from "./stage";

const WHEEL_HUE = 1;
const SLOPE_HUE = 2;
const BRAKE_HUE = 3;

/** The drawn machine, m from its centre of mass: the axles, a wheel, and how far under the centre the tyres touch. */
const AXLE = { x: 0.72, y: -0.4 };
const TYRE = 0.3;
const UNDER = 0.7;
/** The wheel's mark turns this many times slower than the wheel: at its real pace it would flicker. */
const SLOWED = 8;

const radians = (deg: number) => (deg * Math.PI) / 180;

/** A point `x` along and `y` across a line that climbs by `deg`. */
const tilted = (x: number, y: number, deg: number) => {
  const [c, s] = [Math.cos(radians(deg)), Math.sin(radians(deg))];
  return { x: x * c - y * s, y: x * s + y * c };
};

interface Placed {
  x: number;
  y: number;
  /** Units of the drawing a metre. */
  scale: number;
  pitch: number;
}

/** The machine without its rider, thin and pale: where it was before. */
function Ghost({ x, y, scale, pitch }: Placed) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${-pitch}) scale(${scale} ${-scale})`}
      fill="none"
      stroke="currentColor"
      strokeOpacity={0.4}
      strokeWidth={0.07}
    >
      <circle cx={-AXLE.x} cy={AXLE.y} r={TYRE} />
      <circle cx={AXLE.x} cy={AXLE.y} r={TYRE} />
      <path d="M-0.72,-0.4 L-0.1,-0.25 L0.42,0.35 L0.72,-0.4 M-0.8,0.3 L0.42,0.35" />
    </g>
  );
}

/** The machine from the side with its rider standing on the pegs, a sketch; the rear wheel coloured, with a mark that shows it turning. */
function Bike({ x, y, scale, pitch, turned }: Placed & { turned: number }) {
  const hue = useChartHue();
  const mark = -turned / SLOWED;
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${-pitch}) scale(${scale} ${-scale})`}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <circle cx={AXLE.x} cy={AXLE.y} r={TYRE - 0.04} strokeWidth={0.08} />
      <circle cx={-AXLE.x} cy={AXLE.y} r={TYRE - 0.04} strokeWidth={0.08} stroke={hue(WHEEL_HUE)} />
      {/* The mark is drawn in the turned frame of the bike, so the bike's own tilt comes off it. */}
      <line
        x1={-AXLE.x}
        y1={AXLE.y}
        x2={-AXLE.x + (TYRE - 0.08) * Math.cos(mark - radians(pitch))}
        y2={AXLE.y + (TYRE - 0.08) * Math.sin(mark - radians(pitch))}
        strokeWidth={0.07}
        stroke={hue(WHEEL_HUE)}
      />
      {/* Swing arm, fork, frame and seat, mudguards, the engine. */}
      <path d="M-0.72,-0.4 L-0.1,-0.25 M0.72,-0.4 L0.42,0.35 L0.36,0.5" strokeWidth={0.07} />
      <path d="M-0.1,-0.25 L0.42,0.3 M-0.85,0.32 L-0.3,0.24 L0.2,0.3 L0.42,0.3" strokeWidth={0.09} />
      <path d="M0.45,0.05 L0.95,-0.02" strokeWidth={0.05} />
      <path d="M-0.12,-0.3 L0.22,-0.3 L0.26,0 L-0.02,0.08 Z" strokeWidth={0.04} className="fill-current" />
      {/* The rider: leg, trunk, arm and head. */}
      <path d="M-0.12,-0.2 L0.12,0.28 L-0.3,0.52 L0.05,0.98 L0.18,0.68 L0.36,0.52" strokeWidth={0.12} />
      <circle cx={0.16} cy={1.17} r={0.14} strokeWidth={0.02} className="fill-current" />
    </g>
  );
}

/** The scene in its own units, and the metres kept free: at either side, over the highest point, and under the lip, where the ground lies. */
const SCENE = { width: 600, height: 300, side: 3.4, over: 1.7, under: 2, bar: 26 };
/** The path is drawn from this many points; the machine again at most this often, and no closer than this, m. */
const POINTS = 80;
const GHOSTS = 5;
const GHOST_M = 2.8;

type At = (point: { x: number; y: number }) => { x: number; y: number };

/** The scale at which the whole jump fits, and where a point of it is drawn; the centre of mass at the lip is nought. */
function layoutOf(shown: JumpFigures): { scale: number; at: At } {
  const high = SCENE.height - SCENE.bar;
  const tall = shown.peak_m + SCENE.over + SCENE.under;
  const scale = Math.min(SCENE.width / (shown.range_m + 2 * SCENE.side), high / tall);
  const x0 = (SCENE.width - scale * shown.range_m) / 2;
  const y0 = high / 2 + scale * (tall / 2 - SCENE.under);
  return { scale, at: ({ x, y }) => ({ x: x0 + scale * x, y: y0 - scale * y }) };
}

/** The ground: the ramp up to its lip, a dip, and the landing that falls away; the lip is where the rear tyre leaves it. */
function groundOf(jump: Jump, shown: JumpFigures, at: At): string {
  const lip = tilted(-AXLE.x, -UNDER, jump.ramp_deg);
  const start = tilted(-8, -UNDER, jump.ramp_deg);
  // The landing's top a metre before the touch; nearer where the slope is steeper than the path, which would run through the hill, and on
  // so short a hop that it would stand in the ramp.
  const slope = radians(jump.slope_deg);
  const room = (lip.x + 0.1 - shown.range_m + UNDER * Math.sin(slope)) / Math.cos(slope);
  const near = -1 + 0.85 * Math.min(1, Math.max(0, (jump.slope_deg - jump.ramp_deg + 5) / 20));
  const landing = (along: number) => {
    const p = tilted(along, -UNDER, -jump.slope_deg);
    return { x: shown.range_m + p.x, y: p.y };
  };
  const top = landing(Math.max(near, room));
  const dip = -SCENE.under;
  const points = [start, lip, { x: lip.x, y: dip }, { x: top.x, y: dip }, top, landing(8)].map(at);
  const deep = SCENE.height + 400;
  return [{ x: points[0].x, y: deep }, ...points, { x: points[5].x, y: deep }]
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
}

/**
 * The jump from the side, to scale: the ramp, the path of the centre of mass (dashed), the landing's slope, the machine now and, thin, at
 * places it has passed.
 */
export function SceneView({ jump, shown, clock }: { jump: Jump; shown: JumpFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { scale, at } = layoutOf(shown);
  const placed = (time: number) => {
    // A share of the flight may round to a hair past its end.
    const m = moment(jump, Math.min(time, shown.flight_s));
    return { m, ...at({ x: m.x_m, y: m.y_m }), scale, pitch: m.pitch_deg };
  };
  const path = Array.from({ length: POINTS + 1 }, (_, i) => placed((shown.flight_s * i) / POINTS));
  const ghosts = Math.min(GHOSTS, Math.floor(shown.range_m / GHOST_M));
  const passed = Array.from({ length: ghosts }, (_, k) => (shown.flight_s * k) / ghosts).filter((time) => time < clock);
  const { m, ...now } = placed(clock);
  const right = SCENE.width - 16;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.motojump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={groundOf(jump, shown, at)} fill="currentColor" fillOpacity={0.22} />
      <polyline
        points={path.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(SLOPE_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      {passed.map((time) => {
        const { x, y, pitch } = placed(time);
        return <Ghost key={time} x={x} y={y} scale={scale} pitch={pitch} />;
      })}
      <Bike {...now} turned={m.turned_rad} />
      <path d={`M${right - 2 * scale},${SCENE.height - 14} v6 H${right} v-6`} fill="none" stroke="currentColor" />
      <text x={right - 2 * scale - 8} y={SCENE.height - 7} fontSize={16} textAnchor="end" className="fill-current">
        {"2\u00a0m"}
      </text>
    </svg>
  );
}

const CLOSE = { width: 340, height: 312, cx: 170, cy: 108, scale: 66, axis: 226, half: 104, bars: 236, row: 24 };

/** An arrow round a centre, from the angle `from` on by `span` degrees, counterclockwise where positive. */
function ArcArrow(a: { cx: number; cy: number; r: number; from: number; span: number; hue: string }) {
  const on = (deg: number, r = a.r) => ({
    x: a.cx + r * Math.cos(radians(deg)),
    y: a.cy - r * Math.sin(radians(deg)),
  });
  const [start, end] = [on(a.from), on(a.from + a.span)];
  const back = a.from + a.span - Math.sign(a.span) * (600 / a.r);
  const [tip, inner, outer] = [end, on(back, a.r - 5), on(back, a.r + 5)];
  return (
    <g>
      <path
        d={`M${start.x},${start.y} A${a.r},${a.r} 0 0 ${a.span > 0 ? 0 : 1} ${end.x},${end.y}`}
        fill="none"
        stroke={a.hue}
        strokeWidth={2.5}
      />
      <polygon points={`${tip.x},${tip.y} ${inner.x},${inner.y} ${outer.x},${outer.y}`} fill={a.hue} />
    </g>
  );
}

/** Whether the torque is at work at `clock`: −1 for the brake, 1 for the throttle, nought for neither. */
function pushAt(jump: Jump, shown: JumpFigures, clock: number): number {
  const at = clock >= jump.at_s && clock < jump.at_s + shown.spin_s;
  return at ? (jump.action === "brake" ? -1 : 1) : 0;
}

/** Three bars from one middle: the wheel's angular momentum, the bike's, and the two together, which stay as they are. */
function MomentumBars({ jump, shown, now }: { jump: Jump; shown: JumpFigures; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.motojump.close.${key}`);
  // The longest bar of the whole flight fills its side: the turnings only ever run from their start to their end.
  const ends = [moment(jump, 0), moment(jump, shown.flight_s)];
  const most = Math.max(Math.abs(shown.total_nms), ...ends.flatMap((m) => [m.wheel_nms, Math.abs(m.body_nms)]));
  const rows = [
    { key: "wheel", value: now.wheel_nms, fill: hue(WHEEL_HUE) },
    { key: "bike", value: now.body_nms, fill: "currentColor" },
    { key: "both", value: shown.total_nms, fill: hue(BRAKE_HUE) },
  ];
  return (
    <g>
      <text x={CLOSE.axis - 6} y={CLOSE.bars - 6} fontSize={10.5} textAnchor="end" className="fill-current">
        {`← ${words("up")}`}
      </text>
      <text x={CLOSE.axis + 6} y={CLOSE.bars - 6} fontSize={10.5} className="fill-current">
        {`${words("down")} →`}
      </text>
      {rows.map(({ key, value, fill }, i) => {
        const long = (CLOSE.half * Math.abs(value)) / most;
        const top = CLOSE.bars + i * CLOSE.row;
        return (
          <g key={key}>
            <text x={8} y={top + 13} fontSize={10.5} className="fill-current">
              {words(key)}
            </text>
            <rect x={value < 0 ? CLOSE.axis - long : CLOSE.axis} y={top + 3} width={long} height={13} fill={fill} />
          </g>
        );
      })}
      <line
        x1={CLOSE.axis}
        x2={CLOSE.axis}
        y1={CLOSE.bars}
        y2={CLOSE.bars + 3 * CLOSE.row - 4}
        stroke="currentColor"
        strokeWidth={1.2}
      />
    </g>
  );
}

/**
 * The machine near to, as somebody sees it who flies along: its tilt against the horizontal (dashed) and against the landing's slope, two
 * arrows while engine or brake is at work, the wheel's and the bike's, always opposed; under it the angular momentum of both.
 */
export function CloseView({ jump, shown, clock }: { jump: Jump; shown: JumpFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = moment(jump, clock);
  const push = pushAt(jump, shown, clock);
  const rear = tilted(-AXLE.x, AXLE.y, now.pitch_deg);
  const reach = 150;
  const fall = reach * Math.tan(radians(jump.slope_deg));
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.motojump.view_close")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={CLOSE.cx - reach}
        x2={CLOSE.cx + reach}
        y1={CLOSE.cy}
        y2={CLOSE.cy}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 5"
      />
      {/* The slope as far as the drawing's upper part goes. */}
      <line
        x1={CLOSE.cx - reach * Math.min(1, 100 / Math.max(fall, 1))}
        y1={CLOSE.cy - Math.min(fall, 100)}
        x2={CLOSE.cx + reach * Math.min(1, 100 / Math.max(fall, 1))}
        y2={CLOSE.cy + Math.min(fall, 100)}
        stroke={hue(SLOPE_HUE)}
        strokeWidth={2}
      />
      <Bike x={CLOSE.cx} y={CLOSE.cy} scale={CLOSE.scale} pitch={now.pitch_deg} turned={now.turned_rad} />
      {push !== 0 && (
        <>
          <ArcArrow
            cx={CLOSE.cx + CLOSE.scale * rear.x}
            cy={CLOSE.cy - CLOSE.scale * rear.y}
            r={29}
            from={push > 0 ? 160 : 20}
            span={-140 * push}
            hue={hue(WHEEL_HUE)}
          />
          <ArcArrow cx={CLOSE.cx} cy={CLOSE.cy} r={94} from={push > 0 ? 10 : 170} span={60 * push} hue="currentColor" />
        </>
      )}
      <MomentumBars jump={jump} shown={shown} now={now} />
    </svg>
  );
}

/** The trick's chart in its own units; a line of its scale every so many degrees. */
const CHART = { width: 340, height: 230, left: 44, right: 328, top: 30, base: 184, step: 20 };

/**
 * The nose at the landing over the moment at which the rider acts, for the page's jump: throttle, brake (dashed), nothing at all, the
 * landing's slope, and a dot where throttle meets it.
 */
export function TrickView({ jump }: { jump: Jump }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.motojump.trick.${key}`);
  const throttle: Jump = { ...jump, action: "throttle" };
  const { flight_s: flight, untouched_deg: untouched } = figures(jump);
  const curve = (action: Jump["action"]) =>
    Array.from({ length: 41 }, (_, i) => (flight * i) / 40).map((at_s) => ({
      at_s,
      land: figures({ ...jump, action, at_s }).land_deg,
    }));
  const [gas, brake] = [curve("throttle"), curve("brake")];
  const lands = [...gas, ...brake].map(({ land }) => land);
  const low = CHART.step * Math.floor(Math.min(...lands, -jump.slope_deg) / CHART.step);
  const high = CHART.step * Math.ceil(Math.max(...lands, 0) / CHART.step);
  const x = (s: number) => CHART.left + (s / flight) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - ((deg - low) / (high - low)) * (CHART.base - CHART.top);
  const line = (points: typeof gas) => points.map((p) => `${x(p.at_s).toFixed(1)},${y(p.land).toFixed(1)}`).join(" ");
  const fits = figures(throttle).match_s;
  const level = (deg: number) => ({ x1: CHART.left, x2: CHART.right, y1: y(deg), y2: y(deg) });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.motojump.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {Array.from({ length: (high - low) / CHART.step + 1 }, (_, i) => low + i * CHART.step).map((deg) => (
        <text key={deg} x={CHART.left - 6} y={y(deg) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text x={6} y={16} fontSize={10.5} className="fill-current">
        {words("axis")}
      </text>
      {[0, 0.4, 0.8, 1.2].map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 15} fontSize={10.5} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 32} fontSize={10.5} textAnchor="end" className="fill-current">
        {words("moment")}
      </text>
      <line {...level(untouched)} stroke="currentColor" strokeDasharray="2 4" />
      <line {...level(-jump.slope_deg)} stroke={hue(SLOPE_HUE)} strokeWidth={1.8} />
      <polyline points={line(gas)} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={2.2} />
      <polyline points={line(brake)} fill="none" stroke={hue(BRAKE_HUE)} strokeWidth={2.2} strokeDasharray="6 4" />
      {fits !== null && <circle cx={x(fits)} cy={y(-jump.slope_deg)} r={4.5} fill={hue(WHEEL_HUE)} />}
      <text x={x(0.32)} y={y(2)} fontSize={10.5} className="fill-current">
        {words("throttle")}
      </text>
      <text x={CHART.left + 6} y={y(-jump.slope_deg) + 12} fontSize={10.5} className="fill-current">
        {words("slope")}
      </text>
      <text x={CHART.left + 6} y={y(untouched) + 12} fontSize={10.5} className="fill-current">
        {words("nothing")}
      </text>
      <text x={x(0.45)} y={y(-67)} fontSize={10.5} className="fill-current">
        {words("brake")}
      </text>
    </svg>
  );
}
