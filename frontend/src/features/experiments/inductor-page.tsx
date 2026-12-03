import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RunPauseButton, ToggleGroup, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { InductorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT_REST,
  AXLES,
  FIELD_DOWN_T,
  FIELD_EAST_T,
  FIELD_NORTH_T,
  acrossT,
  currentA,
  declinationDeg,
  figures,
  frame,
  partsT,
  preset,
  step,
  totalT,
  voltageV,
  type Axle,
  type AxleName,
  type Coil,
  type Meter,
  type Needle,
  type Vector,
} from "./simulate/inductor";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The speed slider's range, turns a second, and its step. */
const MOST_SPEED = 4;
const SPEED_STEP = 0.05;
/** The hand's speed is smoothed over this long, s, so a jerky drag reads steady. */
const HAND_SMOOTH_S = 0.2;
/** The scope shows the last this many seconds. */
const TRACE_S = 4;
/** The meter's needle at full scale, either side of zero, and where its stop is. */
const NEEDLE_DEG = 55;
const STOP = 1.08;
/** The coil as drawn, m: its radius, the axle's half length, the stand's foot. */
const DRAWN_RADIUS = 0.5;
const AXLE_HALF = 0.78;
const GROUND = -0.85;
/** The compass rose's radius on the ground, m. */
const ROSE = 0.9;
/** The camera: turned this far east of north, looking down this far. */
const VIEW_TURN_DEG = 35;
const VIEW_DOWN_DEG = 22;
/** The trick's chart: the axle tilted in the compass's plane, a degree apart. */
const DIPS = Array.from({ length: 181 }, (_, k) => k - 90);
/** The change card's chart: the crank's speeds, a twentieth of a turn apart. */
const SPEEDS = Array.from({ length: 81 }, (_, k) => k * SPEED_STEP);

const COPPER = "#b87333";
const B_HUE = 3;
const ACROSS_HUE = 0;
const ALONG_HUE = 2;
const VOLTAGE_HUE = 1;

/** The three axles the page's question is about. */
const ASKED: readonly AxleName[] = ["vertical", "north_south", "east_west"];

interface Sim {
  theta: number;
  needle: Needle;
  voltage: number;
  rate: number;
  /** The hand's rate, smoothed, while it holds the crank; rad/s. */
  hand: number;
  clock: number;
  /** `[t, U]` a frame, for the scope. */
  trace: [number, number][];
}

const fresh = (): Sim => ({ theta: 0, needle: AT_REST, voltage: 0, rate: 0, hand: 0, clock: 0, trace: [] });

/** Which preset an axle is, if any. */
function presetOf(axle: Axle): AxleName | "" {
  return (
    AXLES.find((name) => {
      const p = preset(name);
      return Math.abs(p.azimuth_deg - axle.azimuth_deg) < 1e-9 && Math.abs(p.dip_deg - axle.dip_deg) < 1e-9;
    }) ?? ""
  );
}

/** The first round value (1, 2 or 5 a power of ten) at or over `x`. */
function roundUp(x: number): number {
  const p = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 5]) if (m * p >= x * (1 - 1e-12)) return m * p;
  return 10 * p;
}

/** A point north, east, down on the screen, in the drawing's units (cm), y down. */
function onScreen([north, east, down]: Vector): [number, number] {
  const a = (VIEW_TURN_DEG * Math.PI) / 180;
  const e = (VIEW_DOWN_DEG * Math.PI) / 180;
  const x = east * Math.cos(a) - north * Math.sin(a);
  const depth = east * Math.sin(a) + north * Math.cos(a);
  const y = -down * Math.cos(e) + depth * Math.sin(e);
  return [x * 100, -y * 100];
}

const scale = (v: Vector, k: number): Vector => [v[0] * k, v[1] * k, v[2] * k];
const add = (p: Vector, q: Vector): Vector => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const pts = (points: Vector[]) => points.map((p) => onScreen(p).join(",")).join(" ");

/**
 * Current from the Earth's field (`experiments.inductor`): a coil turned at a
 * crank in the field at Winterthur, the needle of a meter stepped in the
 * browser by the port (`simulate/inductor.ts`, held to the engine by
 * `simulate.test.ts`) from the crank's angle frame by frame. No route.
 */
export function InductorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.inductor ?? null;
  return (
    <ExhibitFrame
      exhibit="inductor"
      atTheExhibit={
        <>
          <p>{t("experiments.inductor.at.build")}</p>
          <p>{t("experiments.inductor.at.turn")}</p>
          <p>{t("experiments.inductor.at.axle")}</p>
        </>
      }
      whatHappens={<InductorModel />}
      computed={<InductorComputed />}
      sweetSpot={
        build ? <InductorTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InductorPlay build={build} />
      )}
    </ExhibitFrame>
  );
}

/** The coil turning steadily on its east–west axle, the needle swinging. */
export function InductorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.inductor;
  return build ? <InductorPlay build={build} preview paused={paused} /> : <PreviewPending />;
}

/** The coil on its axle over a compass rose, seen from the south-west and
 *  above, with the Earth's field and its parts along and across the axle. */
function SceneView({ axle, theta, label }: { axle: Axle; theta: number; label: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [u, a, b] = frame(axle);
  const normal = add(scale(a, Math.cos(theta)), scale(b, Math.sin(theta)));
  const inPlane = add(scale(a, -Math.sin(theta)), scale(b, Math.cos(theta)));
  const ring = Array.from({ length: 73 }, (_, k) => {
    const phi = (k / 72) * 2 * Math.PI;
    return add(scale(u, DRAWN_RADIUS * Math.cos(phi)), scale(inPlane, DRAWN_RADIUS * Math.sin(phi)));
  });
  const rose = Array.from({ length: 73 }, (_, k): Vector => {
    const phi = (k / 72) * 2 * Math.PI;
    return [ROSE * Math.cos(phi), ROSE * Math.sin(phi), -GROUND];
  });
  const f = totalT();
  const field: Vector = [FIELD_NORTH_T / f, FIELD_EAST_T / f, FIELD_DOWN_T / f];
  const [along] = partsT(axle);
  const alongPart = scale(u, along / f);
  const acrossPart = add(field, scale(alongPart, -1));
  const reach = 0.95;
  // The crank on the axle's upper end (the one ahead, on a level axle), the
  // stand's post to the lower.
  const end = scale(u, u[2] <= 0 ? AXLE_HALF : -AXLE_HALF);
  const low = scale(end, -1);
  const handle = add(end, scale(normal, 0.16));
  const arrow = (to: Vector, color: string, width: number, dashed = false) => {
    const [x2, y2] = onScreen(scale(to, reach));
    const [x1, y1] = onScreen([0, 0, 0]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const long = Math.hypot(x2 - x1, y2 - y1);
    const head = Math.min(9, long * 0.4);
    return (
      <g stroke={color} fill={color}>
        <line
          x1={x1}
          y1={y1}
          x2={x2 - Math.cos(ang) * head * 0.8}
          y2={y2 - Math.sin(ang) * head * 0.8}
          strokeWidth={width}
          strokeDasharray={dashed ? "4 3" : undefined}
        />
        {long > 2 && (
          <polygon
            points={`${x2},${y2} ${x2 - head * Math.cos(ang - 0.4)},${y2 - head * Math.sin(ang - 0.4)} ${
              x2 - head * Math.cos(ang + 0.4)
            },${y2 - head * Math.sin(ang + 0.4)}`}
            stroke="none"
          />
        )}
      </g>
    );
  };
  const labelAt = (v: Vector, text: string, color: string, share = 1.08, side = 0) => {
    const [x, y] = onScreen(scale(v, reach * share));
    const [x0, y0] = onScreen([0, 0, 0]);
    const long = Math.hypot(x - x0, y - y0) || 1;
    // Set off across the arrow by `side` units, so two arrows' labels part.
    const dx = (-(y - y0) / long) * side;
    const dy = ((x - x0) / long) * side;
    return (
      <text x={x + dx + 4} y={y + dy + 4} fontSize={11} fill={color} fontStyle="italic">
        {text}
      </text>
    );
  };
  const roseLabels: [string, Vector][] = [
    [t("experiments.inductor.play.north"), [ROSE + 0.12, 0, -GROUND]],
    [t("experiments.inductor.play.east"), [0, ROSE + 0.12, -GROUND]],
    [t("experiments.inductor.play.south"), [-ROSE - 0.12, 0, -GROUND]],
    [t("experiments.inductor.play.west"), [0, -ROSE - 0.12, -GROUND]],
  ];
  return (
    <svg viewBox="-125 -92 250 220" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[250/220]`}>
      <polyline points={pts(rose)} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeWidth={1} />
      <g stroke="currentColor" strokeWidth={0.6} strokeOpacity={0.5}>
        <polyline
          points={pts([
            [-ROSE, 0, -GROUND],
            [ROSE, 0, -GROUND],
          ])}
        />
        <polyline
          points={pts([
            [0, -ROSE, -GROUND],
            [0, ROSE, -GROUND],
          ])}
        />
      </g>
      <g fontSize={10} fill="currentColor" textAnchor="middle">
        {roseLabels.map(([text, at]) => {
          const [x, y] = onScreen(at);
          return (
            <text key={text} x={x} y={y + 3}>
              {text}
            </text>
          );
        })}
      </g>
      {/* The stand: a post up to the axle's lower bearing. */}
      <polyline
        points={pts([[low[0], low[1], -GROUND], low])}
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.6}
      />
      <polyline points={pts(ring)} fill={COPPER} fillOpacity={0.12} stroke={COPPER} strokeWidth={5} />
      <polyline points={pts([scale(end, -1), end])} stroke="currentColor" strokeWidth={2.5} />
      <polyline points={pts([end, handle])} stroke="currentColor" strokeWidth={3} />
      {(() => {
        const [x, y] = onScreen(handle);
        return <circle cx={x} cy={y} r={4} className="fill-current text-primary" />;
      })()}
      {arrow(alongPart, hue(ALONG_HUE), 2, true)}
      {arrow(acrossPart, hue(ACROSS_HUE), 3)}
      {arrow(field, hue(B_HUE), 2)}
      <polyline
        points={pts([scale(acrossPart, reach), scale(field, reach)])}
        stroke="currentColor"
        strokeWidth={0.8}
        strokeDasharray="2 2"
        fill="none"
      />
      {labelAt(field, "B", hue(B_HUE))}
      {acrossT(axle) / f > 0.08 && labelAt(acrossPart, "B⊥", hue(ACROSS_HUE), 0.55, -14)}
    </svg>
  );
}

/** The meter, its zero in the middle: the needle at `share` of the full scale,
 *  against its stop beyond. */
function MeterView({ share, label, range }: { share: number; label: string; range: string }) {
  const hue = useChartHue();
  const angle = Math.max(-STOP, Math.min(STOP, share)) * NEEDLE_DEG;
  const ticks = [-1, -0.5, 0, 0.5, 1];
  return (
    <svg viewBox="0 0 120 80" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[3/2]`}>
      <path
        d={`M ${60 - 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)} ${70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180)} A 50 50 0 0 1 ${
          60 + 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)
        } ${70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {ticks.map((k) => (
        <line
          key={k}
          x1={60}
          y1={20}
          x2={60}
          y2={k === 0 || Math.abs(k) === 1 ? 27 : 24}
          transform={`rotate(${k * NEEDLE_DEG} 60 70)`}
          stroke="currentColor"
        />
      ))}
      <g fontSize={7} fill="currentColor" textAnchor="middle">
        <text
          x={60 - 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)}
          y={70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180) + 11}
        >
          −{range}
        </text>
        <text x={60} y={14}>
          0
        </text>
        <text
          x={60 + 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)}
          y={70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180) + 11}
        >
          {range}
        </text>
        <text x={60} y={58}>
          mA
        </text>
      </g>
      <line
        x1={60}
        y1={70}
        x2={60}
        y2={24}
        transform={`rotate(${angle} 60 70)`}
        stroke={hue(B_HUE)}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle cx={60} cy={70} r={3} className="fill-current" />
    </svg>
  );
}

/** The crank seen from its end: drag its handle round, or press the arrow keys. */
function CrankView({
  theta,
  onGrab,
  onTurn,
  onLetGo,
  onKey,
  label,
  valueText,
  speed,
  held,
}: {
  theta: number;
  onGrab: (angle: number) => void;
  onTurn: (angle: number) => void;
  onLetGo: () => void;
  onKey: (delta: number) => void;
  label: string;
  valueText: string;
  speed: number;
  held: boolean;
}) {
  const angleOf = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? Math.atan2(-(p[1] - 50), p[0] - 75) : null;
  };
  const hx = 75 + 34 * Math.cos(theta);
  const hy = 50 - 34 * Math.sin(theta);
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    const move = moves[e.key];
    if (move === undefined) return;
    e.preventDefault();
    onKey(move * (e.shiftKey ? 1 : 0.25));
  };
  return (
    <svg
      viewBox="0 0 150 100"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={valueText}
      aria-valuenow={Math.round(speed * 100) / 100}
      aria-valuemin={0}
      aria-valuemax={MOST_SPEED}
      className={`${VIEW_FRAME} aspect-[3/2] select-none outline-none focus-visible:ring-2 ${held ? "cursor-grabbing" : "cursor-grab"}`}
      onKeyDown={keys}
      onPointerDown={(e: PointerEvent<SVGSVGElement>) => {
        const a = angleOf(e.currentTarget, e.clientX, e.clientY);
        if (a === null) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onGrab(a);
      }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!held) return;
        const a = angleOf(e.currentTarget, e.clientX, e.clientY);
        if (a !== null) onTurn(a);
      }}
      onPointerUp={onLetGo}
      onPointerCancel={onLetGo}
    >
      <circle cx={75} cy={50} r={40} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.6} />
      <circle cx={75} cy={50} r={6} className="fill-current" />
      <line x1={75} y1={50} x2={hx} y2={hy} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <circle ref={holdTouch} cx={hx} cy={hy} r={9} className="fill-current text-primary" />
    </svg>
  );
}

/** The voltage over the last seconds, ±`range` mV. */
function Scope({ trace, now, range, label }: { trace: [number, number][]; now: number; range: number; label: string }) {
  const hue = useChartHue();
  const points = trace
    .map(([time, u]) => `${(300 * (time - (now - TRACE_S))) / TRACE_S},${40 - (38 * u * 1000) / range}`)
    .join(" ");
  return (
    <svg viewBox="0 0 300 80" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[300/80]`}>
      <line x1={0} y1={40} x2={300} y2={40} stroke="currentColor" strokeOpacity={0.4} />
      {[1, 2, 3].map((k) => (
        <line key={k} x1={k * 75} y1={0} x2={k * 75} y2={80} stroke="currentColor" strokeOpacity={0.15} />
      ))}
      <polyline points={points} fill="none" stroke={hue(VOLTAGE_HUE)} strokeWidth={1.8} />
    </svg>
  );
}

function InductorPlay({ build, preview = false, paused = false }: { build: InductorRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [coil, setCoil] = useState<Coil>(build.coil);
  const [meter, setMeter] = useState<Meter>(build.meter);
  const [axle, setAxle] = useState<Axle>(preview ? preset("east_west") : build.axle);
  const [speed, setSpeed] = useState(build.turns_per_s);
  const [backwards, setBackwards] = useState(false);
  const { running, setRunning } = useRunning({ preview, paused });
  const held = useHeld();
  // The axle the page starts on counts as tried: the reader sees it turn first.
  const [tried, setTried] = useState<readonly AxleName[]>(() => ASKED.filter((name) => name === presetOf(build.axle)));
  const sim = useRef<Sim>(fresh());
  const [shown, setShown] = useState<Sim>(fresh);
  const grip = useRef({ holding: false, target: 0, last: 0, rate: 0 });
  const [holding, setHolding] = useState(false);

  useFrameLoop(running || holding, (dt) => {
    if (dt <= 0) return;
    const s = sim.current;
    const g = grip.current;
    let to: number;
    if (g.holding) {
      to = g.target;
      const now = (to - s.theta) / dt;
      g.rate += (now - g.rate) * (1 - Math.exp(-dt / HAND_SMOOTH_S));
      s.hand = g.rate;
    } else {
      to = s.theta + (backwards ? -1 : 1) * 2 * Math.PI * speed * dt;
    }
    s.needle = step(coil, meter, axle, s.needle, s.theta, to, dt);
    s.rate = (to - s.theta) / dt;
    s.voltage = voltageV(coil, axle, to, s.rate);
    s.theta = to;
    // Many turns on, the angle is taken back by whole turns, the hand's too.
    const turns = Math.trunc(s.theta / (2 * Math.PI * 64)) * 64;
    if (turns !== 0) {
      s.theta -= 2 * Math.PI * turns;
      g.target -= 2 * Math.PI * turns;
    }
    s.clock += dt;
    s.trace.push([s.clock, s.voltage]);
    while (s.trace.length > 0 && s.trace[0][0] < s.clock - TRACE_S) s.trace.shift();
    setShown({ ...s, trace: s.trace.slice() });
  });

  const restart = () => {
    sim.current = fresh();
    setShown(fresh());
  };
  const choose = (name: AxleName) => {
    setAxle(preset(name));
    if (ASKED.includes(name) && !tried.includes(name)) setTried([...tried, name]);
    setRunning(true);
  };

  // A check case's "Set it up": the axle, the crank's rate and the build, the
  // coil at the start and the needle at rest, as the case measured it.
  useCheckSetting("inductor", (setting) => {
    if (preview) return false;
    setAxle({
      azimuth_deg: settingNumber(setting, "azimuth_deg", axle.azimuth_deg),
      dip_deg: settingNumber(setting, "dip_deg", axle.dip_deg),
    });
    setSpeed(settingNumber(setting, "turns_per_s", speed));
    setBackwards(false);
    setCoil({
      ...coil,
      turns: settingNumber(setting, "turns", coil.turns),
      diameter_m: settingNumber(setting, "diameter_m", coil.diameter_m),
    });
    setMeter({ ...meter, period_s: settingNumber(setting, "period_s", meter.period_s) });
    restart();
    setRunning(true);
    return true;
  });

  const shownFigures = figures(coil, meter, axle, speed);
  const handSpeed = Math.abs(shown.hand) / (2 * Math.PI);
  const named = presetOf(axle);
  const views = (
    <>
      <SceneView axle={axle} theta={shown.theta} label={t("experiments.inductor.view")} />
      <MeterView
        share={shown.needle[0]}
        label={t("experiments.inductor.play.meter", { range: formatNumber(meter.full_scale_a * 1000, 0, locale) })}
        range={formatNumber(meter.full_scale_a * 1000, 0, locale)}
      />
    </>
  );
  if (preview) return <div className="grid grid-cols-1 gap-2">{views}</div>;

  const grab = (angle: number) => {
    const g = grip.current;
    g.holding = true;
    g.last = angle;
    g.target = sim.current.theta;
    g.rate = sim.current.rate;
    setHolding(true);
    setRunning(true);
  };
  const turn = (angle: number) => {
    const g = grip.current;
    let d = angle - g.last;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    g.target += d;
    g.last = angle;
  };
  const letGo = () => {
    const g = grip.current;
    if (!g.holding) return;
    g.holding = false;
    setHolding(false);
    const turns = Math.abs(g.rate) / (2 * Math.PI);
    setSpeed(Math.min(MOST_SPEED, Math.round(turns / SPEED_STEP) * SPEED_STEP));
    if (g.rate !== 0) setBackwards(g.rate < 0);
  };
  const nudge = (delta: number) => {
    setSpeed(Math.min(MOST_SPEED, Math.max(0, Math.round((speed + delta) / SPEED_STEP) * SPEED_STEP)));
    setRunning(true);
  };

  const b = (tesla: number) => formatNumber(tesla * 1e6, 1, locale);
  const status =
    named === ""
      ? t("experiments.inductor.play.status_own", { b: b(acrossT(axle)), total: b(totalT()) })
      : t(`experiments.inductor.play.status_${named}`, { b: b(acrossT(axle)) });
  const answer = { shown: held.shown || ASKED.every((name) => tried.includes(name)), show: held.show };
  const range = roundUp(
    Math.max(1, ...shown.trace.map(([, u]) => Math.abs(u) * 1000), shownFigures.peak_voltage_v * 1000),
  );
  const offScale = Math.abs(shown.needle[0]) > STOP;
  const crankText = t("experiments.inductor.play.crank_at", {
    speed: formatNumber(holding ? handSpeed : speed, 2, locale),
  });

  return (
    <>
      <WidgetCard
        title={t("experiments.inductor.play.title")}
        hint={t("experiments.inductor.play.hint")}
        actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
      >
        <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
          <div className={`${SIDE.top} space-y-4`}>
            <ToggleGroup
              label={t("experiments.inductor.play.axle")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={named}
              onChange={(v: string) => {
                const name = AXLES.find((a) => a === v);
                if (name) choose(name);
              }}
              options={AXLES.map((name) => ({ value: name, label: t(`experiments.inductor.play.axle_${name}`) }))}
            />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
            <figure className="space-y-2">
              <SceneView axle={axle} theta={shown.theta} label={t("experiments.inductor.view")} />
              <div className="grid grid-cols-2 gap-2">
                <MeterView
                  share={shown.needle[0]}
                  label={t("experiments.inductor.play.meter", {
                    range: formatNumber(meter.full_scale_a * 1000, 0, locale),
                  })}
                  range={formatNumber(meter.full_scale_a * 1000, 0, locale)}
                />
                <CrankView
                  theta={shown.theta}
                  onGrab={grab}
                  onTurn={turn}
                  onLetGo={letGo}
                  onKey={nudge}
                  label={t("experiments.inductor.play.crank")}
                  valueText={crankText}
                  speed={holding ? handSpeed : speed}
                  held={holding}
                />
              </div>
              <Scope
                trace={shown.trace}
                now={shown.clock}
                range={range}
                label={t("experiments.inductor.play.scope", { range: formatNumber(range, 0, locale) })}
              />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.inductor.play.caption", { range: formatNumber(range, 0, locale) })}
              </figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <SliderField
              label={t("experiments.inductor.play.speed")}
              unit={t("experiments.inductor.play.turns_unit")}
              value={speed}
              min={0}
              max={MOST_SPEED}
              step={SPEED_STEP}
              digits={2}
              hint={t("experiments.inductor.play.speed_hint")}
              onChange={(v) => {
                setSpeed(Math.min(MOST_SPEED, Math.max(0, v)));
                setRunning(true);
              }}
            />
            <SliderField
              label={t("experiments.inductor.play.azimuth")}
              unit="°"
              value={axle.azimuth_deg}
              min={0}
              max={180}
              step={0.1}
              digits={1}
              hint={t("experiments.inductor.play.azimuth_hint")}
              onChange={(v) => setAxle({ ...axle, azimuth_deg: Math.min(180, Math.max(0, v)) })}
            />
            <SliderField
              label={t("experiments.inductor.play.dip")}
              unit="°"
              value={axle.dip_deg}
              min={-90}
              max={90}
              step={0.1}
              digits={1}
              hint={t("experiments.inductor.play.dip_hint")}
              onChange={(v) => setAxle({ ...axle, dip_deg: Math.min(90, Math.max(-90, v)) })}
            />
            <p className="text-sm font-medium text-primary" role="status">
              {status}
            </p>
            {offScale && <p className="text-sm text-danger">{t("experiments.inductor.play.off_scale")}</p>}
            <Figures
              tiles={[
                {
                  key: "voltage",
                  label: t("experiments.inductor.play.voltage"),
                  value: shown.voltage * 1000,
                  digits: 1,
                  unit: "mV",
                },
                {
                  key: "current",
                  label: t("experiments.inductor.play.current"),
                  value: currentA(coil, meter, axle, shown.theta, shown.rate) * 1000,
                  digits: 2,
                  unit: "mA",
                },
                {
                  key: "across",
                  label: t("experiments.inductor.play.across"),
                  value: acrossT(axle) * 1e6,
                  digits: 1,
                  unit: "µT",
                },
                {
                  key: "peak",
                  label: t("experiments.inductor.play.peak"),
                  value: shownFigures.peak_voltage_v * 1000,
                  digits: 1,
                  unit: "mV",
                },
                {
                  key: "swing",
                  label: t("experiments.inductor.play.swing"),
                  value: shownFigures.swing * 100,
                  digits: 0,
                  unit: "%",
                },
              ]}
            />
            <HeldAnswer held={answer}>
              <p className="text-sm text-secondary">
                {t("experiments.inductor.play.verdict", {
                  eastWest: b(acrossT(preset("east_west"))),
                  northSouth: b(acrossT(preset("north_south"))),
                  upright: b(acrossT(preset("vertical"))),
                  total: b(totalT()),
                })}
              </p>
            </HeldAnswer>
          </div>
        </div>
      </WidgetCard>
      <InductorBuild coil={coil} meter={meter} axle={axle} speed={speed} onCoil={setCoil} onMeter={setMeter} />
    </>
  );
}

/** The coil's size and turns and the needle's own swing, and what they give. */
function InductorBuild({
  coil,
  meter,
  axle,
  speed,
  onCoil,
  onMeter,
}: {
  coil: Coil;
  meter: Meter;
  axle: Axle;
  speed: number;
  onCoil: (next: Coil) => void;
  onMeter: (next: Meter) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(coil, meter, axle, speed);
  const rows = useMemo(
    () =>
      SPEEDS.map((f) => {
        const at = figures(coil, meter, axle, f);
        return { f, swing: at.swing * 100, peak: at.peak_voltage_v * 1000 };
      }),
    [coil, meter, axle],
  );
  return (
    <WidgetCard title={t("experiments.inductor.change.title")} hint={t("experiments.inductor.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.inductor.change.turns")}
          unit=""
          value={coil.turns}
          min={50}
          max={1000}
          step={10}
          digits={0}
          hint={t("experiments.inductor.change.turns_hint")}
          onChange={(v) => onCoil({ ...coil, turns: Math.round(Math.min(1000, Math.max(50, v))) })}
        />
        <SliderField
          label={t("experiments.inductor.change.diameter")}
          unit="m"
          value={coil.diameter_m}
          min={0.3}
          max={2}
          step={0.1}
          digits={1}
          hint={t("experiments.inductor.change.diameter_hint")}
          onChange={(v) => onCoil({ ...coil, diameter_m: Math.min(2, Math.max(0.3, v)) })}
        />
        <SliderField
          label={t("experiments.inductor.change.period")}
          unit="s"
          value={meter.period_s}
          min={0.2}
          max={3}
          step={0.1}
          digits={1}
          hint={t("experiments.inductor.change.period_hint")}
          onChange={(v) => onMeter({ ...meter, period_s: Math.min(3, Math.max(0.2, v)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "area",
            label: t("experiments.inductor.figures.area"),
            value: coil.turns * shown.area_m2,
            digits: 0,
            unit: "m²",
          },
          {
            key: "resistance",
            label: t("experiments.inductor.figures.resistance"),
            value: shown.resistance_ohm,
            digits: 1,
            unit: "Ω",
          },
          {
            key: "best",
            label: t("experiments.inductor.figures.best"),
            value: shown.best_turns_per_s,
            digits: 2,
            unit: t("experiments.inductor.play.turns_unit"),
          },
          {
            key: "best_swing",
            label: t("experiments.inductor.figures.best_swing"),
            value: shown.best_swing * 100,
            digits: 0,
            unit: "%",
          },
          {
            key: "brake",
            label: t("experiments.inductor.figures.brake"),
            value: shown.brake_n_m * 1e6,
            digits: 1,
            unit: "µN·m",
          },
          {
            key: "power",
            label: t("experiments.inductor.figures.power"),
            value: shown.power_w * 1e6,
            digits: 1,
            unit: "µW",
          },
        ]}
      />
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "swing", label: t("experiments.inductor.chart.swing"), color: hue(B_HUE), axis: "swing" },
            {
              key: "peak",
              label: t("experiments.inductor.chart.peak"),
              color: hue(VOLTAGE_HUE),
              axis: "peak",
              dashed: true,
            },
          ]}
          axes={[
            {
              id: "swing",
              title: `${t("experiments.inductor.chart.swing")} (%)`,
              orientation: "left",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
            {
              id: "peak",
              title: `${t("experiments.inductor.chart.peak")} (mV)`,
              orientation: "right",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "f",
            title: `${t("experiments.inductor.chart.speed")} (${t("experiments.inductor.play.turns_unit")})`,
            format: (v) => formatNumber(v, 1, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.inductor.chart.speed_caption")}
        </figcaption>
      </figure>
    </WidgetCard>
  );
}

function InductorModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.inductor.model.intro")}</p>
      <Equation
        tex={String.raw`\Phi = N\,A\,B_\perp \cos\theta`}
        reads={t("experiments.inductor.model.flux")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("phi"), unit: "Wb" },
          { tex: "N", meaning: s("n"), unit: "" },
          { tex: "A", meaning: s("a"), unit: "m²" },
          { tex: String.raw`B_\perp`, meaning: s("b_perp"), unit: "T" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`U = -\frac{d\Phi}{dt} = N\,A\,B_\perp\,\omega \sin\omega t, \qquad U_0 = N\,A\,B_\perp\,\omega`}
        reads={t("experiments.inductor.model.faraday")}
        symbols={[
          { tex: "U", meaning: s("u"), unit: "V" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "U_0", meaning: s("u0"), unit: "V" },
        ]}
      />
      <p>{t("experiments.inductor.model.field")}</p>
      <Equation
        tex={String.raw`B_\perp = \sqrt{B^2 - (\vec B\cdot\hat u)^2}, \qquad \vec B = (X, Y, Z)`}
        reads={t("experiments.inductor.model.axles")}
        symbols={[
          { tex: "B", meaning: s("b"), unit: "T" },
          { tex: String.raw`\hat u`, meaning: s("u_hat"), unit: "" },
          { tex: "X, Y, Z", meaning: s("xyz"), unit: "T" },
        ]}
      />
      <p>{t("experiments.inductor.model.build")}</p>
      <Equation
        tex={String.raw`I = \frac{U}{R}, \qquad R = \rho\,\frac{N\,\pi D}{\pi d^2/4} + R_\mathrm{M}`}
        reads={t("experiments.inductor.model.current")}
        symbols={[
          { tex: "I", meaning: s("i"), unit: "A" },
          { tex: "R", meaning: s("r"), unit: "Ω" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: "D", meaning: s("d_coil"), unit: "m" },
          { tex: "d", meaning: s("d_wire"), unit: "m" },
          { tex: String.raw`R_\mathrm{M}`, meaning: s("r_meter"), unit: "Ω" },
        ]}
      />
      <p>{t("experiments.inductor.model.needle")}</p>
      <Equation
        tex={String.raw`\ddot s + 2\zeta\omega_\mathrm{n}\,\dot s + \omega_\mathrm{n}^2\, s = \omega_\mathrm{n}^2\,\frac{I}{I_\mathrm{fs}}, \qquad \hat s = \frac{I_0/I_\mathrm{fs}}{\sqrt{(1 - r^2)^2 + (2\zeta r)^2}}, \quad r = \frac{\omega}{\omega_\mathrm{n}}`}
        reads={t("experiments.inductor.model.swing")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "" },
          { tex: String.raw`\omega_\mathrm{n}`, meaning: s("omega_n"), unit: "1/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta"), unit: "" },
          { tex: String.raw`I_\mathrm{fs}`, meaning: s("i_fs"), unit: "A" },
          { tex: String.raw`\hat s`, meaning: s("s_hat"), unit: "" },
          { tex: "I_0", meaning: s("i0"), unit: "A" },
        ]}
      />
      <p>{t("experiments.inductor.model.needle_numbers")}</p>
      <Equation
        tex={String.raw`\tau = (\vec\mu \times \vec B)\cdot\hat u, \quad \vec\mu = N\,I\,A\,\hat n, \qquad \tau\,\omega = -I^2 R, \quad \bar P = \frac{U_0\, I_0}{2}`}
        reads={t("experiments.inductor.model.brake")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\vec\mu`, meaning: s("mu"), unit: "A·m²" },
          { tex: String.raw`\hat n`, meaning: s("n_hat"), unit: "" },
          { tex: String.raw`\bar P`, meaning: s("p"), unit: "W" },
        ]}
      />
    </>
  );
}

function InductorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.inductor.computed.${key}`);
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U(t) = N\,A\,\dot\theta\,(B_a \sin\theta - B_b \cos\theta), \qquad \dot s = v, \quad \dot v = \omega_\mathrm{n}^2\left(\frac{U}{R\,I_\mathrm{fs}} - s\right) - 2\zeta\omega_\mathrm{n}\, v, \qquad h \le 1\ \mathrm{ms}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`B_a, B_b`, meaning: s("b_ab"), unit: "T" },
          { tex: String.raw`\dot\theta`, meaning: s("theta_dot"), unit: "1/s" },
          { tex: "v", meaning: s("v"), unit: "1/s" },
          { tex: "h", meaning: s("h"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The axle along the field gives nothing: the voltage as the axle is tilted
 *  in the compass's plane, at a turn a second. */
function InductorTrick({ build }: { build: InductorRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  const rows = useMemo(() => {
    const north = declinationDeg();
    return DIPS.map((dip) => ({
      dip,
      peak: figures(build.coil, build.meter, { azimuth_deg: north, dip_deg: dip }, 1).peak_voltage_v * 1000,
    }));
  }, [build]);
  return (
    <>
      <p>{t("experiments.inductor.sweet.trick")}</p>
      <Equation
        tex={String.raw`B_\perp = B\,\lvert\sin(\delta - I)\rvert`}
        reads={t("experiments.inductor.sweet.dip")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: "I", meaning: s("incl"), unit: "°" },
        ]}
      />
      <p>{t("experiments.inductor.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[{ key: "peak", label: t("experiments.inductor.chart.peak"), color: hue(VOLTAGE_HUE) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.inductor.chart.peak")} (mV)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "dip",
            title: `${t("experiments.inductor.chart.dip")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.inductor.chart.dip_caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.inductor.sweet.speed")}</p>
    </>
  );
}
