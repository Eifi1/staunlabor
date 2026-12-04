import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  LoadingState,
  Switch,
  ToggleGroup,
  holdTouch,
  svgPoint,
  useFrameLoop,
  RestartButton,
  RunPauseButton,
} from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { bumpM, cornerM, corners, cutM, figures, pose, reachM, roadM, type Road, type Wheel } from "./simulate/wheels";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The wheels the page offers, and their words. */
const SIDES = [3, 4, 5, 6] as const;
const SHAPES: Record<number, string> = { 3: "triangle", 4: "square", 5: "pentagon", 6: "hexagon" };
const ROADS: readonly Road[] = ["catenary", "flat"];
/** The scene: 4 m of road from 1.6 m behind the start, the valleys (or flat
 *  ground) `ground` px above the drawing's foot. */
const SCENE = { width: 720, height: 320, ground: 22, left_m: -1.6, length_m: 4.0 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
const RIGHT_M = SCENE.left_m + SCENE.length_m;
/**
 * The tricycle in its frame's own metres: x forward from the rear axle along
 * the frame, y up across it. The rider is a grown-up's size whatever the
 * wheels; the wheelbase clears two triangles of the largest size the slider
 * gives (2 × 50 cm). The pedals turn with the front wheel, as on a child's
 * tricycle.
 */
const TRIKE = {
  base: 1.1,
  head: [0.95, 0.42],
  seat: [0.3, 0.3],
  hip: [0.3, 0.36],
  shoulder: [0.44, 0.86],
  headCentre: [0.5, 1.02],
  headRadius: 0.11,
  bar: [0.86, 0.7],
  grip: [0.78, 0.68],
  crank: 0.09,
  leg: 0.5,
  arm: 0.3,
} as const;
/** A steady pedalling, m/s: the model has no forces, the rider keeps the pace. */
const RIDE_M_S = 0.6;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The wheel's size on the page, cm: up to where two triangles still clear each other. */
const INRADIUS_CM = { min: 10, max: 25 } as const;
const WHEEL_HUE = 0;
const TRACE_HUE = 2;
const ROAD_HUE = 6;
const FLAT_HUE = 4;
/** The trace and the trick's chart: points this far apart, m. */
const TRACE_STEP_M = 0.005;
const CHART_ROWS = 241;

type Point = readonly [number, number];

export interface WheelsBuild {
  wheel: Wheel;
  road: Road;
}

const sx = (x: number) => (x - SCENE.left_m) * PX_PER_M;
const sy = (h: number) => SCENE.height - SCENE.ground - h * PX_PER_M;
const px = ([x, h]: Point) => `${sx(x)},${sy(h)}`;

/** Where the front axle may stand: both wheels on the drawn road. */
function rangeOf(wheel: Wheel): { lo: number; hi: number; start: number } {
  const reach = cornerM(wheel);
  const lo = SCENE.left_m + TRIKE.base + reach;
  return { lo, hi: RIGHT_M - reach, start: Math.max(0, lo) };
}

/** The build a check case's setting asks for: its wheel and its road, the rest as `build`. */
function buildOf(build: WheelsBuild, setting: CheckSetting): WheelsBuild {
  return {
    wheel: {
      sides: settingNumber(setting, "sides", build.wheel.sides),
      inradius_m: settingNumber(setting, "inradius_m", build.wheel.inradius_m),
    },
    road: setting.road === "flat" || setting.road === "catenary" ? setting.road : build.road,
  };
}

/** The axle's rise and fall while one side rolls, as the page sets the wheel down. */
function bobOf(wheel: Wheel, road: Road): number {
  const bump = bumpM(wheel, road);
  const heights = Array.from({ length: 401 }, (_, i) => pose(wheel, road, (bump * i) / 400).axle_m);
  return Math.max(...heights) - Math.min(...heights);
}

/**
 * Square wheels (`experiments.wheels`): a tricycle on a road of catenary
 * bumps or on flat ground, its two wheels set down where it stands, from the
 * browser port (`simulate/wheels.ts`, held to the engine by
 * `simulate.test.ts`). No route: the wheel comes with the defaults.
 */
export function WheelsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<WheelsBuild | null>(null);
  const [trace, setTrace] = useState(false);
  const start = defaults.data?.wheels;
  const build: WheelsBuild | null = built ?? (start ? { wheel: start, road: "catenary" } : null);
  // A check case's "Set it up": the wheel and the road here; the play, built
  // anew for them, puts the tricycle where the case says.
  useTakeCheckRequest("wheels", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="wheels"
      atTheExhibit={
        <>
          <p>{t("experiments.wheels.at.ride")}</p>
          <p>{t("experiments.wheels.at.flat")}</p>
        </>
      }
      whatHappens={<WheelsModel />}
      computed={<WheelsComputed />}
      sweetSpot={
        build ? <WheelsTrick wheel={build.wheel} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WheelsPlay
            key={JSON.stringify(build)}
            build={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <WheelsBuildCard build={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The square on its bumps, riding level with its axle's path drawn, for the overview. */
export function WheelsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const wheel = defaults.data?.wheels;
  return wheel ? <WheelsPlay build={{ wheel, road: "catenary" }} trace preview paused={paused} /> : <PreviewPending />;
}

/** A point of the frame, `(along, up)` in its own metres, on the road's. */
function framePoint(rear: Point, tilt: number, [u, v]: readonly [number, number]): Point {
  return [rear[0] + u * Math.cos(tilt) - v * Math.sin(tilt), rear[1] + u * Math.sin(tilt) + v * Math.cos(tilt)];
}

/** The joint between two limbs of `length` from `from` to `to`, bent to the side `side` (+1 forward and up). */
function joint(from: Point, to: Point, length: number, side: 1 | -1): Point {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const d = Math.hypot(dx, dy);
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  if (d === 0 || d >= 2 * length) return mid;
  const off = Math.sqrt(length * length - (d / 2) ** 2) * side;
  return [mid[0] - (dy / d) * off, mid[1] + (dx / d) * off];
}

/** The road from one edge of the scene to the other, its valleys exact. */
function roadPoints(wheel: Wheel, road: Road): Point[] {
  if (road === "flat") {
    return [
      [SCENE.left_m, 0],
      [RIGHT_M, 0],
    ];
  }
  const xs = Array.from({ length: 361 }, (_, i) => SCENE.left_m + (SCENE.length_m * i) / 360);
  const bump = bumpM(wheel, road);
  for (let k = Math.floor(SCENE.left_m / bump) - 1; (k - 0.5) * bump <= RIGHT_M; k++) {
    const valley = (k + 0.5) * bump;
    if (valley > SCENE.left_m && valley < RIGHT_M) xs.push(valley);
  }
  return xs.sort((a, b) => a - b).map((x) => [x, roadM(wheel, road, x)]);
}

/** The front axle's path from where the tricycle may first stand to `to`. */
function tracePoints(wheel: Wheel, road: Road, from: number, to: number): Point[] {
  const out: Point[] = [];
  for (let x = from; x < to; x += TRACE_STEP_M) out.push([x, pose(wheel, road, x).axle_m]);
  if (to >= from) out.push([to, pose(wheel, road, to).axle_m]);
  return out;
}

function WheelShape({ wheel, road, x }: { wheel: Wheel; road: Road; x: number }) {
  const hue = useChartHue();
  const p = pose(wheel, road, x);
  const points = corners(wheel, p);
  const axle: Point = [p.x_m, p.axle_m];
  return (
    <g>
      <polygon
        points={points.map(px).join(" ")}
        fill={hue(WHEEL_HUE)}
        fillOpacity={0.18}
        stroke={hue(WHEEL_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {points.map((c, j) => (
        <line key={j} x1={sx(axle[0])} y1={sy(axle[1])} x2={sx(c[0])} y2={sy(c[1])} stroke={hue(WHEEL_HUE)} />
      ))}
      <circle cx={sx(points[0][0])} cy={sy(points[0][1])} r={3.5} fill={hue(WHEEL_HUE)} />
      <circle cx={sx(axle[0])} cy={sy(axle[1])} r={4} className="fill-current" />
    </g>
  );
}

/**
 * The road and the tricycle from the side: both wheels set down where they
 * stand, the frame between their axles, the rider on it. Given `onMove`, the
 * tricycle is taken by mouse or finger and pushed along; a swipe elsewhere
 * scrolls the page.
 */
function RoadView({
  build,
  x,
  trace,
  onGrab,
  onMove,
}: {
  build: WheelsBuild;
  x: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (x: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-ground`;
  const { wheel, road } = build;
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const ground = useMemo(() => roadPoints(wheel, road), [wheel, road]);
  const range = rangeOf(wheel);
  const front = pose(wheel, road, x);
  const rear = pose(wheel, road, x - TRIKE.base);
  const rearAxle: Point = [rear.x_m, rear.axle_m];
  const tilt = Math.atan2(front.axle_m - rear.axle_m, TRIKE.base);
  const at = (p: readonly [number, number]) => framePoint(rearAxle, tilt, p);
  const pedal: Point = [
    front.x_m - TRIKE.crank * Math.sin(front.turn_rad),
    front.axle_m - TRIKE.crank * Math.cos(front.turn_rad),
  ];
  const hip = at(TRIKE.hip);
  const shoulder = at(TRIKE.shoulder);
  const grip = at(TRIKE.grip);
  const knee = joint(hip, pedal, TRIKE.leg, 1);
  const elbow = joint(shoulder, grip, TRIKE.arm, -1);
  const solid = `M ${sx(SCENE.left_m)},${SCENE.height} L ${ground.map(px).join(" L ")} L ${sx(RIGHT_M)},${SCENE.height} Z`;
  const cuts = road === "catenary" && wheel.sides === 3;
  const path = trace ? tracePoints(wheel, road, range.lo, x) : [];
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? SCENE.left_m + p[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wheels.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(Math.min(range.hi, Math.max(range.lo, m + grab.current)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <path d={solid} />
      </clipPath>
      <path d={solid} fill={hue(ROAD_HUE)} fillOpacity={0.15} />
      <polyline points={ground.map(px).join(" ")} fill="none" stroke={hue(ROAD_HUE)} strokeWidth={2} />
      {trace && (
        <line
          x1={0}
          x2={SCENE.width}
          y1={sy(cornerM(wheel))}
          y2={sy(cornerM(wheel))}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="6 5"
        />
      )}
      <WheelShape wheel={wheel} road={road} x={x - TRIKE.base} />
      <WheelShape wheel={wheel} road={road} x={x} />
      {cuts && (
        // Where a triangle's corner is in a bump: the wheel's part below the road.
        <g clipPath={`url(#${clip})`} className="text-danger">
          {[x - TRIKE.base, x].map((place) => (
            <polygon
              key={place}
              points={corners(wheel, pose(wheel, road, place))
                .map(px)
                .join(" ")}
              fill="currentColor"
              fillOpacity={0.7}
            />
          ))}
        </g>
      )}
      {path.length > 1 && (
        <polyline points={path.map(px).join(" ")} fill="none" stroke={hue(TRACE_HUE)} strokeWidth={2.5} />
      )}
      <g
        ref={onMove ? holdTouch : undefined}
        className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMove || !svg) return;
          const m = metres(svg, e.clientX, e.clientY);
          if (m === null) return;
          svg.setPointerCapture?.(e.pointerId);
          grab.current = x - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A larger, unseen target round the frame and the rider, for a finger. */}
        <polygon
          points={[at([-0.1, 0]), at([TRIKE.base + 0.05, 0]), at([TRIKE.base, 1.15]), at([0.1, 1.15])]
            .map(px)
            .join(" ")}
          fill="transparent"
        />
        <g stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={[rearAxle, at(TRIKE.head), [front.x_m, front.axle_m] as Point].map(px).join(" ")} />
          <polyline points={[at([TRIKE.seat[0], 0.1]), at(TRIKE.seat)].map(px).join(" ")} />
          <polyline points={[at(TRIKE.head), at(TRIKE.bar), grip].map(px).join(" ")} />
          <line x1={sx(front.x_m)} y1={sy(front.axle_m)} x2={sx(pedal[0])} y2={sy(pedal[1])} strokeWidth={3} />
        </g>
        <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={[hip, knee, pedal].map(px).join(" ")} />
          <polyline points={[hip, shoulder].map(px).join(" ")} strokeWidth={9} />
          <polyline points={[shoulder, elbow, grip].map(px).join(" ")} strokeWidth={5} />
        </g>
        <circle
          cx={sx(at(TRIKE.headCentre)[0])}
          cy={sy(at(TRIKE.headCentre)[1])}
          r={TRIKE.headRadius * PX_PER_M}
          className="fill-current"
        />
      </g>
    </svg>
  );
}

function WheelsPlay({
  build,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  build: WheelsBuild;
  onBuild?: (next: WheelsBuild) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { wheel, road } = build;
  const range = rangeOf(wheel);
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [x, setX] = useState(range.start);
  // How far the tricycle has gone, any way, since this play began: a bump's
  // worth and the reader has seen what the road does.
  const travelled = useRef(0);
  const bump = bumpM(wheel, road);
  const move = (next: number) => {
    travelled.current += Math.abs(next - x);
    if (travelled.current >= bump && !held?.shown) held?.show();
    setX(next);
  };

  useFrameLoop(running, (dt) => {
    const next = x + RIDE_M_S * (preview ? 1 : speed) * dt;
    // At the end of the road it rides again from the start.
    if (next > range.hi) setX(range.start);
    else move(next);
  });

  // A check case's "Set it up": once the play is the case's build, the
  // tricycle where the case puts it, held there; or ridden from the start.
  useCheckSetting("wheels", (setting) => {
    if (preview || !sameBuild(buildOf(build, setting), build)) return false;
    if (typeof setting.at_m === "number") {
      const bumps = bumpM(wheel, road);
      // The case's place, moved by whole bumps into the middle of the scene.
      const middle = (range.lo + range.hi) / 2;
      const shifted = setting.at_m + bumps * Math.round((middle - setting.at_m) / bumps);
      setX(Math.min(range.hi, Math.max(range.lo, shifted)));
      setRunning(false);
    } else {
      setX(range.start);
      setRunning(true);
    }
    return true;
  });

  const view = <RoadView build={build} x={x} trace={trace} />;
  const shown = useMemo(() => figures(wheel), [wheel]);
  const bob = useMemo(() => bobOf(wheel, road), [wheel, road]);
  if (preview) return view;

  const front = pose(wheel, road, x);
  const cuts = road === "catenary" && wheel.sides === 3;
  const cutNow = cuts ? Math.max(cutM(wheel, road, x), cutM(wheel, road, x - TRIKE.base)) : 0;
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "along", label: t("experiments.wheels.play.along"), value: x * 100, digits: 0, unit: "cm" },
    { key: "axle", label: t("experiments.wheels.play.axle"), value: front.axle_m * 100, digits: 1, unit: "cm" },
    {
      key: "turn",
      label: t("experiments.wheels.play.turn"),
      value: (front.turn_rad * 180) / Math.PI,
      digits: 0,
      unit: "°",
    },
    {
      key: "bob",
      label: t("experiments.wheels.play.bob"),
      value: bob * 100,
      digits: 1,
      unit: "cm",
      held: held ? !held.shown : false,
    },
  ];
  if (cuts) {
    tiles.push({ key: "cut", label: t("experiments.wheels.play.cut"), value: cutNow * 100, digits: 1, unit: "cm" });
  }
  return (
    <WidgetCard
      title={t("experiments.wheels.play.title")}
      hint={t("experiments.wheels.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setX(range.start);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-1`}>
          <ToggleGroup
            label={t("experiments.wheels.play.wheel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(wheel.sides)}
            onChange={(v: string) => onBuild?.({ ...build, wheel: { ...wheel, sides: Number(v) } })}
            options={SIDES.map((n) => ({ value: String(n), label: t(`experiments.wheels.play.shapes.${SHAPES[n]}`) }))}
          />
          <ToggleGroup
            label={t("experiments.wheels.play.road")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={road}
            onChange={(v: Road) => onBuild?.({ ...build, road: v })}
            options={ROADS.map((r) => ({ value: r, label: t(`experiments.wheels.play.roads.${r}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RoadView
              build={build}
              x={x}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wheels.play.caption")}
            </figcaption>
          </figure>
          {cuts && (
            <p className="text-sm font-medium text-danger" role="status">
              {t("experiments.wheels.play.stuck", { cut: cm(shown.cut_m) })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.wheels.play.trace")}
            description={t("experiments.wheels.play.trace_hint")}
            checked={trace}
            onCheckedChange={(on: boolean) => onTrace?.(on)}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">
                {road === "flat"
                  ? t("experiments.wheels.play.bobs", { bob: cm(bob) })
                  : t(`experiments.wheels.play.${cuts ? "level_stuck" : "level"}`, { height: cm(front.axle_m) })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

function WheelsBuildCard({ build, onBuild }: { build: WheelsBuild; onBuild: (next: WheelsBuild) => void }) {
  const { t } = useTranslation();
  const shown = figures(build.wheel);
  return (
    <WidgetCard title={t("experiments.wheels.change.title")} hint={t("experiments.wheels.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.wheels.change.inradius")}
          unit="cm"
          value={build.wheel.inradius_m * 100}
          min={INRADIUS_CM.min}
          max={INRADIUS_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.wheels.change.inradius_hint")}
          onChange={(v) =>
            onBuild({
              ...build,
              wheel: { ...build.wheel, inradius_m: Math.min(INRADIUS_CM.max, Math.max(INRADIUS_CM.min, v)) / 100 },
            })
          }
        />
      </div>
      <Figures
        tiles={[
          {
            key: "side",
            label: t("experiments.wheels.figures.side"),
            value: shown.side_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "corner",
            label: t("experiments.wheels.figures.corner"),
            value: shown.corner_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "bump_length",
            label: t("experiments.wheels.figures.bump_length"),
            value: shown.bump_length_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "bump_height",
            label: t("experiments.wheels.figures.bump_height"),
            value: shown.bump_height_m * 100,
            digits: 1,
            unit: "cm",
          },
          { key: "arc", label: t("experiments.wheels.figures.arc"), value: shown.arc_m * 100, digits: 1, unit: "cm" },
          {
            key: "flat_bob",
            label: t("experiments.wheels.figures.flat_bob"),
            value: shown.flat_bob_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "valley",
            label: t("experiments.wheels.figures.valley"),
            value: shown.valley_deg,
            digits: 0,
            unit: "°",
          },
        ]}
      />
    </WidgetCard>
  );
}

function WheelsModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.wheels.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.wheels.model.intro")}</p>
      <Equation
        tex={String.raw`r(\varphi) = \frac{a}{\cos\varphi}`}
        reads={t("experiments.wheels.model.reach")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`y(x) = -a\,\cosh\frac{x}{a}`}
        reads={t("experiments.wheels.model.road")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`a\,\tan\varphi = s(x) = a\,\sinh\frac{x}{a} \quad\Longrightarrow\quad \frac{a}{\cos\varphi} = a\,\cosh\frac{x}{a}`}
        reads={t("experiments.wheels.model.roll")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`x_1 = a\,\operatorname{arsinh}\!\left(\tan\frac{180^\circ}{n}\right)`}
        reads={t("experiments.wheels.model.cut")}
        symbols={[
          { tex: "x_1", meaning: s("x1"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`h(x) = \sqrt{R^2 - (x - x_E)^2}, \qquad R = \frac{a}{\cos(180^\circ/n)}`}
        reads={t("experiments.wheels.model.flat")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "x_E", meaning: s("xE"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Over two bumps: how far the wheel reaches below its axle, the road under
 *  it, their sum (the axle on the bumps) and the axle on flat ground. */
function trickRows(wheel: Wheel): Record<string, number>[] {
  const bump = bumpM(wheel, "catenary");
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const x = (2 * bump * i) / (CHART_ROWS - 1);
    const p = pose(wheel, "catenary", x);
    return {
      x: x * 100,
      reach: reachM(wheel, p.turn_rad) * 100,
      road: roadM(wheel, "catenary", x) * 100,
      axle: p.axle_m * 100,
      flat: pose(wheel, "flat", x).axle_m * 100,
    };
  });
}

function WheelsTrick({ wheel }: { wheel: Wheel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(wheel), [wheel]);
  const shown = useMemo(() => figures(wheel), [wheel]);
  const triangle = useMemo(() => figures({ ...wheel, sides: 3 }), [wheel]);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  return (
    <>
      <p>
        {t("experiments.wheels.sweet.reach", {
          inradius: cm(wheel.inradius_m),
          corner: cm(shown.corner_m),
          bob: cm(shown.flat_bob_m),
        })}
      </p>
      <p>
        {t("experiments.wheels.sweet.road", {
          height: cm(shown.bump_height_m),
          length: cm(shown.bump_length_m),
          arc: cm(shown.arc_m),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.wheels.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "reach", label: t("experiments.wheels.chart.reach"), color: hue(WHEEL_HUE) },
          { key: "road", label: t("experiments.wheels.chart.road"), color: hue(ROAD_HUE) },
          { key: "axle", label: t("experiments.wheels.chart.axle"), color: hue(TRACE_HUE) },
          { key: "flat", label: t("experiments.wheels.chart.flat"), color: hue(FLAT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.wheels.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.wheels.chart.along")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.wheels.sweet.same", { cut: cm(triangle.cut_m) })}</p>
    </>
  );
}

function WheelsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wheels.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
