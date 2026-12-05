import { useDeferredValue, useId, useMemo, useRef, useState, type PointerEvent } from "react";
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
import { TO_DEG, TO_RAD } from "./simulate/python";
import {
  PANE_HALF_HEIGHT_M,
  PANE_INNER_M,
  PANE_OUTER_M,
  SECTION_POINTS,
  SLOTS,
  axisPoint,
  crossing,
  edges,
  figures,
  halfWidthM,
  inPane,
  offMiddleM,
  onPane,
  outline,
  radiusM,
  roomM,
  section,
  semiAxisM,
  throughRad,
  type Rod,
  type Slot,
  type SlotFigures,
} from "./simulate/slot";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The rod's ends, above and below the waist, m: past the pane's edges, where its arms hold it. */
const ROD_END_M = 0.32;
/** A turn every twelve seconds: slow enough to follow the rod down the slot. */
const TURN_RAD_S = (2 * Math.PI) / 12;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The play starts with the rod parallel to the pane, a quarter turn before the waist. */
const START_RAD = -Math.PI / 2;

/** The pane front-on: 72 cm square of its plane, from 10 cm behind the axle. */
const FRONT = { size: 360, left_m: -0.1, top_m: 0.36, px_per_m: 500 } as const;
/** The view from above at a slant: the camera turned 50° round the axle from
 *  straight in front of the pane, and 20° up; 330 px a metre, the axle in the middle. */
const SLANT = { size: 360, px_per_m: 330, turn: 50 * TO_RAD, up: 20 * TO_RAD } as const;
/** Lines of the hyperboloid drawn behind the rod: its positions every 15°. */
const RULINGS = 24;
const EDGE_POINTS = 121;
/** Dragging the rod sideways in the slanted view turns it as if by a hand 15 cm from the axle. */
const DRAG_RADIUS_M = 0.15;
/** The rod's sliders on the page, cm and degrees: every rod they make has a slot inside the pane, without a fold. */
const DISTANCE_CM = { min: 5, max: 15 } as const;
const SLANT_DEG = { min: 15, max: 55 } as const;
const THICKNESS_CM = { min: 0.5, max: 3 } as const;
const ROD_HUE = 0;
const PANE_HUE = 6;
const GUIDE_HUE = 2;
const ARC_HUE = 4;
/** The trick's chart: rows across the rod's way through the pane, kept just inside its edges. */
const CHART_ROWS = 97;

type Point = readonly [number, number];
type Point3 = readonly [number, number, number];

const fx = (x: number) => (x - FRONT.left_m) * FRONT.px_per_m;
const fz = (z: number) => (FRONT.top_m - z) * FRONT.px_per_m;
const fp = ([x, z]: Point) => `${fx(x)},${fz(z)}`;

/** A point of the room as the slanted view shows it: across the screen, and up it. */
function slanted([x, y, z]: Point3): Point {
  const across = x * Math.cos(SLANT.turn) + y * Math.sin(SLANT.turn);
  const up = (-x * Math.sin(SLANT.turn) + y * Math.cos(SLANT.turn)) * Math.sin(SLANT.up) + z * Math.cos(SLANT.up);
  return [SLANT.size / 2 + across * SLANT.px_per_m, SLANT.size / 2 - up * SLANT.px_per_m];
}
const sp = (p: Point3) => slanted(p).join(",");
/** A point of the pane's plane (`y = 0`) in the slanted view. */
const paneAt = ([x, z]: Point) => sp([x, 0, z]);

/** How far along the rod's axis from its waist its ends are. */
const endAlong = (rod: Rod) => ROD_END_M / Math.cos(rod.slant_deg * TO_RAD);

/** The rod's axis split where it passes the pane's plane: the part behind it
 *  (away from the reader facing the pane) and the part in front. */
function rodParts(rod: Rod, turn: number): { behind: Point3[]; front: Point3[] } {
  const end = endAlong(rod);
  const a = axisPoint(rod, turn, -end);
  const b = axisPoint(rod, turn, end);
  // y along the axis is linear: where it is naught, if between the ends.
  const at = a[1] === b[1] ? -1 : a[1] / (a[1] - b[1]);
  if (at <= 0 || at >= 1) return a[1] > 0 ? { behind: [a, b], front: [] } : { behind: [], front: [a, b] };
  const mid = axisPoint(rod, turn, -end + 2 * end * at);
  return a[1] > 0 ? { behind: [a, mid], front: [mid, b] } : { behind: [mid, b], front: [a, mid] };
}

/** The slot as one closed outline: the edge nearer the axle up, the other down. */
function slotOutline(rod: Rod, slot: Slot): Point[] {
  const [inner, outer] = edges(rod, slot, EDGE_POINTS);
  return [...inner, ...[...outer].reverse()];
}

/** The pane's rectangle, the slot cut out of it (drawn even-odd, clipped to the rectangle). */
function panePath(rod: Rod, slot: Slot, at: (p: Point) => string): string {
  const corners: Point[] = [
    [PANE_INNER_M, -PANE_HALF_HEIGHT_M],
    [PANE_OUTER_M, -PANE_HALF_HEIGHT_M],
    [PANE_OUTER_M, PANE_HALF_HEIGHT_M],
    [PANE_INNER_M, PANE_HALF_HEIGHT_M],
  ];
  return `M${corners.map(at).join(" L")} Z M${slotOutline(rod, slot).map(at).join(" L")} Z`;
}

const PANE_CORNERS: Point[] = [
  [PANE_INNER_M, -PANE_HALF_HEIGHT_M],
  [PANE_OUTER_M, -PANE_HALF_HEIGHT_M],
  [PANE_OUTER_M, PANE_HALF_HEIGHT_M],
  [PANE_INNER_M, PANE_HALF_HEIGHT_M],
];

/** The turn at which the rod meets the pane at the height `z`, on its way down the slot. */
const turnAtHeight = (rod: Rod, z: number) => -Math.atan(z / semiAxisM(rod));

/** The build a check case's setting asks for: its rod, the rest as `build`. */
function buildOf(build: Rod, setting: CheckSetting): Rod {
  return {
    distance_m: settingNumber(setting, "distance_m", build.distance_m),
    slant_deg: settingNumber(setting, "slant_deg", build.slant_deg),
    thickness_m: settingNumber(setting, "thickness_m", build.thickness_m),
  };
}

/** A turn as the page shows it, from −180° to 180°, 0° with the waist in the pane. */
const wrapped = (turn: number) => turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));

/**
 * The hyperbolic slot (`experiments.slot`): a straight rod slanted on a
 * turning axle passes a curved slot in a pane, drawn from above at a slant and
 * front-on, from the browser port (`simulate/slot.ts`, held to the engine by
 * `simulate.test.ts`). No route: the rod comes with the defaults.
 */
export function SlotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Rod | null>(null);
  const [slot, setSlot] = useState<Slot>("hyperbola");
  const [guides, setGuides] = useState(false);
  const start = defaults.data?.slot;
  const build: Rod | null = built ?? start ?? null;
  // A check case's "Set it up": the rod here, and the hyperbola's slot; the
  // play, built anew for it, turns the axle to the case's turn.
  useTakeCheckRequest("slot", build, (setting, current) => {
    const next = buildOf(current, setting);
    setSlot("hyperbola");
    if (!sameBuild(next, current)) setBuild(next);
  });
  // The figures and the trick's chart take some tens of milliseconds a rod:
  // worked out, and the twin drawn, for the rod the sliders have settled on,
  // so a slider keeps up with the finger dragging it.
  const settled = useDeferredValue(build);
  const shown = useMemo(() => (settled ? { rod: settled, figures: figures(settled) } : null), [settled]);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="slot"
      atTheExhibit={
        <>
          <p>{t("experiments.slot.at.rod")}</p>
          <p>{t("experiments.slot.at.turn")}</p>
        </>
      }
      whatHappens={<SlotModel />}
      computed={<SlotComputed />}
      sweetSpot={
        shown ? (
          <SlotTrick rod={shown.rod} shown={shown.figures} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !build || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SlotPlay
            key={JSON.stringify(shown.rod)}
            rod={shown.rod}
            shown={shown.figures}
            slot={slot}
            onSlot={setSlot}
            guides={guides}
            onGuides={setGuides}
            held={held}
          />
          <SlotBuildCard rod={build} shown={shown.figures} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The rod turning through its slot, from above at a slant and front-on, for the overview. */
export function SlotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const rod = defaults.data?.slot;
  const shown = useMemo(() => (rod ? figures(rod) : null), [rod]);
  return rod && shown ? (
    <SlotPlay rod={rod} shown={shown} slot="hyperbola" guides preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The rod's thickness on a view, px. */
const rodWidth = (rod: Rod, pxPerM: number) => Math.max(2, rod.thickness_m * pxPerM);

/**
 * The axle, the rod, the pane and the rod's other positions (the hyperboloid's
 * lines), from above at a slant. Given `onTurn`, the rod is taken by mouse or
 * finger and dragged sideways to turn the axle; a swipe elsewhere scrolls.
 */
function SlantView({
  rod,
  slot,
  turn,
  onGrab,
  onTurn,
}: {
  rod: Rod;
  slot: Slot;
  turn: number;
  onGrab?: () => void;
  onTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const [holding, setHolding] = useState(false);
  const grab = useRef<{ x: number; turn: number } | null>(null);
  const end = endAlong(rod);
  const lines = useMemo(
    () =>
      Array.from({ length: RULINGS }, (_, k) => {
        const at = (2 * Math.PI * k) / RULINGS;
        return [axisPoint(rod, at, -end), axisPoint(rod, at, end)] as const;
      }),
    [rod, end],
  );
  const rims = useMemo(
    () =>
      [-ROD_END_M, 0, ROD_END_M].map((z) => {
        const r = radiusM(rod, z);
        return Array.from({ length: 73 }, (_, k): Point3 => {
          const at = (2 * Math.PI * k) / 72;
          return [r * Math.cos(at), r * Math.sin(at), z];
        });
      }),
    [rod],
  );
  const pane = useMemo(() => panePath(rod, slot, paneAt), [rod, slot]);
  const { behind, front } = rodParts(rod, turn);
  const lower = axisPoint(rod, turn, -end);
  const upper = axisPoint(rod, turn, end);
  const width = rodWidth(rod, SLANT.px_per_m);
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const across = (svg: SVGSVGElement, clientX: number, clientY: number) => svgPoint(svg, clientX, clientY)?.[0] ?? null;
  const segment = (points: Point3[], key: string) =>
    points.length === 2 ? (
      <line
        key={key}
        x1={slanted(points[0])[0]}
        y1={slanted(points[0])[1]}
        x2={slanted(points[1])[0]}
        y2={slanted(points[1])[1]}
        stroke={hue(ROD_HUE)}
        strokeWidth={width}
        strokeLinecap="round"
      />
    ) : null;
  return (
    <svg
      viewBox={`0 0 ${SLANT.size} ${SLANT.size}`}
      role="img"
      aria-label={t("experiments.slot.view")}
      className={`${VIEW_FRAME} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onTurn) return;
        const x = across(e.currentTarget, e.clientX, e.clientY);
        if (x !== null) onTurn(grab.current.turn + (x - grab.current.x) / (DRAG_RADIUS_M * SLANT.px_per_m));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={PANE_CORNERS.map(paneAt).join(" ")} />
        </clipPath>
      </defs>
      {rims.map((rim, i) => (
        <polyline
          key={i}
          points={rim.map(sp).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray={i === 1 ? "3 4" : undefined}
        />
      ))}
      {lines.map(([p, q], k) => (
        <line
          key={k}
          x1={slanted(p)[0]}
          y1={slanted(p)[1]}
          x2={slanted(q)[0]}
          y2={slanted(q)[1]}
          stroke={hue(ROD_HUE)}
          strokeOpacity={0.22}
        />
      ))}
      {/* The axle, from the floor to past the upper arm, and the arms out to the rod's ends. */}
      <line
        x1={slanted([0, 0, -ROD_END_M - 0.06])[0]}
        y1={slanted([0, 0, -ROD_END_M - 0.06])[1]}
        x2={slanted([0, 0, ROD_END_M + 0.03])[0]}
        y2={slanted([0, 0, ROD_END_M + 0.03])[1]}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {segment(behind, "behind")}
      <path
        d={pane}
        fillRule="evenodd"
        clipPath={`url(#${clip})`}
        fill={hue(PANE_HUE)}
        fillOpacity={0.4}
        stroke={hue(PANE_HUE)}
        strokeWidth={1.5}
      />
      {segment(front, "front")}
      {[lower, upper].map((p, i) => (
        <line
          key={i}
          x1={slanted([0, 0, p[2]])[0]}
          y1={slanted([0, 0, p[2]])[1]}
          x2={slanted(p)[0]}
          y2={slanted(p)[1]}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      {onTurn && (
        <line
          ref={holdTouch}
          x1={slanted(lower)[0]}
          y1={slanted(lower)[1]}
          x2={slanted(upper)[0]}
          y2={slanted(upper)[1]}
          stroke="transparent"
          strokeWidth={28}
          strokeLinecap="round"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGLineElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            const x = across(svg, e.clientX, e.clientY);
            if (x === null) return;
            svg.setPointerCapture?.(e.pointerId);
            grab.current = { x, turn };
            setHolding(true);
            onGrab?.();
          }}
        />
      )}
    </svg>
  );
}

/** Where the rod's section reaches past the slot's edges, on the pane: the points of its outline that would cut in. */
function cutPoints(rod: Rod, slot: Slot, turn: number): Point[] {
  const s = section(rod, turn);
  if (!s || !inPane(rod, turn)) return [];
  const half = halfWidthM(rod);
  return outline(s, SECTION_POINTS).filter(([x, z]) => onPane(x, z) && offMiddleM(rod, slot, x, z) > half);
}

/**
 * The pane front-on: the slot, the rod seen through and in front of it, and
 * its section where it passes the pane. Given `onTurn`, the slot is taken by
 * mouse or finger and the rod slid along it.
 */
function FrontView({
  rod,
  slot,
  turn,
  guides,
  tight,
  onGrab,
  onTurn,
}: {
  rod: Rod;
  slot: Slot;
  turn: number;
  guides: boolean;
  tight: number | null;
  onGrab?: () => void;
  onTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const [holding, setHolding] = useState(false);
  const grabbing = useRef(false);
  const pane = useMemo(() => panePath(rod, slot, fp), [rod, slot]);
  const band = useMemo(() => slotOutline(rod, slot), [rod, slot]);
  const middle = useMemo(() => {
    const [inner, outer] = edges(rod, slot, EDGE_POINTS);
    return inner.map(([x, z], i): Point => [(x + outer[i][0]) / 2, (z + outer[i][1]) / 2]);
  }, [rod, slot]);
  const { behind, front } = rodParts(rod, turn);
  const width = rodWidth(rod, FRONT.px_per_m);
  const s = inPane(rod, turn) ? section(rod, turn) : null;
  const cuts = cutPoints(rod, slot, turn);
  const ghosts = tight === null ? [] : [tight, -tight].map((at) => section(rod, at)).filter((g) => g !== null);
  const lean = Math.tan(rod.slant_deg * TO_RAD);
  const height = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? FRONT.top_m - p[1] / FRONT.px_per_m : null;
  };
  const slideTo = (z: number) => {
    const edge = throughRad(rod);
    onTurn?.(Math.min(edge, Math.max(-edge, turnAtHeight(rod, z))));
  };
  const release = () => {
    grabbing.current = false;
    setHolding(false);
  };
  const segment = (points: Point3[], key: string) =>
    points.length === 2 ? (
      <line
        key={key}
        x1={fx(points[0][0])}
        y1={fz(points[0][2])}
        x2={fx(points[1][0])}
        y2={fz(points[1][2])}
        stroke={hue(ROD_HUE)}
        strokeWidth={width}
        strokeLinecap="round"
      />
    ) : null;
  return (
    <svg
      viewBox={`0 0 ${FRONT.size} ${FRONT.size}`}
      role="img"
      aria-label={t("experiments.slot.front")}
      className={`${VIEW_FRAME} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grabbing.current) return;
        const z = height(e.currentTarget, e.clientX, e.clientY);
        if (z !== null) slideTo(z);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={PANE_CORNERS.map(fp).join(" ")} />
        </clipPath>
      </defs>
      <line
        x1={fx(0)}
        y1={fz(-ROD_END_M - 0.06)}
        x2={fx(0)}
        y2={fz(ROD_END_M + 0.03)}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {segment(behind, "behind")}
      <path
        d={pane}
        fillRule="evenodd"
        clipPath={`url(#${clip})`}
        fill={hue(PANE_HUE)}
        fillOpacity={0.4}
        stroke={hue(PANE_HUE)}
        strokeWidth={1.5}
      />
      {guides && (
        <g fill="none" strokeDasharray="5 5" strokeWidth={1.5}>
          <polyline points={middle.map(fp).join(" ")} stroke={hue(slot === "arc" ? ARC_HUE : GUIDE_HUE)} />
          {[1, -1].map((side) => (
            <line
              key={side}
              x1={fx(0)}
              y1={fz(0)}
              x2={fx(FRONT.top_m * lean)}
              y2={fz(side * FRONT.top_m)}
              stroke="currentColor"
              strokeOpacity={0.7}
            />
          ))}
        </g>
      )}
      {segment(front, "front")}
      {[axisPoint(rod, turn, -endAlong(rod)), axisPoint(rod, turn, endAlong(rod))].map((p, i) => (
        <line
          key={i}
          x1={fx(0)}
          y1={fz(p[2])}
          x2={fx(p[0])}
          y2={fz(p[2])}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      {/* Where the rod would cut into the pane: the tightest places, its section and the points past the edge. */}
      <g className="text-danger">
        {ghosts.map((g, i) => (
          <polygon
            key={i}
            points={outline(g, 72).map(fp).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
        ))}
      </g>
      {s && (
        <polygon
          points={outline(s, 72).map(fp).join(" ")}
          fill={cuts.length > 0 ? "currentColor" : "var(--bg-surface)"}
          fillOpacity={cuts.length > 0 ? 0.45 : 1}
          stroke="currentColor"
          strokeWidth={1.5}
          className={cuts.length > 0 ? "text-danger" : undefined}
        />
      )}
      <g className="text-danger">
        {cuts.map((p, i) => (
          <circle key={i} cx={fx(p[0])} cy={fz(p[1])} r={1.8} fill="currentColor" />
        ))}
      </g>
      {onTurn && (
        <polygon
          ref={holdTouch}
          points={band.map(fp).join(" ")}
          fill="transparent"
          stroke="transparent"
          strokeWidth={24}
          strokeLinejoin="round"
          clipPath={`url(#${clip})`}
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGPolygonElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            const z = height(svg, e.clientX, e.clientY);
            if (z === null) return;
            svg.setPointerCapture?.(e.pointerId);
            grabbing.current = true;
            setHolding(true);
            onGrab?.();
            slideTo(z);
          }}
        />
      )}
    </svg>
  );
}

function SlotPlay({
  rod,
  shown,
  slot,
  onSlot,
  guides,
  onGuides,
  held,
  preview = false,
  paused = false,
}: {
  rod: Rod;
  shown: SlotFigures;
  slot: Slot;
  onSlot?: (next: Slot) => void;
  guides: boolean;
  onGuides?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [turn, setTurn] = useState(START_RAD);
  // How far the axle has turned, any way, since this play began: half a turn,
  // and the rod has been through the pane once.
  const travelled = useRef(0);
  const move = (next: number) => {
    travelled.current += Math.abs(next - turn);
    if (travelled.current >= Math.PI && !held?.shown) held?.show();
    setTurn(wrapped(next));
  };

  useFrameLoop(running, (dt) => move(turn + TURN_RAD_S * (preview ? 1 : speed) * dt));

  // A check case's "Set it up": once the play is the case's rod, the axle
  // turned to the case's turn and held there.
  useCheckSetting("slot", (setting) => {
    if (preview || !sameBuild(buildOf(rod, setting), rod)) return false;
    setTurn(settingNumber(setting, "turn_deg", 0) * TO_RAD);
    setRunning(false);
    return true;
  });

  const tight = slot === "arc" && shown.arc_room_m < 0 && held?.shown ? turnAtHeight(rod, -shown.arc_tight_z_m) : null;
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
      <SlantView
        rod={rod}
        slot={slot}
        turn={turn}
        onGrab={() => setRunning(false)}
        onTurn={preview ? undefined : move}
      />
      <FrontView
        rod={rod}
        slot={slot}
        turn={turn}
        guides={guides}
        tight={tight}
        onGrab={() => setRunning(false)}
        onTurn={preview ? undefined : move}
      />
    </div>
  );
  if (preview) return views;

  const cross = inPane(rod, turn) ? crossing(rod, turn) : null;
  const room = roomM(rod, slot, turn);
  const mm = (m: number) => formatNumber(m * 1000, 1, locale);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "turn", label: t("experiments.slot.play.turn"), value: turn * TO_DEG, digits: 0, unit: "°" },
    { key: "height", label: t("experiments.slot.play.height"), value: cross && cross[1] * 100, digits: 1, unit: "cm" },
    { key: "out", label: t("experiments.slot.play.out"), value: cross && cross[0] * 100, digits: 1, unit: "cm" },
    {
      key: "room",
      label: t("experiments.slot.play.room"),
      value: room === null ? null : room * 1000,
      digits: 1,
      unit: "mm",
      tone: room !== null && room < 0 ? "danger" : undefined,
      held: held ? !held.shown : false,
    },
  ];
  const verdict =
    slot === "hyperbola"
      ? t("experiments.slot.play.passes", { room: mm(shown.hyperbola_room_m) })
      : shown.arc_room_m < 0
        ? t("experiments.slot.play.stuck", { depth: mm(-shown.arc_room_m), height: cm(shown.arc_tight_z_m) })
        : t("experiments.slot.play.squeezes", { room: mm(shown.arc_room_m) });
  return (
    <WidgetCard
      title={t("experiments.slot.play.title")}
      hint={t("experiments.slot.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setTurn(START_RAD);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.slot.play.slot")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={slot}
            onChange={(v: Slot) => onSlot?.(v)}
            options={SLOTS.map((s) => ({ value: s, label: t(`experiments.slot.play.slots.${s}`) }))}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.slot.play.caption")}
              {slot === "arc" ? ` ${t("experiments.slot.play.caption_arc")}` : ""}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.slot.play.guides")}
            description={t("experiments.slot.play.guides_hint")}
            checked={guides}
            onCheckedChange={(on: boolean) => onGuides?.(on)}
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

function SlotBuildCard({ rod, shown, onBuild }: { rod: Rod; shown: SlotFigures; onBuild: (next: Rod) => void }) {
  const { t } = useTranslation();
  const tiles: Tile[] = [
    {
      key: "semi_axis",
      label: t("experiments.slot.figures.semi_axis"),
      value: shown.semi_axis_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "edge", label: t("experiments.slot.figures.edge"), value: shown.edge_m * 100, digits: 1, unit: "cm" },
    { key: "bend", label: t("experiments.slot.figures.bend"), value: shown.bend_m * 100, digits: 1, unit: "cm" },
    {
      key: "through",
      label: t("experiments.slot.figures.through"),
      value: 2 * shown.through_deg,
      digits: 0,
      unit: "°",
    },
    { key: "width", label: t("experiments.slot.figures.width"), value: shown.width_m * 100, digits: 1, unit: "cm" },
    {
      key: "arc_radius",
      label: t("experiments.slot.figures.arc_radius"),
      value: shown.arc_radius_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "arc_room",
      label: t("experiments.slot.figures.arc_room"),
      value: shown.arc_room_m * 1000,
      digits: 1,
      unit: "mm",
      tone: shown.arc_room_m < 0 ? "danger" : undefined,
    },
  ];
  const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));
  return (
    <WidgetCard title={t("experiments.slot.change.title")} hint={t("experiments.slot.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.slot.change.distance")}
          unit="cm"
          value={rod.distance_m * 100}
          min={DISTANCE_CM.min}
          max={DISTANCE_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.slot.change.distance_hint")}
          onChange={(v) => onBuild({ ...rod, distance_m: clamp(v, DISTANCE_CM) / 100 })}
        />
        <SliderField
          label={t("experiments.slot.change.slant")}
          unit="°"
          value={rod.slant_deg}
          min={SLANT_DEG.min}
          max={SLANT_DEG.max}
          step={1}
          digits={0}
          hint={t("experiments.slot.change.slant_hint")}
          onChange={(v) => onBuild({ ...rod, slant_deg: clamp(v, SLANT_DEG) })}
        />
        <SliderField
          label={t("experiments.slot.change.thickness")}
          unit="cm"
          value={rod.thickness_m * 100}
          min={THICKNESS_CM.min}
          max={THICKNESS_CM.max}
          step={0.1}
          digits={1}
          hint={t("experiments.slot.change.thickness_hint")}
          onChange={(v) => onBuild({ ...rod, thickness_m: clamp(v, THICKNESS_CM) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function SlotModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.slot.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.slot.model.intro")}</p>
      <Equation
        tex={String.raw`\rho^2 = a^2 + z^2 \tan^2\varphi`}
        reads={t("experiments.slot.model.rod")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{x^2 + y^2}{a^2} - \frac{z^2}{c^2} = 1, \qquad c = \frac{a}{\tan\varphi}`}
        reads={t("experiments.slot.model.hyperboloid")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{x^2}{a^2} - \frac{z^2}{c^2} = 1, \qquad x = \frac{a}{\cos\theta}, \quad z = -c\,\tan\theta`}
        reads={t("experiments.slot.model.hyperbola")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`x = \pm z \tan\varphi`}
        reads={t("experiments.slot.model.asymptotes")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`b_1 = r, \qquad b_2 = \frac{r}{\sin\varphi\,\cos\theta}`}
        reads={t("experiments.slot.model.section")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "b_1", meaning: s("b1"), unit: "m" },
          { tex: "b_2", meaning: s("b2"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R_T = \frac{c^2}{a}, \qquad r + s < R_T`}
        reads={t("experiments.slot.model.slot")}
        symbols={[
          { tex: "R_T", meaning: s("RT"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Across the rod's way through the pane: the room each slot leaves it, mm. */
function trickRows(rod: Rod): Record<string, number | null>[] {
  const edge = throughRad(rod) * 0.999;
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const turn = -edge + (2 * edge * i) / (CHART_ROWS - 1);
    const room = (slot: Slot) => {
      const r = roomM(rod, slot, turn);
      return r === null ? null : r * 1000;
    };
    return { x: turn * TO_DEG, hyperbola: room("hyperbola"), arc: room("arc") };
  });
}

function SlotTrick({ rod, shown }: { rod: Rod; shown: SlotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(rod), [rod]);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const mm = (m: number) => formatNumber(m * 1000, 1, locale);
  return (
    <>
      <p>{t("experiments.slot.sweet.straight", { waist: cm(shown.waist_m), edge: cm(shown.edge_m) })}</p>
      <p>
        {t("experiments.slot.sweet.hyperbola", {
          bend: cm(shown.bend_m),
          slant: formatNumber(shown.asymptote_deg, 0, locale),
        })}
      </p>
      <p>{t("experiments.slot.sweet.room", { room: mm(shown.hyperbola_room_m) })}</p>
      <p className="text-sm text-secondary">{t("experiments.slot.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "hyperbola", label: t("experiments.slot.chart.hyperbola"), color: hue(GUIDE_HUE) },
          { key: "arc", label: t("experiments.slot.chart.arc"), color: hue(ARC_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.slot.chart.room")} (mm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.slot.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {shown.arc_room_m < 0
          ? t("experiments.slot.sweet.arc", {
              radius: cm(shown.arc_radius_m),
              height: cm(shown.arc_tight_z_m),
              depth: mm(-shown.arc_room_m),
            })
          : t("experiments.slot.sweet.arc_fits", { radius: cm(shown.arc_radius_m), room: mm(shown.arc_room_m) })}
      </p>
    </>
  );
}

function SlotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.slot.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
