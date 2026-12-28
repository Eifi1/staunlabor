/**
 * The drawings of the board that sticks to the feet: `SceneView`, `HeightsView`, `TrickView`.
 *
 * The page (`ollie-page.tsx`) holds the state and the play, `ollie-sections.tsx` the text below it, and this file the drawings. Each view's
 * own comment says what it shows. Every height and every tilt from the strike on is the port's (`simulate/ollie.ts`); the run-up to the
 * strike and the rider's body are sketches.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BASE_M,
  DROP_M,
  FLAT_M,
  TAIL_DEG,
  TAIL_M,
  TRUCK_M,
  WHEEL_M,
  figures,
  moment,
  type Moment,
  type Ollie,
  type OllieFigures,
} from "./simulate/ollie";
import { STAGE, VIEW_FRAME } from "./stage";

const BOARD_HUE = 1;
const GROUND_HUE = 2;
const GRIP_HUE = 3;

/** The drawn run-up: this long before the strike the board still rolls flat, and the rider is this much deeper, s and m. */
export const RUN_UP_S = 0.15;
const CROUCH_M = 0.15;
/** The blow's arrow stands this long after the strike, s: the blow itself has no length. */
const BLOW_S = 0.03;

/** The scene in its own units: units a metre, the rider's middle, the ground, the ruler and its highest mark, cm. */
const SCENE = { width: 360, height: 400, scale: 150, x: 205, ground: 376, ruler: 40, marks: 120 };
/** The drawn rider, m: from the centre of mass down to the hip, each half of a leg, up to the shoulders and to the head. */
const BODY = { hip: 0.08, limb: 0.545, shoulders: 0.4, head: 0.6, skull: 0.1, arm: 0.42 };
/** The rear foot stands on the bend of the tail; between strike and catch it is drawn this far over the deck, m. */
const REAR_M = FLAT_M / 2;
const LIFTED_M = 0.12;
/** Feet that do not press leave the board within this time, s, and hang this far apart from the middle and below the centre of mass, m. */
const LOOSE = { within: 0.08, apart: 0.2, below: 1 };
/** An arrow's length for each newton, in the scene's units. */
const NEWTON = 1.5;

interface Point {
  x: number;
  y: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const at = ({ x, y }: Point): Point => ({ x: SCENE.x + SCENE.scale * x, y: SCENE.ground - SCENE.scale * y });
const spot = (p: Point) => {
  const { x, y } = at(p);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
};
const line = (...points: Point[]) => points.map(spot).join(" ");

/** A point of the board, `along` it from its middle and `over` its deck, m, for a board tilted by `tilt` with its centre of mass `high` up. */
const onBoard = (tilt: number, high: number) => (along: number, over: number) => ({
  x: along * Math.cos(tilt) - (over + DROP_M) * Math.sin(tilt),
  y: high + along * Math.sin(tilt) + (over + DROP_M) * Math.cos(tilt),
});

/** Board and rider at `clock`; before the strike the run-up, drawn: the board about its rear wheels, the rider rising out of his crouch. */
export function placed(ollie: Ollie, clock: number): Moment {
  if (clock >= 0) return moment(ollie, clock);
  const strike = moment(ollie, 0);
  const share = Math.max(0, 1 + clock / RUN_UP_S);
  const tilt = radians(strike.tilt_deg * share ** 2);
  return {
    tilt_deg: strike.tilt_deg * share ** 2,
    height_m: WHEEL_M + (BASE_M / 2) * Math.sin(tilt) + (TRUCK_M - DROP_M) * Math.cos(tilt),
    rider_m: strike.rider_m - CROUCH_M * (1 - share ** 2),
  };
}

/** The knee between hip and foot, bent towards `side`; where the leg is too short, the foot hangs at its end. */
function legOf(hip: Point, foot: Point, side: number): [Point, Point] {
  const [dx, dy] = [foot.x - hip.x, foot.y - hip.y];
  const long = Math.max(0.01, Math.hypot(dx, dy));
  const reach = Math.min(long, 2 * BODY.limb);
  const out = side * Math.sqrt(BODY.limb ** 2 - (reach / 2) ** 2);
  const [ux, uy] = [dx / long, dy / long];
  return [
    { x: hip.x + (ux * reach) / 2 - uy * out, y: hip.y + (uy * reach) / 2 + ux * out },
    { x: hip.x + ux * reach, y: hip.y + uy * reach },
  ];
}

/** The rider: a head, a trunk, two arms and two legs, over a dot for the centre of mass. */
function Rider({ high, front, rear }: { high: number; front: Point; rear: Point }) {
  const hip = { x: 0, y: high - BODY.hip };
  const shoulders = { x: 0.04, y: high + BODY.shoulders };
  const [frontKnee, frontFoot] = legOf(hip, front, 1);
  const [rearKnee, rearFoot] = legOf(hip, rear, -1);
  const head = at({ x: 0.06, y: high + BODY.head });
  const middle = at({ x: 0, y: high });
  return (
    <g fill="none" stroke="currentColor" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
      <polyline points={line(hip, rearKnee, rearFoot)} strokeOpacity={0.55} />
      <polyline points={line(hip, frontKnee, frontFoot)} strokeOpacity={0.8} />
      <polyline points={line(hip, shoulders)} strokeWidth={13} strokeOpacity={0.8} />
      <polyline
        points={line({ x: shoulders.x - BODY.arm, y: shoulders.y - 0.12 }, shoulders, {
          x: shoulders.x + BODY.arm,
          y: shoulders.y - 0.08,
        })}
        strokeWidth={6}
        strokeOpacity={0.55}
      />
      <circle
        cx={head.x}
        cy={head.y}
        r={SCENE.scale * BODY.skull}
        fill="currentColor"
        fillOpacity={0.8}
        stroke="none"
      />
      <circle cx={middle.x} cy={middle.y} r={4} fill="var(--bg-surface-2)" strokeWidth={2} />
    </g>
  );
}

/** The board from the side: the deck with its bent ends, the axles and the wheels. */
function Board({ tilt, high }: { tilt: number; high: number }) {
  const hue = useChartHue();
  const p = onBoard(tilt, high);
  const end = FLAT_M / 2 + TAIL_M * Math.cos(radians(TAIL_DEG));
  const rise = TAIL_M * Math.sin(radians(TAIL_DEG));
  return (
    <g fill="none" stroke={hue(BOARD_HUE)} strokeLinecap="round" strokeLinejoin="round">
      {[-1, 1].map((side) => {
        const axle = p((side * BASE_M) / 2, -TRUCK_M);
        const wheel = at(axle);
        return (
          <g key={side}>
            <polyline points={line(p((side * BASE_M) / 2, 0), axle)} strokeWidth={4} />
            <circle cx={wheel.x} cy={wheel.y} r={SCENE.scale * WHEEL_M} className="fill-current" stroke="none" />
          </g>
        );
      })}
      <polyline points={line(p(-end, rise), p(-FLAT_M / 2, 0), p(FLAT_M / 2, 0), p(end, rise))} strokeWidth={4.5} />
    </g>
  );
}

/** An arrow between two places of the drawing. */
function Arrow({ from, to, hue }: { from: Point; to: Point; hue: string }) {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  if (long < 1) return null;
  const head = Math.min(9, long);
  const [ux, uy] = [(to.x - from.x) / long, (to.y - from.y) / long];
  const neck = { x: to.x - ux * head, y: to.y - uy * head };
  const side = head * 0.5;
  return (
    <g stroke="none" fill={hue}>
      <line x1={from.x} y1={from.y} x2={neck.x} y2={neck.y} stroke={hue} strokeWidth={3.5} />
      <polygon
        points={`${to.x},${to.y} ${neck.x - uy * side},${neck.y + ux * side} ${neck.x + uy * side},${neck.y - ux * side}`}
      />
    </g>
  );
}

/** What the front foot does to the board: it presses at right angles to the deck and drags towards the nose. */
function FootArrows({ ollie, tilt, foot }: { ollie: Ollie; tilt: number; foot: Point }) {
  const hue = useChartHue();
  const tip = at(foot);
  const [down, drag] = [NEWTON * ollie.foot_n, NEWTON * ollie.foot_n * ollie.grip];
  return (
    <>
      <Arrow
        from={{ x: tip.x - down * Math.sin(tilt), y: tip.y - down * Math.cos(tilt) }}
        to={tip}
        hue={hue(GROUND_HUE)}
      />
      <Arrow
        from={tip}
        to={{ x: tip.x + drag * Math.cos(tilt), y: tip.y - drag * Math.sin(tilt) }}
        hue={hue(GRIP_HUE)}
      />
    </>
  );
}

/** A ruler beside the scene: the height of the wheels over the ground, a mark every 20 cm. */
function Ruler({ level }: { level: number | null }) {
  const locale = useLocale();
  const marks = Array.from({ length: SCENE.marks / 20 + 1 }, (_, i) => 20 * i);
  const y = (cm: number) => SCENE.ground - (SCENE.scale * cm) / 100;
  return (
    <g>
      <line x1={SCENE.ruler} x2={SCENE.ruler} y1={y(0)} y2={y(SCENE.marks)} stroke="currentColor" />
      {marks.map((cm) => (
        <g key={cm}>
          <line x1={SCENE.ruler - 5} x2={SCENE.ruler} y1={y(cm)} y2={y(cm)} stroke="currentColor" />
          <text x={SCENE.ruler - 9} y={y(cm) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SCENE.ruler - 9} y={y(SCENE.marks) - 12} fontSize={12} textAnchor="end" className="fill-current">
        cm
      </text>
      {level !== null && (
        <line
          x1={SCENE.ruler}
          x2={SCENE.x + 95}
          y1={y(100 * level)}
          y2={y(100 * level)}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
        />
      )}
    </g>
  );
}

/**
 * The jump from the side, to scale, as somebody sees it who rides along: the board, the rider with a dot for his centre of mass, the ground's
 * blow at the tail, the two forces of the front foot; from the moment the board is level a dashed line under its wheels.
 */
export function SceneView({ ollie, shown, clock }: { ollie: Ollie; shown: OllieFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = placed(ollie, clock);
  const tilt = radians(now.tilt_deg);
  const p = onBoard(tilt, now.height_m);
  const until = shown.level_s ?? shown.down_s;
  const pressing = clock >= 0 && clock < until;
  const press = p(ollie.foot_m, 0);
  // The rear foot, off the deck between the strike and the catch.
  const lifted = pressing ? LIFTED_M * Math.sin((Math.PI * clock) / until) : 0;
  const catching = p(-REAR_M, 0);
  // Without a front foot that presses, both feet come off the board after the strike.
  const loose = ollie.foot_n === 0 ? Math.min(1, Math.max(0, clock / LOOSE.within)) : 0;
  const hung = (foot: Point, side: number): Point => ({
    x: foot.x + loose * (side * LOOSE.apart - foot.x),
    y: foot.y + loose * (Math.max(0.03, now.rider_m - LOOSE.below) - foot.y),
  });
  const tail = at(p(-FLAT_M / 2 - TAIL_M * Math.cos(radians(TAIL_DEG)), TAIL_M * Math.sin(radians(TAIL_DEG))));
  const level = shown.level_s !== null && clock >= shown.level_s ? shown.level_m : null;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ollie.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={SCENE.ground}
        width={SCENE.width}
        height={SCENE.height - SCENE.ground}
        fill="currentColor"
        fillOpacity={0.2}
      />
      <Ruler level={level} />
      <Rider high={now.rider_m} front={hung(press, 1)} rear={hung({ x: catching.x, y: catching.y + lifted }, -1)} />
      <Board tilt={tilt} high={now.height_m} />
      {pressing && <FootArrows ollie={ollie} tilt={tilt} foot={press} />}
      {clock >= 0 && clock < BLOW_S && (
        <Arrow
          from={{ x: tail.x - 14, y: SCENE.ground }}
          to={{ x: tail.x - 14, y: SCENE.ground - 70 }}
          hue={hue(GROUND_HUE)}
        />
      )}
    </svg>
  );
}

/** The charts in their own units. */
const CHART = { width: 340, height: 220, left: 40, right: 326, top: 44, base: 176 };
const POINTS = 60;

/** A chart's frame: its axis upwards in centimetres from naught to `high`, what it shows over it and what runs along its foot. */
function Frame({ high, label, foot }: { high: number; label: string; foot: string }) {
  const locale = useLocale();
  const step = high > 80 ? 40 : 20;
  const marks = Array.from({ length: Math.floor(high / step) + 1 }, (_, i) => step * i);
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map((cm) => (
        <text
          key={cm}
          x={CHART.left - 6}
          y={CHART.base - (cm / high) * (CHART.base - CHART.top) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <text x={6} y={15} fontSize={11} className="fill-current">
        {label}
      </text>
      <text x={CHART.right} y={CHART.base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {foot}
      </text>
    </g>
  );
}

/** A curve's sample and its name, in the row over the chart. */
function Key({
  x,
  stroke,
  dashed = false,
  children,
}: {
  x: number;
  stroke: string;
  dashed?: boolean;
  children: string;
}) {
  return (
    <g>
      <line
        x1={x}
        x2={x + 22}
        y1={30}
        y2={30}
        stroke={stroke}
        strokeWidth={2.5}
        strokeDasharray={dashed ? "5 4" : undefined}
      />
      <text x={x + 28} y={34} fontSize={11} className="fill-current">
        {children}
      </text>
    </g>
  );
}

/**
 * Two heights over the time since the strike: how far the board's centre of mass has risen over where it rides, and the rider's (dashed)
 * over where he let go; the moment the board is level, and two dots now.
 */
export function HeightsView({ ollie, shown, clock }: { ollie: Ollie; shown: OllieFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.ollie.heights.${key}`);
  const rest = WHEEL_M + TRUCK_M - DROP_M;
  const left = moment(ollie, 0).rider_m;
  const end = shown.down_s;
  const rises = (s: number) => {
    const now = moment(ollie, s);
    return { board: 100 * (now.height_m - rest), rider: 100 * (now.rider_m - left) };
  };
  const curve = Array.from({ length: POINTS + 1 }, (_, i) => (end * i) / POINTS).map((s) => ({ s, ...rises(s) }));
  const high = 20 * Math.ceil(Math.max(20, ...curve.flatMap(({ board, rider }) => [board, rider])) / 20);
  const x = (s: number) => CHART.left + (s / end) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / high) * (CHART.base - CHART.top);
  const path = (key: "board" | "rider") => curve.map((c) => `${x(c.s).toFixed(1)},${y(c[key]).toFixed(1)}`).join(" ");
  const now = Math.min(Math.max(clock, 0), end);
  const dots = rises(now);
  const step = end > 0.45 ? 0.2 : 0.1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ollie.view_heights")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Frame high={high} label={words("axis")} foot={words("time")} />
      <Key x={CHART.left} stroke={hue(BOARD_HUE)}>
        {words("board")}
      </Key>
      <Key x={CHART.left + 140} stroke="currentColor" dashed>
        {words("rider")}
      </Key>
      {Array.from({ length: Math.floor(end / step + 1e-9) + 1 }, (_, i) => i * step).map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      {shown.level_s !== null && (
        <line
          x1={x(shown.level_s)}
          x2={x(shown.level_s)}
          y1={CHART.top}
          y2={CHART.base}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="2 4"
        />
      )}
      <polyline points={path("rider")} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
      <polyline points={path("board")} fill="none" stroke={hue(BOARD_HUE)} strokeWidth={2.5} />
      <circle cx={x(now)} cy={y(dots.rider)} r={4} className="fill-current" />
      <circle cx={x(now)} cy={y(dots.board)} r={4.5} fill={hue(BOARD_HUE)} />
    </svg>
  );
}

/** The trick's chart: the front foot's forces it tries, N. */
const FORCES = { most: 60, step: 0.5 };

/**
 * How high the board is once level, over the front foot's force, for the page's strike: with grip tape and with none at all (dashed). To the
 * left of where a curve begins the board comes down before it is level.
 */
export function TrickView({ ollie }: { ollie: Ollie }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.ollie.trick.${key}`);
  const curve = (grip: number) =>
    Array.from({ length: FORCES.most / FORCES.step + 1 }, (_, i) => i * FORCES.step)
      .map((foot_n) => ({ foot_n, level: figures({ ...ollie, foot_n, grip }).level_m }))
      .flatMap(({ foot_n, level }) => (level === null ? [] : [{ foot_n, cm: 100 * level }]));
  const [taped, bare] = [curve(ollie.grip), curve(0)];
  const high = 20 * Math.ceil(Math.max(...taped.map(({ cm }) => cm)) / 20);
  const x = (n: number) => CHART.left + (n / FORCES.most) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / high) * (CHART.base - CHART.top);
  const path = (points: typeof taped) => points.map((c) => `${x(c.foot_n).toFixed(1)},${y(c.cm).toFixed(1)}`).join(" ");
  const own = figures(ollie).level_m;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ollie.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame high={high} label={words("axis")} foot={words("force")} />
      <Key x={CHART.left} stroke={hue(GRIP_HUE)}>
        {words("taped")}
      </Key>
      <Key x={CHART.left + 140} stroke="currentColor" dashed>
        {words("bare")}
      </Key>
      {[0, 20, 40, 60].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <polyline points={path(bare)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
      <polyline points={path(taped)} fill="none" stroke={hue(GRIP_HUE)} strokeWidth={2.5} />
      {own !== null && <circle cx={x(ollie.foot_n)} cy={y(100 * own)} r={4.5} fill={hue(GRIP_HUE)} />}
    </svg>
  );
}
