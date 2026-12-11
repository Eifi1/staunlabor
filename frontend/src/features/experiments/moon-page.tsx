import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";
import {
  Button,
  LoadingState,
  RunPauseButton,
  StaticLegend,
  ToggleGroup,
  seriesLegendEntries,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { degrees } from "./simulate/python";
import {
  MOON_G,
  RUN_PUSH_M_S,
  WALK_SWEEP_RAD,
  WORLDS,
  changeSpeedMS,
  energiesJKg,
  figures,
  flight,
  hipSpeedMS,
  limitSpeedMS,
  makeWalker,
  stride,
  type Gait,
  type Stride,
  type Walker,
  type World,
} from "./simulate/moon";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The view: its size, where the ground runs, the margin at the top, and where
 *  the walker's hip stands across it (the ground moves under it). */
const VIEW = { width: 320, height: 200, ground: 184, top: 8, hip: 112 } as const;
/** The view shows at least this much height, m, and more when a jump needs it. */
const MIN_SPAN_M = 2.3;
/** The figure, in legs: hip to the top of the head. */
const BODY_LEGS = 0.84;
/** How much of the hip's path stays drawn behind it, m; footprints kept. */
const TRAIL_M = 3.2;
const PRINTS = 12;
/** The drawing's running stance: how far the hip dips over the foot, in legs. */
const DIP = 0.05;

/** The page's sliders. */
const GRAVITY = { min: 1.0, max: 10.0 };
const SPEED = { min: 0.2, max: 2.5 };
const LEG = { min: 0.5, max: 1.1 };
const PUSH = { min: 0.5, max: 2.5 };
/** The trick's chart: gravities from its lowest to its highest at this step. */
const CHART_STEP = 0.05;
/** The energy chart: points over a step. */
const STEP_POINTS = 81;

const CHOICES = ["earth", "moon", "mars", "own"] as const;
type Choice = (typeof CHOICES)[number];
const WORLD_ORDER: readonly World[] = ["earth", "mars", "moon"];

const TRAIL_HUE = 2;
const CHANGE_HUE = 0;
const LIMIT_HUE = 3;

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The world a gravity is, or the reader's own. */
function worldOf(gravity: number): Choice {
  return (Object.keys(WORLDS) as World[]).find((w) => WORLDS[w] === gravity) ?? "own";
}

/**
 * The moon walk (`experiments.moon`): a walker vaulting over its leg on Earth,
 * Mars, the Moon or a gravity of the reader's, running past the change and
 * unable to walk past the limit, and jumping; its figures and both charts from
 * the browser port (`simulate/moon.ts`, held to the engine by
 * `simulate.test.ts`). No route: the walker comes with the defaults.
 */
export function MoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Walker | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const w = built ?? defaults.data?.moon ?? null;
  const held = useHeld();
  const build = (next: Walker, world?: Choice) => {
    setBuilt(makeWalker(next));
    if (world) setChoice(world);
  };
  // A check case's "Set it up": the case's world, leg, speed and push.
  useCheckSetting("moon", (setting) => {
    if (!w) return false;
    const gravity = settingNumber(setting, "gravity_m_s2", w.gravity_m_s2);
    build(
      {
        gravity_m_s2: gravity,
        leg_m: settingNumber(setting, "leg_m", w.leg_m),
        speed_m_s: settingNumber(setting, "speed_m_s", w.speed_m_s),
        jump_m_s: settingNumber(setting, "jump_m_s", w.jump_m_s),
      },
      worldOf(gravity),
    );
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="moon"
      atTheExhibit={
        <>
          <p>{t("experiments.moon.at.harness")}</p>
          <p>{t("experiments.moon.at.walk")}</p>
          <p>{t("experiments.moon.at.here")}</p>
        </>
      }
      whatHappens={<MoonModel />}
      computed={<MoonComputed />}
      sweetSpot={w ? <MoonTrick w={w} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MoonPlay w={w} choice={choice ?? worldOf(w.gravity_m_s2)} onBuild={build} held={held} />
          <MoonBuild w={w} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The walker on the Moon at a usual Earth pace: past the limit, hopping. */
export function MoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.moon;
  return data ? (
    <MoonPlay w={{ ...data, gravity_m_s2: MOON_G }} choice="moon" preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Where the walker is: its stance foot and the hip along the ground, the
 *  hip's height, the leg's angle walking or the time into a stride or a jump,
 *  which leg stands, and what it has left behind. */
interface Motion {
  gait: Stride["gait"];
  jumping: boolean;
  foot: number;
  angle: number;
  t: number;
  right: boolean;
  x: number;
  y: number;
  trail: [number, number][];
  prints: number[];
}

function startMotion(w: Walker, s: Stride): Motion {
  const m: Motion = {
    gait: s.gait,
    jumping: false,
    foot: 0,
    angle: 0,
    t: s.gait === "run" ? s.contact_s / 2 : 0,
    right: true,
    x: 0,
    y: w.leg_m,
    trail: [],
    prints: [0],
  };
  return place(m, w, s);
}

/** The hip where the motion's clock puts it, on the arc walking, over the
 *  foot or in its flight running. */
function place(m: Motion, w: Walker, s: Stride): Motion {
  const leg = w.leg_m;
  if (s.gait === "walk") {
    return { ...m, x: m.foot + leg * Math.sin(m.angle), y: leg * Math.cos(m.angle) };
  }
  const reach = leg * Math.sin(s.sweep_rad);
  const touch = leg * Math.cos(s.sweep_rad);
  if (m.t < s.contact_s) {
    const share = m.t / s.contact_s;
    return { ...m, x: m.foot - reach + 2 * reach * share, y: touch - DIP * leg * Math.sin(Math.PI * share) };
  }
  const tau = m.t - s.contact_s;
  return {
    ...m,
    x: m.foot + reach + w.speed_m_s * tau,
    y: touch + RUN_PUSH_M_S * tau - (w.gravity_m_s2 * tau * tau) / 2,
  };
}

/** One frame of the drawing: the hip on along the engine's arc at its own
 *  speed (a midpoint step in the angle), or on through its stride, or up and
 *  down in a jump; then its path and footprints. */
function advance(m: Motion, w: Walker, s: Stride, dt: number): Motion {
  let next: Motion = { ...m };
  if (next.jumping) {
    const [, airborne] = flight(w.jump_m_s, w.gravity_m_s2);
    next.t += dt;
    if (next.t < airborne) {
      next.y = w.leg_m + w.jump_m_s * next.t - (w.gravity_m_s2 * next.t * next.t) / 2;
    } else {
      // Landed upright over its feet: on at the top of a step, or mid-stance.
      next = place(
        { ...next, jumping: false, gait: s.gait, foot: next.x, angle: 0, t: s.gait === "run" ? s.contact_s / 2 : 0 },
        w,
        s,
      );
    }
  } else if (next.gait !== s.gait) {
    // A new gait from where the hip is: over its foot.
    next = place({ ...next, gait: s.gait, foot: next.x, angle: 0, t: s.gait === "run" ? s.contact_s / 2 : 0 }, w, s);
  } else if (s.gait === "walk") {
    const half = next.angle + (dt / 2) * (hipSpeedMS(w, next.angle) / w.leg_m);
    next.angle += dt * (hipSpeedMS(w, half) / w.leg_m);
    while (next.angle > s.sweep_rad) {
      next.angle -= 2 * s.sweep_rad;
      next.foot += s.length_m;
      next.right = !next.right;
      next.prints = [...next.prints, next.foot].slice(-PRINTS);
    }
    next = place(next, w, s);
  } else {
    const period = s.contact_s + s.flight_s;
    next.t += dt;
    while (next.t >= period) {
      next.t -= period;
      next.foot += s.length_m;
      next.right = !next.right;
      next.prints = [...next.prints, next.foot].slice(-PRINTS);
    }
    next = place(next, w, s);
  }
  const trail: [number, number][] = [...next.trail, [next.x, next.y]];
  next.trail = trail.filter(([x]) => x >= next.x - TRAIL_M);
  return next;
}

type Point = [number, number];

/** Where the feet are, m: the stance foot (if one is down) and the other. */
function feet(m: Motion, w: Walker, s: Stride): { stance: Point; swing: Point } {
  const leg = w.leg_m;
  if (m.jumping) {
    const lift = m.y - leg;
    return { stance: [m.x - 0.06 * leg, lift], swing: [m.x + 0.06 * leg, lift] };
  }
  if (s.gait === "walk") {
    const share = (m.angle + s.sweep_rad) / (2 * s.sweep_rad);
    return {
      stance: [m.foot, 0],
      swing: [m.foot - s.length_m + 2 * s.length_m * share, 0.1 * leg * Math.sin(Math.PI * share)],
    };
  }
  // Running: the free foot passes under the body to land a stride on; the
  // stance foot, once off, trails to where the next free foot starts.
  const period = s.contact_s + s.flight_s;
  const q = m.t / period;
  const reach = leg * Math.sin(s.sweep_rad);
  const touch = leg * Math.cos(s.sweep_rad);
  const trailing: Point = [-1.6 * reach, -0.75 * touch];
  const under: Point = [-0.2 * leg, -0.55 * leg];
  const landing: Point = [reach, -touch];
  const bezier = (u: number): Point => [
    (1 - u) * (1 - u) * trailing[0] + 2 * u * (1 - u) * under[0] + u * u * landing[0],
    (1 - u) * (1 - u) * trailing[1] + 2 * u * (1 - u) * under[1] + u * u * landing[1],
  ];
  const free = bezier(q);
  let stance: Point;
  if (m.t < s.contact_s) stance = [m.foot, 0];
  else {
    const u = (m.t - s.contact_s) / s.flight_s;
    stance = [m.x + (-reach + u * (trailing[0] + reach)), m.y + (-touch + u * (trailing[1] + touch))];
  }
  return { stance, swing: [m.x + free[0], m.y + free[1]] };
}

/** A leg from the hip to the foot, its knee bent forward where the foot is
 *  nearer than the leg is long: thigh and shin half the leg each. */
function knee(hip: Point, foot: Point, leg: number): Point {
  const dx = foot[0] - hip[0];
  const dy = foot[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), leg);
  const ux = dx / (d || 1);
  const uy = dy / (d || 1);
  const out = Math.sqrt(Math.max(0, (leg / 2) ** 2 - (d / 2) ** 2));
  return [hip[0] + (ux * d) / 2 - uy * out, hip[1] + (uy * d) / 2 + ux * out];
}

/** The walker from the side: the ground with its marks and footprints, the
 *  hip's path behind it, the stick figure, the world and, in a jump, its top. */
function WalkerView({ w, m, s, choice }: { w: Walker; m: Motion; s: Stride; choice: Choice }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const leg = w.leg_m;
  const [jumpHeight] = flight(w.jump_m_s, w.gravity_m_s2);
  const span = Math.max(MIN_SPAN_M, (1 + BODY_LEGS) * leg + jumpHeight + 0.3);
  const k = (VIEW.ground - VIEW.top) / span;
  const px = (x: number) => VIEW.hip + (x - m.x) * k;
  const py = (y: number) => VIEW.ground - y * k;
  const at = ([x, y]: Point) => `${px(x)},${py(y)}`;

  const hip: Point = [m.x, m.y];
  const lean = s.gait === "run" && !m.jumping ? 0.12 : 0.03;
  const shoulder: Point = [m.x + 0.56 * leg * Math.sin(lean), m.y + 0.56 * leg * Math.cos(lean)];
  const head: Point = [shoulder[0] + 0.16 * leg * Math.sin(lean), shoulder[1] + 0.17 * leg];
  const { stance, swing } = feet(m, w, s);
  // The arms swing against the legs: the stance leg's side forward as the
  // other leg reaches ahead; in a jump both are raised forward.
  const phase = s.gait === "walk" ? m.angle / s.sweep_rad : Math.sin((2 * Math.PI * m.t) / (s.contact_s + s.flight_s));
  const bend = s.gait === "run" && !m.jumping ? 1.3 : 0.25;
  /** `stanceSide` +1 for the arm on the stance leg's side, −1 for the other. */
  const arm = (stanceSide: number): [Point, Point] => {
    const a = m.jumping ? 0.9 : 0.45 * phase * stanceSide;
    const elbow: Point = [shoulder[0] + 0.34 * leg * Math.sin(a), shoulder[1] - 0.34 * leg * Math.cos(a)];
    const b = a + bend;
    return [elbow, [elbow[0] + 0.3 * leg * Math.sin(b), elbow[1] - 0.3 * leg * Math.cos(b)]];
  };
  const near = m.right ? stance : swing;
  const far = m.right ? swing : stance;
  const limb = (from: Point, mid: Point, to: Point) => `M${at(from)} L${at(mid)} L${at(to)}`;

  const marks: number[] = [];
  const left = m.x - VIEW.hip / k;
  const right = m.x + (VIEW.width - VIEW.hip) / k;
  for (let i = Math.ceil(left / 0.5); i * 0.5 <= right; i++) marks.push(i * 0.5);
  const trail = m.trail.map((p) => at(p)).join(" ");
  const g = formatNumber(w.gravity_m_s2, 2, locale);

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.moon.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      <rect
        x={0}
        y={VIEW.ground}
        width={VIEW.width}
        height={VIEW.height - VIEW.ground}
        fill="currentColor"
        opacity={0.12}
      />
      <line x1={0} y1={VIEW.ground} x2={VIEW.width} y2={VIEW.ground} stroke="currentColor" strokeWidth={1.2} />
      {marks.map((x) => (
        <line key={x} x1={px(x)} y1={VIEW.ground} x2={px(x)} y2={VIEW.ground + 5} stroke="currentColor" opacity={0.5} />
      ))}
      {m.prints.map((x, i) => (
        <ellipse
          key={`${i}-${x}`}
          cx={px(x)}
          cy={VIEW.ground + 2}
          rx={0.06 * leg * k}
          ry={1.6}
          fill="currentColor"
          opacity={0.35}
        />
      ))}
      <text x={8} y={VIEW.top + 10} fontSize={10} fill="currentColor">
        {t("experiments.moon.view_world", { world: t(`experiments.moon.worlds.${choice}`), g })}
      </text>
      {m.jumping && (
        <g>
          <line
            x1={8}
            y1={py(leg + jumpHeight)}
            x2={VIEW.width - 8}
            y2={py(leg + jumpHeight)}
            stroke="currentColor"
            strokeDasharray="3 3"
            opacity={0.7}
          />
          <text x={VIEW.width - 8} y={py(leg + jumpHeight) - 3} fontSize={10} fill="currentColor" textAnchor="end">
            {t("experiments.moon.view_jump", { height: formatNumber(jumpHeight * 100, 0, locale) })}
          </text>
        </g>
      )}
      {trail && <polyline points={trail} fill="none" stroke={hue(TRAIL_HUE)} strokeWidth={2} strokeLinejoin="round" />}
      <g className="text-primary" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={limb(hip, knee(hip, far, leg), far)} strokeWidth={3} opacity={0.45} />
        <path d={limb(shoulder, ...arm(m.right ? -1 : 1))} strokeWidth={2.5} opacity={0.45} />
        <line x1={px(hip[0])} y1={py(hip[1])} x2={px(shoulder[0])} y2={py(shoulder[1])} strokeWidth={3.5} />
        <circle cx={px(head[0])} cy={py(head[1])} r={0.11 * leg * k} strokeWidth={2.5} />
        <path d={limb(hip, knee(hip, near, leg), near)} strokeWidth={3} />
        <path d={limb(shoulder, ...arm(m.right ? 1 : -1))} strokeWidth={2.5} />
        <circle cx={px(hip[0])} cy={py(hip[1])} r={2.5} fill={hue(TRAIL_HUE)} stroke="none" />
      </g>
    </svg>
  );
}

function MoonPlay({
  w,
  choice,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  w: Walker;
  choice: Choice;
  onBuild?: (next: Walker, world?: Choice) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const s = useMemo(() => stride(w), [w]);
  const [motion, setMotion] = useState<Motion>(() => startMotion(w, s));
  useFrameLoop(running, (dt) => setMotion((m) => advance(m, w, s, dt)));
  const shown = figures(w);

  const view = (
    <figure className="space-y-1">
      <WalkerView w={w} m={motion} s={s} choice={choice} />
      {!preview && (
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.moon.play.caption", { leg: formatNumber(w.leg_m, 2, locale) })}
        </figcaption>
      )}
    </figure>
  );
  if (preview) return view;

  const tried = () => held?.show();
  const jump = () => {
    setMotion((m) => (m.jumping ? m : { ...m, jumping: true, t: 0, y: w.leg_m }));
    setRunning(true);
    tried();
  };
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    { key: "froude", label: t("experiments.moon.figures.froude"), value: shown.froude, digits: 2 },
    {
      key: "change_froude",
      label: t("experiments.moon.figures.change_froude"),
      value: shown.change_froude,
      digits: 2,
      held: answer,
    },
    {
      key: "change",
      label: t("experiments.moon.figures.change"),
      value: shown.change_speed_m_s,
      digits: 2,
      unit: "m/s",
      held: answer,
    },
    {
      key: "limit",
      label: t("experiments.moon.figures.limit"),
      value: shown.limit_speed_m_s,
      digits: 2,
      unit: "m/s",
      held: answer,
    },
    {
      key: "jump_height",
      label: t("experiments.moon.figures.jump_height"),
      value: shown.jump_height_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "jump_time",
      label: t("experiments.moon.figures.jump_time"),
      value: shown.jump_time_s,
      digits: 2,
      unit: "s",
    },
  ];
  return (
    <WidgetCard
      title={t("experiments.moon.play.title")}
      hint={t("experiments.moon.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button size="sm" onClick={jump} disabled={motion.jumping}>
            <ArrowUp className="size-4" aria-hidden />
            {t("experiments.moon.play.jump")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.moon.play.world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choice}
            onChange={(v: string) => {
              const next = CHOICES.find((c) => c === v) ?? "own";
              onBuild?.(next === "own" ? w : { ...w, gravity_m_s2: WORLDS[next] }, next);
              setRunning(true);
              tried();
            }}
            options={CHOICES.map((c) => ({ value: c, label: t(`experiments.moon.worlds.${c}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>{view}</div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.moon.play.gravity")}
            unit="m/s²"
            value={w.gravity_m_s2}
            min={GRAVITY.min}
            max={GRAVITY.max}
            step={0.01}
            digits={2}
            hint={t("experiments.moon.play.gravity_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, gravity_m_s2: clamp(v, GRAVITY) }, "own");
              tried();
            }}
          />
          <SliderField
            label={t("experiments.moon.play.speed")}
            unit="m/s"
            value={w.speed_m_s}
            min={SPEED.min}
            max={SPEED.max}
            step={0.05}
            digits={2}
            hint={t("experiments.moon.play.speed_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, speed_m_s: clamp(v, SPEED) });
              setRunning(true);
              tried();
            }}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.moon.status.${shown.gait as Gait}`, {
                  fr: formatNumber(shown.froude, 2, locale),
                  change: formatNumber(shown.change_froude, 2, locale),
                })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

function MoonBuild({ w, onBuild }: { w: Walker; onBuild: (next: Walker) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(w);
  const rows = useMemo(
    () =>
      Array.from({ length: STEP_POINTS }, (_, i) => {
        const angle = -WALK_SWEEP_RAD + (2 * WALK_SWEEP_RAD * i) / (STEP_POINTS - 1);
        const [kinetic, potential] = energiesJKg(w, angle);
        return { angle: degrees(angle), kinetic, potential, total: kinetic + potential };
      }),
    [w],
  );
  const series = [
    { key: "kinetic", label: t("experiments.moon.chart.kinetic"), color: hue(CHANGE_HUE) },
    { key: "potential", label: t("experiments.moon.chart.potential"), color: hue(LIMIT_HUE) },
    { key: "total", label: t("experiments.moon.chart.total"), color: hue(TRAIL_HUE), dashed: true },
  ];
  // Past the limit no step can be walked: its time and pace are left empty,
  // where the engine would still integrate an arc nobody can stay on.
  const walkable = shown.gait !== "beyond";
  const tiles: Tile[] = [
    {
      key: "step_length",
      label: t("experiments.moon.figures.step_length"),
      value: shown.step_length_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "step_time",
      label: t("experiments.moon.figures.step_time"),
      value: walkable ? shown.step_time_s : null,
      digits: 2,
      unit: "s",
    },
    {
      key: "mean_speed",
      label: t("experiments.moon.figures.mean_speed"),
      value: walkable ? shown.mean_speed_m_s : null,
      digits: 2,
      unit: "m/s",
    },
    { key: "swap", label: t("experiments.moon.figures.swap"), value: shown.swap_j_kg, digits: 3, unit: "J/kg" },
  ];
  return (
    <WidgetCard title={t("experiments.moon.change.title")} hint={t("experiments.moon.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.moon.change.leg")}
          unit="m"
          value={w.leg_m}
          min={LEG.min}
          max={LEG.max}
          step={0.01}
          digits={2}
          hint={t("experiments.moon.change.leg_hint")}
          onChange={(v) => onBuild({ ...w, leg_m: clamp(v, LEG) })}
        />
        <SliderField
          label={t("experiments.moon.change.jump")}
          unit="m/s"
          value={w.jump_m_s}
          min={PUSH.min}
          max={PUSH.max}
          step={0.05}
          digits={2}
          hint={t("experiments.moon.change.jump_hint")}
          onChange={(v) => onBuild({ ...w, jump_m_s: clamp(v, PUSH) })}
        />
      </div>
      <Figures tiles={tiles} />
      {shown.gait === "beyond" ? (
        <p className="text-sm text-secondary">{t("experiments.moon.change.beyond_note")}</p>
      ) : (
        <>
          <p className="text-sm text-secondary">{t("experiments.moon.change.energy_hint")}</p>
          <SeriesChart
            rows={rows}
            series={series}
            axes={[
              {
                id: "y",
                title: `${t("experiments.moon.chart.energy")} (J/kg)`,
                format: (v) => formatNumber(v, 2, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "angle",
              title: `${t("experiments.moon.chart.angle")} (°)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
        </>
      )}
    </WidgetCard>
  );
}

function MoonModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.moon.symbols.${key}`);
  const fr = { tex: String.raw`\mathrm{Fr}`, meaning: s("Fr"), unit: "1" };
  const v = { tex: "v", meaning: s("v"), unit: "m/s" };
  const g = { tex: "g", meaning: s("g"), unit: "m/s²" };
  const leg = { tex: "L", meaning: s("L"), unit: "m" };
  return (
    <>
      <p>{t("experiments.moon.model.intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Fr} = \frac{v^2/L}{g} = \frac{v^2}{g\,L}`}
        reads={t("experiments.moon.model.froude")}
        symbols={[fr, v, leg, g]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{v^2}{L} \le g, \\ v_{\max} = \sqrt{g\,L} \end{gathered}`}
        reads={t("experiments.moon.model.limit")}
        symbols={[v, leg, g, { tex: String.raw`v_{\max}`, meaning: s("vmax"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Fr}^* = \min\!\left(1,\; C\left(\frac{g}{g_0}\right)^{k}\right), \\ v^* = \sqrt{\mathrm{Fr}^*\,g\,L} \end{gathered}`}
        reads={t("experiments.moon.model.change")}
        symbols={[
          { tex: String.raw`\mathrm{Fr}^*`, meaning: s("Frstar"), unit: "1" },
          { tex: "C", meaning: s("C"), unit: "1" },
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: "g_0", meaning: s("g0"), unit: "m/s²" },
          { tex: "v^*", meaning: s("vstar"), unit: "m/s" },
          g,
          leg,
        ]}
      />
      <p>{t("experiments.moon.model.numbers")}</p>
      <Equation
        tex={String.raw`\tfrac12\,v(\theta)^2 + g\,L\cos\theta = \tfrac12\,v^2 + g\,L`}
        reads={t("experiments.moon.model.energy")}
        symbols={[
          { tex: String.raw`v(\theta)`, meaning: s("vtheta"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          v,
          g,
          leg,
        ]}
      />
      <p>{t("experiments.moon.model.energy_numbers")}</p>
      <Equation
        tex={String.raw`h = \frac{w^2}{2\,g}, \qquad t = \frac{2\,w}{g}`}
        reads={t("experiments.moon.model.jump")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          g,
        ]}
      />
      <p>{t("experiments.moon.model.jump_numbers")}</p>
      <p>{t("experiments.moon.model.suit")}</p>
    </>
  );
}

function MoonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.moon.computed.${key}`);
  const s = (key: string) => t(`experiments.moon.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = \int_{-\theta_0}^{\theta_0} \frac{L\,d\theta}{v(\theta)}, \\ s = 2\,L\sin\theta_0 \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: String.raw`v(\theta)`, meaning: s("vtheta"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The change and the limit against gravity for the walker's leg, the three
 *  worlds marked, the walker's speed across. */
function MoonTrick({ w }: { w: Walker }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const count = Math.round((GRAVITY.max - GRAVITY.min) / CHART_STEP);
    return Array.from({ length: count + 1 }, (_, i) => {
      const g = GRAVITY.min + i * CHART_STEP;
      return { g, change: changeSpeedMS(g, w.leg_m), limit: limitSpeedMS(g, w.leg_m) };
    });
  }, [w.leg_m]);
  const series = [
    { key: "change", label: t("experiments.moon.chart.change"), color: hue(CHANGE_HUE) },
    { key: "limit", label: t("experiments.moon.chart.limit"), color: hue(LIMIT_HUE) },
  ];
  return (
    <>
      <p>{t("experiments.moon.sweet.pull")}</p>
      <p>{t("experiments.moon.sweet.root")}</p>
      <p>{t("experiments.moon.sweet.moon")}</p>
      <p>{t("experiments.moon.sweet.jump")}</p>
      <p>{t("experiments.moon.sweet.harness")}</p>
      <p className="text-sm text-secondary">{t("experiments.moon.chart.change_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.moon.chart.speed")} (m/s)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "g",
          title: `${t("experiments.moon.chart.gravity")} (m/s²)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        markers={WORLD_ORDER.map((world) => ({
          key: world,
          x: WORLDS[world],
          y: changeSpeedMS(WORLDS[world], w.leg_m),
          label: t(`experiments.moon.worlds.${world}`),
          color: hue(CHANGE_HUE),
        }))}
        references={[{ key: "you", value: w.speed_m_s, label: t("experiments.moon.chart.you") }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
