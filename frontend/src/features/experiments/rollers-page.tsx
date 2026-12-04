import { useMemo, useRef, useState, type PointerEvent } from "react";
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
import {
  CORNERS,
  SHAPES,
  boundary,
  constantWidth,
  figures,
  outline,
  placed,
  pose,
  type Pose,
  type Roller,
  type Shape,
} from "./simulate/rollers";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/**
 * The scene from the side: 1.6 m of floor from 5 cm behind the board's start,
 * the floor `ground` px above the drawing's foot. The board, 1 m long, lies
 * on two rollers 45 cm apart, the front one just inside its front end, and is
 * pushed up to 50 cm: the rollers come about half as far, so the rear one
 * still carries the board there, and the two never touch (checked for every
 * shape at 10, 20 and 30 cm: 9 cm between them at the closest, the rear
 * one's top 10 cm inside the board's end).
 */
const SCENE = { width: 720, height: 200, ground: 24, left_m: -0.05, length_m: 1.6 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
const RIGHT_M = SCENE.left_m + SCENE.length_m;
const BOARD = { length_m: 1.0, thick_m: 0.03, gap_m: 0.02, spacing_m: 0.45, grip_m: 0.06 } as const;
const PUSH_M = 0.5;
/** A steady push, m/s: the model has no forces, the hand keeps the pace. */
const PACE_M_S = 0.15;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The rollers' width on the page, cm: up to where the rear one still carries the board pushed all the way. */
const WIDTH_CM = { min: 10, max: 30 } as const;
const OUTLINE_POINTS = 180;
const ROLLER_HUE = 0;
const TRACE_HUE = 2;
const BOARD_HUE = 6;
const ROUND_HUE = 4;
/** The traces and the trick's chart: points this far apart, m; rows over one turn. */
const TRACE_STEP_M = 0.005;
const CHART_ROWS = 241;

type Point = readonly [number, number];

const sx = (x: number) => (x - SCENE.left_m) * PX_PER_M;
const sy = (h: number) => SCENE.height - SCENE.ground - h * PX_PER_M;
const px = ([x, h]: Point) => `${sx(x)},${sy(h)}`;

/** Where a roller lies before the push, and how it is turned. */
interface Laid {
  place: number;
  start: number;
}

/**
 * The two rollers, rear and front: the front one with an arc's middle on the
 * floor; the rear one, if of constant width, turned on by π/n, a corner
 * straight down (the circle as the triangle). The ovals lie in step: turned
 * against each other they would tilt the board, which the model cannot.
 */
function laidOf(roller: Roller): [Laid, Laid] {
  const front = BOARD.length_m - roller.width_m / 2 - BOARD.gap_m;
  const n = roller.shape === "pentagon" ? CORNERS.pentagon : CORNERS.triangle;
  const turned = constantWidth(roller) ? Math.PI / n : 0;
  return [
    { place: front - BOARD.spacing_m, start: turned },
    { place: front, start: 0 },
  ];
}

/** The build a check case's setting asks for: its roller and width, the rest as `build`. */
function buildOf(build: Roller, setting: CheckSetting): Roller {
  const shape = SHAPES.find((s) => s === setting.shape) ?? build.shape;
  return { shape, width_m: settingNumber(setting, "width_m", build.width_m) };
}

/** Where a roller's marks are, in its own frame: the Reuleaux polygon's corners; one point of the rim otherwise. */
function marksOf(roller: Roller): Point[] {
  if (roller.shape === "triangle" || roller.shape === "pentagon") {
    const n = CORNERS[roller.shape];
    return Array.from({ length: n }, (_, k) => boundary(roller, Math.PI / 2 + (2 * Math.PI * k) / n));
  }
  return [boundary(roller, Math.PI / 2)];
}

/**
 * Rollers of constant width (`experiments.rollers`): a board on two rollers,
 * pushed by hand, both rollers set down where they stand, from the browser
 * port (`simulate/rollers.ts`, held to the engine by `simulate.test.ts`). No
 * route: the roller comes with the defaults.
 */
export function RollersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Roller | null>(null);
  const [trace, setTrace] = useState(false);
  const start = defaults.data?.rollers;
  const build: Roller | null = built ?? start ?? null;
  // A check case's "Set it up": the roller here; the play, built anew for it,
  // pushes the board from the start.
  useTakeCheckRequest("rollers", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="rollers"
      atTheExhibit={
        <>
          <p>{t("experiments.rollers.at.board")}</p>
          <p>{t("experiments.rollers.at.axle")}</p>
        </>
      }
      whatHappens={<RollersModel />}
      computed={<RollersComputed />}
      sweetSpot={
        build ? <RollersTrick roller={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RollersPlay
            key={JSON.stringify(build)}
            roller={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <RollersBuildCard roller={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The board gliding on its Reuleaux triangles, the centre's path drawn, for the overview. */
export function RollersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const roller = defaults.data?.rollers;
  return roller ? <RollersPlay roller={roller} trace preview paused={paused} /> : <PreviewPending />;
}

/** The front roller's centre, and the board's underside at its front end, from the start to `to`. */
function tracePoints(roller: Roller, laid: Laid, to: number): { centre: Point[]; board: Point[] } {
  const centre: Point[] = [];
  const board: Point[] = [];
  const at = (push: number) => {
    const p = pose(roller, push, laid.start, laid.place);
    centre.push([p.centre_x_m, p.centre_m]);
    board.push([push + BOARD.length_m, p.board_m]);
  };
  for (let push = 0; push < to; push += TRACE_STEP_M) at(push);
  at(to);
  return { centre, board };
}

function RollerShape({ roller, body, p }: { roller: Roller; body: Point[]; p: Pose }) {
  const hue = useChartHue();
  const drawn = placed(p, body);
  const marks = placed(p, marksOf(roller));
  const centre: Point = [p.centre_x_m, p.centre_m];
  return (
    <g>
      <polygon
        points={drawn.map(px).join(" ")}
        fill={hue(ROLLER_HUE)}
        fillOpacity={0.18}
        stroke={hue(ROLLER_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {marks.map((m, j) => (
        <line key={j} x1={sx(centre[0])} y1={sy(centre[1])} x2={sx(m[0])} y2={sy(m[1])} stroke={hue(ROLLER_HUE)} />
      ))}
      <circle cx={sx(marks[0][0])} cy={sy(marks[0][1])} r={3.5} fill={hue(ROLLER_HUE)} />
      {/* The roller's width straight up: from where it touches the floor to where it touches the board. */}
      <line
        x1={sx(p.contact_x_m)}
        y1={sy(0)}
        x2={sx(p.top_x_m)}
        y2={sy(p.board_m)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <circle cx={sx(centre[0])} cy={sy(centre[1])} r={4} className="fill-current" />
    </g>
  );
}

/**
 * The floor, the two rollers and the board from the side. Given `onMove`, the
 * board is taken by mouse or finger and pushed along; a swipe elsewhere
 * scrolls the page.
 */
function RollersView({
  roller,
  push,
  trace,
  onGrab,
  onMove,
}: {
  roller: Roller;
  push: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (push: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const body = useMemo(() => outline(roller, OUTLINE_POINTS), [roller]);
  const [rearLaid, frontLaid] = laidOf(roller);
  const rear = pose(roller, push, rearLaid.start, rearLaid.place);
  const front = pose(roller, push, frontLaid.start, frontLaid.place);
  const under = front.board_m;
  const traced = trace ? tracePoints(roller, frontLaid, push) : null;
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? SCENE.left_m + p[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const board: Point[] = [
    [push, under],
    [push + BOARD.length_m, under],
    [push + BOARD.length_m, under + BOARD.thick_m],
    [push, under + BOARD.thick_m],
  ];
  const grip: Point[] = [
    [push + 0.02, under + BOARD.thick_m],
    [push + 0.02, under + BOARD.thick_m + BOARD.grip_m],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rollers.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(Math.min(PUSH_M, Math.max(0, m + grab.current)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <rect x={0} y={sy(0)} width={SCENE.width} height={SCENE.ground} fill="currentColor" fillOpacity={0.12} />
      <line x1={0} x2={SCENE.width} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} />
      {trace && (
        <line
          x1={sx(SCENE.left_m)}
          x2={sx(RIGHT_M)}
          y1={sy(roller.width_m)}
          y2={sy(roller.width_m)}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="6 5"
        />
      )}
      <RollerShape roller={roller} body={body} p={rear} />
      <RollerShape roller={roller} body={body} p={front} />
      {traced && traced.centre.length > 1 && (
        <>
          <polyline points={traced.centre.map(px).join(" ")} fill="none" stroke={hue(TRACE_HUE)} strokeWidth={2.5} />
          <polyline points={traced.board.map(px).join(" ")} fill="none" stroke={hue(BOARD_HUE)} strokeWidth={2.5} />
        </>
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
          grab.current = push - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A larger, unseen target round the board, for a finger. */}
        <polygon
          points={(
            [
              [push - 0.03, under - 0.03],
              [push + BOARD.length_m + 0.03, under - 0.03],
              [push + BOARD.length_m + 0.03, under + BOARD.thick_m + BOARD.grip_m + 0.03],
              [push - 0.03, under + BOARD.thick_m + BOARD.grip_m + 0.03],
            ] as Point[]
          )
            .map(px)
            .join(" ")}
          fill="transparent"
        />
        <polygon
          points={board.map(px).join(" ")}
          fill={hue(BOARD_HUE)}
          fillOpacity={0.55}
          stroke={hue(BOARD_HUE)}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <polyline
          points={grip.map(px).join(" ")}
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}

function RollersPlay({
  roller,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  roller: Roller;
  onBuild?: (next: Roller) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [push, setPush] = useState(0);
  // How far the board has gone, any way, since this play began: a quarter
  // turn of the rollers, and the reader has seen a corner come down.
  const travelled = useRef(0);
  const enough = (roller.width_m * Math.PI) / 2;
  const move = (next: number) => {
    travelled.current += Math.abs(next - push);
    if (travelled.current >= enough && !held?.shown) held?.show();
    setPush(next);
  };

  useFrameLoop(running, (dt) => {
    const next = push + PACE_M_S * (preview ? 1 : speed) * dt;
    // At the end of the push it starts again from the start.
    if (next > PUSH_M) setPush(0);
    else move(next);
  });

  // A check case's "Set it up": once the play is the case's roller, the board
  // pushed from the start.
  useCheckSetting("rollers", (setting) => {
    if (preview || !sameBuild(buildOf(roller, setting), roller)) return false;
    setPush(0);
    setRunning(true);
    return true;
  });

  const view = <RollersView roller={roller} push={push} trace={trace} />;
  const shown = useMemo(() => figures(roller), [roller]);
  if (preview) return view;

  const [, frontLaid] = laidOf(roller);
  const front = pose(roller, push, frontLaid.start, frontLaid.place);
  const constant = constantWidth(roller);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "push", label: t("experiments.rollers.play.push"), value: push * 100, digits: 0, unit: "cm" },
    { key: "board", label: t("experiments.rollers.play.board"), value: front.board_m * 100, digits: 1, unit: "cm" },
    { key: "centre", label: t("experiments.rollers.play.centre"), value: front.centre_m * 100, digits: 1, unit: "cm" },
    {
      key: "turn",
      label: t("experiments.rollers.play.turn"),
      value: (front.turn_rad * 180) / Math.PI,
      digits: 0,
      unit: "°",
    },
    constant
      ? {
          key: "bob",
          label: t("experiments.rollers.play.bob"),
          value: shown.centre_bob_m * 100,
          digits: 1,
          unit: "cm",
          held: held ? !held.shown : false,
        }
      : {
          key: "heave",
          label: t("experiments.rollers.play.heave"),
          value: shown.board_bob_m * 100,
          digits: 1,
          unit: "cm",
          held: held ? !held.shown : false,
        },
  ];
  const verdict =
    roller.shape === "oval"
      ? t("experiments.rollers.play.heaves", { bob: cm(shown.board_bob_m) })
      : roller.shape === "circle"
        ? t("experiments.rollers.play.round", { board: cm(shown.board_low_m), centre: cm(shown.centre_low_m) })
        : t("experiments.rollers.play.level", { board: cm(shown.board_low_m), bob: cm(shown.centre_bob_m) });
  return (
    <WidgetCard
      title={t("experiments.rollers.play.title")}
      hint={t("experiments.rollers.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setPush(0);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.rollers.play.roller")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={roller.shape}
            onChange={(v: Shape) => onBuild?.({ ...roller, shape: v })}
            options={SHAPES.map((s) => ({ value: s, label: t(`experiments.rollers.play.shapes.${s}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RollersView
              roller={roller}
              push={push}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rollers.play.caption")}{" "}
              {t(constant ? "experiments.rollers.play.turned" : "experiments.rollers.play.in_step")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.rollers.play.trace")}
            description={t("experiments.rollers.play.trace_hint")}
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

function RollersBuildCard({ roller, onBuild }: { roller: Roller; onBuild: (next: Roller) => void }) {
  const { t } = useTranslation();
  const shown = figures(roller);
  const tiles: Tile[] = [
    {
      key: "perimeter",
      label: t("experiments.rollers.figures.perimeter"),
      value: shown.perimeter_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "area", label: t("experiments.rollers.figures.area"), value: shown.area_m2 * 1e4, digits: 1, unit: "cm²" },
    {
      key: "centre_bob",
      label: t("experiments.rollers.figures.centre_bob"),
      value: shown.centre_bob_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "board_bob",
      label: t("experiments.rollers.figures.board_bob"),
      value: shown.board_bob_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "per_turn",
      label: t("experiments.rollers.figures.per_turn"),
      value: shown.board_per_turn_m * 100,
      digits: 1,
      unit: "cm",
    },
  ];
  if (shown.corner_m !== null) {
    tiles.splice(2, 0, {
      key: "corner",
      label: t("experiments.rollers.figures.corner"),
      value: shown.corner_m * 100,
      digits: 1,
      unit: "cm",
    });
  }
  return (
    <WidgetCard title={t("experiments.rollers.change.title")} hint={t("experiments.rollers.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.rollers.change.width")}
          unit="cm"
          value={roller.width_m * 100}
          min={WIDTH_CM.min}
          max={WIDTH_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.rollers.change.width_hint")}
          onChange={(v) => onBuild({ ...roller, width_m: Math.min(WIDTH_CM.max, Math.max(WIDTH_CM.min, v)) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function RollersModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rollers.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rollers.model.intro")}</p>
      <Equation
        tex={String.raw`b(\theta) = h(\theta) + h(\theta + 180^\circ) = w`}
        reads={t("experiments.rollers.model.width")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "w", meaning: s("w"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{w}{2\cos(90^\circ/n)}, \qquad R_3 = \frac{w}{\sqrt3}`}
        reads={t("experiments.rollers.model.reuleaux")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`w - R \;\le\; y_M \;\le\; R, \qquad \Delta y_M = 2R - w`}
        reads={t("experiments.rollers.model.centre")}
        symbols={[
          { tex: "y_M", meaning: s("yM"), unit: "m" },
          { tex: String.raw`\Delta y_M`, meaning: s("dyM"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U = \pi\,w`}
        reads={t("experiments.rollers.model.barbier")}
        symbols={[{ tex: "U", meaning: s("U"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`A_3 = \tfrac12\,\bigl(\pi - \sqrt3\bigr)\,w^2`}
        reads={t("experiments.rollers.model.area")}
        symbols={[{ tex: "A_3", meaning: s("A3"), unit: "m²" }]}
      />
      <Equation
        tex={String.raw`X = w\,\psi`}
        reads={t("experiments.rollers.model.roll")}
        symbols={[
          { tex: "X", meaning: s("X"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`h(\theta) = \frac{w}{2} + d\cos 2\theta, \qquad b(\theta) = w + 2d\cos 2\theta`}
        reads={t("experiments.rollers.model.oval")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "m" }]}
      />
    </>
  );
}

/** Over one turn of the roller: the board's height on it, its centre's, and a round roller's centre. */
function trickRows(roller: Roller): Record<string, number>[] {
  const turn = 2 * Math.PI * roller.width_m;
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const push = (turn * i) / (CHART_ROWS - 1);
    const p = pose(roller, push);
    return {
      x: push * 100,
      board: p.board_m * 100,
      centre: p.centre_m * 100,
      round: (roller.width_m / 2) * 100,
    };
  });
}

function RollersTrick({ roller }: { roller: Roller }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(roller), [roller]);
  const shown = useMemo(() => figures(roller), [roller]);
  const area = (shape: Shape) => formatNumber(figures({ ...roller, shape }).area_m2 * 1e4, 1, locale);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const share = formatNumber(shown.centre_bob_share * 100, 1, locale);
  return (
    <>
      <p>
        {shown.constant
          ? t("experiments.rollers.sweet.width", { width: cm(roller.width_m) })
          : t("experiments.rollers.sweet.width_oval", { low: cm(shown.board_low_m), high: cm(shown.board_high_m) })}
      </p>
      <p>
        {roller.shape === "circle"
          ? t("experiments.rollers.sweet.centre_circle", { centre: cm(shown.centre_low_m) })
          : roller.shape === "oval"
            ? t("experiments.rollers.sweet.centre_oval", { low: cm(shown.centre_low_m), high: cm(shown.centre_high_m) })
            : t("experiments.rollers.sweet.centre", {
                high: cm(shown.centre_high_m),
                low: cm(shown.centre_low_m),
                bob: cm(shown.centre_bob_m),
                share,
              })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.rollers.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "board", label: t("experiments.rollers.chart.board"), color: hue(BOARD_HUE) },
          { key: "centre", label: t("experiments.rollers.chart.centre"), color: hue(TRACE_HUE) },
          { key: "round", label: t("experiments.rollers.chart.round"), color: hue(ROUND_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.rollers.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.rollers.chart.push")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {t("experiments.rollers.sweet.barbier", {
          width: cm(roller.width_m),
          perimeter: cm(shown.perimeter_m),
          board: cm(shown.board_per_turn_m),
        })}
      </p>
      <p>
        {t("experiments.rollers.sweet.area", {
          triangle: area("triangle"),
          pentagon: area("pentagon"),
          circle: area("circle"),
        })}
      </p>
      <p>{t("experiments.rollers.sweet.oval", { perimeter: cm(shown.perimeter_m) })}</p>
    </>
  );
}

function RollersComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rollers.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
