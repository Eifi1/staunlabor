import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";
import {
  Button,
  LoadingState,
  RunPauseButton,
  Switch,
  ToggleGroup,
  holdTouch,
  svgPoint,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { BeamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GUN_LENGTH_M,
  GUN_RADIUS_M,
  coilFieldT,
  figures,
  gun,
  magnetFieldT,
  periodS,
  poles,
  radiusM,
  trace,
  type Magnet,
  type Point,
  type Trace,
  type Tube,
} from "./simulate/beam";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing, in centimetres: wide enough for the coils seen at a slant. */
const VIEW = { left: -17.5, top: -16.5, width: 35, height: 35 } as const;
/** The two views: straight along the coils' axis, and from the right at this angle. */
const VIEWS = { front: 0, side: 35 } as const;
type ViewName = keyof typeof VIEWS;
/** The dark room the tube is watched in, its glass, its coils' copper and the beam's glow. */
const ROOM = "#0b0d12";
const GLASS = "#c9d6e3";
const COPPER = "#b87333";
const GLOW = "#7fd8ff";
const NORTH = "#d64541";
const SOUTH = "#3a9d5d";
/** The electrons as dots, slowed down a hundred million times: a second on
 *  the screen is ten nanoseconds of flight; one leaves the gun every five. */
const SLOW_MOTION = 1e8;
const DOT_EVERY_S = 5e-9;
/** The magnet: a square bar 1.5 cm across, held at least this far inside the
 *  bulb's outline; a key press moves it by half a centimetre, four with Shift. */
const BAR_HALF_M = 0.0075;
const INSIDE_M = 0.004;
const KEY_STEP_M = 0.005;
/** The answer comes out once the reader has seen a circle at a low voltage
 *  and at a high one. */
const LOW_V = 150;
const HIGH_V = 250;
/** The preview's voltage swings from low to high and back in this many seconds. */
const PREVIEW_SWING_S = 10;
/** The trick's chart: the slider's voltages, five volts apart. */
const CHART_VOLTS = Array.from({ length: 41 }, (_, k) => 100 + 5 * k);

const cm = (m: number) => m * 100;

/** A point of the scene on the screen, cm, SVG's y downwards: turned `psi`
 *  degrees about the upright axis, seen from the front. */
function onScreen([x, y, z]: Point, psi: number): [number, number] {
  const a = (psi * Math.PI) / 180;
  return [cm(x * Math.cos(a) - z * Math.sin(a)), -cm(y)];
}

/** The corners' outline: the convex hull, by Andrew's monotone chain. */
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: [number, number][] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Each point's distance along the beam from the gun, m. */
function along(path: Trace): number[] {
  const out = [0];
  for (let i = 1; i < path.x_m.length; i++) {
    const d = Math.hypot(path.x_m[i] - path.x_m[i - 1], path.y_m[i] - path.y_m[i - 1], path.z_m[i] - path.z_m[i - 1]);
    out.push(out[i - 1] + d);
  }
  return out;
}

/** The beam's point `s` metres from the gun, between its steps. */
function pointAt(path: Trace, lengths: number[], s: number): Point {
  let lo = 0;
  let hi = lengths.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] <= s) lo = mid;
    else hi = mid;
  }
  const span = lengths[hi] - lengths[lo];
  const f = span > 0 ? Math.min(1, Math.max(0, (s - lengths[lo]) / span)) : 0;
  return [
    path.x_m[lo] + f * (path.x_m[hi] - path.x_m[lo]),
    path.y_m[lo] + f * (path.y_m[hi] - path.y_m[lo]),
    path.z_m[lo] + f * (path.z_m[hi] - path.z_m[lo]),
  ];
}

/** The magnet's spot kept in front of the bulb, a little inside its outline. */
function inside(tube: Tube, x: number, y: number): { x: number; y: number } {
  const most = tube.bulb_radius_m - INSIDE_M;
  const r = Math.hypot(x, y);
  return r > most ? { x: (x * most) / r, y: (y * most) / r } : { x, y };
}

interface Spot {
  x: number;
  y: number;
}

/**
 * The bent electron beam (`experiments.beam`): a fine-beam tube between
 * Helmholtz coils, its gun turned at will, a bar magnet held to the glass.
 * The beam is stepped in the browser by the port (`simulate/beam.ts`, held to
 * the engine by `simulate.test.ts`) for every change. No route.
 */
export function BeamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.beam ?? null;
  return (
    <ExhibitFrame
      exhibit="beam"
      atTheExhibit={
        <>
          <p>{t("experiments.beam.at.bulb")}</p>
          <p>{t("experiments.beam.at.magnet")}</p>
          <p>{t("experiments.beam.at.coils")}</p>
        </>
      }
      whatHappens={<BeamModel />}
      computed={<BeamComputed />}
      sweetSpot={
        build ? <BeamTrick tube={build.tube} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BeamPlay build={build} />
      )}
    </ExhibitFrame>
  );
}

/** The circle growing and shrinking as the voltage swings, the electrons running round it. */
export function BeamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.beam;
  return build ? <BeamPlay build={build} preview paused={paused} /> : <PreviewPending />;
}

/** The bulb between its coils, the gun, the scale, the beam with its
 *  electrons running along it, and the magnet with a grip to drag it by. */
function BulbView({
  tube,
  path,
  magnet,
  psi,
  running,
  onSpot,
  label,
  grip,
}: {
  tube: Tube;
  path: Trace;
  magnet: Magnet | null;
  psi: number;
  running: boolean;
  onSpot?: (spot: Spot) => void;
  label: string;
  grip: string;
}) {
  const { t } = useTranslation();
  const glowId = useId();
  const [clock, setClock] = useState(0);
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % 1e6));
  const lengths = useMemo(() => along(path), [path]);
  const speed = figures(tube).speed_m_s;
  const flight = lengths[lengths.length - 1] / speed;
  const now = (clock / SLOW_MOTION) % DOT_EVERY_S;
  const dots: [number, number][] = [];
  for (let f = now; f <= flight; f += DOT_EVERY_S) dots.push(onScreen(pointAt(path, lengths, f * speed), psi));
  const beam = path.x_m.map((x, i) => onScreen([x, path.y_m[i], path.z_m[i]], psi).join(",")).join(" ");
  const rb = cm(tube.bulb_radius_m);
  const coilR = cm(tube.coil_radius_m);
  const a = (psi * Math.PI) / 180;
  const coil = (side: number) => (
    <ellipse
      cx={-side * (coilR / 2) * Math.sin(a)}
      cy={0}
      rx={coilR * Math.cos(a) + 0.001}
      ry={coilR}
      fill="none"
      stroke={COPPER}
      strokeWidth={1.8}
      strokeOpacity={side > 0 ? 0.75 : 0.4}
    />
  );
  const [hole, way] = gun(tube);
  const back: Point = [
    hole[0] - GUN_LENGTH_M * way[0],
    hole[1] - GUN_LENGTH_M * way[1],
    hole[2] - GUN_LENGTH_M * way[2],
  ];
  const [hx, hy] = onScreen(hole, psi);
  const [bx, by] = onScreen(back, psi);
  // The scale in the tube, up from the gun's hole, a mark every centimetre
  // across the way the gun shoots: it reads the circle's diameter.
  const marks = Array.from({ length: Math.floor(cm(tube.bulb_radius_m + tube.gun_drop_m)) }, (_, k) => k + 1);
  const across = (len: number, k: number) => {
    const y = hole[1] + k / 100;
    const [x1, y1] = onScreen([(-len / 2) * way[0], y, (-len / 2) * way[2]], psi);
    const [x2, y2] = onScreen([(len / 2) * way[0], y, (len / 2) * way[2]], psi);
    return { x1, y1, x2, y2 };
  };
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onSpot || !magnet) return;
    onSpot(inside(tube, p[0] / 100 / Math.cos(a), -p[1] / 100));
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    if (!onSpot || !magnet) return;
    const step = e.shiftKey ? 4 * KEY_STEP_M : KEY_STEP_M;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const round = (v: number) => Math.round(v * 1000) / 1000;
    const next = inside(tube, magnet.x_m + move[0], magnet.y_m + move[1]);
    onSpot({ x: round(next.x), y: round(next.y) });
  };
  let bar: ReactNode = null;
  if (magnet) {
    const at = poles(tube, magnet);
    const half = (from: number, to: number) => {
      const corners: [number, number][] = [];
      for (const dx of [-BAR_HALF_M, BAR_HALF_M])
        for (const dy of [-BAR_HALF_M, BAR_HALF_M])
          for (const z of [from, to]) corners.push(onScreen([magnet.x_m + dx, magnet.y_m + dy, z], psi));
      return hull(corners)
        .map((c) => c.join(","))
        .join(" ");
    };
    const nearZ = at.near[2];
    const midZ = nearZ + magnet.length_m / 2;
    const farZ = nearZ + magnet.length_m;
    const [fx, fy] = onScreen([magnet.x_m, magnet.y_m, 0], psi);
    const [px, py] = onScreen(at.near, psi);
    const [qx, qy] = onScreen([magnet.x_m, magnet.y_m, farZ], psi);
    const inner = magnet.north_in ? NORTH : SOUTH;
    const outer = magnet.north_in ? SOUTH : NORTH;
    bar = (
      <>
        <line
          x1={fx}
          y1={fy}
          x2={px}
          y2={py}
          stroke="#ffffff"
          strokeOpacity={0.5}
          strokeWidth={0.1}
          strokeDasharray="0.3 0.3"
        />
        <polygon points={half(nearZ, midZ)} fill={inner} stroke={ROOM} strokeWidth={0.08} />
        <polygon points={half(midZ, farZ)} fill={outer} stroke={ROOM} strokeWidth={0.08} />
        <text x={qx} y={qy + 0.45} fontSize={1.2} textAnchor="middle" fill="#ffffff" fontWeight={600}>
          {magnet.north_in ? "S" : "N"}
        </text>
        <g
          transform={`translate(${fx} ${fy})`}
          role={onSpot ? "slider" : undefined}
          tabIndex={onSpot ? 0 : undefined}
          aria-label={onSpot ? t("experiments.beam.play.grip") : undefined}
          aria-valuetext={onSpot ? grip : undefined}
          aria-valuenow={onSpot ? Math.round(cm(magnet.x_m) * 10) / 10 : undefined}
          aria-valuemin={onSpot ? -rb : undefined}
          aria-valuemax={onSpot ? rb : undefined}
          className={onSpot && !held ? "cursor-grab outline-none" : "outline-none"}
          ref={onSpot ? holdTouch : undefined}
          onKeyDown={keys}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!onSpot || !svg) return;
            e.stopPropagation();
            svg.setPointerCapture?.(e.pointerId);
            holding.current = true;
            setHeld(true);
          }}
        >
          <circle r={1.6} fill="transparent" />
          <circle r={0.9} fill="none" stroke="#ffffff" strokeWidth={0.12} strokeDasharray="0.35 0.25" />
          <path d="M -1.3 0 h 0.8 M 0.5 0 h 0.8 M 0 -1.3 v 0.8 M 0 0.5 v 0.8" stroke="#ffffff" strokeWidth={0.1} />
        </g>
      </>
    );
  }
  return (
    <svg
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      role={onSpot && magnet ? "group" : "img"}
      aria-label={label}
      className={`${VIEW_FRAME} aspect-square select-none ${held ? "cursor-grabbing" : onSpot && magnet ? "cursor-crosshair" : ""}`}
      onClick={(e: MouseEvent<SVGSVGElement>) => place(e.currentTarget, e.clientX, e.clientY)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={0.35} />
        </filter>
      </defs>
      <rect x={VIEW.left} y={VIEW.top} width={VIEW.width} height={VIEW.height} fill={ROOM} />
      {coil(-1)}
      <rect x={-1.6} y={rb - 0.5} width={3.2} height={4} fill="#3a3f4a" />
      <path d={`M -6 ${rb + 3.5} h 12 l 1.5 3 h -15 Z`} fill="#2a2e36" />
      <circle r={rb} fill={GLASS} fillOpacity={0.05} stroke={GLASS} strokeOpacity={0.45} strokeWidth={0.12} />
      <g stroke="#9be7b0" strokeOpacity={0.55} strokeWidth={0.06}>
        <line x1={hx} y1={hy} x2={hx} y2={hy - marks.length} />
        {marks.map((k) => {
          const m = across(k % 2 === 0 ? 0.008 : 0.004, k);
          return <line key={k} {...m} />;
        })}
      </g>
      <g fill="#9be7b0" fillOpacity={0.7} fontSize={0.7}>
        {marks
          .filter((k) => k % 2 === 0)
          .map((k) => {
            const m = across(0.008, k);
            return (
              <text key={k} x={m.x1 - 0.25} y={m.y1 + 0.25} textAnchor="end">
                {k}
              </text>
            );
          })}
      </g>
      <line x1={bx} y1={by} x2={bx} y2={rb - 0.3} stroke="#6b7280" strokeWidth={0.35} />
      <line x1={bx} y1={by} x2={hx} y2={hy} stroke="#8b93a1" strokeWidth={cm(2 * GUN_RADIUS_M)} />
      <polyline
        points={beam}
        fill="none"
        stroke={GLOW}
        strokeWidth={0.9}
        strokeOpacity={0.35}
        filter={`url(#${glowId})`}
      />
      <polyline points={beam} fill="none" stroke={GLOW} strokeWidth={0.2} strokeOpacity={0.95} strokeLinejoin="round" />
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={0.28} fill="#ffffff" />
      ))}
      {coil(1)}
      {bar}
    </svg>
  );
}

function BeamPlay({ build, preview = false, paused = false }: { build: BeamRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [voltage, setVoltage] = useState(build.tube.voltage_v);
  const [current, setCurrent] = useState(build.tube.current_a);
  const [tilt, setTilt] = useState(build.tube.tilt_deg);
  const [view, setView] = useState<ViewName>("front");
  const [magnetOn, setMagnetOn] = useState(false);
  const [north, setNorth] = useState(build.magnet.north_in);
  const [spot, setSpot] = useState<Spot>({ x: build.magnet.x_m, y: build.magnet.y_m });
  const [gap, setGap] = useState(build.magnet.gap_m);
  const [swing, setSwing] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused });
  const held = useHeld();
  const [seen, setSeen] = useState({ low: Infinity, high: -Infinity });
  useFrameLoop(preview && running, (dt) => setSwing((s) => (s + dt) % PREVIEW_SWING_S));

  const volts = preview ? 210 - 90 * Math.cos((2 * Math.PI * swing) / PREVIEW_SWING_S) : voltage;
  const tube: Tube = useMemo(
    () => ({ ...build.tube, voltage_v: volts, current_a: current, tilt_deg: tilt }),
    [build.tube, volts, current, tilt],
  );
  const magnet: Magnet | null = useMemo(
    () => (magnetOn && !preview ? { ...build.magnet, x_m: spot.x, y_m: spot.y, gap_m: gap, north_in: north } : null),
    [build.magnet, magnetOn, preview, spot, gap, north],
  );
  const path = useMemo(() => trace(tube, magnet), [tube, magnet]);
  const shown = figures(tube);

  /** Notes a voltage seen with a field: once low and high, the answer is out. */
  const look = (u: number, amps: number) => {
    if (amps <= 0) return;
    setSeen((s) => ({ low: Math.min(s.low, u), high: Math.max(s.high, u) }));
  };
  const answer = { shown: held.shown || (seen.low <= LOW_V && seen.high >= HIGH_V), show: held.show };

  // A check case's "Set it up": the voltage, the current, the gun, the magnet.
  useCheckSetting("beam", (setting) => {
    if (preview) return false;
    const u = settingNumber(setting, "voltage_v", voltage);
    const amps = settingNumber(setting, "current_a", current);
    const beta = settingNumber(setting, "tilt_deg", tilt);
    setVoltage(u);
    setCurrent(amps);
    setTilt(beta);
    if (beta > 0) setView("side");
    const pole = setting.magnet;
    if (pole === "none") setMagnetOn(false);
    if (pole === "north" || pole === "south") {
      setMagnetOn(true);
      setNorth(pole === "north");
    }
    setSpot({ x: settingNumber(setting, "magnet_x_m", spot.x), y: settingNumber(setting, "magnet_y_m", spot.y) });
    setGap(settingNumber(setting, "gap_m", gap));
    setRunning(true);
    look(u, amps);
    return true;
  });

  const grip = t("experiments.beam.play.grip_at", {
    x: formatNumber(cm(spot.x), 1, locale),
    y: formatNumber(cm(spot.y), 1, locale),
  });
  const view_ = (
    <BulbView
      tube={tube}
      path={path}
      magnet={magnet}
      psi={preview ? VIEWS.front : VIEWS[view]}
      running={running}
      onSpot={preview ? undefined : setSpot}
      label={t("experiments.beam.view")}
      grip={grip}
    />
  );
  if (preview) return view_;

  const under = magnet ? -magnetFieldT(poles(tube, magnet), magnet.x_m, magnet.y_m, 0)[2] : 0;
  const pole = t(north ? "experiments.beam.play.north_in" : "experiments.beam.play.south_in");
  let status: string;
  if (magnet) {
    status = t("experiments.beam.play.status_magnet", {
      pole,
      gap: formatNumber(cm(gap), 1, locale),
      mt: formatNumber(Math.abs(under) * 1000, 2, locale),
    });
  } else if (current <= 0) {
    status = t("experiments.beam.play.status_straight");
  } else if (tilt > 0) {
    status = t("experiments.beam.play.status_helix", {
      d: formatNumber(cm(2 * (shown.helix_radius_m ?? 0)), 1, locale),
      p: formatNumber(cm(shown.pitch_m ?? 0), 2, locale),
    });
  } else {
    status = t(shown.closes ? "experiments.beam.play.status_circle" : "experiments.beam.play.status_open", {
      d: formatNumber(cm(2 * (shown.radius_m ?? 0)), 1, locale),
    });
  }
  return (
    <WidgetCard
      title={t("experiments.beam.play.title")}
      hint={t("experiments.beam.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.beam.play.voltage")}
            unit="V"
            value={voltage}
            min={100}
            max={300}
            step={5}
            digits={0}
            hint={t("experiments.beam.play.voltage_hint")}
            onChange={(v) => {
              const u = Math.min(300, Math.max(100, v));
              setVoltage(u);
              look(u, current);
            }}
          />
          <SliderField
            label={t("experiments.beam.play.current")}
            unit="A"
            value={current}
            min={0}
            max={2.5}
            step={0.05}
            digits={2}
            hint={t("experiments.beam.play.current_hint")}
            onChange={(v) => {
              const amps = Math.min(2.5, Math.max(0, v));
              setCurrent(amps);
              look(voltage, amps);
            }}
          />
          <SliderField
            label={t("experiments.beam.play.tilt")}
            unit="°"
            value={tilt}
            min={0}
            max={90}
            step={1}
            digits={0}
            hint={t("experiments.beam.play.tilt_hint")}
            onChange={(v) => setTilt(Math.min(90, Math.max(0, v)))}
          />
          <ToggleGroup
            label={t("experiments.beam.play.view")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={view}
            onChange={(v: string) => setView(v === "side" ? "side" : "front")}
            options={(Object.keys(VIEWS) as ViewName[]).map((v) => ({
              value: v,
              label: t(`experiments.beam.play.view_${v}`),
            }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {view_}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.beam.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Switch
            label={t("experiments.beam.play.magnet")}
            description={t("experiments.beam.play.magnet_hint")}
            checked={magnetOn}
            onCheckedChange={(on: boolean) => {
              setMagnetOn(on);
              if (on) setRunning(true);
            }}
          />
          {magnetOn && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setNorth((n) => !n)}>
                <RefreshCw className="size-4" aria-hidden />
                {t("experiments.beam.play.flip")}
              </Button>
              <SliderField
                label={t("experiments.beam.play.gap")}
                unit="cm"
                value={cm(gap)}
                min={0.5}
                max={30}
                step={0.5}
                digits={1}
                hint={t("experiments.beam.play.gap_hint")}
                onChange={(v) => setGap(Math.min(0.3, Math.max(0.005, v / 100)))}
              />
            </>
          )}
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.beam.play.speed"),
                value: shown.speed_m_s / 1000,
                digits: 0,
                unit: "km/s",
              },
              {
                key: "field",
                label: t("experiments.beam.play.field"),
                value: shown.field_t * 1000,
                digits: 3,
                unit: "mT",
              },
              {
                key: "radius",
                label: t("experiments.beam.play.radius"),
                value: shown.radius_m === null ? null : cm(shown.radius_m),
                digits: 2,
                unit: "cm",
              },
              ...(tilt > 0 && shown.pitch_m !== null
                ? [
                    {
                      key: "pitch",
                      label: t("experiments.beam.play.pitch"),
                      value: cm(shown.pitch_m),
                      digits: 2,
                      unit: "cm",
                    },
                  ]
                : []),
              ...(magnet
                ? [
                    {
                      key: "magnet",
                      label: t("experiments.beam.play.magnet_field"),
                      value: Math.abs(under) * 1000,
                      digits: 2,
                      unit: "mT",
                    },
                  ]
                : []),
              {
                key: "period",
                label: t("experiments.beam.play.period"),
                value: shown.period_s === null ? null : shown.period_s * 1e9,
                digits: 1,
                unit: "ns",
                held: !answer.shown,
              },
            ]}
          />
          <HeldAnswer held={answer}>
            <p className="text-sm text-secondary">
              {t("experiments.beam.play.verdict", {
                low: formatNumber(Math.min(LOW_V, seen.low), 0, locale),
                high: formatNumber(Math.max(HIGH_V, seen.high), 0, locale),
                time: formatNumber((shown.period_s ?? periodS(coilFieldT(build.tube))) * 1e9, 1, locale),
              })}
            </p>
          </HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

function BeamModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.beam.model.intro")}</p>
      <Equation
        tex={String.raw`e\,U = \tfrac12\, m\, v^2 \qquad\Rightarrow\qquad v = \sqrt{2\,\frac{e}{m}\,U}`}
        reads={t("experiments.beam.model.energy")}
        symbols={[
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "U", meaning: s("u"), unit: "V" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\vec F = -e\,\vec v \times \vec B, \qquad \frac{m\,v^2}{r} = e\,v\,B \quad\Rightarrow\quad r = \frac{m\,v}{e\,B}`}
        reads={t("experiments.beam.model.force")}
        symbols={[
          { tex: String.raw`\vec F`, meaning: s("f"), unit: "N" },
          { tex: String.raw`\vec B`, meaning: s("b"), unit: "T" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`B = \left(\frac45\right)^{3/2} \frac{\mu_0\, N\, I}{R}`}
        reads={t("experiments.beam.model.coils")}
        symbols={[
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
          { tex: "N", meaning: s("n"), unit: "" },
          { tex: "I", meaning: s("i"), unit: "A" },
          { tex: "R", meaning: s("r_coil"), unit: "m" },
        ]}
      />
      <p>{t("experiments.beam.model.uneven")}</p>
      <Equation
        tex={String.raw`r = \frac{1}{B}\,\sqrt{\frac{2\,U}{e/m}}`}
        reads={t("experiments.beam.model.radius")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "e/m", meaning: s("em"), unit: "C/kg" },
        ]}
      />
      <Equation
        tex={String.raw`r_\mathrm{h} = \frac{m\,v\cos\beta}{e\,B}, \qquad p = \frac{2\pi\, m\, v \sin\beta}{e\,B}`}
        reads={t("experiments.beam.model.helix")}
        symbols={[
          { tex: String.raw`r_\mathrm{h}`, meaning: s("r_h"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\vec B_\mathrm{M} = \frac{\mu_0\, q}{4\pi}\left(\frac{\vec x - \vec x_\mathrm{N}}{|\vec x - \vec x_\mathrm{N}|^3} - \frac{\vec x - \vec x_\mathrm{S}}{|\vec x - \vec x_\mathrm{S}|^3}\right), \qquad q = \frac{m_\mathrm{M}}{\ell}`}
        reads={t("experiments.beam.model.magnet")}
        symbols={[
          { tex: String.raw`\vec B_\mathrm{M}`, meaning: s("b_m"), unit: "T" },
          { tex: "q", meaning: s("q"), unit: "A·m" },
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "m" },
          { tex: String.raw`\vec x_\mathrm{N}, \vec x_\mathrm{S}`, meaning: s("x_poles"), unit: "m" },
          { tex: String.raw`m_\mathrm{M}`, meaning: s("moment"), unit: "A·m²" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
        ]}
      />
    </>
  );
}

function BeamComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.beam.computed.${key}`);
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{d\vec x}{dt} = \vec v, \qquad \frac{d\vec v}{dt} = -\frac{e}{m}\,\vec v \times \big(\vec B_\mathrm{coils} + \vec B_\mathrm{M}(\vec x)\big), \qquad h = \min\left(\frac{2\pi}{240\,\omega},\ \frac{2\ \mathrm{mm}}{v}\right), \quad \omega = \frac{e}{m}\,|\vec B|`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "m" },
          { tex: String.raw`\vec v`, meaning: s("v_vec"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\vec B_\mathrm{coils}`, meaning: s("b_coils"), unit: "T" },
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{c("step")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Every circle takes the same time: its radius and its time once round over the voltage, at the page's current. */
function BeamTrick({ tube }: { tube: BeamRequest["tube"] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  const rows = useMemo(() => {
    const field = coilFieldT(tube);
    return CHART_VOLTS.map((u) => ({ u, r: cm(radiusM(u, field)), T: periodS(field) * 1e9 }));
  }, [tube]);
  return (
    <>
      <p>{t("experiments.beam.sweet.trick")}</p>
      <Equation
        tex={String.raw`T = \frac{2\pi\, r}{v} = \frac{2\pi\, m}{e\,B}`}
        reads={t("experiments.beam.sweet.period")}
        symbols={[{ tex: "T", meaning: s("period"), unit: "s" }]}
      />
      <p>{t("experiments.beam.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "r", label: t("experiments.beam.chart.radius"), color: hue(0), axis: "r" },
            { key: "T", label: t("experiments.beam.chart.period"), color: hue(3), axis: "T", dashed: true },
          ]}
          axes={[
            {
              id: "r",
              title: `${t("experiments.beam.chart.radius")} (cm)`,
              orientation: "left",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
            {
              id: "T",
              title: `${t("experiments.beam.chart.period")} (ns)`,
              orientation: "right",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "u",
            title: `${t("experiments.beam.chart.voltage")} (V)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">{t("experiments.beam.chart.caption")}</figcaption>
      </figure>
      <p>{t("experiments.beam.sweet.weigh")}</p>
      <Equation
        tex={String.raw`\frac{e}{m} = \frac{2\,U}{B^2\, r^2}`}
        reads={t("experiments.beam.sweet.em")}
        symbols={[{ tex: "e/m", meaning: s("em"), unit: "C/kg" }]}
      />
    </>
  );
}
