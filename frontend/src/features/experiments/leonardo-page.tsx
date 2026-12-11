import { memo, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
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
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FEWEST_CROSSBARS,
  GRIP_DRY,
  GRIP_WET,
  HEAVIEST_WALKER_KG,
  LONGEST_M,
  SHORTEST_M,
  THICKEST_M,
  THINNEST_M,
  WOOD_KG_M3,
  contacts,
  forces,
  geometry,
  makeBridge,
  mostCrossbars,
  type Bridge,
  type Forces,
  type Geometry,
} from "./simulate/leonardo";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's thickest stick, a share of its length: thicker still, the arch
 *  bends so sharply that three crossbars already pass a half circle. */
const THICK_SHARE = 0.08;
/** The walker's step on the keyboard, a share of the half span, and with Shift. */
const KEY_STEP = 0.02;
const KEY_STEP_BIG = 0.1;
/** The preview's walk from bank to bank and back, seconds. */
const PREVIEW_WALK_S = 10;

/** The side view: 400 × 230 px, the ground 24 px above its foot, room for the walker over the top. */
const SIDE_VIEW = { width: 400, height: 230, ground: 206, top: 52, pad: 14 } as const;
/** The view from above: 400 × 150 px. */
const TOP_VIEW = { width: 400, height: 150, pad: 12 } as const;
/** The walker drawn, px: not to the bridge's scale. */
const WALKER_PX = 40;

const ODD_HUE = 0;
const EVEN_HUE = 2;
const SPAN_HUE = 0;
const GRIP_HUE = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const deg = (rad: number) => (rad * 180) / Math.PI;

/** The thickest stick the page offers for a length. */
const thickest = (lengthM: number) => Math.min(THICKEST_M, THICK_SHARE * lengthM);

/** A bridge kept buildable: the thickness within the page's share, the crossbars within the half circle. */
function buildable(b: Bridge): Bridge {
  const length_m = clamp(b.length_m, SHORTEST_M, LONGEST_M);
  const thickness_m = clamp(b.thickness_m, THINNEST_M, thickest(length_m));
  const crossbars = clamp(Math.round(b.crossbars), FEWEST_CROSSBARS, mostCrossbars(length_m, thickness_m));
  return makeBridge({ ...b, length_m, thickness_m, crossbars });
}

/** The bridge a check case's setting asks for: all of it. */
function bridgeOf(current: Bridge, setting: CheckSetting): Bridge {
  return makeBridge({
    crossbars: Math.round(settingNumber(setting, "crossbars", current.crossbars)),
    length_m: settingNumber(setting, "length_m", current.length_m),
    thickness_m: settingNumber(setting, "thickness_m", current.thickness_m),
    wood_kg_m3: settingNumber(setting, "wood_kg_m3", current.wood_kg_m3),
    walker_kg: settingNumber(setting, "walker_kg", current.walker_kg),
    walker_at: settingNumber(setting, "walker_at", current.walker_at),
  });
}

/** How a contact's friction compares with wood's: within smooth dry wood's, within rough dry wood's, beyond. */
const band = (grip: number) =>
  grip <= GRIP_DRY[0] ? "text-success" : grip <= GRIP_DRY[1] ? "text-warning" : "text-danger";

/** The largest bridge of these sticks that holds on rough dry wood with the
 *  walker in the middle, and the widest the half circle allows. */
function limits(b: Bridge): { holds: number; holdsSpan: number; most: number; mostSpan: number } {
  const most = mostCrossbars(b.length_m, b.thickness_m);
  let holds = 0;
  let holdsSpan = 0;
  for (let n = FEWEST_CROSSBARS; n <= most; n++) {
    const next = makeBridge({ ...b, crossbars: n, walker_at: 0 });
    if (forces(next).needed_grip > GRIP_DRY[1]) break;
    holds = n;
    holdsSpan = geometry(next).span_m;
  }
  return { holds, holdsSpan, most, mostSpan: geometry(makeBridge({ ...b, crossbars: most, walker_at: 0 })).span_m };
}

/** The bridge from the side: the banks and their sticks, the pairs along it,
 *  the crossbars, a dot at every contact sized by its push and coloured by
 *  the friction it needs, the push on each bank's stick, and the walker. */
function SideView({ bridge, g, f, onWalk }: { bridge: Bridge; g: Geometry; f: Forces; onWalk?: (at: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const [grabbed, setGrabbed] = useState(false);
  const d = bridge.thickness_m;
  const n = bridge.crossbars;
  const right = g.crossbars_x_m[n + 1];
  const reach = right + bridge.length_m * 0.08 + 2 * d;
  const k = Math.min(
    (SIDE_VIEW.width - 2 * SIDE_VIEW.pad) / (2 * reach),
    (SIDE_VIEW.ground - SIDE_VIEW.top) / Math.max(g.height_m, 1e-9),
  );
  const cx = SIDE_VIEW.width / 2;
  const X = (x: number) => cx + x * k;
  const Y = (y: number) => SIDE_VIEW.ground - y * k;
  const cs = contacts(n);
  const strongest = Math.max(...f.normal_n, 1e-9);
  // The walker's feet on the crossbars' tops, between the two either side.
  const xs = g.crossbars_x_m;
  const wx = g.walker_x_m;
  let j = 0;
  while (j < xs.length - 2 && wx > xs[j + 1]) j++;
  const share = (wx - xs[j]) / (xs[j + 1] - xs[j]);
  const feet = (1 - share) * (g.crossbars_y_m[j] + d / 2) + share * (g.crossbars_y_m[j + 1] + d / 2);
  const toAt = (clientX: number, clientY: number) => {
    const p = svg.current ? svgPoint(svg.current, clientX, clientY) : null;
    return p ? clamp((p[0] - cx) / k / right, -1, 1) : null;
  };
  const move = (event: PointerEvent<SVGGElement>) => {
    if (!grabbed || !onWalk) return;
    const at = toAt(event.clientX, event.clientY);
    if (at !== null) onWalk(at);
  };
  const key = (event: KeyboardEvent<SVGGElement>) => {
    if (!onWalk) return;
    const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    if (event.key === "ArrowRight") onWalk(clamp(bridge.walker_at + step, -1, 1));
    else if (event.key === "ArrowLeft") onWalk(clamp(bridge.walker_at - step, -1, 1));
    else return;
    event.preventDefault();
  };
  // The push each bank's stick takes from the bridge, drawn down from where it
  // is pushed, the larger 34 px. Down only: statics fixes that much, while the
  // sideways share depends on how the friction divides (`forces`), so it is
  // not drawn as a result.
  const bankScale = 34 / Math.max(f.left_push_n, f.right_push_n, 1e-9);
  const banks: [number, number][] = [
    [X(g.contacts_x_m[0]), f.left_push_n],
    [X(g.contacts_x_m[cs.length - 1]), f.right_push_n],
  ];
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="group"
      aria-label={t("experiments.leonardo.side_view")}
      className={`${VIEW_FRAME} select-none ${STAGE.wide}`}
    >
      {/* The two banks, the gap between them. */}
      <rect
        x={0}
        y={Y(0)}
        width={X(xs[0]) + 4}
        height={SIDE_VIEW.height - Y(0)}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <rect
        x={X(xs[n + 1]) - 4}
        y={Y(0)}
        width={SIDE_VIEW.width - X(xs[n + 1]) + 4}
        height={SIDE_VIEW.height - Y(0)}
        fill="currentColor"
        fillOpacity={0.25}
      />
      {/* The pairs along the bridge, one strip for each, in their family's colour. */}
      {g.sticks_x_m.map((sx, i) => {
        const slope = g.sticks_slope_rad[i];
        return (
          <rect
            key={`s${i}`}
            x={X(sx) - (bridge.length_m * k) / 2}
            y={Y(g.sticks_y_m[i]) - (d * k) / 2}
            width={bridge.length_m * k}
            height={Math.max(d * k, 1.5)}
            rx={Math.min((d * k) / 2, 3)}
            fill={hue(i % 2 === 0 ? ODD_HUE : EVEN_HUE)}
            fillOpacity={0.55}
            stroke={hue(i % 2 === 0 ? ODD_HUE : EVEN_HUE)}
            strokeWidth={1}
            transform={`rotate(${-deg(slope)} ${X(sx)} ${Y(g.sticks_y_m[i])})`}
          />
        );
      })}
      {/* The crossbars, seen end on; the banks' sticks first and last. */}
      {xs.map((x, i) => (
        <circle
          key={`c${i}`}
          cx={X(x)}
          cy={Y(g.crossbars_y_m[i])}
          r={Math.max((d * k) / 2, 1.2)}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={1.5}
          className="text-primary"
        />
      ))}
      {/* A dot at every contact: its area the push, its colour the friction it needs. */}
      {cs.map((_, i) => {
        const push = Math.max(f.normal_n[i], 0);
        const grip = push > 0 ? Math.abs(f.friction_n[i]) / push : Infinity;
        return (
          <circle
            key={`p${i}`}
            cx={X(g.contacts_x_m[i])}
            cy={Y(g.contacts_y_m[i])}
            r={1.2 + 3.5 * Math.sqrt(push / strongest)}
            fill="currentColor"
            className={band(grip)}
          />
        );
      })}
      {/* What the bridge presses down on each bank's stick: an arrow from where it rests, into the bank. */}
      {banks.map(([x0, down], i) => {
        const y0 = Y(g.contacts_y_m[i === 0 ? 0 : cs.length - 1]);
        const tip = y0 + down * bankScale;
        if (tip - y0 < 4) return null;
        return (
          <g key={`b${i}`} stroke="currentColor" fill="currentColor" className="text-primary">
            <line x1={x0} y1={y0} x2={x0} y2={tip - 6} strokeWidth={2.5} strokeLinecap="round" />
            <polygon points={`${x0},${tip} ${x0 - 3.5},${tip - 6} ${x0 + 3.5},${tip - 6}`} stroke="none" />
          </g>
        );
      })}
      {/* The walker, not to the bridge's scale: dragged along it, or moved with the arrow keys. */}
      <g
        ref={onWalk ? holdTouch : undefined}
        tabIndex={onWalk ? 0 : undefined}
        role={onWalk ? "slider" : undefined}
        aria-label={onWalk ? t("experiments.leonardo.play.walker_place") : undefined}
        aria-valuemin={onWalk ? -100 : undefined}
        aria-valuemax={onWalk ? 100 : undefined}
        aria-valuenow={onWalk ? Math.round(bridge.walker_at * 100) : undefined}
        aria-valuetext={
          onWalk ? t("experiments.leonardo.play.walker_value", { m: formatNumber(wx, 2, locale) }) : undefined
        }
        className={`outline-none focus-visible:[&>circle]:stroke-[4] ${onWalk ? (grabbed ? "cursor-grabbing" : "cursor-grab") : ""}`}
        opacity={bridge.walker_kg > 0 ? 1 : 0.35}
        onPointerDown={(event: PointerEvent<SVGGElement>) => {
          if (!onWalk) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setGrabbed(true);
          const at = toAt(event.clientX, event.clientY);
          if (at !== null) onWalk(at);
        }}
        onPointerMove={move}
        onPointerUp={() => setGrabbed(false)}
        onPointerCancel={() => setGrabbed(false)}
        onKeyDown={key}
      >
        <circle cx={X(wx)} cy={Y(feet) - WALKER_PX / 2} r={WALKER_PX * 0.6} fill="transparent" stroke="none" />
        <circle
          cx={X(wx)}
          cy={Y(feet) - WALKER_PX + 5}
          r={5}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={2}
          className="text-primary"
        />
        <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="text-primary">
          <line x1={X(wx)} y1={Y(feet) - WALKER_PX + 10} x2={X(wx)} y2={Y(feet) - 14} />
          <line x1={X(wx)} y1={Y(feet) - 14} x2={X(wx) - 6} y2={Y(feet)} />
          <line x1={X(wx)} y1={Y(feet) - 14} x2={X(wx) + 6} y2={Y(feet)} />
          <line x1={X(wx) - 8} y1={Y(feet) - WALKER_PX + 18} x2={X(wx) + 8} y2={Y(feet) - WALKER_PX + 18} />
        </g>
      </g>
    </svg>
  );
}

/** The bridge from above: the crossbars across, each pair along at its own
 *  side, over and under where they cross, as they are woven. Across, the
 *  crossbars' length; along, the bridge's span; neither to the other's scale. */
function TopView({ bridge, g }: { bridge: Bridge; g: Geometry }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = bridge.crossbars;
  const xs = g.crossbars_x_m;
  const half = xs[n + 1] + bridge.length_m * 0.08;
  const kx = (TOP_VIEW.width - 2 * TOP_VIEW.pad) / (2 * half);
  const X = (x: number) => TOP_VIEW.width / 2 + x * kx;
  const mid = TOP_VIEW.height / 2;
  const wide = TOP_VIEW.height - 2 * TOP_VIEW.pad;
  // Odd pairs on the outside, even ones inside them: the bars' lanes from the middle, px.
  const lane = (k: number) => (k % 2 === 1 ? 0.4 : 0.26) * wide;
  const bar = 6;
  const ends = (k: number): [number, number] => {
    const slope = g.sticks_slope_rad[k - 1];
    const along = (bridge.length_m / 2) * Math.cos(slope);
    return [X(g.sticks_x_m[k - 1] - along), X(g.sticks_x_m[k - 1] + along)];
  };
  const pair = (k: number, from?: number, to?: number) => {
    const [a, b] = ends(k);
    const x0 = from ?? a;
    const x1 = to ?? b;
    const colour = hue(k % 2 === 1 ? ODD_HUE : EVEN_HUE);
    return [-1, 1].map((side) => (
      <rect
        key={`${k}${side}${x0}`}
        x={x0}
        y={mid + side * lane(k) - bar / 2}
        width={x1 - x0}
        height={bar}
        rx={2}
        fill={colour}
        fillOpacity={0.85}
        stroke="var(--bg-surface)"
        strokeWidth={1}
      />
    ));
  };
  return (
    <svg
      viewBox={`0 0 ${TOP_VIEW.width} ${TOP_VIEW.height}`}
      role="img"
      aria-label={t("experiments.leonardo.top_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: n }, (_, i) => pair(i + 1))}
      {xs.map((x, j) => (
        <rect
          key={`c${j}`}
          x={X(x) - bar / 2}
          y={TOP_VIEW.pad}
          width={bar}
          height={wide}
          rx={2}
          fill="currentColor"
          fillOpacity={j === 0 || j === n + 1 ? 0.35 : 0.7}
          stroke="var(--bg-surface)"
          strokeWidth={1}
        />
      ))}
      {/* Where a pair's end lies on a crossbar, the pair is on top: drawn again over it. */}
      {xs.flatMap((x, j) =>
        [j - 1, j + 1].filter((k) => k >= 1 && k <= n).flatMap((k) => pair(k, X(x) - bar / 2 - 1, X(x) + bar / 2 + 1)),
      )}
    </svg>
  );
}

/**
 * Leonardo's bridge (`experiments.leonardo`): equal sticks woven into an arch
 * that carries a walker, the forces from the browser port
 * (`simulate/leonardo.ts`, held to the engine by `simulate.test.ts`). No
 * route: the bridge comes with the defaults.
 */
export function LeonardoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leonardo;
  const [chosen, setBuild] = useState<Bridge | null>(null);
  const build: Bridge | null = chosen ?? (start ? makeBridge(start) : null);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="leonardo"
      atTheExhibit={
        <>
          <p>{t("experiments.leonardo.at.bridge")}</p>
          <p>{t("experiments.leonardo.at.build")}</p>
          <p>{t("experiments.leonardo.at.drawn")}</p>
        </>
      }
      whatHappens={<LeonardoModel build={build} />}
      computed={<LeonardoComputed />}
      sweetSpot={
        build ? <LeonardoTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeonardoPlay build={build} onBuild={setBuild} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's bridge with the walker crossing it, bank to bank and back. */
export function LeonardoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leonardo;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!start) return <PreviewPending />;
  const at = -0.9 * Math.cos((2 * Math.PI * time) / PREVIEW_WALK_S);
  return <LeonardoPlay build={makeBridge({ ...start, walker_at: at })} preview paused={paused} />;
}

function LeonardoPlay({
  build,
  onBuild,
  held,
  preview = false,
}: {
  build: Bridge;
  onBuild?: (next: Bridge) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = useMemo(() => geometry(build), [build]);
  const f = useMemo(() => forces(build), [build]);
  const { crossbars, length_m, thickness_m, wood_kg_m3, walker_kg } = build;
  // Up to fifteen solves, so not again with every step of the walker: it stands in the middle for them.
  const limit = useMemo(
    () => (preview ? null : limits({ crossbars, length_m, thickness_m, wood_kg_m3, walker_kg, walker_at: 0 })),
    [preview, crossbars, length_m, thickness_m, wood_kg_m3, walker_kg],
  );
  const change = (next: Partial<Bridge>) => onBuild?.(buildable({ ...build, ...next }));

  // A check case's "Set it up": the whole bridge and the walker.
  useCheckSetting("leonardo", (setting) => {
    if (preview) return false;
    const next = bridgeOf(build, setting);
    if (!sameBuild(next, build)) onBuild?.(next);
    return true;
  });

  const side = <SideView bridge={build} g={g} f={f} onWalk={preview ? undefined : (at) => change({ walker_at: at })} />;
  if (preview || !limit) return side;

  const most = mostCrossbars(build.length_m, build.thickness_m);
  const grip = formatNumber(f.needed_grip, 2, locale);
  const status =
    f.verdict === "apart"
      ? t("experiments.leonardo.play.apart")
      : t(`experiments.leonardo.play.${f.verdict}`, {
          grip,
          low: formatNumber(GRIP_DRY[0], 2, locale),
          high: formatNumber(GRIP_DRY[1], 2, locale),
        });
  const tiles: Tile[] = [
    { key: "span", label: t("experiments.leonardo.figures.span"), value: g.span_m, digits: 2, unit: "m" },
    { key: "height", label: t("experiments.leonardo.figures.height"), value: g.height_m, digits: 2, unit: "m" },
    { key: "kink", label: t("experiments.leonardo.figures.kink"), value: deg(g.kink_rad), digits: 1, unit: "°" },
    {
      key: "wood",
      label: t("experiments.leonardo.figures.wood"),
      value: g.sticks * g.stick_kg,
      digits: 1,
      unit: "kg",
    },
    {
      key: "grip",
      label: t("experiments.leonardo.figures.grip"),
      value: Number.isFinite(f.needed_grip) ? f.needed_grip : null,
      digits: 2,
      tone: f.needed_grip > GRIP_DRY[1] ? "warning" : undefined,
      note: f.needed_grip > GRIP_DRY[1] ? t("experiments.leonardo.figures.grip_note") : undefined,
    },
    { key: "push", label: t("experiments.leonardo.figures.push"), value: f.left_push_n, digits: 0, unit: "N" },
    {
      key: "strongest",
      label: t("experiments.leonardo.figures.strongest"),
      value: Math.max(...f.normal_n),
      digits: 0,
      unit: "N",
    },
  ];
  return (
    <WidgetCard title={t("experiments.leonardo.play.title")} hint={t("experiments.leonardo.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {side}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leonardo.play.caption")}
            </figcaption>
          </figure>
          <p
            className={`text-sm font-medium ${f.verdict === "slips" || f.verdict === "apart" ? "text-danger" : "text-primary"}`}
            role="status"
          >
            {status}
          </p>
          <figure className="space-y-1">
            <TopView bridge={build} g={g} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leonardo.play.top_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.leonardo.play.sticks")}
            unit=""
            value={3 * build.crossbars}
            min={3 * FEWEST_CROSSBARS}
            max={3 * Math.max(most, FEWEST_CROSSBARS + 1)}
            step={3}
            digits={0}
            hint={t("experiments.leonardo.play.sticks_hint")}
            onChange={(v) => {
              change({ crossbars: Math.round(v / 3) });
              held?.show();
            }}
          />
          <SliderField
            label={t("experiments.leonardo.play.length")}
            unit="m"
            value={build.length_m}
            min={SHORTEST_M}
            max={LONGEST_M}
            step={0.01}
            digits={2}
            hint={t("experiments.leonardo.play.length_hint")}
            onChange={(v) => change({ length_m: v })}
          />
          <SliderField
            label={t("experiments.leonardo.play.thickness")}
            unit="cm"
            value={build.thickness_m * 100}
            min={THINNEST_M * 100}
            max={thickest(build.length_m) * 100}
            step={0.05}
            digits={2}
            hint={t("experiments.leonardo.play.thickness_hint")}
            onChange={(v) => change({ thickness_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.leonardo.play.walker")}
            unit="kg"
            value={build.walker_kg}
            min={0}
            max={HEAVIEST_WALKER_KG}
            step={1}
            digits={0}
            hint={t("experiments.leonardo.play.walker_hint")}
            onChange={(v) => change({ walker_kg: v })}
          />
          <ToggleGroup
            label={t("experiments.leonardo.play.weight")}
            labelPlacement="above"
            size="sm"
            value={build.wood_kg_m3 > 0 ? "with" : "without"}
            onChange={(v: "with" | "without") => change({ wood_kg_m3: v === "with" ? WOOD_KG_M3 : 0 })}
            options={(["with", "without"] as const).map((v) => ({
              value: v,
              label: t(`experiments.leonardo.play.weights.${v}`),
            }))}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">
                {limit.holds === 0
                  ? t("experiments.leonardo.play.limit_none", { high: formatNumber(GRIP_DRY[1], 2, locale) })
                  : t(`experiments.leonardo.play.${limit.holds === limit.most ? "limit_all" : "limit"}`, {
                      sticks: 3 * limit.holds,
                      span: formatNumber(limit.holdsSpan, 2, locale),
                      most: 3 * limit.most,
                      widest: formatNumber(limit.mostSpan, 2, locale),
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

function LeonardoModel({ build }: { build: Bridge | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.leonardo.symbols.${key}`);
  const g = build ? geometry(build) : null;
  return (
    <>
      <p>{t("experiments.leonardo.model.intro")}</p>
      <Equation
        tex={String.raw`\tan\frac{\theta}{2} = \frac{4\,d}{\ell}, \qquad \ell = L - 2\,d`}
        reads={t("experiments.leonardo.model.shape")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{\ell}{2\sin\theta}, \qquad S = 2\,R\,\sin\frac{(n+1)\,\theta}{2}`}
        reads={t("experiments.leonardo.model.circle")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "S", meaning: s("S"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1" },
        ]}
      />
      {g && build && (
        <p>
          {t("experiments.leonardo.model.numbers", {
            length: formatNumber(build.length_m, 2, locale),
            thickness: formatNumber(build.thickness_m * 100, 1, locale),
            reach: formatNumber(g.reach_m, 2, locale),
            kink: formatNumber(deg(g.kink_rad), 1, locale),
            sticks: g.sticks,
            span: formatNumber(g.span_m, 2, locale),
            radius: formatNumber(g.radius_m, 2, locale),
          })}
        </p>
      )}
      <Equation
        tex={String.raw`N_\text{end} = \tfrac12\,N_\text{middle}`}
        reads={t("experiments.leonardo.model.lever")}
        symbols={[
          { tex: String.raw`N_\text{end}`, meaning: s("N_end"), unit: "N" },
          { tex: String.raw`N_\text{middle}`, meaning: s("N_middle"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`C_n = F\,\frac{n+1}{4}\ \ (n \text{ odd}), \qquad B_n = F\,\frac{n}{4}\ \ (n \text{ even})`}
        reads={t("experiments.leonardo.model.chain")}
        symbols={[
          { tex: "C_n, B_n", meaning: s("C"), unit: "N" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`|F_t| \le \mu\,N, \qquad \mu_\text{wood} = ${GRIP_DRY[0]}\ldots${GRIP_DRY[1]}`}
        reads={t("experiments.leonardo.model.friction", {
          low: formatNumber(GRIP_DRY[0], 2, locale),
          high: formatNumber(GRIP_DRY[1], 2, locale),
          wet: formatNumber(GRIP_WET, 1, locale),
        })}
        symbols={[
          { tex: "F_t", meaning: s("Ft"), unit: "N" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
        ]}
      />
      <p>{t("experiments.leonardo.model.left_out")}</p>
    </>
  );
}

/** The span and the friction needed against the number of sticks, for the page's sticks and walker. */
function sweep(build: Bridge): { sticks: number; span: number; grip: number }[] {
  const most = mostCrossbars(build.length_m, build.thickness_m);
  return Array.from({ length: most - FEWEST_CROSSBARS + 1 }, (_, i) => {
    const b = makeBridge({ ...build, crossbars: FEWEST_CROSSBARS + i, walker_at: 0 });
    return { sticks: 3 * b.crossbars, span: geometry(b).span_m, grip: forces(b).needed_grip };
  });
}

const SweepChart = memo(function SweepChart({
  rows,
  sticks,
  span,
}: {
  rows: { sticks: number; span: number; grip: number }[];
  sticks: number;
  span: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <SeriesChart
      rows={rows}
      series={[
        { key: "span", label: t("experiments.leonardo.chart.span"), color: hue(SPAN_HUE), curve: "linear", axis: "m" },
        {
          key: "grip",
          label: t("experiments.leonardo.chart.grip"),
          color: hue(GRIP_HUE),
          dashed: true,
          curve: "linear",
          axis: "grip",
        },
      ]}
      axes={[
        {
          id: "m",
          title: `${t("experiments.leonardo.chart.span")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
        {
          id: "grip",
          title: t("experiments.leonardo.chart.grip"),
          orientation: "right",
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
      ]}
      x={{ key: "sticks", title: t("experiments.leonardo.chart.sticks"), format: (v) => formatNumber(v, 0, locale) }}
      valueFormat={(v) => formatNumber(v, 2, locale)}
      references={[
        { value: GRIP_DRY[1], axis: "grip", label: t("experiments.leonardo.chart.dry") },
        { value: GRIP_WET, axis: "grip", label: t("experiments.leonardo.chart.wet") },
      ]}
      markers={[{ x: sticks, y: span, axis: "m", label: t("experiments.leonardo.chart.now") }]}
      animationMs={0}
    />
  );
});

function LeonardoTrick({ build }: { build: Bridge }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { crossbars, length_m, thickness_m, wood_kg_m3, walker_kg } = build;
  const rows = useMemo(
    () => sweep({ crossbars, length_m, thickness_m, wood_kg_m3, walker_kg, walker_at: 0 }),
    [crossbars, length_m, thickness_m, wood_kg_m3, walker_kg],
  );
  const f = forces(build);
  const g = geometry(build);
  const thin = makeBridge({ ...build, thickness_m: Math.max(THINNEST_M, thickness_m / 2) });
  return (
    <>
      <p>
        {t("experiments.leonardo.sweet.thick", {
          kink: formatNumber(deg(g.kink_rad), 1, locale),
          half: formatNumber(deg(geometry(thin).kink_rad), 1, locale),
        })}
      </p>
      <p>{t("experiments.leonardo.sweet.more")}</p>
      <p>
        {t("experiments.leonardo.sweet.banks", {
          left: formatNumber(f.left_push_n, 0, locale),
          right: formatNumber(f.right_push_n, 0, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.leonardo.chart.hint")}</p>
      <SweepChart rows={rows} sticks={3 * crossbars} span={g.span_m} />
    </>
  );
}

/** How the page computes the bridge: one linear solve. */
function LeonardoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.leonardo.computed.${key}`);
  const s = (key: string) => t(`experiments.leonardo.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\min\ \tfrac12\sum_i F_{t,i}^2 \quad\text{with}\quad A\,x = b \quad\Rightarrow\quad \begin{pmatrix} W & A^\top \\ A & 0 \end{pmatrix} \begin{pmatrix} x \\ \lambda \end{pmatrix} = \begin{pmatrix} 0 \\ b \end{pmatrix}`}
        reads={c("solve")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "A", meaning: s("A") },
          { tex: "b", meaning: s("b"), unit: "N" },
          { tex: "W", meaning: s("W") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("choice")}</p>
      <p>{c("check")}</p>
    </>
  );
}
