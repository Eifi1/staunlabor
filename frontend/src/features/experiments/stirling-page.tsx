import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hand, RotateCcw, RotateCw } from "lucide-react";
import { Button, useFrameLoop, RunPauseButton } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT_REST,
  HAND_C,
  HOT_WATER_C,
  ICE_C,
  PLATE_MAX_C,
  PLATE_MIN_C,
  PUSH_RAD_S,
  REST_RAD,
  ROOM_C,
  ROOM_PA,
  STEP_S,
  cycle,
  deadM3,
  figures,
  idealLoop,
  loop,
  pressurePa,
  steadySpeedRadS,
  step,
  sweptM3,
  volumeM3,
  type Flywheel,
  type StirlingEngine,
} from "./simulate/stirling";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** Real time, and a quarter of it to follow the displacer and the piston. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The plate slider: ice to hot water, a degree a step. */
const PLATE_LOW_C = 0;
const PLATE_HIGH_C = 95;

/** Points of the loop the p–V view draws, and of the trail behind the point:
 *  three quarters of a turn. */
const LOOP_POINTS = 180;
const TRAIL_POINTS = 45;
const TRAIL_RAD = 1.5 * Math.PI;

/** The trick's chart: the plate from ice to hot water, a degree a row. */
const CHART_STEP_C = 1;

const SCHMIDT_HUE = 0;
const IDEAL_HUE = 3;
const SPEED_HUE = 1;

/** The drawing, in its own units: the flywheel's axle and radius, the crank's
 *  radius (the displacer and the piston each move twice it), the chamber's
 *  inside, the displacer's thickness, the power cylinder. */
const AXLE = { x: 150, y: 68 } as const;
const WHEEL_R = 48;
const CRANK_R = 11;
const CHAMBER = { left: 40, right: 260, top: 164, bottom: 200 } as const;
const DISPLACER_TALL = 12;
const DISPLACER_ROD_X = 118;
const CYLINDER = { x: 182, half: 10, top: 112 } as const;
const PISTON_TALL = 8;
/** Where the piston's top stands at its lowest, and the displacer's. */
const PISTON_LOW = CHAMBER.top - 12;
const DISPLACER_LOW = CHAMBER.bottom - 1 - DISPLACER_TALL;

/** A temperature as a colour, the same in light and dark: blue at 0 °C,
 *  grey at the room's 20 °C (the engine's `ROOM_C`), red at the slider's
 *  95 °C. */
function warmth(c: number): string {
  const [from, to, f] =
    c <= ROOM_C
      ? [[70, 130, 220], [150, 150, 150], Math.max(0, c) / ROOM_C]
      : [[150, 150, 150], [220, 70, 50], Math.min(1, (c - ROOM_C) / (PLATE_HIGH_C - ROOM_C))];
  const mix = (k: number) => Math.round(from[k] + (to[k] - from[k]) * f);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

/** A value the engine takes: typed past a slider's end, it stops at the engine's bound. */
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Turns a minute from rad/s. */
const rpm = (radS: number) => (radS * 60) / (2 * Math.PI);

/** The case's engine: the exhibit's own build with the case's plate. */
function engineOf(exhibit: StirlingEngine, setting: CheckSetting): StirlingEngine {
  return { ...exhibit, plate_c: settingNumber(setting, "plate_c", exhibit.plate_c) };
}

/** How the case's flywheel starts: at rest, or pushed forwards. */
function startOf(setting: CheckSetting): Flywheel {
  return setting.start === "forward" ? { angle_rad: REST_RAD, speed_rad_s: PUSH_RAD_S } : AT_REST;
}

/**
 * The Stirling engine (`experiments.stirling`): Schmidt's isothermal loop and
 * the flywheel stepped against it, all from the browser port
 * (`simulate/stirling.ts`, held to the engine by `simulate.test.ts`). No
 * route: the engine comes with the defaults.
 */
export function StirlingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const exhibit = defaults.data?.stirling ?? null;
  const [build, setBuild] = useState<StirlingEngine | null>(null);
  const engine = build ?? exhibit;
  // A check case's "Set it up": the exhibit's own engine on the case's plate;
  // the play, once its engine is that, starts the flywheel as the case says.
  useTakeCheckRequest("stirling", engine, (setting, current) => {
    const next = engineOf(exhibit ?? current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="stirling"
      atTheExhibit={
        <>
          <p>{t("experiments.stirling.at.engine")}</p>
          <p>{t("experiments.stirling.at.inside")}</p>
          <p>{t("experiments.stirling.at.ice")}</p>
        </>
      }
      whatHappens={<StirlingModel />}
      computed={<StirlingComputed />}
      sweetSpot={engine ? <StirlingTrick engine={engine} /> : null}
    >
      {defaults.isPending || !engine || !exhibit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <StirlingPlay engine={engine} exhibit={exhibit} onChange={setBuild} />
          <StirlingBuild engine={engine} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Set on hot water, it starts by itself and runs up to its speed. */
export function StirlingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const engine = defaults.data?.stirling;
  return engine ? (
    <StirlingPlay engine={engine} exhibit={engine} onChange={() => {}} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The engine from the side, its flywheel face on: the cup below, the two
 *  plates and the displacer between them, the power cylinder, the crank. */
function EngineView({ engine, angle }: { engine: StirlingEngine; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const phase = (engine.phase_deg * Math.PI) / 180;
  const pin = (a: number) => [AXLE.x - CRANK_R * Math.sin(a), AXLE.y + CRANK_R * Math.cos(a)] as const;
  const [dx, dy] = pin(angle);
  const [px, py] = pin(angle - phase);
  // Each moves as its crank pin does: the displacer up by 1 − cos θ, the piston by 1 − cos(θ − φ).
  const displacerTop = DISPLACER_LOW - CRANK_R * (1 - Math.cos(angle));
  const pistonTop = PISTON_LOW - CRANK_R * (1 - Math.cos(angle - phase));
  const rodTop = displacerTop - 58;
  const below = warmth(engine.plate_c);
  const above = warmth(engine.room_c);
  const iced = engine.plate_c <= 2;
  const spokes = [0, 1, 2].map((k) => angle + (2 * Math.PI * k) / 3);
  const label = t("experiments.stirling.view", { plate: formatNumber(engine.plate_c, 0, locale) });
  return (
    <svg viewBox="0 0 300 250" role="img" aria-label={label} className={VIEW_FRAME}>
      {/* The cup the engine stands on, its water as warm as the plate, or ice. */}
      <path d="M 70 206 L 230 206 L 218 246 L 82 246 Z" fill="currentColor" fillOpacity={0.12} />
      {iced ? (
        [86, 122, 158, 194].map((x) => (
          <rect key={x} x={x} y={212} width={22} height={20} rx={3} fill="#dff3fb" stroke="#7fb8e0" />
        ))
      ) : (
        <path d="M 72 210 L 228 210 L 218 244 L 82 244 Z" fill={below} fillOpacity={0.55} />
      )}
      <text x={236} y={232} fontSize={11} className="fill-current text-primary">
        {`${formatNumber(engine.plate_c, 0, locale)} °C`}
      </text>
      {/* The air below the displacer at the plate's warmth, above it at the room's. */}
      <rect
        x={CHAMBER.left}
        y={displacerTop + DISPLACER_TALL}
        width={CHAMBER.right - CHAMBER.left}
        height={CHAMBER.bottom - displacerTop - DISPLACER_TALL}
        fill={below}
        fillOpacity={0.45}
      />
      <rect
        x={CHAMBER.left}
        y={CHAMBER.top}
        width={CHAMBER.right - CHAMBER.left}
        height={displacerTop - CHAMBER.top}
        fill={above}
        fillOpacity={0.35}
      />
      <rect
        x={CYLINDER.x - CYLINDER.half}
        y={pistonTop + PISTON_TALL}
        width={2 * CYLINDER.half}
        height={CHAMBER.top - pistonTop - PISTON_TALL}
        fill={above}
        fillOpacity={0.35}
      />
      {/* The plates: the lower one on the cup, the upper one in the room's air. */}
      <rect x={CHAMBER.left - 6} y={CHAMBER.bottom} width={CHAMBER.right - CHAMBER.left + 12} height={5} fill={below} />
      <rect
        x={CHAMBER.left - 6}
        y={CHAMBER.top - 5}
        width={CHAMBER.right - CHAMBER.left + 12}
        height={5}
        className="fill-current"
        fillOpacity={0.55}
      />
      <g stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        <line x1={CHAMBER.left} y1={CHAMBER.top} x2={CHAMBER.left} y2={CHAMBER.bottom} />
        <line x1={CHAMBER.right} y1={CHAMBER.top} x2={CHAMBER.right} y2={CHAMBER.bottom} />
        {/* The power cylinder, open into the space above the displacer. */}
        <line x1={CYLINDER.x - CYLINDER.half} y1={CYLINDER.top} x2={CYLINDER.x - CYLINDER.half} y2={CHAMBER.top - 5} />
        <line x1={CYLINDER.x + CYLINDER.half} y1={CYLINDER.top} x2={CYLINDER.x + CYLINDER.half} y2={CHAMBER.top - 5} />
        {/* The bearing's post. */}
        <line x1={AXLE.x} y1={AXLE.y} x2={AXLE.x} y2={CHAMBER.top - 5} strokeOpacity={0.5} />
      </g>
      {/* The displacer, light foam, and its rod through the upper plate. */}
      <rect
        x={CHAMBER.left + 4}
        y={displacerTop}
        width={CHAMBER.right - CHAMBER.left - 8}
        height={DISPLACER_TALL}
        rx={2}
        fill="#f6f3ea"
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={DISPLACER_ROD_X}
        y1={displacerTop}
        x2={DISPLACER_ROD_X}
        y2={rodTop}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {/* The piston. */}
      <rect
        x={CYLINDER.x - CYLINDER.half + 1}
        y={pistonTop}
        width={2 * CYLINDER.half - 2}
        height={PISTON_TALL}
        rx={1.5}
        className="fill-current text-primary"
      />
      {/* The flywheel, face on, with its spokes. */}
      <circle
        cx={AXLE.x}
        cy={AXLE.y}
        r={WHEEL_R}
        fill="none"
        stroke={hue(SCHMIDT_HUE)}
        strokeWidth={5}
        strokeOpacity={0.8}
      />
      {spokes.map((a, k) => (
        <line
          key={k}
          x1={AXLE.x}
          y1={AXLE.y}
          x2={AXLE.x - WHEEL_R * Math.sin(a)}
          y2={AXLE.y + WHEEL_R * Math.cos(a)}
          stroke={hue(SCHMIDT_HUE)}
          strokeWidth={2}
          strokeOpacity={0.8}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {/* The connecting rods from the crank pins, a quarter turn apart. */}
      <g stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" className="text-primary">
        <line x1={dx} y1={dy} x2={DISPLACER_ROD_X} y2={rodTop} />
        <line x1={px} y1={py} x2={CYLINDER.x} y2={pistonTop} />
      </g>
      <circle cx={dx} cy={dy} r={2.5} className="fill-current text-primary" />
      <circle cx={px} cy={py} r={2.5} className="fill-current text-primary" />
      <circle cx={AXLE.x} cy={AXLE.y} r={3} className="fill-current" />
    </svg>
  );
}

/** The p–V diagram: the engine's loop, its area filled, the ideal cycle
 *  dashed round it, and the point the air is at, with the last three quarters
 *  of a turn behind it. The axes hold for every plate the slider offers. */
function LoopView({ engine, angle, speed }: { engine: StirlingEngine; angle: number; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = useMemo(() => loop(engine, LOOP_POINTS), [engine]);
  const ideal = useMemo(() => idealLoop(engine), [engine]);
  // The frame: the ideal cycle on the hottest and the coldest plate the
  // slider offers, in the engine's own geometry, so a plate moved does not
  // move the axes.
  const frame = useMemo(() => {
    const ps = [PLATE_LOW_C, PLATE_HIGH_C].flatMap((plate) =>
      idealLoop({ ...engine, plate_c: plate }).map(([, p]) => p),
    );
    const c = cycle(engine);
    const vSpan = c.max_volume_m3 - c.min_volume_m3;
    const pLow = Math.min(...ps);
    const pHigh = Math.max(...ps);
    return {
      v0: c.min_volume_m3 - 0.15 * vSpan,
      v1: c.max_volume_m3 + 0.15 * vSpan,
      p0: pLow - 0.08 * (pHigh - pLow),
      p1: pHigh + 0.08 * (pHigh - pLow),
    };
  }, [engine]);
  const W = 300;
  const H = 200;
  const pad = { left: 44, right: 10, top: 10, bottom: 30 };
  const x = (v: number) => pad.left + ((v - frame.v0) / (frame.v1 - frame.v0)) * (W - pad.left - pad.right);
  const y = (p: number) => H - pad.bottom - ((p - frame.p0) / (frame.p1 - frame.p0)) * (H - pad.top - pad.bottom);
  const path = (vp: readonly (readonly [number, number])[]) =>
    vp.map(([v, p], k) => `${k ? "L" : "M"} ${x(v).toFixed(2)} ${y(p).toFixed(2)}`).join(" ");
  const sense = speed > 0 ? 1 : speed < 0 ? -1 : 0;
  const trail =
    sense === 0
      ? []
      : Array.from({ length: TRAIL_POINTS + 1 }, (_, k) => {
          const a = angle - sense * TRAIL_RAD * (1 - k / TRAIL_POINTS);
          return [volumeM3(engine, a), pressurePa(engine, a)] as const;
        });
  const now = [volumeM3(engine, angle), pressurePa(engine, angle)] as const;
  const hpa = (p: number) => formatNumber(p / 100, 0, locale);
  const cm3 = (v: number) => formatNumber(v * 1e6, 1, locale);
  const c = cycle(engine);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={t("experiments.stirling.play.loop_view", {
        work: formatNumber(Math.abs(c.work_j) * 1000, 1, locale),
      })}
      className={VIEW_FRAME}
    >
      <g stroke="currentColor" vectorEffect="non-scaling-stroke" strokeOpacity={0.6}>
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={H - pad.bottom} />
        <line x1={pad.left} y1={H - pad.bottom} x2={W - pad.right} y2={H - pad.bottom} />
      </g>
      <g fontSize={9} className="fill-current">
        {[c.min_volume_m3, c.max_volume_m3].map((v) => (
          <text key={v} x={x(v)} y={H - pad.bottom + 11} textAnchor="middle">
            {cm3(v)}
          </text>
        ))}
        <text x={(pad.left + W - pad.right) / 2} y={H - 4} textAnchor="middle">
          {`${t("experiments.stirling.play.volume")} (cm³)`}
        </text>
        {[frame.p0 + 0.08 * (frame.p1 - frame.p0), ROOM_PA, frame.p1 - 0.08 * (frame.p1 - frame.p0)].map((p) => (
          <text key={p} x={pad.left - 4} y={y(p) + 3} textAnchor="end">
            {hpa(p)}
          </text>
        ))}
        <text
          x={10}
          y={(pad.top + H - pad.bottom) / 2}
          textAnchor="middle"
          transform={`rotate(-90 10 ${(pad.top + H - pad.bottom) / 2})`}
        >
          {`${t("experiments.stirling.play.pressure")} (hPa)`}
        </text>
      </g>
      <line
        x1={pad.left}
        y1={y(ROOM_PA)}
        x2={W - pad.right}
        y2={y(ROOM_PA)}
        stroke="currentColor"
        strokeDasharray="2 3"
        strokeOpacity={0.4}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`${path(ideal)} Z`}
        fill="none"
        stroke={hue(IDEAL_HUE)}
        strokeDasharray="4 3"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`${path(points.map((q) => [q.volume_m3, q.pressure_pa] as const))} Z`}
        fill={hue(SCHMIDT_HUE)}
        fillOpacity={0.18}
        stroke={hue(SCHMIDT_HUE)}
        strokeOpacity={0.3}
        vectorEffect="non-scaling-stroke"
      />
      {trail.length > 0 && (
        <path
          d={path(trail)}
          fill="none"
          stroke={hue(SCHMIDT_HUE)}
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <circle cx={x(now[0])} cy={y(now[1])} r={4} className="fill-current text-primary" />
    </svg>
  );
}

function StirlingPlay({
  engine,
  exhibit,
  onChange,
  preview = false,
  paused = false,
}: {
  engine: StirlingEngine;
  exhibit: StirlingEngine;
  onChange: (next: StirlingEngine) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const fly = useRef<Flywheel>(AT_REST);
  // Time not yet stepped: the flywheel moves in whole steps of the engine's.
  const owed = useRef(0);
  const [shown, setShown] = useState<Flywheel>(AT_REST);
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;

  useFrameLoop(running, (dt) => {
    owed.current += dt * speed;
    let s = fly.current;
    while (owed.current >= STEP_S) {
      s = step(engine, s);
      owed.current -= STEP_S;
    }
    fly.current = s;
    setShown(s);
  });

  const restart = (s: Flywheel) => {
    fly.current = s;
    owed.current = 0;
    setShown(s);
    setRunning(true);
  };
  // The case's run, once the play's engine is the case's.
  useCheckSetting("stirling", (setting) => {
    if (preview || !sameBuild(engineOf(exhibit, setting), engine)) return false;
    restart(startOf(setting));
    return true;
  });

  const view = <EngineView engine={engine} angle={shown.angle_rad} />;
  if (preview) return view;

  const push = (sense: 1 | -1) =>
    restart({ angle_rad: fly.current.angle_rad, speed_rad_s: fly.current.speed_rad_s + sense * PUSH_RAD_S });
  const hold = () => restart({ angle_rad: fly.current.angle_rad, speed_rad_s: 0 });
  const c = cycle(engine);
  const steady = steadySpeedRadS(engine);
  const motion = shown.speed_rad_s > 0 ? "clockwise" : shown.speed_rad_s < 0 ? "anticlockwise" : "still";
  const plate = engine.plate_c > engine.room_c ? "warmer" : engine.plate_c < engine.room_c ? "colder" : "same";
  return (
    <WidgetCard
      title={t("experiments.stirling.play.title")}
      hint={t("experiments.stirling.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => push(1)}>
            <RotateCw className="size-4" aria-hidden />
            {t("experiments.stirling.play.push_clockwise")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => push(-1)}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.stirling.play.push_anticlockwise")}
          </Button>
          <Button variant="secondary" size="sm" onClick={hold}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.stirling.play.hold")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            <div className="view-group grid grid-cols-1 gap-2 sm:grid-cols-2">
              {view}
              <LoopView engine={engine} angle={shown.angle_rad} speed={shown.speed_rad_s} />
            </div>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stirling.play.caption", { room: formatNumber(engine.room_c, 0, locale) })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.stirling.play.${motion}`, {
              rpm: formatNumber(Math.abs(rpm(shown.speed_rad_s)), 0, locale),
            })}{" "}
            {t(`experiments.stirling.play.${plate}`)}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.stirling.play.plate")}
            unit="°C"
            value={engine.plate_c}
            min={PLATE_LOW_C}
            max={PLATE_HIGH_C}
            step={1}
            digits={0}
            hint={t("experiments.stirling.play.plate_hint")}
            marks={[
              { value: ICE_C, label: t("experiments.stirling.play.marks.ice") },
              { value: HAND_C, label: t("experiments.stirling.play.marks.hand") },
              { value: HOT_WATER_C, label: t("experiments.stirling.play.marks.water") },
            ]}
            onChange={(v) => onChange({ ...engine, plate_c: clamp(v, PLATE_MIN_C, PLATE_MAX_C) })}
          />
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.stirling.figures.speed"),
                value: Math.abs(rpm(shown.speed_rad_s)),
                digits: 0,
                unit: t("experiments.stirling.figures.rpm"),
              },
              {
                key: "work",
                label: t("experiments.stirling.figures.work"),
                value: Math.abs(c.work_j) * 1000,
                digits: 1,
                unit: "mJ",
              },
              {
                key: "steady",
                label: t("experiments.stirling.figures.steady"),
                value: Math.abs(rpm(steady)),
                digits: 0,
                unit: t("experiments.stirling.figures.rpm"),
              },
              {
                key: "carnot",
                label: t("experiments.stirling.figures.carnot"),
                value: c.carnot * 100,
                digits: 1,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Change the engine: the piston's lag and stroke, the air left beside the
 *  displacer, the dry friction. */
function StirlingBuild({ engine, onChange }: { engine: StirlingEngine; onChange: (next: StirlingEngine) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = useMemo(() => figures(engine), [engine]);
  const [displacer, piston] = sweptM3(engine);
  const none = t("experiments.stirling.change.never");
  return (
    <WidgetCard title={t("experiments.stirling.change.title")} hint={t("experiments.stirling.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.stirling.change.phase")}
          unit="°"
          value={engine.phase_deg}
          min={0}
          max={180}
          step={5}
          digits={0}
          hint={t("experiments.stirling.change.phase_hint")}
          onChange={(v) => onChange({ ...engine, phase_deg: clamp(v, 0, 180) })}
        />
        <SliderField
          label={t("experiments.stirling.change.stroke")}
          unit="mm"
          value={engine.stroke_m * 1000}
          min={4}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.stirling.change.stroke_hint")}
          onChange={(v) => onChange({ ...engine, stroke_m: clamp(v, 1, 100) / 1000 })}
        />
        <SliderField
          label={t("experiments.stirling.change.clearance")}
          unit="mm"
          value={engine.clearance_m * 1000}
          min={0}
          max={5}
          step={0.1}
          digits={1}
          hint={t("experiments.stirling.change.clearance_hint")}
          onChange={(v) => onChange({ ...engine, clearance_m: clamp(v, 0, 20) / 1000 })}
        />
        <SliderField
          label={t("experiments.stirling.change.friction")}
          unit="mN·m"
          value={engine.friction_n_m * 1000}
          min={0}
          max={3}
          step={0.1}
          digits={1}
          hint={t("experiments.stirling.change.friction_hint")}
          onChange={(v) => onChange({ ...engine, friction_n_m: clamp(v, 0, 100) / 1000 })}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.stirling.change.volumes", {
          displacer: formatNumber(displacer * 1e6, 1, locale),
          piston: formatNumber(piston * 1e6, 1, locale),
          dead: formatNumber(deadM3(engine) * 1e6, 1, locale),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "work",
            label: t("experiments.stirling.figures.work"),
            value: Math.abs(f.work_j) * 1000,
            digits: 1,
            unit: "mJ",
          },
          {
            key: "ideal",
            label: t("experiments.stirling.figures.ideal"),
            value: Math.abs(f.ideal_work_j) * 1000,
            digits: 1,
            unit: "mJ",
          },
          {
            key: "steady",
            label: t("experiments.stirling.figures.steady"),
            value: Math.abs(f.steady_rpm),
            digits: 0,
            unit: t("experiments.stirling.figures.rpm"),
          },
          {
            key: "power",
            label: t("experiments.stirling.figures.power"),
            value: f.power_w * 1000,
            digits: 1,
            unit: "mW",
          },
        ]}
      />
      <p className="text-sm text-secondary" role="status">
        {f.start_below_c === null && f.start_above_c === null
          ? none
          : t("experiments.stirling.change.starts", {
              below: f.start_below_c === null ? "–" : formatNumber(f.start_below_c, 1, locale),
              above: f.start_above_c === null ? "–" : formatNumber(f.start_above_c, 1, locale),
            })}
      </p>
    </WidgetCard>
  );
}

function StirlingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.stirling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.stirling.model.intro")}</p>
      <Equation
        tex={String.raw`V_u = V_d + \frac{V_D}{2}\,(1 - \cos\theta), \qquad V_o = V_d + \frac{V_D}{2}\,(1 + \cos\theta) + \frac{V_P}{2}\,\bigl(1 - \cos(\theta - \varphi)\bigr)`}
        reads={t("experiments.stirling.model.volumes")}
        symbols={[
          { tex: "V_u", meaning: s("vu"), unit: "m³" },
          { tex: "V_o", meaning: s("vo"), unit: "m³" },
          { tex: "V_d", meaning: s("vd"), unit: "m³" },
          { tex: "V_D", meaning: s("v_displacer"), unit: "m³" },
          { tex: "V_P", meaning: s("v_piston"), unit: "m³" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{M R}{V_u/T_u + V_o/T_o}`}
        reads={t("experiments.stirling.model.pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "MR", meaning: s("mr"), unit: "J/K" },
          { tex: "T_u", meaning: s("tu"), unit: "K" },
          { tex: "T_o", meaning: s("to"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`W = \oint p\,dV`}
        reads={t("experiments.stirling.model.work")}
        symbols={[
          { tex: "W", meaning: s("w"), unit: "J" },
          { tex: "V", meaning: s("v"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = \frac{W}{Q_u} = 1 - \frac{T_o}{T_u}`}
        reads={t("experiments.stirling.model.carnot")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "Q_u", meaning: s("qu"), unit: "J" },
        ]}
      />
      <Equation
        tex={String.raw`W_\text{ideal} = M R\,(T_u - T_o)\,\ln\frac{V_\text{max}}{V_\text{min}}`}
        reads={t("experiments.stirling.model.ideal")}
        symbols={[
          { tex: String.raw`W_\text{ideal}`, meaning: s("w_ideal"), unit: "J" },
          { tex: String.raw`V_\text{max}, V_\text{min}`, meaning: s("v_extremes"), unit: "m³" },
        ]}
      />
      <p>{t("experiments.stirling.model.ice")}</p>
    </>
  );
}

function StirlingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.stirling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.stirling.computed.system")}</p>
      <Equation
        tex={String.raw`\frac{d\theta}{dt} = \omega, \qquad I\,\frac{d\omega}{dt} = (p - p_0)\,\frac{dV}{d\theta} - \tau_R\,\operatorname{sgn}\omega - b\,\omega`}
        reads={t("experiments.stirling.computed.flywheel")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "I", meaning: s("i"), unit: "kg·m²" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\tau_R`, meaning: s("tau_r"), unit: "N·m" },
          { tex: "b", meaning: s("b"), unit: "N·m·s" },
        ]}
      />
      <p>{t("experiments.stirling.computed.steps")}</p>
      <Equation
        tex={String.raw`\bar\omega \approx \frac{W/2\pi - \tau_R}{b}`}
        reads={t("experiments.stirling.computed.steady")}
        symbols={[{ tex: String.raw`\bar\omega`, meaning: s("omega_bar"), unit: "rad/s" }]}
      />
      <p>{t("experiments.stirling.computed.left_out")}</p>
    </>
  );
}

function StirlingTrick({ engine }: { engine: StirlingEngine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const out = [];
    for (let plate = PLATE_LOW_C; plate <= PLATE_HIGH_C; plate += CHART_STEP_C) {
      const e = { ...engine, plate_c: plate };
      const c = cycle(e);
      out.push({
        plate,
        work: c.work_j * 1000,
        ideal: c.ideal_work_j * 1000,
        speed: rpm(steadySpeedRadS(e)),
      });
    }
    return out;
  }, [engine]);
  return (
    <>
      <p>{t("experiments.stirling.sweet.loop")}</p>
      <p>{t("experiments.stirling.sweet.order")}</p>
      <p className="text-sm text-secondary">{t("experiments.stirling.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "work", label: t("experiments.stirling.chart.work"), color: hue(SCHMIDT_HUE), axis: "work" },
          {
            key: "ideal",
            label: t("experiments.stirling.chart.ideal"),
            color: hue(IDEAL_HUE),
            axis: "work",
            dashed: true,
          },
          { key: "speed", label: t("experiments.stirling.chart.speed"), color: hue(SPEED_HUE), axis: "speed" },
        ]}
        axes={[
          {
            id: "work",
            title: `${t("experiments.stirling.chart.work_axis")} (mJ)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
          },
          {
            id: "speed",
            title: `${t("experiments.stirling.chart.speed")} (${t("experiments.stirling.figures.rpm")})`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[{ axis: "x", value: engine.room_c, label: t("experiments.stirling.chart.room") }]}
        x={{
          key: "plate",
          title: `${t("experiments.stirling.play.plate")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.stirling.sweet.small")}</p>
    </>
  );
}
