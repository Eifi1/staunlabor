import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, RestartButton, RunPauseButton, useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logAxis, logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { FastForward } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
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
import { endS, figures, scaled, state, stopS, tiltRad, whirrRadS, type Disc } from "./simulate/disk";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A twentieth of real time for the end, real time as at the exhibit, and twenty times for the whole run. */
const SPEEDS = [0.05, 1, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview runs the toy at twenty times real time and starts again this long after it lies still, s. */
const PREVIEW_SPEED = 20;
const PREVIEW_HOLD_S = 1.5;
/** "The last 10 s": the clock set this far before the disc lies flat, at real time. */
const LAST_S = 10;
/** What the eye takes in at once: a sixtieth of a second of the twin's clock at its speed. */
const FRAME_S = 1 / 60;
/** The sliders: start tilt, degrees, and the disc's radius, cm. */
const TILT_DEG = { min: 3, max: 15 } as const;
const RADIUS_CM = { min: 2, max: 5 } as const;

/** Both views at 2000 px a metre: the largest disc, 5 cm, a hundred px across its radius. */
const PX_PER_M = 2000;
/** The side view: seen 20° from above, the plate's middle here. */
const SIDE_VIEW = { width: 320, height: 190, x: 160, y: 128, elevation: (20 * Math.PI) / 180 } as const;
const TOP_VIEW = { size: 260, centre: 130 } as const;
/** The mirror plate, drawn flat (the model's plane), 6.2 cm in radius. */
const PLATE_M = 0.062;
/** The disc is drawn a tenth of its radius thick; the model takes it thin. */
const THICKNESS = 0.1;
const RIM_POINTS = 48;
/** Above this sweep in a frame the disc is drawn in several places at once, as the eye sees it, rad. */
const BLUR_RAD = 0.6;
const GHOSTS = 8;
/** The chart: points from the start to the lift-off, crowded towards the end, where the whirr rises. */
const CHART_POINTS = 400;
const TRICK_POINTS = 240;

const DISC_HUE = 0;
const CONTACT_HUE = 2;
const MARK_HUE = 6;
const TILT_HUE = 4;

type Vec = [number, number, number];

/** The build a check case's setting asks for: its size and start tilt, its mass with its size. */
function discOf(current: Disc, setting: CheckSetting): Disc {
  return scaled(
    settingNumber(setting, "radius_m", current.radius_m),
    settingNumber(setting, "tilt_deg", current.tilt_deg),
  );
}

/** The disc's rim, bottom face and top face, in the room, at its tilt and the contact's azimuth. */
function rims(d: Disc, tilt: number, phi: number): { bottom: Vec[]; top: Vec[]; centre: Vec; normal: Vec } {
  const a = d.radius_m;
  const [sa, ca, sp, cp] = [Math.sin(tilt), Math.cos(tilt), Math.sin(phi), Math.cos(phi)];
  const normal: Vec = [sa * cp, sa * sp, ca];
  const down: Vec = [ca * cp, ca * sp, -sa];
  const across: Vec = [-sp, cp, 0];
  const centre: Vec = [0, 0, a * sa];
  const h = THICKNESS * a;
  const ring = (lift: number) =>
    Array.from({ length: RIM_POINTS }, (_, k): Vec => {
      const th = (2 * Math.PI * k) / RIM_POINTS;
      const [c, s] = [Math.cos(th), Math.sin(th)];
      return [0, 1, 2].map((i) => centre[i] + lift * normal[i] + a * (c * down[i] + s * across[i])) as Vec;
    });
  return {
    bottom: ring(0),
    top: ring(h),
    centre: [centre[0] + h * normal[0], centre[1] + h * normal[1], centre[2] + h * normal[2]],
    normal,
  };
}

/** A point of the top face's rim `angle` round from the contact's side: where the mark ends. */
function rimPoint(d: Disc, tilt: number, phi: number, angle: number): Vec {
  const a = d.radius_m;
  const [sa, ca, sp, cp] = [Math.sin(tilt), Math.cos(tilt), Math.sin(phi), Math.cos(phi)];
  const h = THICKNESS * a;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [
    h * sa * cp + a * (c * ca * cp - s * sp),
    h * sa * sp + a * (c * ca * sp + s * cp),
    a * sa + h * ca - a * c * sa,
  ];
}

const side = ([x, y, z]: Vec): [number, number] => [
  SIDE_VIEW.x + x * PX_PER_M,
  SIDE_VIEW.y - (z * Math.cos(SIDE_VIEW.elevation) + y * Math.sin(SIDE_VIEW.elevation)) * PX_PER_M,
];
const above = ([x, y]: Vec): [number, number] => [TOP_VIEW.centre + x * PX_PER_M, TOP_VIEW.centre - y * PX_PER_M];
const points = (list: [number, number][]) => list.map((p) => p.join(",")).join(" ");

/** The convex hull of points on the screen (Andrew's monotone chain): the disc's outline seen from the side. */
function hull(list: [number, number][]): [number, number][] {
  const sorted = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (run: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of run) {
      while (out.length >= 2 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** The pose the views draw: tilt, the contact's azimuth, the mark's, and how far the contact swept in a frame. */
interface Pose {
  tilt: number;
  phi: number;
  mark: number;
  sweep: number;
}

function poseAt(d: Disc, t: number, exposure: number): Pose {
  const now = state(d, t);
  const before = state(d, Math.max(0, t - exposure));
  return {
    tilt: now.tilt_rad,
    phi: now.turned_rad,
    mark: now.face_turned_rad,
    sweep: now.still ? 0 : now.turned_rad - before.turned_rad,
  };
}

/** The angles at which a sweep is drawn: the pose's own, and ghosts behind it while it is a blur. */
function ghostAngles(p: Pose): number[] {
  if (p.sweep < BLUR_RAD) return [];
  const span = Math.min(p.sweep, 2 * Math.PI);
  return Array.from({ length: GHOSTS }, (_, k) => p.phi - (span * (k + 1)) / (GHOSTS + 1));
}

/** The disc from the side, a little from above, on its flat plate; while too fast for the eye, in several places. */
function SideView({ disc, pose }: { disc: Disc; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = rims(disc, pose.tilt, pose.phi);
  const outline = hull([...r.bottom, ...r.top].map(side));
  const contact: Vec = [
    disc.radius_m * Math.cos(pose.tilt) * Math.cos(pose.phi),
    disc.radius_m * Math.cos(pose.tilt) * Math.sin(pose.phi),
    0,
  ];
  const contactDot = <circle cx={side(contact)[0]} cy={side(contact)[1]} r={3.5} fill={hue(CONTACT_HUE)} />;
  const behind = Math.sin(pose.phi) > 0;
  const plateRx = PLATE_M * PX_PER_M;
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={t("experiments.disk.side_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        cx={SIDE_VIEW.x}
        cy={SIDE_VIEW.y}
        rx={plateRx}
        ry={plateRx * Math.sin(SIDE_VIEW.elevation)}
        fill="currentColor"
        fillOpacity={0.1}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      {ghostAngles(pose).map((phi) => (
        <polygon
          key={phi}
          points={points(hull([...rims(disc, pose.tilt, phi).bottom, ...rims(disc, pose.tilt, phi).top].map(side)))}
          fill={hue(DISC_HUE)}
          fillOpacity={0.06}
          stroke={hue(DISC_HUE)}
          strokeOpacity={0.25}
        />
      ))}
      {behind && contactDot}
      <polygon
        points={points(outline)}
        fill={hue(DISC_HUE)}
        fillOpacity={0.35}
        stroke={hue(DISC_HUE)}
        strokeLinejoin="round"
      />
      <polygon
        points={points(r.top.map(side))}
        fill={hue(DISC_HUE)}
        fillOpacity={0.25}
        stroke={hue(DISC_HUE)}
        strokeOpacity={0.7}
      />
      <line
        x1={side(r.centre)[0]}
        y1={side(r.centre)[1]}
        x2={side(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[0]}
        y2={side(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[1]}
        stroke={hue(MARK_HUE)}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {!behind && contactDot}
    </svg>
  );
}

/** The disc from straight above: the circle its contact runs round, the contact, and the mark on its face. */
function TopView({ disc, pose }: { disc: Disc; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = rims(disc, pose.tilt, pose.phi);
  const ring = disc.radius_m * Math.cos(pose.tilt);
  const at = (phi: number): Vec => [ring * Math.cos(phi), ring * Math.sin(phi), 0];
  const [cx, cy] = above(at(pose.phi));
  const span = Math.min(pose.sweep, 2 * Math.PI);
  const sweep =
    span >= 2 * Math.PI - 1e-9 ? null : Array.from({ length: 33 }, (_, k) => above(at(pose.phi - (span * k) / 32)));
  const c = TOP_VIEW.centre;
  return (
    <svg
      viewBox={`0 0 ${TOP_VIEW.size} ${TOP_VIEW.size}`}
      role="img"
      aria-label={t("experiments.disk.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <circle
        cx={c}
        cy={c}
        r={PLATE_M * PX_PER_M}
        fill="currentColor"
        fillOpacity={0.1}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <polygon points={points(r.top.map(above))} fill={hue(DISC_HUE)} fillOpacity={0.3} stroke={hue(DISC_HUE)} />
      <circle
        cx={c}
        cy={c}
        r={ring * PX_PER_M}
        fill="none"
        stroke={hue(CONTACT_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      {pose.sweep > 0 &&
        (sweep === null ? (
          <circle
            cx={c}
            cy={c}
            r={ring * PX_PER_M}
            fill="none"
            stroke={hue(CONTACT_HUE)}
            strokeWidth={6}
            strokeOpacity={0.45}
          />
        ) : (
          <polyline
            points={points(sweep)}
            fill="none"
            stroke={hue(CONTACT_HUE)}
            strokeWidth={6}
            strokeOpacity={0.45}
            strokeLinecap="round"
          />
        ))}
      <line
        x1={above(r.centre)[0]}
        y1={above(r.centre)[1]}
        x2={above(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[0]}
        y2={above(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[1]}
        stroke={hue(MARK_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={4.5} fill={hue(CONTACT_HUE)} />
    </svg>
  );
}

function Views({ disc, pose }: { disc: Disc; pose: Pose }) {
  return (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,32fr)_minmax(0,26fr)] sm:items-center">
      <SideView disc={disc} pose={pose} />
      <TopView disc={disc} pose={pose} />
    </div>
  );
}

/**
 * Euler's disk (`experiments.disk`): a heavy disc rolling ever flatter on a
 * plate, its whirr rising until it lies still, seen from the side and from
 * above, from the browser port (`simulate/disk.ts`, held to the engine by
 * `simulate.test.ts`). No route: the disc comes with the defaults.
 */
export function DiskPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disk;
  const [built, setBuild] = useState<Disc | null>(null);
  const disc: Disc | null = built ?? (start ? scaled(start.radius_m, start.tilt_deg) : null);
  // A check case's "Set it up": the disc here; the play, built anew for it,
  // spins it up from the start.
  useTakeCheckRequest("disk", disc, (setting, current) => {
    const next = discOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="disk"
      atTheExhibit={
        <>
          <p>{t("experiments.disk.at.spin")}</p>
          <p>{t("experiments.disk.at.end")}</p>
        </>
      }
      whatHappens={<DiskModel />}
      computed={<DiskComputed />}
      sweetSpot={disc ? <DiskTrick disc={disc} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !disc ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new disc is a new spin. */}
          <DiskPlay key={JSON.stringify(disc)} disc={disc} held={held} />
          <DiskBuildCard disc={disc} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The toy spinning down at twenty times real time, again and again, for the overview. */
export function DiskPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disk;
  return start ? (
    <DiskPlay disc={scaled(start.radius_m, start.tilt_deg)} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The whirr's frequency from the start to the lift-off, the points crowded towards the end. */
function whirrRows(d: Disc): { t: number; hz: number }[] {
  const end = endS(d);
  return Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
    const at = end * (1 - (1 - k / CHART_POINTS) ** 4);
    return { t: at, hz: whirrRadS(d.radius_m, tiltRad(d, at)) / (2 * Math.PI) };
  });
}

function DiskPlay({ disc, held, preview = false, paused = false }: { disc: Disc; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(20);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  // The disc waits tilted until the reader spins it up; the preview's spins at once.
  const [spun, setSpun] = useState(preview);
  const [clock, setClock] = useState(0);
  const heldS = useRef(0);
  const shown = useMemo(() => figures(disc), [disc]);
  const rows = useMemo(() => whirrRows(disc), [disc]);
  const end = endS(disc);

  const spin = (from: number) => {
    setClock(from);
    heldS.current = 0;
    setSpun(true);
    setRunning(true);
  };

  useFrameLoop(running, (dt) => {
    if (!spun) return;
    if (clock >= end) {
      // Still: the page's clock stops; the preview spins it up again.
      if (!preview) {
        setRunning(false);
        return;
      }
      heldS.current += dt;
      if (heldS.current > PREVIEW_HOLD_S) spin(0);
      return;
    }
    const next = Math.min(end, clock + dt * speed);
    setClock(next);
    if (next >= end && !held?.shown) held?.show();
  });

  // The case's disc, spun up from the start.
  useCheckSetting("disk", (setting) => {
    if (preview || !sameBuild(discOf(disc, setting), disc)) return false;
    spin(0);
    return true;
  });

  const now = state(disc, clock);
  const pose = poseAt(disc, clock, running && spun ? FRAME_S * speed : 0);
  const views = <Views disc={disc} pose={pose} />;
  if (preview) return views;

  const status = !spun
    ? t("experiments.disk.play.ready", { tilt: formatNumber(disc.tilt_deg, 1, locale) })
    : now.still
      ? t("experiments.disk.play.still", { time: formatNumber(shown.stop_s, 1, locale) })
      : t("experiments.disk.play.rolling", { left: formatNumber(shown.stop_s - clock, 1, locale) });
  const tiles: Tile[] = [
    { key: "time", label: t("experiments.disk.figures.time"), value: clock, digits: 1, unit: "s" },
    {
      key: "left",
      label: t("experiments.disk.figures.left"),
      value: Math.max(0, shown.stop_s - clock),
      digits: 1,
      unit: "s",
    },
    {
      key: "tilt",
      label: t("experiments.disk.figures.tilt"),
      value: (now.tilt_rad * 180) / Math.PI,
      digits: 2,
      unit: "°",
    },
    {
      key: "whirr",
      label: t("experiments.disk.figures.whirr"),
      value: now.whirr_rad_s / (2 * Math.PI),
      digits: 1,
      unit: "Hz",
    },
    {
      key: "face",
      label: t("experiments.disk.figures.face"),
      value: (now.face_rad_s * 60) / (2 * Math.PI),
      digits: 1,
      unit: t("experiments.disk.figures.per_minute"),
    },
    {
      key: "energy",
      label: t("experiments.disk.figures.energy"),
      value: (now.potential_j + now.kinetic_j) * 1000,
      digits: 2,
      unit: "mJ",
    },
  ];
  const verdict = t("experiments.disk.play.verdict", {
    start: formatNumber(shown.start_hz, 1, locale),
    end: formatNumber(shown.end_hz, 0, locale),
    time: formatNumber(shown.stop_s, 1, locale),
  });
  return (
    <WidgetCard
      title={t("experiments.disk.play.title")}
      hint={t("experiments.disk.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={spun && !now.still}
            onRunningChange={(on: boolean) => {
              // Before the first spin, or once it lies still, Start spins it up from the start.
              if (on && (!spun || now.still)) spin(0);
              else setRunning(on);
            }}
          />
          <RestartButton labels={{ restart: t("experiments.disk.play.start") }} onClick={() => spin(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.stop_s <= LAST_S}
            onClick={() => {
              setSpeed(1);
              spin(Math.max(clock < end ? clock : 0, shown.stop_s - LAST_S));
            }}
          >
            <FastForward className="size-4" aria-hidden />
            {t("experiments.disk.play.last")}
          </Button>
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.disk.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.disk.chart.hint")}</p>
        <SeriesChart
          rows={rows}
          series={[{ key: "hz", label: t("experiments.disk.chart.whirr"), color: hue(CONTACT_HUE), curve: "linear" }]}
          axes={[
            { id: "y", title: `${t("experiments.disk.chart.hz")} (Hz)`, format: (v) => formatNumber(v, 0, locale) },
          ]}
          x={{
            key: "t",
            title: `${t("experiments.disk.chart.time")} (s)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          valueFormat={(v) => `${formatNumber(v, 1, locale)} Hz`}
          references={spun ? [{ axis: "x", value: Math.min(clock, end), label: t("experiments.disk.chart.now") }] : []}
          animationMs={0}
        />
      </div>
    </WidgetCard>
  );
}

function DiskBuildCard({ disc, onBuild }: { disc: Disc; onBuild: (next: Disc) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(disc), [disc]);
  const clamp = (v: number, range: { min: number; max: number }) => Math.min(range.max, Math.max(range.min, v));
  const tiles: Tile[] = [
    { key: "mass", label: t("experiments.disk.figures.mass"), value: shown.mass_kg * 1000, digits: 1, unit: "g" },
    { key: "stop", label: t("experiments.disk.figures.stop"), value: shown.stop_s, digits: 1, unit: "s" },
    { key: "start_hz", label: t("experiments.disk.figures.start_hz"), value: shown.start_hz, digits: 1, unit: "Hz" },
    { key: "end_hz", label: t("experiments.disk.figures.end_hz"), value: shown.end_hz, digits: 1, unit: "Hz" },
    { key: "lift", label: t("experiments.disk.figures.lift"), value: shown.lift_off_s * 1000, digits: 2, unit: "ms" },
    { key: "turns", label: t("experiments.disk.figures.turns"), value: shown.turns, digits: 0 },
  ];
  return (
    <WidgetCard title={t("experiments.disk.change.title")} hint={t("experiments.disk.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.disk.change.tilt")}
          unit="°"
          value={disc.tilt_deg}
          min={TILT_DEG.min}
          max={TILT_DEG.max}
          step={0.5}
          digits={1}
          hint={t("experiments.disk.change.tilt_hint")}
          onChange={(v) => onBuild(scaled(disc.radius_m, clamp(v, TILT_DEG)))}
        />
        <SliderField
          label={t("experiments.disk.change.radius")}
          unit="cm"
          value={disc.radius_m * 100}
          min={RADIUS_CM.min}
          max={RADIUS_CM.max}
          step={0.25}
          digits={2}
          hint={t("experiments.disk.change.radius_hint")}
          onChange={(v) => onBuild(scaled(clamp(v, RADIUS_CM) / 100, disc.tilt_deg))}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function DiskModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.disk.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.disk.model.intro")}</p>
      <Equation
        tex={String.raw`\Omega^2 = \frac{4g}{a\,\alpha}`}
        reads={t("experiments.disk.model.steady")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega_M = \Omega\,(1 - \cos\alpha) \approx \frac{\Omega\,\alpha^2}{2}`}
        reads={t("experiments.disk.model.face")}
        symbols={[{ tex: String.raw`\Omega_M`, meaning: s("OmegaM"), unit: "1/s" }]}
      />
      <Equation
        tex={String.raw`E = M g a\,\alpha + \frac12\cdot\frac{M a^2}{4}\,(\Omega\,\alpha)^2 = \frac32\,M g a\,\alpha`}
        reads={t("experiments.disk.model.energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\Phi = \frac{\pi\,\mu\,g\,a^2}{\alpha^2}`}
        reads={t("experiments.disk.model.air")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "W" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
        ]}
      />
      <Equation
        tex={String.raw`\alpha^3 = \alpha_0^3 - \frac{2\pi\mu a}{M}\,t, \qquad t_0 = \frac{\alpha_0^3\,M}{2\pi\mu a}`}
        reads={t("experiments.disk.model.law")}
        symbols={[
          { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega = \sqrt{\frac{4g}{a A}}\,(t_0 - t)^{-1/6}, \qquad A = \Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/3}`}
        reads={t("experiments.disk.model.whirr")}
        symbols={[{ tex: "A", meaning: s("A"), unit: "rad/s^(1/3)" }]}
      />
      <Equation
        tex={String.raw`\tau = \Bigl(\frac{2a}{9g}\Bigr)^{3/5}\Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/5}`}
        reads={t("experiments.disk.model.lift")}
        symbols={[{ tex: String.raw`\tau`, meaning: s("tau"), unit: "s" }]}
      />
      <p>{t("experiments.disk.model.ring")}</p>
    </>
  );
}

/** Tilt and whirr against the time left, both on logarithmic axes, from the start to the lift-off. */
function trickRows(d: Disc): Record<string, number | undefined>[] {
  const t0 = stopS(d);
  const tau = t0 - endS(d);
  const lo = Math.log10(tau);
  const hi = Math.log10(t0);
  return Array.from({ length: TRICK_POINTS + 1 }, (_, k) => {
    const left = 10 ** (lo + ((hi - lo) * k) / TRICK_POINTS);
    const tilt = tiltRad(d, Math.max(0, t0 - left));
    return {
      x: Math.log10(left),
      tilt: log10Value((tilt * 180) / Math.PI),
      hz: log10Value(whirrRadS(d.radius_m, tilt) / (2 * Math.PI)),
    };
  });
}

function DiskTrick({ disc }: { disc: Disc }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(disc), [disc]);
  const rows = useMemo(() => trickRows(disc), [disc]);
  return (
    <>
      <p>
        {t("experiments.disk.sweet.energy", {
          energy: formatNumber(shown.energy_j * 1000, 1, locale),
          tilt: formatNumber(disc.tilt_deg, 1, locale),
        })}
      </p>
      <p>
        {t("experiments.disk.sweet.air", {
          stop: formatNumber(shown.stop_s, 1, locale),
          second_tilt: formatNumber(shown.second_tilt_deg, 2, locale),
          second_hz: formatNumber(shown.second_hz, 1, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.disk.trick_chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "tilt", label: t("experiments.disk.trick_chart.tilt"), color: hue(TILT_HUE), axis: "tilt" },
          { key: "hz", label: t("experiments.disk.trick_chart.hz"), color: hue(CONTACT_HUE), axis: "hz", dashed: true },
        ]}
        axes={[
          logAxis({ id: "tilt", title: `${t("experiments.disk.trick_chart.tilt")} (°)`, locale }),
          logAxis({ id: "hz", title: `${t("experiments.disk.trick_chart.hz")} (Hz)`, locale, orientation: "right" }),
        ]}
        x={logX({ key: "x", title: `${t("experiments.disk.trick_chart.left")} (s)`, locale })}
        valueFormat={(v) => formatSig(10 ** v, locale, 3)}
        animationMs={0}
      />
      <p>
        {t("experiments.disk.sweet.end", {
          lift: formatNumber(shown.lift_off_s * 1000, 2, locale),
          end_hz: formatNumber(shown.end_hz, 0, locale),
          end_tilt: formatNumber(shown.end_tilt_deg, 2, locale),
          turns: formatNumber(shown.turns, 0, locale),
          face: formatNumber(shown.face_turns, 0, locale),
        })}
      </p>
      <p>{t("experiments.disk.sweet.measured")}</p>
      <p>{t("experiments.disk.sweet.time")}</p>
    </>
  );
}

function DiskComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.disk.computed.${key}`);
  const s = (key: string) => t(`experiments.disk.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi = \frac65\,\Omega_0\,t_0\,\Bigl(1 - \bigl(1 - \tfrac{t}{t_0}\bigr)^{5/6}\Bigr)`}
        reads={c("angle")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\Omega_0`, meaning: s("Omega0"), unit: "1/s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
