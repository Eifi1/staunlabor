import { memo, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RunPauseButton, ToggleGroup, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SHAPES, figures, makeMill, type Mill, type MillFigures, type Shape } from "./simulate/mill";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ranges: the shaft's turns a minute either way, the wheel's
 *  radius and its distance from the shaft in metres, its mass in kilograms. */
const RPM = { min: -120, max: 120 } as const;
const RADIUS_M = { min: 0.1, max: 1.0 } as const;
const TRACK_M = { min: 0.3, max: 2.0 } as const;
const MASS_KG = { min: 50, max: 3000 } as const;

/** The crank's rate follows the hand within about a quarter of a second: a
 *  frame's own angle would jump with every uneven pointer event. */
const HAND_S = 0.25;

/** The wheel as drawn, a share of its radius across: the model's wheel is thin,
 *  the drawing's thick enough to be seen. */
const WIDTH = 0.3;

/** From above: 280 px square round the shaft. */
const TOP = { size: 280, c: 140, reach: 128 } as const;
/** From the side: the shaft at 36 px, the track's top 172 px down, the floor at 250. */
const PROFILE = { width: 320, height: 260, shaft: 36, track: 172, floor: 250 } as const;
/** The longest force arrow, px: the largest force at the time is drawn this long. */
const ARROW_MAX = 90;

const WHEEL_HUE = 0;
const EXTRA_HUE = 3;
const SPIN_HUE = 6;
const PULL_HUE = 2;
const CRANK_HUE = 4;

const TAU = 2 * Math.PI;
const deg = (rad: number) => (rad * 180) / Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Radians a second from turns a minute, and back. */
const radS = (rpm: number) => (rpm * TAU) / 60;
const perMin = (rad: number) => (rad * 60) / TAU;

/** The mill a check case's setting asks for: all of it, its turn included. */
function millOf(current: Mill, setting: CheckSetting): Mill {
  const shape = setting.shape === "ring" || setting.shape === "disc" ? setting.shape : current.shape;
  return makeMill({
    radius_m: settingNumber(setting, "radius_m", current.radius_m),
    track_m: settingNumber(setting, "track_m", current.track_m),
    mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    shape,
    rpm: settingNumber(setting, "rpm", current.rpm),
  });
}

/** How far the shaft and the wheel have turned. */
interface Pose {
  phi: number;
  psi: number;
}

/** The crank's hand: taken at an angle round the shaft, moved, let go. */
interface Hand {
  grab: (angle: number) => void;
  move: (angle: number) => void;
  release: () => void;
}

/** An arrow from `from` to `to`, its head 8 px long at most. */
function Arrow({
  from,
  to,
  color,
  width = 3,
}: {
  from: [number, number];
  to: [number, number];
  color: string;
  width?: number;
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return null;
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const head = Math.min(8, length * 0.6);
  const [bx, by] = [x2 - ux * head, y2 - uy * head];
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon
        points={`${x2},${y2} ${bx - uy * head * 0.55},${by + ux * head * 0.55} ${bx + uy * head * 0.55},${by - ux * head * 0.55}`}
        fill={color}
      />
    </g>
  );
}

/** The mill from above: the track, the shaft, two wheels on their axles with
 *  their tread rolling, each wheel's spin as an arrow along its axle, and the
 *  crank to take. */
function TopView({ build, shown, pose, hand }: { build: Mill; shown: MillFigures; pose: Pose; hand?: Hand }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [grabbed, setGrabbed] = useState(false);
  const { radius_m: a, track_m: r } = build;
  const k = TOP.reach / (r + a + 0.15);
  const c = TOP.c;
  const w = WIDTH * a;
  const colour = hue(WHEEL_HUE);
  // The spin's arrow: inward as the shaft turns one way, outward the other,
  // full length from a turn a second of the shaft.
  const reachIn = 0.62 * r * k;
  const reachOut = (a + 0.12) * k;
  const share = Math.min(1, Math.abs(shown.turn_rad_s) / TAU);
  const spinArrow = shown.turn_rad_s > 0 ? -reachIn * share : reachOut * share;
  const crank = Math.max(0.55 * r, 0.25) * k;
  const handle: [number, number] = [c - crank * Math.sin(pose.phi), c - crank * Math.cos(pose.phi)];
  const angleAt = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? Math.atan2(c - p[1], p[0] - c) : null;
  };
  const release = () => {
    if (!grabbed) return;
    setGrabbed(false);
    hand?.release();
  };
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.mill.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${hand ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grabbed) return;
        const angle = angleAt(e.currentTarget, e.clientX, e.clientY);
        if (angle !== null) hand?.move(angle);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle
        cx={c}
        cy={c}
        r={r * k}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={Math.max(6, 1.8 * w * k)}
      />
      {[0, 1].map((j) => {
        const theta = pose.phi + j * Math.PI;
        const marks = Array.from({ length: 8 }, (_, m) => pose.psi + (m * Math.PI) / 4).filter((x) => Math.cos(x) > 0);
        return (
          <g key={j} transform={`translate(${c} ${c}) rotate(${-deg(theta)})`}>
            <line x1={0} y1={0} x2={(r + w / 2 + 0.04) * k} y2={0} stroke="currentColor" strokeWidth={2.5} />
            <rect
              x={(r - w / 2) * k}
              y={-a * k}
              width={w * k}
              height={2 * a * k}
              rx={Math.min(4, (w * k) / 3)}
              fill={colour}
              fillOpacity={build.shape === "disc" ? 0.35 : 0.08}
              stroke={colour}
              strokeWidth={build.shape === "disc" ? 1.5 : 3}
            />
            {/* The tread on the wheel's upper half, moving as it rolls. */}
            {marks.map((x) => (
              <line
                key={x}
                x1={(r - w / 2) * k}
                y1={-a * Math.sin(x) * k}
                x2={(r + w / 2) * k}
                y2={-a * Math.sin(x) * k}
                stroke={colour}
                strokeWidth={1.5}
                strokeOpacity={0.5 + 0.5 * Math.cos(x)}
              />
            ))}
            {share > 0.02 && <Arrow from={[r * k, 0]} to={[r * k + spinArrow, 0]} color={hue(SPIN_HUE)} width={3.5} />}
          </g>
        );
      })}
      <line x1={c} y1={c} x2={handle[0]} y2={handle[1]} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={c} cy={c} r={8} className="fill-current text-primary" />
      {hand ? (
        <g
          ref={holdTouch}
          className={grabbed ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            svg.setPointerCapture?.(e.pointerId);
            const angle = angleAt(svg, e.clientX, e.clientY);
            if (angle === null) return;
            setGrabbed(true);
            hand.grab(angle);
          }}
        >
          <circle cx={handle[0]} cy={handle[1]} r={20} fill="transparent" />
          <circle
            cx={handle[0]}
            cy={handle[1]}
            r={9}
            fill="var(--bg-surface)"
            stroke={hue(CRANK_HUE)}
            strokeWidth={2.5}
          />
        </g>
      ) : (
        <circle cx={handle[0]} cy={handle[1]} r={6} fill={hue(CRANK_HUE)} />
      )}
    </svg>
  );
}

/** One wheel from the side, square to its axle and a little from in front: the
 *  shaft, the hinge, the axle, the wheel on its piece of track, the scale under
 *  it, and the forces the wheel and its axle put on the track and the shaft. */
function ProfileView({ build, shown, pose }: { build: Mill; shown: MillFigures; pose: Pose }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { radius_m: a, track_m: r } = build;
  const k = Math.min(78 / a, 236 / (r + 0.7 * a));
  const X = (x: number) => PROFILE.shaft + x * k;
  const Y = (z: number) => PROFILE.track - z * k;
  const hub: [number, number] = [X(r), Y(a)];
  const rx = 0.22 * a * k;
  const ry = a * k;
  const colour = hue(WHEEL_HUE);
  const extra = hue(EXTRA_HUE);
  const perN = ARROW_MAX / Math.max(shown.press_n, shown.pull_n);
  const [weight, more, pull] = [shown.weight_n * perN, shown.extra_n * perN, shown.pull_n * perN];
  const press = X(r) + rx + 12;
  const rim = (x: number): [number, number] => [hub[0] + rx * Math.sin(x), hub[1] - ry * Math.cos(x)];
  const slab = Math.max(40, rx + 26);
  return (
    <svg
      viewBox={`0 0 ${PROFILE.width} ${PROFILE.height}`}
      role="img"
      aria-label={t("experiments.mill.side_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={PROFILE.floor} x2={PROFILE.width} y2={PROFILE.floor} stroke="currentColor" strokeOpacity={0.4} />
      {/* The scale on the floor, the piece of track on it, its reading. */}
      <rect
        x={hub[0] - 36}
        y={PROFILE.track + 12}
        width={72}
        height={PROFILE.floor - PROFILE.track - 12}
        rx={4}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <rect
        x={hub[0] - 28}
        y={PROFILE.track + 30}
        width={56}
        height={22}
        rx={3}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text
        x={hub[0]}
        y={PROFILE.track + 45}
        textAnchor="middle"
        fontSize={11}
        className="fill-current text-primary tabular-nums"
      >
        {`${formatNumber(shown.scale_kg, 0, locale)} kg`}
      </text>
      <text x={hub[0]} y={PROFILE.track + 66} textAnchor="middle" fontSize={9} className="fill-current">
        {t("experiments.mill.play.scale")}
      </text>
      <rect x={hub[0] - slab} y={PROFILE.track} width={2 * slab} height={12} fill="currentColor" fillOpacity={0.3} />
      {/* The shaft, from the floor up past the hinge. */}
      <rect x={X(0) - 5} y={6} width={10} height={PROFILE.floor - 6} fill="currentColor" fillOpacity={0.45} />
      <line
        x1={X(0) + 5}
        y1={hub[1]}
        x2={hub[0] + rx + 6}
        y2={hub[1]}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={X(0) + 5} cy={hub[1]} r={4.5} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      {/* The wheel, a disc or a ring, and a mark on its rim to show it spin. */}
      <ellipse
        cx={hub[0]}
        cy={hub[1]}
        rx={rx}
        ry={ry}
        fill={colour}
        fillOpacity={build.shape === "disc" ? 0.3 : 0}
        stroke={colour}
        strokeWidth={build.shape === "disc" ? 1.5 : 5}
      />
      {build.shape === "ring" &&
        [0, 1, 2, 3].map((j) => {
          const [sx, sy] = rim(pose.psi + (j * Math.PI) / 2);
          return (
            <line key={j} x1={hub[0]} y1={hub[1]} x2={sx} y2={sy} stroke={colour} strokeWidth={1} strokeOpacity={0.6} />
          );
        })}
      <circle cx={rim(pose.psi)[0]} cy={rim(pose.psi)[1]} r={3.5} fill={hue(SPIN_HUE)} />
      {/* What the wheel puts on the track: its weight, grey, and the more, coloured. */}
      <line
        x1={press}
        y1={Y(0) - weight - more}
        x2={press}
        y2={Y(0) - weight}
        stroke={extra}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Arrow from={[press, Y(0) - weight]} to={[press, Y(0)]} color="currentColor" />
      <text x={press + 6} y={Y(0) - weight / 2 + 4} fontSize={11} className="fill-current">
        m·g
      </text>
      {more > 10 && (
        <text x={press + 6} y={Y(0) - weight - more / 2 + 4} fontSize={11} fill={extra}>
          ΔN
        </text>
      )}
      {/* What the axle puts on the shaft at the hinge: the more, up; the pull, out. */}
      <Arrow from={[X(0) + 14, hub[1]]} to={[X(0) + 14, hub[1] - more]} color={extra} />
      {more > 10 && (
        <text x={X(0) + 20} y={hub[1] - more / 2 + 4} fontSize={11} fill={extra}>
          ΔN
        </text>
      )}
      <Arrow from={[X(0) + 10, hub[1] + 9]} to={[X(0) + 10 + pull, hub[1] + 9]} color={hue(PULL_HUE)} />
      {pull > 14 && (
        <text x={X(0) + 10 + pull / 2} y={hub[1] + 24} textAnchor="middle" fontSize={11} fill={hue(PULL_HUE)}>
          F
        </text>
      )}
    </svg>
  );
}

function Views({
  build,
  shown,
  pose,
  hand,
  preview = false,
}: {
  build: Mill;
  shown: MillFigures;
  pose: Pose;
  hand?: Hand;
  preview?: boolean;
}) {
  // The overview's card is narrow: the two side by side there, one under the other on a phone's page.
  return (
    <div
      className={
        preview
          ? "grid grid-cols-2 items-center gap-2"
          : "view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center"
      }
    >
      <TopView build={build} shown={shown} pose={pose} hand={hand} />
      <ProfileView build={build} shown={shown} pose={pose} />
    </div>
  );
}

/**
 * The millstone in a circle (`experiments.mill`): wheels rolled round a track
 * by a shaft press on it more than they weigh, from the browser port
 * (`simulate/mill.ts`, held to the engine by `simulate.test.ts`). No route: the
 * mill comes with the defaults.
 */
export function MillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mill;
  const [chosen, setBuild] = useState<Mill | null>(null);
  const build: Mill | null = chosen ?? (start ? makeMill(start) : null);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="mill"
      atTheExhibit={
        <>
          <p>{t("experiments.mill.at.wheels")}</p>
          <p>{t("experiments.mill.at.turn")}</p>
        </>
      }
      whatHappens={<MillModel build={build} />}
      computed={<MillComputed />}
      sweetSpot={build ? <MillTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MillPlay build={build} onBuild={setBuild} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's mill turning, for the overview. */
export function MillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mill;
  return start ? <MillPlay build={makeMill(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The push on the track against the shaft's turn, both ways, every 2 turns a minute. */
function pressRows(build: Mill): { rpm: number; press: number }[] {
  return Array.from({ length: (RPM.max - RPM.min) / 2 + 1 }, (_, j) => {
    const rpm = RPM.min + 2 * j;
    return { rpm, press: figures({ ...build, rpm }).press_n / 1000 };
  });
}

function MillPlay({
  build,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  build: Mill;
  onBuild?: (next: Mill) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [started, setStarted] = useState(false);
  const [holding, setHolding] = useState(false);
  const sim = useRef({ phi: 0, psi: 0, turned: 0, owed: 0, rate: 0, grip: 0, holding: false, last: -1 });
  const [pose, setPose] = useState<Pose>({ phi: 0, psi: 0 });
  // Still, the wheels press with their weight alone: the turn is the build's only while the mill turns.
  const turning = running || holding;
  const shown = figures(turning ? build : { ...build, rpm: 0 });
  const set = figures(build);
  const { radius_m: radius, track_m: track, mass_kg: mass, shape } = build;
  const rows = useMemo(
    () => pressRows({ radius_m: radius, track_m: track, mass_kg: mass, shape, rpm: 0 }),
    [radius, track, mass, shape],
  );

  const go = () => {
    setRunning(true);
    setStarted(true);
  };

  useFrameLoop(running, (dt, now) => {
    const s = sim.current;
    if (dt <= 0) return;
    // The time the hand had, from the frames' own clock: the loop's `dt` stops at
    // 50 ms, and on a slow machine a hand's turn over a longer frame read as faster.
    const real = s.last < 0 ? dt : Math.max(1e-3, (now - s.last) / 1000);
    s.last = now;
    if (s.holding) {
      // The hand's turn this frame, smoothed: the shaft's rate is what the hand keeps up.
      s.rate += (s.owed / real - s.rate) * (1 - Math.exp(-real / HAND_S));
      s.owed = 0;
      const rpm = clamp(Math.round(perMin(s.rate)), RPM.min, RPM.max);
      if (rpm !== build.rpm) onBuild?.({ ...build, rpm });
    } else {
      const step = radS(build.rpm) * dt;
      s.phi += step;
      s.turned += Math.abs(step);
    }
    s.psi += set.spin_rad_s * dt;
    setPose({ phi: s.phi, psi: s.psi });
    if (!preview && held && !held.shown && s.turned >= TAU) held.show();
  });

  // A check case's "Set it up": the whole mill, then it turns.
  useCheckSetting("mill", (setting) => {
    if (preview) return false;
    const next = millOf(build, setting);
    if (!sameBuild(next, build)) onBuild?.(next);
    go();
    return true;
  });

  const hand: Hand = {
    grab: (angle) => {
      const s = sim.current;
      // The crank stands a quarter turn ahead of the axles.
      s.grip = angle - Math.PI / 2 - s.phi;
      s.owed = 0;
      s.last = -1;
      s.rate = radS(build.rpm);
      s.holding = true;
      setHolding(true);
      go();
    },
    move: (angle) => {
      const s = sim.current;
      if (!s.holding) return;
      const turn = angle - Math.PI / 2 - s.grip - s.phi;
      const d = turn - TAU * Math.round(turn / TAU);
      s.phi += d;
      s.owed += d;
      s.turned += Math.abs(d);
      setPose({ phi: s.phi, psi: s.psi });
    },
    release: () => {
      sim.current.holding = false;
      setHolding(false);
    },
  };

  const views = <Views build={build} shown={shown} pose={pose} hand={preview ? undefined : hand} preview={preview} />;
  if (preview) return views;

  const change = (next: Partial<Mill>) => onBuild?.(makeMill({ ...build, ...next }));
  const tiles: Tile[] = [
    {
      key: "scale",
      label: t("experiments.mill.figures.scale"),
      value: shown.scale_kg,
      digits: 0,
      unit: "kg",
    },
    {
      key: "extra",
      label: t("experiments.mill.figures.extra"),
      value: (100 * shown.extra_n) / shown.weight_n,
      digits: 1,
      unit: "%",
    },
    {
      key: "spin",
      label: t("experiments.mill.figures.spin"),
      value: Math.abs(perMin(shown.spin_rad_s)),
      digits: 0,
      unit: t("experiments.mill.play.rpm_unit"),
    },
    { key: "torque", label: t("experiments.mill.figures.torque"), value: shown.torque_n_m, digits: 0, unit: "N·m" },
    { key: "pull", label: t("experiments.mill.figures.pull"), value: shown.pull_n / 1000, digits: 2, unit: "kN" },
    { key: "lift", label: t("experiments.mill.figures.lift"), value: shown.extra_n / 1000, digits: 2, unit: "kN" },
    {
      key: "twice",
      label: t("experiments.mill.figures.twice"),
      value: set.twice_rpm,
      digits: 1,
      unit: t("experiments.mill.play.rpm_unit"),
    },
  ];
  const verdict =
    build.rpm === 0
      ? t("experiments.mill.play.verdict_still")
      : t("experiments.mill.play.verdict", {
          rpm: formatNumber(Math.abs(build.rpm), 0, locale),
          scale: formatNumber(set.scale_kg, 0, locale),
          mass: formatNumber(build.mass_kg, 0, locale),
          share: formatNumber((100 * set.extra_n) / set.weight_n, 1, locale),
        });
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <WidgetCard
      title={t("experiments.mill.play.title")}
      hint={t("experiments.mill.play.hint")}
      actions={
        <RunPauseButton
          running={running}
          started={started}
          onRunningChange={(next) => {
            setRunning(next);
            if (next) setStarted(true);
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mill.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.mill.play.rpm")}
            unit={unit}
            value={build.rpm}
            min={RPM.min}
            max={RPM.max}
            step={1}
            digits={0}
            hint={t("experiments.mill.play.rpm_hint")}
            onChange={(v) => {
              change({ rpm: clamp(v, RPM.min, RPM.max) });
              go();
            }}
          />
          <SliderField
            label={t("experiments.mill.play.radius")}
            unit="m"
            value={build.radius_m}
            min={RADIUS_M.min}
            max={RADIUS_M.max}
            step={0.05}
            digits={2}
            hint={t("experiments.mill.play.radius_hint")}
            onChange={(v) => change({ radius_m: clamp(v, RADIUS_M.min, RADIUS_M.max) })}
          />
          <SliderField
            label={t("experiments.mill.play.track")}
            unit="m"
            value={build.track_m}
            min={TRACK_M.min}
            max={TRACK_M.max}
            step={0.05}
            digits={2}
            hint={t("experiments.mill.play.track_hint")}
            onChange={(v) => change({ track_m: clamp(v, TRACK_M.min, TRACK_M.max) })}
          />
          <SliderField
            label={t("experiments.mill.play.mass")}
            unit="kg"
            value={build.mass_kg}
            min={MASS_KG.min}
            max={MASS_KG.max}
            step={50}
            digits={0}
            hint={t("experiments.mill.play.mass_hint")}
            onChange={(v) => change({ mass_kg: clamp(v, MASS_KG.min, MASS_KG.max) })}
          />
          <ToggleGroup
            label={t("experiments.mill.play.shape")}
            labelPlacement="above"
            size="sm"
            value={build.shape}
            onChange={(v: Shape) => change({ shape: v })}
            options={SHAPES.map((v) => ({ value: v, label: t(`experiments.mill.play.shapes.${v}`) }))}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.mill.chart.hint")}</p>
        <PressChart
          rows={rows}
          weight={shown.weight_n / 1000}
          rpm={shown.turn_rad_s === 0 ? 0 : build.rpm}
          press={shown.press_n / 1000}
        />
      </div>
    </WidgetCard>
  );
}

/** The push against the shaft's turn, the weight and the mill now: memoized, so
 *  the frame loop's sixty renders a second redraw the chart only when the turn or
 *  the build changes, not with every step of the drawing. */
const PressChart = memo(function PressChart({
  rows,
  weight,
  rpm,
  press,
}: {
  rows: { rpm: number; press: number }[];
  weight: number;
  rpm: number;
  press: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "press", label: t("experiments.mill.chart.press"), color: hue(EXTRA_HUE), curve: "linear" }]}
      axes={[
        {
          id: "y",
          title: `${t("experiments.mill.chart.press")} (kN)`,
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
      ]}
      x={{
        key: "rpm",
        title: `${t("experiments.mill.chart.rpm")} (${unit})`,
        format: (v) => formatNumber(v, 0, locale),
      }}
      valueFormat={(v) => formatNumber(v, 2, locale)}
      references={[{ value: weight, label: t("experiments.mill.chart.weight") }]}
      markers={[{ x: rpm, y: press, label: t("experiments.mill.chart.now") }]}
      animationMs={0}
    />
  );
});

function MillModel({ build }: { build: Mill | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  const f = build ? figures(build) : null;
  return (
    <>
      <p>{t("experiments.mill.model.intro")}</p>
      <Equation
        tex={String.raw`\omega = \frac{\Omega\,R}{a}`}
        reads={t("experiments.mill.model.rolling")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`L = I_s\,\omega, \qquad I_s = k\,m\,a^2`}
        reads={t("experiments.mill.model.spin")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I_s", meaning: s("Is"), unit: "kg·m²" },
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`M = L\,\Omega`}
        reads={t("experiments.mill.model.torque")}
        symbols={[{ tex: "M", meaning: s("M"), unit: "N·m" }]}
      />
      <Equation
        tex={String.raw`\Delta N\,R = L\,\Omega \quad\Rightarrow\quad \Delta N = \frac{I_s\,\Omega^2}{a}`}
        reads={t("experiments.mill.model.press")}
        symbols={[{ tex: String.raw`\Delta N`, meaning: s("dN"), unit: "N" }]}
      />
      <Equation
        tex={String.raw`F = m\,R\,\Omega^2`}
        reads={t("experiments.mill.model.hinge")}
        symbols={[{ tex: "F", meaning: s("F"), unit: "N" }]}
      />
      {f && build && (
        <p>
          {t("experiments.mill.model.numbers", {
            spin: formatNumber(Math.abs(perMin(f.spin_rad_s)), 0, locale),
            momentum: formatNumber(f.spin_momentum, 0, locale),
            torque: formatNumber(f.torque_n_m, 0, locale),
            track: formatNumber(build.track_m, 2, locale),
            extra: formatNumber(f.extra_n / 1000, 2, locale),
          })}
        </p>
      )}
      <p>{t("experiments.mill.model.left_out")}</p>
    </>
  );
}

/** The turn that doubles the weight against the wheel's radius, a disc's and a ring's. */
const TWICE_ROWS = Array.from({ length: 91 }, (_, j) => {
  const radius = Math.round((RADIUS_M.min + 0.01 * j) * 100) / 100;
  const at = (shape: Shape) =>
    figures(makeMill({ radius_m: radius, track_m: 1, mass_kg: 1000, shape, rpm: 0 })).twice_rpm;
  return { radius, disc: at("disc"), ring: at("ring") };
});

function MillTrick({ build }: { build: Mill }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  const share = (shape: Shape, next: Partial<Mill> = {}) => {
    const f = figures({ ...build, shape, ...next });
    return formatNumber((100 * f.extra_n) / f.weight_n, 1, locale);
  };
  const twice = (shape: Shape) => figures({ ...build, shape }).twice_rpm;
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <>
      <p>{t("experiments.mill.sweet.ratio")}</p>
      <Equation
        tex={String.raw`\frac{\Delta N}{m\,g} = \frac{k\,a\,\Omega^2}{g}`}
        reads={t("experiments.mill.sweet.formula")}
        symbols={[
          { tex: String.raw`\Delta N`, meaning: s("dN"), unit: "N" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>
        {t("experiments.mill.sweet.numbers", {
          rpm: formatNumber(Math.abs(build.rpm), 0, locale),
          radius: formatNumber(build.radius_m, 2, locale),
          disc: share("disc"),
          ring: share("ring"),
        })}
      </p>
      <Equation
        tex={String.raw`\Omega_2 = \sqrt{\frac{g}{k\,a}}`}
        reads={t("experiments.mill.sweet.twice_formula")}
        symbols={[{ tex: String.raw`\Omega_2`, meaning: s("Omega2"), unit: "1/s" }]}
      />
      <p>
        {t("experiments.mill.sweet.twice", {
          disc: formatNumber(twice("disc"), 1, locale),
          ring: formatNumber(twice("ring"), 1, locale),
        })}
      </p>
      <p>{t("experiments.mill.sweet.magnus", { share: share("disc", { radius_m: 0.2, rpm: 100 }) })}</p>
      <p className="text-sm text-secondary">{t("experiments.mill.sweet.chart_hint")}</p>
      <SeriesChart
        rows={TWICE_ROWS}
        series={[
          { key: "disc", label: t("experiments.mill.play.shapes.disc"), color: hue(WHEEL_HUE), curve: "linear" },
          {
            key: "ring",
            label: t("experiments.mill.play.shapes.ring"),
            color: hue(EXTRA_HUE),
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mill.figures.twice")} (${unit})`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "radius",
          title: `${t("experiments.mill.play.radius")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        valueFormat={(v) => formatNumber(v, 1, locale)}
        markers={[{ x: build.radius_m, y: twice(build.shape), label: t("experiments.mill.chart.now") }]}
        animationMs={0}
      />
    </>
  );
}

/** How the page computes the mill: closed forms, and the drawing's turn a frame at a time. */
function MillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mill.computed.${key}`);
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi' = \varphi + \Omega\,\Delta t, \qquad \psi' = \psi + \omega\,\Delta t`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("hand")}</p>
      <p>{c("check")}</p>
    </>
  );
}
