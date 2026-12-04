import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  LoadingState,
  RestartButton,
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
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ROUND,
  SHAPES,
  edges,
  figures,
  placed,
  pose,
  segment,
  track,
  type Body,
  type EdgePoint,
  type OloidFigures,
  type Pose,
  type Shape,
  type Track,
  type Vec,
} from "./simulate/oloid";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/**
 * The floor in an oblique view, the way running level to the right and the
 * depth drawn askew, up and to the right (`DEPTH`): a turned camera that kept
 * the way level would tip the plumb lines, and one looking straight along the
 * depth shows a circle standing across the way edge on, as each does at the
 * start of a quarter. 1.31 m across, from 28 cm behind the start; the floor 27
 * cm towards the eye and 33 cm away from it. Room for the largest body the
 * slider makes, the two-circle roller of 15 cm, over a whole round (scanned in
 * the scratchpad: 30 cm up, 23 cm towards the eye, 30 cm away, 84 cm on).
 */
const SCENE = {
  width: 720,
  height: 285,
  left_m: -0.28,
  length_m: 1.31,
  floor_from_m: -0.18,
  floor_to_m: 0.92,
  near_m: -0.27,
  far_m: 0.33,
  floor_px: 228,
} as const;
/** How far a step into the depth is drawn across and up: 0.46 of its length, at 41°. */
const DEPTH = { across: 0.35, up: 0.3 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
/** Towards the eye: the skin is seen where its outward normal points this way,
 *  against the direction the drawing flattens along, (−across, 1, −up). */
const EYE: Vec = [DEPTH.across, -1, DEPTH.up];
/** A steady pace along the way, m/s, a round in four seconds at 10 cm: the model has no forces. */
const PACE_M_S = 0.12;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The circles' radius on the page, cm: up to what the drawing holds. */
const RADIUS_CM = { min: 5, max: 15 } as const;
const ARC_POINTS = 61;
/** Lines of the skin drawn on the body, and segments drawn in the trace: 32 a round. */
const RULINGS = 32;
const BODY_HUE = 0;
const A_HUE = 2;
const B_HUE = 4;
const LIT_HUE = 6;
/** The trick's chart: every other node of a round. */
const CHART_EVERY = 2;

/** A point of the room in the drawing. */
const flat = ([x, y, z]: Vec): [number, number] => [
  (x + DEPTH.across * y - SCENE.left_m) * PX_PER_M,
  SCENE.floor_px - (z + DEPTH.up * y) * PX_PER_M,
];
const px = (p: Vec) => flat(p).join(",");
const onFloor = (x: number, y: number) => px([x, y, 0]);
/** Two points as a line's ends. */
const ends = (a: Vec, b: Vec) => {
  const [x1, y1] = flat(a);
  const [x2, y2] = flat(b);
  return { x1, y1, x2, y2 };
};

/** The build a check case's setting asks for: its body and radius, the rest as `build`. */
function buildOf(build: Body, setting: CheckSetting): Body {
  const shape = SHAPES.find((s) => s === setting.shape) ?? build.shape;
  return { shape, radius_m: settingNumber(setting, "radius_m", build.radius_m) };
}

/** The body's arcs and the lines of its skin, in its own frame. */
interface Outline {
  arcs: [EdgePoint[], EdgePoint[]];
  rulings: [Vec, Vec, Vec][];
}

function outlineOf(body: Body): Outline {
  return {
    arcs: edges(body, ARC_POINTS),
    rulings: Array.from({ length: RULINGS }, (_, j) => segment(body, (ROUND * j) / RULINGS)),
  };
}

/** The body's rolling: its track and its pose at every node, for the traces, the hand and the chart. */
interface Rolled {
  track: Track;
  nodes: Pose[];
  shown: OloidFigures;
}

function rolledOf(body: Body): Rolled {
  const t = track(body);
  const h = Math.PI / 2 / t.steps;
  return { track: t, nodes: t.states.map((_, k) => pose(t, k * h)), shown: figures(body, t) };
}

/** The progress at which the centre stands at `x` along the way: it only ever goes on, so between two nodes. */
function progressAt(nodes: Pose[], x: number): number {
  if (x <= nodes[0].centre_x_m) return 0;
  const last = nodes[nodes.length - 1];
  if (x >= last.centre_x_m) return ROUND;
  let lo = 0;
  let hi = nodes.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (nodes[mid].centre_x_m <= x) lo = mid;
    else hi = mid;
  }
  const a = nodes[lo];
  const b = nodes[hi];
  return a.progress + ((x - a.centre_x_m) / (b.centre_x_m - a.centre_x_m)) * (b.progress - a.progress);
}

/** A normal of the body's own frame, turned as the body stands. */
function turned(p: Pose, [x, y, z]: Vec): Vec {
  const m = p.rotation;
  return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}

const seen = (p: Pose, n: Vec) => {
  const [x, y, z] = turned(p, n);
  return x * EYE[0] + y * EYE[1] + z * EYE[2] > 0;
};

/** The convex hull of points on the screen (Andrew's monotone chain): the body's outline, as it is the hull of its arcs. */
function hull(points: [number, number][]): [number, number][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) {
      while (out.length >= 2 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** An arc split into the runs the eye sees and the runs behind the body. */
function arcRuns(p: Pose, arc: EdgePoint[]): { front: boolean; points: Vec[] }[] {
  const room = placed(
    p,
    arc.map((e) => e.point),
  );
  const facing = arc.map((e) => seen(p, e.normals[0]) || seen(p, e.normals[1]));
  const runs: { front: boolean; points: Vec[] }[] = [];
  for (let i = 0; i + 1 < arc.length; i++) {
    const front = facing[i] && facing[i + 1];
    const last = runs[runs.length - 1];
    if (last && last.front === front) last.points.push(room[i + 1]);
    else runs.push({ front, points: [room[i], room[i + 1]] });
  }
  return runs;
}

/**
 * The oloid (`experiments.oloid`): the body rolling over the floor, the
 * segment it lies on lit and the traces it leaves, the skin rolled flat, from
 * the browser port (`simulate/oloid.ts`, held to the engine by
 * `simulate.test.ts`). No route: the body comes with the defaults.
 */
export function OloidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Body | null>(null);
  const [trace, setTrace] = useState(true);
  const start = defaults.data?.oloid;
  const build: Body | null = built ?? start ?? null;
  // A check case's "Set it up": the body here; the play, built anew for it,
  // rolls a round from the start.
  useTakeCheckRequest("oloid", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="oloid"
      atTheExhibit={
        <>
          <p>{t("experiments.oloid.at.body")}</p>
          <p>{t("experiments.oloid.at.skin")}</p>
        </>
      }
      whatHappens={<OloidModel />}
      computed={<OloidComputed />}
      sweetSpot={build ? <OloidTrick body={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <OloidPlay
            key={JSON.stringify(build)}
            body={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <OloidBuildCard body={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The oloid rolling over the floor, its traces drawn, for the overview. */
export function OloidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const body = defaults.data?.oloid;
  return body ? <OloidPlay body={body} trace preview paused={paused} /> : <PreviewPending />;
}

/** The floor, the traces laid on it so far, and the body on its segment. Given
 *  `onMove`, the body is taken by mouse or finger and rolled along the way; a
 *  swipe elsewhere scrolls the page. */
function OloidView({
  rolled,
  outline,
  progress,
  trace,
  onGrab,
  onMove,
}: {
  rolled: Rolled;
  outline: Outline;
  progress: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (progress: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const p = pose(rolled.track, progress);
  const laid = rolled.nodes.filter((n) => n.progress < progress);
  const along = [...laid, p];
  const every = rolled.nodes.length / RULINGS;
  const segments = laid.filter((_, k) => k % every === 0);
  const [arcA, arcB] = outline.arcs;
  const runs = [
    ...arcRuns(p, arcA).map((r) => ({ ...r, hue: A_HUE })),
    ...arcRuns(p, arcB).map((r) => ({ ...r, hue: B_HUE })),
  ];
  const silhouette = hull(
    placed(
      p,
      [...arcA, ...arcB].map((e) => e.point),
    ).map(flat),
  );
  const lines = outline.rulings.filter(([, , n]) => seen(p, n)).map(([a, b]) => placed(p, [a, b]));
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const at = svgPoint(svg, clientX, clientY);
    return at ? SCENE.left_m + at[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const ground = (x: number, y: number): Vec => [x, y, 0];
  const corners: Vec[] = [
    ground(SCENE.floor_from_m, SCENE.near_m),
    ground(SCENE.floor_to_m, SCENE.near_m),
    ground(SCENE.floor_to_m, SCENE.far_m),
    ground(SCENE.floor_from_m, SCENE.far_m),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.oloid.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(progressAt(rolled.nodes, m + grab.current));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <polygon points={corners.map(px).join(" ")} fill="currentColor" fillOpacity={0.08} />
      {[0, 0.2, 0.4, 0.6, 0.8].map((x) => (
        <line
          key={x}
          {...ends(ground(x, SCENE.near_m), ground(x, SCENE.far_m))}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
      ))}
      {trace && along.length > 1 && (
        <g>
          <polygon
            points={[
              ...along.map((n) => onFloor(n.a_x_m, n.a_y_m)),
              ...[...along].reverse().map((n) => onFloor(n.b_x_m, n.b_y_m)),
            ].join(" ")}
            fill={hue(LIT_HUE)}
            fillOpacity={0.16}
          />
          {segments.map((n) => (
            <line
              key={n.progress}
              {...ends(ground(n.a_x_m, n.a_y_m), ground(n.b_x_m, n.b_y_m))}
              stroke={hue(LIT_HUE)}
              strokeOpacity={0.45}
            />
          ))}
          <polyline
            points={along.map((n) => onFloor(n.a_x_m, n.a_y_m)).join(" ")}
            fill="none"
            stroke={hue(A_HUE)}
            strokeWidth={2}
          />
          <polyline
            points={along.map((n) => onFloor(n.b_x_m, n.b_y_m)).join(" ")}
            fill="none"
            stroke={hue(B_HUE)}
            strokeWidth={2}
          />
          <polyline
            points={along.map((n) => onFloor(n.centre_x_m, n.centre_y_m)).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
        </g>
      )}
      {runs
        .filter((r) => !r.front)
        .map((r, i) => (
          <polyline
            key={`back${i}`}
            points={r.points.map(px).join(" ")}
            fill="none"
            stroke={hue(r.hue)}
            strokeOpacity={0.45}
            strokeDasharray="3 4"
          />
        ))}
      <g
        ref={onMove ? holdTouch : undefined}
        className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMove || !svg) return;
          const m = metres(svg, e.clientX, e.clientY);
          if (m === null) return;
          svg.setPointerCapture?.(e.pointerId);
          grab.current = p.centre_x_m - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A wider, unseen rim round the body, for a finger. */}
        <polygon
          points={silhouette.map((q) => q.join(",")).join(" ")}
          fill={hue(BODY_HUE)}
          fillOpacity={0.2}
          stroke="transparent"
          strokeWidth={24}
          strokeLinejoin="round"
        />
        <polygon
          points={silhouette.map((q) => q.join(",")).join(" ")}
          fill="none"
          stroke={hue(BODY_HUE)}
          strokeOpacity={0.7}
          strokeLinejoin="round"
        />
        {lines.map(([a, b], i) => (
          <line key={i} {...ends(a, b)} stroke={hue(BODY_HUE)} strokeOpacity={0.45} />
        ))}
        {runs
          .filter((r) => r.front)
          .map((r, i) => (
            <polyline
              key={`front${i}`}
              points={r.points.map(px).join(" ")}
              fill="none"
              stroke={hue(r.hue)}
              strokeWidth={2.5}
            />
          ))}
      </g>
      {/* The segment the body lies on, lit. */}
      <line
        {...ends(ground(p.a_x_m, p.a_y_m), ground(p.b_x_m, p.b_y_m))}
        stroke={hue(LIT_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* The centre of mass, and straight down from it to the floor. */}
      <line
        {...ends([p.centre_x_m, p.centre_y_m, p.centre_m], ground(p.centre_x_m, p.centre_y_m))}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="3 3"
      />
      <circle
        cx={flat([p.centre_x_m, p.centre_y_m, p.centre_m])[0]}
        cy={flat([p.centre_x_m, p.centre_y_m, p.centre_m])[1]}
        r={4}
        className="fill-current"
      />
    </svg>
  );
}

function OloidPlay({
  body,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  body: Body;
  onBuild?: (next: Body) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [progress, setProgress] = useState(0);
  const rolled = useMemo(() => rolledOf(body), [body]);
  const outline = useMemo(() => outlineOf(body), [body]);
  // How far it has rolled, any way, since this play began: a whole round, and
  // every point of the skin has touched the floor.
  const travelled = useRef(0);
  const move = (next: number) => {
    travelled.current += Math.abs(next - progress);
    if (travelled.current >= ROUND * (1 - 1e-9) && !held?.shown) held?.show();
    setProgress(next);
  };

  useFrameLoop(running, (dt) => {
    const next = progress + ((ROUND * PACE_M_S) / rolled.shown.advance_m) * (preview ? 1 : speed) * dt;
    // At the end of the round it starts again from the start.
    if (next >= ROUND) {
      move(ROUND);
      setProgress(0);
    } else move(next);
  });

  // A check case's "Set it up": once the play is the case's body, a round from the start.
  useCheckSetting("oloid", (setting) => {
    if (preview || !sameBuild(buildOf(body, setting), body)) return false;
    setProgress(0);
    setRunning(true);
    return true;
  });

  const view = <OloidView rolled={rolled} outline={outline} progress={progress} trace={trace} />;
  if (preview) return view;

  const shown = rolled.shown;
  const p = pose(rolled.track, progress);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    {
      key: "laid",
      label: t("experiments.oloid.play.laid"),
      value: (p.area_m2 / shown.area_m2) * 100,
      digits: 0,
      unit: "%",
    },
    { key: "way", label: t("experiments.oloid.play.way"), value: p.centre_x_m * 100, digits: 1, unit: "cm" },
    { key: "centre", label: t("experiments.oloid.play.centre"), value: p.centre_m * 100, digits: 2, unit: "cm" },
    { key: "line", label: t("experiments.oloid.play.line"), value: p.line_m * 100, digits: 1, unit: "cm" },
    {
      key: "bob",
      label: t("experiments.oloid.play.bob"),
      value: shown.centre_bob_m * 1000,
      digits: 1,
      unit: "mm",
      held: held ? !held.shown : false,
    },
  ];
  const verdict =
    body.shape === "oloid"
      ? t("experiments.oloid.play.whole", {
          area: formatNumber(shown.area_m2 * 1e4, 1, locale),
          radius: cm(body.radius_m),
          bob: formatNumber(shown.centre_bob_m * 1000, 1, locale),
        })
      : t("experiments.oloid.play.level", {
          area: formatNumber(shown.area_m2 * 1e4, 1, locale),
          height: formatNumber(shown.centre_low_m * 100, 2, locale),
        });
  return (
    <WidgetCard
      title={t("experiments.oloid.play.title")}
      hint={t("experiments.oloid.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setProgress(0);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.oloid.play.body")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={body.shape}
            onChange={(v: Shape) => onBuild?.({ ...body, shape: v })}
            options={SHAPES.map((s) => ({ value: s, label: t(`experiments.oloid.play.shapes.${s}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <OloidView
              rolled={rolled}
              outline={outline}
              progress={progress}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oloid.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.oloid.play.trace")}
            description={t("experiments.oloid.play.trace_hint")}
            checked={trace}
            onCheckedChange={(on: boolean) => onTrace?.(on)}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

function OloidBuildCard({ body, onBuild }: { body: Body; onBuild: (next: Body) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(body), [body]);
  const tiles: Tile[] = [
    { key: "area", label: t("experiments.oloid.figures.area"), value: shown.area_m2 * 1e4, digits: 1, unit: "cm²" },
    {
      key: "sphere_area",
      label: t("experiments.oloid.figures.sphere_area"),
      value: shown.sphere_area_m2 * 1e4,
      digits: 1,
      unit: "cm²",
    },
    {
      key: "volume",
      label: t("experiments.oloid.figures.volume"),
      value: shown.volume_m3 * 1e6,
      digits: 1,
      unit: "cm³",
    },
    {
      key: "line",
      label: t(
        shown.line_high_m - shown.line_low_m > 1e-9
          ? "experiments.oloid.figures.line_low"
          : "experiments.oloid.figures.line",
      ),
      value: shown.line_low_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "low", label: t("experiments.oloid.figures.low"), value: shown.centre_low_m * 100, digits: 2, unit: "cm" },
    {
      key: "high",
      label: t("experiments.oloid.figures.high"),
      value: shown.centre_high_m * 100,
      digits: 2,
      unit: "cm",
    },
    {
      key: "advance",
      label: t("experiments.oloid.figures.advance"),
      value: shown.advance_m * 100,
      digits: 1,
      unit: "cm",
    },
  ];
  if (shown.line_high_m - shown.line_low_m > 1e-9) {
    tiles.splice(4, 0, {
      key: "line_high",
      label: t("experiments.oloid.figures.line_high"),
      value: shown.line_high_m * 100,
      digits: 1,
      unit: "cm",
    });
  }
  return (
    <WidgetCard title={t("experiments.oloid.change.title")} hint={t("experiments.oloid.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.oloid.change.radius")}
          unit="cm"
          value={body.radius_m * 100}
          min={RADIUS_CM.min}
          max={RADIUS_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.oloid.change.radius_hint")}
          onChange={(v) => onBuild({ ...body, radius_m: Math.min(RADIUS_CM.max, Math.max(RADIUS_CM.min, v)) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function OloidModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.oloid.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.oloid.model.intro")}</p>
      <Equation
        tex={String.raw`\cos t + \cos u + \frac{d}{r}\,\cos t\,\cos u = 0`}
        reads={t("experiments.oloid.model.pairs")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "rad" },
          { tex: "u", meaning: s("u"), unit: "rad" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\ell = \sqrt3\,r`}
        reads={t("experiments.oloid.model.line")}
        symbols={[{ tex: String.raw`\ell`, meaning: s("l"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`A = 4\pi r^2`}
        reads={t("experiments.oloid.model.area")}
        symbols={[{ tex: "A", meaning: s("A"), unit: "m²" }]}
      />
      <Equation
        tex={String.raw`V = \tfrac23\Bigl(2E\bigl(\tfrac34\bigr) + K\bigl(\tfrac34\bigr)\Bigr)\,r^3 \approx 3.0524\,r^3`}
        reads={t("experiments.oloid.model.volume")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "K, E", meaning: s("KE") },
        ]}
      />
      <Equation
        tex={String.raw`h = r\,\frac{2 + \cos t}{2\sqrt{2\,(1 + \cos t)}}, \qquad \frac{r}{\sqrt2} \le h \le \frac34\,r`}
        reads={t("experiments.oloid.model.height")}
        symbols={[{ tex: "h", meaning: s("h"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`d = \sqrt2\,r: \qquad h = \frac{r}{\sqrt2}`}
        reads={t("experiments.oloid.model.two")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.oloid.model.roll")}</p>
    </>
  );
}

/** Over one round, at the same progress: the oloid's centre's height, and the two-circle roller's. */
function trickRows(oloid: Rolled, two: Rolled): Record<string, number>[] {
  return oloid.nodes
    .map((n, k) => ({
      x: (n.progress / ROUND) * 100,
      oloid: n.centre_m * 100,
      two: two.nodes[k].centre_m * 100,
    }))
    .filter((_, k) => k % CHART_EVERY === 0);
}

function OloidTrick({ body }: { body: Body }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const oloid = useMemo(() => rolledOf({ shape: "oloid", radius_m: body.radius_m }), [body.radius_m]);
  const two = useMemo(() => rolledOf({ shape: "two_circle", radius_m: body.radius_m }), [body.radius_m]);
  const rows = useMemo(() => trickRows(oloid, two), [oloid, two]);
  const cm = (m: number, digits = 1) => formatNumber(m * 100, digits, locale);
  const o = oloid.shown;
  const w = two.shown;
  return (
    <>
      <p>
        {t("experiments.oloid.sweet.skin", {
          line: cm(o.line_low_m),
          area: formatNumber(o.area_m2 * 1e4, 1, locale),
          radius: cm(body.radius_m),
        })}
      </p>
      <p>{t("experiments.oloid.sweet.sphere")}</p>
      <p>
        {t("experiments.oloid.sweet.volume", {
          volume: formatNumber(o.volume_m3 * 1e6, 1, locale),
          sphere: formatNumber(o.sphere_volume_m3 * 1e6, 1, locale),
          share: formatNumber((o.volume_m3 / o.sphere_volume_m3) * 100, 1, locale),
        })}
      </p>
      <p>
        {t("experiments.oloid.sweet.centre", {
          low: cm(o.centre_low_m, 2),
          high: cm(o.centre_high_m, 2),
          bob: formatNumber(o.centre_bob_m * 1000, 1, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.oloid.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "oloid", label: t("experiments.oloid.chart.oloid"), color: hue(BODY_HUE) },
          { key: "two", label: t("experiments.oloid.chart.two"), color: hue(B_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.oloid.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 2, locale),
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.oloid.chart.progress")} (%)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {t("experiments.oloid.sweet.two", {
          level: cm(w.centre_low_m, 2),
          area: formatNumber(w.area_m2 * 1e4, 1, locale),
          sphere: formatNumber(w.sphere_area_m2 * 1e4, 1, locale),
          low: cm(w.line_low_m),
          high: cm(w.line_high_m),
        })}
      </p>
      <p>{t("experiments.oloid.sweet.way", { advance: cm(o.advance_m), meander: cm(o.meander_m) })}</p>
    </>
  );
}

function OloidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oloid.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
