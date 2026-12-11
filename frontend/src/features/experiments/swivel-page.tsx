import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { FlipVertical2 } from "lucide-react";
import { Button, LoadingState, RestartButton, RunPauseButton, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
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
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  REACH_M,
  REPLAY,
  REPLAY_S,
  chairInertiaKgM2,
  figures,
  fromRestRadS,
  handsTorqueNm,
  makeChair,
  makeWheel,
  pushNm,
  rest,
  run,
  spinMomentum,
  spinRadS,
  step,
  type Chair,
  type State,
  type Wheel,
} from "./simulate/swivel";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The exhibit: the wheel and the chair, the chair's reach the reader's own. */
interface Build {
  wheel: Wheel;
  chair: Chair;
}

/** The spin slider, turns a second, and the arms', cm. */
const SPIN = { min: 1, max: 5 } as const;
const REACH_CM = { min: REACH_M[0] * 100, max: REACH_M[1] * 100 } as const;

/** The front view, in the chair's frame: 180 px a metre, the floor 285 px down. */
const FRONT = { width: 300, height: 300, x: 150, floor: 285, px: 180 } as const;
/** The top view, the floor's frame: 120 px a metre round the column. */
const TOP = { size: 260, centre: 130, px: 120 } as const;
/** The drawn person, metres: the hub at chest height, the shoulders, the handles. */
const BODY = { hub_z: 0.82, shoulder_z: 0.98, handle_m: 0.17, seat_z: 0.5, seat_r: 0.23 } as const;

/** The preview's cycle, s: upright, turned over, back, and from rest again. */
const PREVIEW = { over: 1.0, back: 6.0, again: 10.0 } as const;

const WHEEL_HUE = 0;
const BODY_HUE = 3;
const MARK_HUE = 6;
const TURN_HUE = 2;
const TILT_HUE = 4;

/** The engine's wheel and chair from a build sent by the server or set by a case. */
const built = (b: Build): Build => ({
  wheel: makeWheel(b.wheel.rim_kg, b.wheel.radius_m, b.wheel.turns_per_s),
  chair: makeChair(b.chair),
});

/** The build a check case's setting asks for: its spin and its bearing. */
function buildOf(current: Build, setting: CheckSetting): Build {
  return built({
    wheel: { ...current.wheel, turns_per_s: settingNumber(setting, "turns_per_s", current.wheel.turns_per_s) },
    chair: { ...current.chair, friction_n_m: settingNumber(setting, "friction_n_m", current.chair.friction_n_m) },
  });
}

/** What the views draw: the axle's tilt, to which side, how far the chair and the wheel have turned. */
interface Pose {
  tilt: number;
  side: 1 | -1;
  turned: number;
  spun: number;
  rate: number;
}

const deg = (rad: number) => (rad * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

/** An arm of two halves from the shoulder to the hand, the elbow bent out when the hand is near. */
function arm(from: [number, number], to: [number, number], half: number, out: 1 | -1): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const reach = Math.hypot(dx, dy);
  const bend = reach < 2 * half ? Math.sqrt(half * half - (reach / 2) ** 2) : 0;
  const elbow: [number, number] = [
    (from[0] + to[0]) / 2 + (out * bend * dy) / (reach || 1),
    (from[1] + to[1]) / 2 - (out * bend * dx) / (reach || 1),
  ];
  return `${from.join(",")} ${elbow.join(",")} ${to.join(",")}`;
}

/** Seen from the front, in the chair's frame: the person, the chair, the wheel edge-on, and its
 *  upper handle to take. */
function FrontView({
  wheel,
  pose,
  onTilt,
}: {
  wheel: Wheel;
  pose: Pose;
  onTilt?: (tilt: number, side: 1 | -1) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [held, setHeld] = useState(false);
  const X = (x: number) => FRONT.x + x * FRONT.px;
  const Y = (z: number) => FRONT.floor - z * FRONT.px;
  const hub: [number, number] = [X(0), Y(BODY.hub_z)];
  const angle = pose.side * pose.tilt;
  const h = BODY.handle_m * FRONT.px;
  const up: [number, number] = [hub[0] + h * Math.sin(angle), hub[1] - h * Math.cos(angle)];
  const down: [number, number] = [hub[0] - h * Math.sin(angle), hub[1] + h * Math.cos(angle)];
  const r = wheel.radius_m * FRONT.px;
  // The coloured spoke's end, seen edge-on: it slides along the rim's line.
  const along = -r * Math.sin(pose.spun);
  const mark: [number, number] = [hub[0] + along * Math.cos(angle), hub[1] + along * Math.sin(angle)];
  const colour = hue(BODY_HUE);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onTilt) return;
    const a = Math.atan2(p[0] - hub[0], hub[1] - p[1]);
    onTilt(Math.abs(a), a < 0 ? -1 : 1);
  };
  const release = () => setHeld(false);
  return (
    <svg
      viewBox={`0 0 ${FRONT.width} ${FRONT.height}`}
      role="img"
      aria-label={t("experiments.swivel.front_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${onTilt ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => held && follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line x1={0} y1={FRONT.floor} x2={FRONT.width} y2={FRONT.floor} stroke="currentColor" strokeOpacity={0.4} />
      {/* The chair: its foot, its column, its seat. */}
      <line
        x1={X(-0.3)}
        y1={Y(0.03)}
        x2={X(0.3)}
        y2={Y(0.03)}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line x1={X(0)} y1={Y(0.03)} x2={X(0)} y2={Y(BODY.seat_z)} stroke="currentColor" strokeWidth={6} />
      <rect
        x={X(-BODY.seat_r)}
        y={Y(BODY.seat_z + 0.05)}
        width={2 * BODY.seat_r * FRONT.px}
        height={0.05 * FRONT.px}
        rx={4}
        fill="currentColor"
        fillOpacity={0.5}
      />
      {/* The person, facing us: the legs down to the foot ring, the trunk, the head. */}
      {[-1, 1].map((s) => (
        <rect
          key={s}
          x={X(s * 0.11 - 0.055)}
          y={Y(0.56)}
          width={0.11 * FRONT.px}
          height={0.46 * FRONT.px}
          rx={8}
          fill={colour}
          fillOpacity={0.35}
        />
      ))}
      <rect
        x={X(-0.17)}
        y={Y(1.02)}
        width={0.34 * FRONT.px}
        height={0.5 * FRONT.px}
        rx={14}
        fill={colour}
        fillOpacity={0.55}
      />
      <circle cx={X(0)} cy={Y(1.14)} r={0.1 * FRONT.px} fill={colour} fillOpacity={0.7} />
      {/* The wheel edge-on, turned with the axle; its axle and handles. */}
      <g transform={`translate(${hub[0]} ${hub[1]}) rotate(${deg(angle)})`}>
        <ellipse rx={r} ry={0.025 * FRONT.px} fill={hue(WHEEL_HUE)} fillOpacity={0.3} stroke={hue(WHEEL_HUE)} />
        <line x1={0} y1={-h} x2={0} y2={h} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      </g>
      <circle cx={mark[0]} cy={mark[1]} r={3.5} fill={hue(MARK_HUE)} />
      {/* The arms, to the two handles. */}
      {(
        [
          [1, up],
          [-1, down],
        ] as const
      ).map(([s, hand]) => (
        <polyline
          key={s}
          points={arm([X(s * 0.2), Y(BODY.shoulder_z)], hand, 0.3 * FRONT.px, s)}
          fill="none"
          stroke={colour}
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.8}
        />
      ))}
      <circle cx={down[0]} cy={down[1]} r={6} fill={colour} />
      {onTilt ? (
        <g
          ref={holdTouch}
          className={held ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            svg.setPointerCapture?.(e.pointerId);
            setHeld(true);
            follow(svg, e.clientX, e.clientY);
          }}
        >
          <circle cx={up[0]} cy={up[1]} r={18} fill="transparent" />
          <circle cx={up[0]} cy={up[1]} r={8} fill="var(--bg-surface)" stroke={hue(TILT_HUE)} strokeWidth={2.5} />
        </g>
      ) : (
        <circle cx={up[0]} cy={up[1]} r={6} fill={colour} />
      )}
    </svg>
  );
}

/** Seen from above, the floor's frame: the chair turned as far as it has turned, the person on
 *  it, the wheel held in front, the floor's marks, and the turn's arrow. */
function TopView({ wheel, reach, pose }: { wheel: Wheel; reach: number; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = TOP.centre;
  const P = (lateral: number, forward: number): [number, number] => [c + lateral * TOP.px, c - forward * TOP.px];
  const colour = hue(BODY_HUE);
  const across = BODY.handle_m * Math.sin(pose.tilt) * pose.side;
  const hub = P(0, reach);
  const [upX, upY] = P(across, reach);
  const [downX, downY] = P(-across, reach);
  const mark = P(
    -wheel.radius_m * Math.sin(pose.spun) * Math.cos(pose.tilt),
    reach + wheel.radius_m * Math.cos(pose.spun),
  );
  // The turn's arrow round the seat, the longer the faster, anticlockwise for a positive turn.
  const sweep = Math.min(Math.abs(pose.rate) / 3, 1) * 1.6 * Math.PI;
  const arrowR = 0.34 * TOP.px;
  const start = Math.PI / 2 + 0.3;
  const end = start + Math.sign(pose.rate) * sweep;
  const at = (a: number): [number, number] => [c + arrowR * Math.cos(a), c - arrowR * Math.sin(a)];
  const [ex, ey] = at(end);
  const tip = Math.sign(pose.rate) * 0.18;
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.swivel.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      {/* The floor's marks, which stay where they are. */}
      {Array.from({ length: 24 }, (_, k) => {
        const a = (k * Math.PI) / 12;
        const long = k % 6 === 0 ? 10 : 5;
        return (
          <line
            key={k}
            x1={c + 124 * Math.cos(a)}
            y1={c - 124 * Math.sin(a)}
            x2={c + (124 - long) * Math.cos(a)}
            y2={c - (124 - long) * Math.sin(a)}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        );
      })}
      <g transform={`rotate(${-deg(pose.turned)} ${c} ${c})`}>
        <circle cx={c} cy={c} r={BODY.seat_r * TOP.px} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
        {[-1, 1].map((s) => (
          <rect
            key={s}
            x={P(s * 0.11 - 0.06, 0)[0]}
            y={P(0, 0.42)[1]}
            width={0.12 * TOP.px}
            height={0.42 * TOP.px}
            rx={6}
            fill={colour}
            fillOpacity={0.35}
          />
        ))}
        <ellipse cx={c} cy={P(0, -0.03)[1]} rx={0.2 * TOP.px} ry={0.11 * TOP.px} fill={colour} fillOpacity={0.55} />
        <circle cx={c} cy={P(0, -0.02)[1]} r={0.09 * TOP.px} fill={colour} fillOpacity={0.75} />
        {(
          [
            [1, [upX, upY]],
            [-1, [downX, downY]],
          ] as const
        ).map(([s, hand]) => (
          <line
            key={s}
            x1={P(s * 0.2, 0)[0]}
            y1={c}
            x2={hand[0]}
            y2={hand[1]}
            stroke={colour}
            strokeWidth={6}
            strokeLinecap="round"
            strokeOpacity={0.8}
          />
        ))}
        <ellipse
          cx={hub[0]}
          cy={hub[1]}
          rx={Math.max(wheel.radius_m * Math.abs(Math.cos(pose.tilt)) * TOP.px, 1.5)}
          ry={wheel.radius_m * TOP.px}
          fill={hue(WHEEL_HUE)}
          fillOpacity={0.2}
          stroke={hue(WHEEL_HUE)}
          strokeWidth={2}
        />
        <line x1={downX} y1={downY} x2={upX} y2={upY} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        <circle cx={mark[0]} cy={mark[1]} r={3.5} fill={hue(MARK_HUE)} />
        {/* A mark on the seat's rim, so its turn shows. */}
        <circle cx={c} cy={c + BODY.seat_r * TOP.px} r={4} fill={hue(TURN_HUE)} />
      </g>
      {sweep > 0.05 && (
        <g stroke={hue(TURN_HUE)} strokeWidth={2.5} fill="none" strokeLinecap="round">
          <path
            d={`M${at(start).join(",")} A${arrowR},${arrowR} 0 ${sweep > Math.PI ? 1 : 0} ${pose.rate > 0 ? 0 : 1} ${ex},${ey}`}
          />
          <polyline points={`${at(end - tip * 1.4).join(",")} ${ex},${ey}`} />
        </g>
      )}
      <circle cx={c} cy={c} r={3} className="fill-current text-primary" />
    </svg>
  );
}

function Views({
  build,
  reach,
  pose,
  onTilt,
  preview = false,
}: {
  build: Build;
  reach: number;
  pose: Pose;
  onTilt?: (tilt: number, side: 1 | -1) => void;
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
      <FrontView wheel={build.wheel} pose={pose} onTilt={onTilt} />
      <TopView wheel={build.wheel} reach={reach} pose={pose} />
    </div>
  );
}

/**
 * The chair and the wheel (`experiments.swivel`): sit on a swivel chair with
 * a spinning wheel and tilt its axle; the chair turns as the wheel's upright
 * part falls, from the browser port (`simulate/swivel.ts`, held to the engine
 * by `simulate.test.ts`). No route: the wheel and the chair come with the
 * defaults.
 */
export function SwivelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swivel;
  const [chosen, setBuild] = useState<Build | null>(null);
  const build: Build | null = chosen ?? (start ? built(start) : null);
  const [reachHere, setReach] = useState<number | null>(null);
  const reach = reachHere ?? build?.chair.reach_m ?? REACH_M[0];
  // A check case's "Set it up": the spin and the bearing here; the play,
  // built anew for them, takes the reach and the tilt.
  useTakeCheckRequest("swivel", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="swivel"
      atTheExhibit={
        <>
          <p>{t("experiments.swivel.at.sit")}</p>
          <p>{t("experiments.swivel.at.tilt")}</p>
        </>
      }
      whatHappens={<SwivelModel />}
      computed={<SwivelComputed />}
      sweetSpot={
        build ? (
          <SwivelTrick build={build} reach={reach} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new wheel or bearing is a new start, at rest with the wheel upright. */}
          <SwivelPlay
            key={JSON.stringify(build)}
            build={build}
            reach={reach}
            onReach={setReach}
            onBuild={setBuild}
            held={held}
          />
          <SwivelBuildCard build={build} reach={reach} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Turned over, held, brought back, again and again, for the overview. */
export function SwivelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swivel;
  return start ? (
    <SwivelPlay build={built(start)} reach={start.chair.reach_m} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The chair's turn against the tilt, from rest without loss, every two degrees. */
function curveRows(c: Chair, w: Wheel): { tilt: number; turn: number }[] {
  return Array.from({ length: 91 }, (_, k) => ({ tilt: 2 * k, turn: fromRestRadS(c, w, rad(2 * k)) / (2 * Math.PI) }));
}

function SwivelPlay({
  build,
  reach,
  onReach,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  build: Build;
  reach: number;
  onReach?: (next: number) => void;
  onBuild?: (next: Build) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { wheel } = build;
  const chair: Chair = { ...build.chair, reach_m: reach };
  const { running, setRunning } = useRunning({ preview, paused });
  const sim = useRef<{ state: State; spun: number; clock: number } | null>(null);
  if (sim.current === null) sim.current = { state: rest(wheel), spun: 0, clock: 0 };
  const [wish, setWish] = useState(0);
  const [side, setSide] = useState<1 | -1>(1);
  const [view, setView] = useState<{ state: State; spun: number; torque: number; push: number }>(() => ({
    state: rest(wheel),
    spun: 0,
    torque: 0,
    push: 0,
  }));
  const rows = useMemo(() => curveRows({ ...build.chair, reach_m: reach }, wheel), [build.chair, reach, wheel]);

  useFrameLoop(running, (dt) => {
    const current = sim.current;
    if (!current || dt <= 0) return;
    current.clock += dt;
    let target = rad(wish);
    if (preview) {
      // The preview's cycle: over after a second, back after six, from rest again after ten.
      if (current.clock >= PREVIEW.again) {
        current.clock = 0;
        // From rest again where the chair stands, so the view does not jump back.
        current.state = { ...rest(wheel), turned_rad: current.state.turned_rad };
      }
      target = current.clock >= PREVIEW.over && current.clock < PREVIEW.back ? Math.PI : 0;
    }
    const before = current.state;
    const after = step(chair, wheel, before, target, dt);
    current.state = after;
    current.spun += (spinRadS(wheel) - after.rate_rad_s * Math.cos(after.tilt_rad)) * dt;
    if (!preview && after.tilt_rad === Math.PI && held && !held.shown) held.show();
    setView({
      state: after,
      spun: current.spun,
      torque: handsTorqueNm(wheel, (after.tilt_rad - before.tilt_rad) / dt),
      push: pushNm(wheel, before.tilt_rad, after.tilt_rad, dt),
    });
  });

  const restart = () => {
    sim.current = { state: rest(wheel), spun: 0, clock: 0 };
    setWish(0);
    setView({ state: rest(wheel), spun: 0, torque: 0, push: 0 });
  };
  const turnOver = () => {
    setWish(view.state.tilt_rad < Math.PI / 2 ? 180 : 0);
    setRunning(true);
  };
  // The case's reach and tilt, from rest, once the page has built its spin and bearing.
  useCheckSetting("swivel", (setting) => {
    if (preview || !sameBuild(buildOf(build, setting), build)) return false;
    onReach?.(settingNumber(setting, "reach_m", reach));
    restart();
    setSide(1);
    setWish(settingNumber(setting, "tilt_deg", 0));
    setRunning(true);
    return true;
  });

  const s = view.state;
  const pose: Pose = { tilt: s.tilt_rad, side, turned: s.turned_rad, spun: view.spun, rate: s.rate_rad_s };
  const views = (
    <Views
      build={build}
      reach={reach}
      pose={pose}
      preview={preview}
      onTilt={
        preview
          ? undefined
          : (tilt, toSide) => {
              setWish(Math.round(deg(tilt)));
              if (tilt > 0.05) setSide(toSide);
              setRunning(true);
            }
      }
    />
  );
  if (preview) return views;

  // The held answer's two closed forms, not `figures`, whose replay is no work for every frame.
  const flipTurns = fromRestRadS(chair, wheel, Math.PI) / (2 * Math.PI);
  const levelTurns = fromRestRadS(chair, wheel, Math.PI / 2) / (2 * Math.PI);
  const lW = spinMomentum(wheel);
  const tiles: Tile[] = [
    {
      key: "turn",
      label: t("experiments.swivel.figures.turn"),
      value: s.rate_rad_s / (2 * Math.PI),
      digits: 2,
      unit: t("experiments.swivel.figures.per_s"),
    },
    { key: "tilt", label: t("experiments.swivel.figures.tilt"), value: deg(s.tilt_rad), digits: 0, unit: "°" },
    { key: "torque", label: t("experiments.swivel.figures.torque"), value: view.torque, digits: 1, unit: "N·m" },
    { key: "push", label: t("experiments.swivel.figures.push"), value: view.push, digits: 1, unit: "N·m" },
    {
      key: "chair",
      label: t("experiments.swivel.figures.chair_share"),
      value: s.rate_rad_s * chairInertiaKgM2(chair, wheel, s.tilt_rad),
      digits: 2,
      unit: "kg·m²/s",
    },
    {
      key: "wheel",
      label: t("experiments.swivel.figures.wheel_up"),
      value: lW * Math.cos(s.tilt_rad),
      digits: 2,
      unit: "kg·m²/s",
    },
  ];
  const verdict = t("experiments.swivel.play.verdict", {
    flip: formatNumber(flipTurns, 2, locale),
    level: formatNumber(levelTurns, 2, locale),
  });
  return (
    <WidgetCard
      title={t("experiments.swivel.play.title")}
      hint={t("experiments.swivel.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={turnOver}>
            <FlipVertical2 className="size-4" aria-hidden />
            {t("experiments.swivel.play.turn_over")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={restart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.swivel.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.swivel.play.tilt")}
            unit="°"
            value={wish}
            min={0}
            max={180}
            step={5}
            digits={0}
            hint={t("experiments.swivel.play.tilt_hint")}
            onChange={(v) => {
              setWish(v);
              setRunning(true);
            }}
          />
          <SliderField
            label={t("experiments.swivel.play.reach")}
            unit="cm"
            value={reach * 100}
            min={REACH_CM.min}
            max={REACH_CM.max}
            step={1}
            digits={0}
            hint={t("experiments.swivel.play.reach_hint")}
            onChange={(v) => onReach?.(Math.min(REACH_M[1], Math.max(REACH_M[0], v / 100)))}
          />
          <SliderField
            label={t("experiments.swivel.play.spin")}
            unit={t("experiments.swivel.figures.per_s")}
            value={wheel.turns_per_s}
            min={SPIN.min}
            max={SPIN.max}
            step={0.5}
            digits={1}
            hint={t("experiments.swivel.play.spin_hint")}
            onChange={(v) =>
              onBuild?.(
                built({ ...build, wheel: { ...wheel, turns_per_s: Math.min(SPIN.max, Math.max(SPIN.min, v)) } }),
              )
            }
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
        <p className="text-sm text-secondary">{t("experiments.swivel.chart.hint")}</p>
        <SeriesChart
          rows={rows}
          series={[{ key: "turn", label: t("experiments.swivel.chart.turn"), color: hue(TURN_HUE), curve: "linear" }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.swivel.chart.turn")} (${t("experiments.swivel.figures.per_s")})`,
              format: (v) => formatNumber(v, 2, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "tilt",
            title: `${t("experiments.swivel.chart.tilt")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          valueFormat={(v) => formatNumber(v, 3, locale)}
          references={[{ axis: "x", value: deg(s.tilt_rad), label: t("experiments.swivel.chart.now") }]}
          animationMs={0}
        />
      </div>
    </WidgetCard>
  );
}

function SwivelBuildCard({ build, reach, onBuild }: { build: Build; reach: number; onBuild: (next: Build) => void }) {
  const { t } = useTranslation();
  const { wheel, chair } = build;
  const shown = figures({ ...chair, reach_m: reach }, wheel);
  const tiles: Tile[] = [
    {
      key: "wheel_inertia",
      label: t("experiments.swivel.figures.wheel_inertia"),
      value: shown.wheel_inertia_kg_m2,
      digits: 3,
      unit: "kg·m²",
    },
    {
      key: "wheel_momentum",
      label: t("experiments.swivel.figures.wheel_momentum"),
      value: shown.wheel_momentum,
      digits: 2,
      unit: "kg·m²/s",
    },
    {
      key: "chair_inertia",
      label: t("experiments.swivel.figures.chair_inertia"),
      value: shown.chair_inertia_kg_m2,
      digits: 2,
      unit: "kg·m²",
    },
    { key: "stops", label: t("experiments.swivel.figures.stops"), value: shown.stops_after_s, digits: 0, unit: "s" },
  ];
  return (
    <WidgetCard title={t("experiments.swivel.change.title")} hint={t("experiments.swivel.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.swivel.change.rim")}
          unit="kg"
          value={wheel.rim_kg}
          min={1}
          max={4}
          step={0.1}
          digits={1}
          hint={t("experiments.swivel.change.rim_hint")}
          onChange={(v) => onBuild(built({ ...build, wheel: { ...wheel, rim_kg: Math.min(4, Math.max(1, v)) } }))}
        />
        <SliderField
          label={t("experiments.swivel.change.seated")}
          unit="kg·m²"
          value={chair.seated_kg_m2}
          min={1}
          max={4}
          step={0.1}
          digits={1}
          hint={t("experiments.swivel.change.seated_hint")}
          onChange={(v) => onBuild(built({ ...build, chair: { ...chair, seated_kg_m2: Math.min(4, Math.max(1, v)) } }))}
        />
        <SliderField
          label={t("experiments.swivel.change.friction")}
          unit="N·m"
          value={chair.friction_n_m}
          min={0}
          max={0.5}
          step={0.01}
          digits={2}
          hint={t("experiments.swivel.change.friction_hint")}
          onChange={(v) =>
            onBuild(built({ ...build, chair: { ...chair, friction_n_m: Math.min(0.5, Math.max(0, v)) } }))
          }
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function SwivelModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.swivel.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.swivel.model.intro")}</p>
      <Equation
        tex={String.raw`L_z = I_c(\theta)\,\Omega + I_w\,\omega\cos\theta = \text{const.}`}
        reads={t("experiments.swivel.model.kept")}
        symbols={[
          { tex: "L_z", meaning: s("Lz"), unit: "kg·m²/s" },
          { tex: "I_c", meaning: s("Ic"), unit: "kg·m²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I_w", meaning: s("Iw"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`I_w = m\,r^2, \qquad \omega = 2\pi n`}
        reads={t("experiments.swivel.model.wheel")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} I_c(\theta) &= I_0 + 2\,m_a\,\frac{s^2 + d^2}{3} \\ &\quad + m\,d^2 + \tfrac12\,m\,r^2 \sin^2\theta \end{aligned}`}
        reads={t("experiments.swivel.model.chair")}
        symbols={[
          { tex: "I_0", meaning: s("I0"), unit: "kg·m²" },
          { tex: "m_a", meaning: s("ma"), unit: "kg" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega = \frac{I_w\,\omega\,(1 - \cos\theta)}{I_c(\theta)}`}
        reads={t("experiments.swivel.model.turn")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I_w", meaning: s("Iw"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "I_c", meaning: s("Ic"), unit: "kg·m²" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = I_w\,\omega\,\dot\theta, \qquad \tau_z = I_w\,\omega\,\dot\theta\,\sin\theta`}
        reads={t("experiments.swivel.model.hands")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\dot\theta`, meaning: s("theta_dot"), unit: "rad/s" },
          { tex: String.raw`\tau_z`, meaning: s("tau_z"), unit: "N·m" },
        ]}
      />
      <p>{t("experiments.swivel.model.left_out")}</p>
    </>
  );
}

function SwivelTrick({ build, reach }: { build: Build; reach: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const chair: Chair = { ...build.chair, reach_m: reach };
  const shown = figures(chair, build.wheel);
  const rows = useMemo(() => {
    const r = run({ ...build.chair, reach_m: reach }, build.wheel, REPLAY, REPLAY_S);
    // Every sixth step: ten points a second are plenty for a line this smooth.
    return r.t.flatMap((time, j) => (j % 6 === 0 ? [{ t: time, turn: r.turns_per_s[j], tilt: r.tilt_deg[j] }] : []));
  }, [build, reach]);
  return (
    <>
      <p>
        {t("experiments.swivel.sweet.flip", {
          flip: formatNumber(shown.flip_turns_per_s, 2, locale),
          level: formatNumber(shown.level_turns_per_s, 2, locale),
          ratio: formatNumber(shown.flip_ratio, 2, locale),
        })}
      </p>
      <Equation
        tex={String.raw`\Omega_{180^\circ} = \frac{2\,I_w\,\omega}{I_c}`}
        reads={t("experiments.swivel.sweet.formula")}
        symbols={[
          { tex: String.raw`\Omega_{180^\circ}`, meaning: t("experiments.swivel.symbols.Omega_flip"), unit: "rad/s" },
        ]}
      />
      <p>
        {t("experiments.swivel.sweet.hands", {
          torque: formatNumber(shown.flip_torque_n_m, 1, locale),
          energy: formatNumber(shown.flip_energy_j, 1, locale),
        })}
      </p>
      <p>
        {shown.stops_after_s === null
          ? t("experiments.swivel.sweet.replay_free")
          : t("experiments.swivel.sweet.replay", {
              back: formatNumber(Math.abs(shown.back_turns_per_s), 3, locale),
              stops: formatNumber(shown.stops_after_s, 0, locale),
            })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          {
            key: "turn",
            label: t("experiments.swivel.chart.turn"),
            color: hue(TURN_HUE),
            axis: "turn",
            curve: "linear",
          },
          {
            key: "tilt",
            label: t("experiments.swivel.chart.tilt"),
            color: hue(TILT_HUE),
            axis: "tilt",
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "turn",
            title: `${t("experiments.swivel.chart.turn")} (${t("experiments.swivel.figures.per_s")})`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
          {
            id: "tilt",
            title: `${t("experiments.swivel.chart.tilt")} (°)`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.swivel.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        valueFormat={(v) => formatNumber(v, 3, locale)}
        animationMs={0}
      />
    </>
  );
}

/** How the page computes the chair: the kept part and the bearing's toll, a frame at a time. */
function SwivelComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.swivel.computed.${key}`);
  const s = (key: string) => t(`experiments.swivel.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= L_z - I_w\,\omega\cos\theta, & h' &= \operatorname{sgn}(h)\,\max\bigl(0,\ |h| - \tau_f\,\Delta t\bigr), \\ L_z' &= L_z - (h - h'), & \Omega &= \frac{h'}{I_c(\theta)} \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "kg·m²/s" },
          { tex: String.raw`\tau_f`, meaning: s("tau_f"), unit: "N·m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("hands")}</p>
      <p>{c("check")}</p>
    </>
  );
}
