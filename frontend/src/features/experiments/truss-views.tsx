/**
 * The drawings of the truss bridge's page: `BridgeView`, `AlongChart`, `TrianglesView`.
 *
 * `truss-page.tsx` holds the state and the play, `truss-sections.tsx` the text below it.
 * Every force and every shape drawn is the port's (`simulate/truss.ts`); how fast the
 * bridge folds is the page's own, since the engine knows the way and not the time.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STAGE, VIEW_FRAME } from "./stage";
import { jointLoadsKn, rods, WATER_M, waysToMove, type Bridge, type Point, type TrussFigures } from "./simulate/truss";

/** The palette's places: pulled, pushed. */
const PULL_HUE = 0;
const PUSH_HUE = 1;
const WATER_HUE = 2;
/** The drawing's box, the room beside the bridge, above it and for the weight under the deck. */
const VIEW = { width: 560, height: 262, side: 48, top: 40, foot: 10 };
/** A rod as wide as its share of the load: the least, for the whole load, and the most. */
const WIDE = { least: 1.4, load: 6.5, most: 15, folded: 4 };
const HUNG_M = 1.6;

const hueOf = (force: number) => (force > 0 ? PULL_HUE : PUSH_HUE);

/** The world's metres into the drawing's units: the same scale both ways, the whole bridge and the water in it. */
function scaled(b: Bridge) {
  const span = b.panels * b.panel_m;
  const scale = Math.min(
    (VIEW.width - 2 * VIEW.side) / span,
    (VIEW.height - VIEW.top - VIEW.foot) / (b.height_m + WATER_M),
  );
  const left = (VIEW.width - span * scale) / 2;
  const deck = VIEW.height - VIEW.foot - WATER_M * scale;
  return { scale, x: (m: number) => left + m * scale, y: (m: number) => deck - m * scale };
}
type Scaled = ReturnType<typeof scaled>;

/** One rod: a pushed one a solid bar, a pulled one two strands, one that carries nothing a thin dashed
 *  line; bowed out where it buckles. */
function RodLine({ p, q, force, width, bowed }: { p: Point; q: Point; force: number; width: number; bowed: boolean }) {
  const hue = useChartHue();
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const bend = bowed ? 0.36 : 0;
  const path = `M${p[0]},${p[1]} Q${(p[0] + q[0]) / 2 + bend * dy},${(p[1] + q[1]) / 2 - bend * dx} ${q[0]},${q[1]}`;
  if (force === 0) {
    return <path d={path} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />;
  }
  return (
    <>
      <path d={path} fill="none" stroke={hue(hueOf(force))} strokeWidth={width} />
      {force > 0 && width > 3 && <path d={path} fill="none" stroke="var(--bg-surface-2)" strokeWidth={width / 4} />}
    </>
  );
}

/** The banks, the water, the pin on the left and the roller on the right, which goes along with its joint. */
function Ground({ to, right }: { to: Scaled; right: Point }) {
  const [x0, y0] = [to.x(0), to.y(0)];
  const hue = useChartHue();
  const xr = to.x(right[0]);
  const water = to.y(-WATER_M);
  const bank = to.x(right[0]) > VIEW.width ? VIEW.width : VIEW.width - x0;
  return (
    <g aria-hidden>
      <rect
        x={0}
        y={water - 3}
        width={VIEW.width}
        height={VIEW.height - water + 3}
        fill={hue(WATER_HUE)}
        fillOpacity={0.35}
      />
      <rect x={0} y={y0 + 13} width={x0 + 9} height={VIEW.height} className="fill-current" fillOpacity={0.35} />
      <rect
        x={bank - 9}
        y={y0 + 13}
        width={VIEW.width - bank + 9}
        height={VIEW.height}
        className="fill-current"
        fillOpacity={0.35}
      />
      <path d={`M${x0},${y0} l-8,13 h16 Z`} className="fill-current" />
      <path d={`M${xr},${y0} l-7,8 h14 Z`} className="fill-current" />
      <circle cx={xr - 4} cy={y0 + 10.5} r={2.5} className="fill-current" />
      <circle cx={xr + 4} cy={y0 + 10.5} r={2.5} className="fill-current" />
    </g>
  );
}

/** The load: one weight hung under the deck, or an arrow under every deck joint. */
function Load({ b, at, to }: { b: Bridge; at: readonly Point[]; to: Scaled }) {
  const loads = jointLoadsKn(b);
  if (b.spread === "all") {
    return (
      <g stroke="currentColor" strokeWidth={2} className="fill-current" aria-hidden>
        {/* The halves at the two ends go straight into the supports. */}
        {loads.map((w, i) => {
          if (i === 0 || i >= b.panels) return null;
          const [x, y] = [to.x(at[i][0]), to.y(at[i][1]) + 8];
          const long = (90 * w) / b.load_kn;
          return <path key={i} d={`M${x},${y} v${long} m-3,-5 l3,5 l3,-5`} fill="none" />;
        })}
      </g>
    );
  }
  const i = Math.min(b.panels - 1, Math.floor(b.at_m / b.panel_m));
  const part = b.at_m / b.panel_m - i;
  const x = to.x(at[i][0] + part * (at[i + 1][0] - at[i][0]));
  const y = to.y(at[i][1] + part * (at[i + 1][1] - at[i][1]));
  const rope = HUNG_M * to.scale;
  const size = 11 + 11 * Math.min(1, b.load_kn / 500);
  return (
    <g aria-hidden>
      <line x1={x} y1={y} x2={x} y2={y + rope} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${x - size / 2},${y + rope} h${size} l${size / 5},${size} h${-1.4 * size} Z`}
        className="fill-default"
        fill="currentColor"
      />
    </g>
  );
}

/** What the two colours mean, in the drawing's top corners. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (x: number, index: number, key: string, strands: boolean) => (
    <g>
      <line x1={x} y1={16} x2={x + 26} y2={16} stroke={hue(index)} strokeWidth={8} />
      {strands && <line x1={x} y1={16} x2={x + 26} y2={16} stroke="var(--bg-surface-2)" strokeWidth={2} />}
      <text x={x + 32} y={20.5} fontSize={13} className="fill-current">
        {t(`experiments.truss.play.${key}`)}
      </text>
    </g>
  );
  return (
    <>
      {entry(12, PULL_HUE, "pulled", true)}
      {entry(200, PUSH_HUE, "pushed", false)}
    </>
  );
}

/**
 * The bridge from the side, each rod as wide as its force: pulled ones as two strands, pushed ones as
 * a bar, idle ones thin and dashed. The chosen rod has a halo; tapping another chooses it. A rod taken
 * out leaves a dotted gap while the bridge stands; without it the bridge is drawn in the shape `at`.
 */
export function BridgeView({
  bridge,
  shown,
  at,
  rod,
  onRod,
}: {
  bridge: Bridge;
  shown: TrussFigures;
  at: readonly Point[];
  rod: number;
  onRod?: (rod: number) => void;
}) {
  const { t } = useTranslation();
  const to = scaled(bridge);
  const place = (i: number): Point => [to.x(at[i][0]), to.y(at[i][1])];
  const wide = (force: number) =>
    Math.min(WIDE.most, WIDE.least + (WIDE.load * Math.abs(force)) / bridge.load_kn) * (bridge.panels > 6 ? 0.8 : 1);
  const lines = rods(bridge).map((r, i) => ({ k: i + 1, p: place(r.a), q: place(r.b), force: shown.forces_kn[i] }));
  const chosen = lines[rod - 1];
  // The forces are the whole bridge's: once it folds they no longer hold, and the rods are drawn without.
  const folded = shown.state === "folds";
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.truss.view_bridge")}
      className={`${VIEW_FRAME} ${STAGE.wide} overflow-hidden`}
    >
      <Ground to={to} right={at[bridge.panels]} />
      <Load b={bridge} at={at} to={to} />
      {onRod && (
        <line
          x1={chosen.p[0]}
          y1={chosen.p[1]}
          x2={chosen.q[0]}
          y2={chosen.q[1]}
          stroke="currentColor"
          strokeOpacity={0.3}
          strokeWidth={wide(chosen.force) + 9}
          strokeLinecap="round"
        />
      )}
      {lines.map(({ k, p, q, force }) =>
        k === bridge.out ? (
          <line
            key={k}
            x1={p[0]}
            y1={p[1]}
            x2={q[0]}
            y2={q[1]}
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="1.5 6"
          />
        ) : folded ? (
          <path key={k} d={`M${p} L${q}`} stroke="currentColor" strokeWidth={WIDE.folded} />
        ) : (
          <RodLine
            key={k}
            p={p}
            q={q}
            force={force}
            width={wide(force)}
            bowed={shown.state === "buckles" && k === shown.weakest_rod}
          />
        ),
      )}
      {at.map((_, i) => {
        const [x, y] = place(i);
        return <circle key={i} cx={x} cy={y} r={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />;
      })}
      {onRod &&
        lines.map(({ k, p, q }) => (
          <line
            key={k}
            x1={p[0]}
            y1={p[1]}
            x2={q[0]}
            y2={q[1]}
            stroke="transparent"
            strokeWidth={18}
            className="cursor-pointer"
            data-rod={k}
            onClick={() => onRod(k)}
          />
        ))}
      <Legend />
    </svg>
  );
}

const CHART = { width: 360, height: 170, left: 44, right: 344, top: 26, base: 140 };

/**
 * The chosen rod's force while the one load goes over the bridge, from support to support: over the
 * middle line it is pulled, under it pushed. The dot is where the load stands now.
 */
export function AlongChart({ bridge, along, force }: { bridge: Bridge; along: readonly number[]; force: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = bridge.panels * bridge.panel_m;
  const most = Math.max(...along.map(Math.abs)) || 1;
  const middle = (CHART.top + CHART.base) / 2;
  const x = (m: number) => CHART.left + (m / span) * (CHART.right - CHART.left);
  const y = (f: number) => middle - (f / most) * ((CHART.base - CHART.top) / 2);
  const points = along.map((f, i) => `${x(i * bridge.panel_m).toFixed(1)},${y(f).toFixed(1)}`).join(" L");
  const area = `M${CHART.left},${middle} L${points} L${CHART.right},${middle} Z`;
  const kn = (f: number) => formatNumber(f, 1, locale);
  const c = (key: string) => t(`experiments.truss.chart.${key}`);
  const idle = along.every((f) => f === 0);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.truss.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <clipPath id="truss-pulled">
          <rect x={0} y={0} width={CHART.width} height={middle} />
        </clipPath>
        <clipPath id="truss-pushed">
          <rect x={0} y={middle} width={CHART.width} height={CHART.height - middle} />
        </clipPath>
      </defs>
      <path d={area} fill={hue(PULL_HUE)} fillOpacity={0.45} clipPath="url(#truss-pulled)" />
      <path d={area} fill={hue(PUSH_HUE)} fillOpacity={0.45} clipPath="url(#truss-pushed)" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" />
      <path d={`M${points}`} fill="none" stroke="currentColor" strokeWidth={1.8} />
      {bridge.spread === "one" && (
        <circle cx={x(bridge.at_m)} cy={y(force)} r={5} className="fill-current" stroke="var(--bg-surface-2)" />
      )}
      <g fontSize={11} className="fill-current">
        <text x={CHART.left} y={14}>
          {`${c("pulled")}, kN`}
        </text>
        <text x={CHART.left} y={CHART.height - 6}>
          {`${c("pushed")}, kN`}
        </text>
        {!idle && (
          <g textAnchor="end">
            <text x={CHART.left - 5} y={CHART.top + 5}>
              {kn(most)}
            </text>
            <text x={CHART.left - 5} y={CHART.base + 3}>
              {kn(most)}
            </text>
          </g>
        )}
        <text x={CHART.left - 5} y={middle + 4} textAnchor="end">
          0
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {`${c("place")} ${formatNumber(span, 0, locale)} m`}
        </text>
      </g>
    </svg>
  );
}

const SHAPES = { width: 420, height: 176, side: 74, base: 126, lean: 30 };

/** One frame of rods, its joints numbered in the order given. */
function Frame({ at, frame, faint = false }: { at: readonly Point[]; frame: readonly Point[]; faint?: boolean }) {
  return (
    <g strokeOpacity={faint ? 0.35 : 1} strokeDasharray={faint ? "4 4" : undefined}>
      {frame.map(([i, j]) => (
        <line
          key={`${i}${j}`}
          x1={at[i][0]}
          y1={at[i][1]}
          x2={at[j][0]}
          y2={at[j][1]}
          stroke="currentColor"
          strokeWidth={faint ? 2 : 5}
        />
      ))}
      {!faint &&
        at.map(([x, y]) => (
          <circle
            key={`${x} ${y}`}
            cx={x}
            cy={y}
            r={4.5}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
    </g>
  );
}

const TRIANGLE: Point[] = [
  [0, 1],
  [1, 2],
  [2, 0],
];
const SQUARE: Point[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
];

/**
 * Why triangles: three rods of one length close in one shape only; four lean over at a touch, each rod as
 * long as before; a fifth across the square makes two triangles of it, and it stands. Under each its ways to move.
 */
export function TrianglesView() {
  const { t } = useTranslation();
  const { side: s, base, lean } = SHAPES;
  const high = Math.sqrt(s * s - lean * lean);
  const square = (x: number): Point[] => [
    [x, base],
    [x + s, base],
    [x + s, base - s],
    [x, base - s],
  ];
  const leaning = (x: number): Point[] => [
    [x, base],
    [x + s, base],
    [x + s + lean, base - high],
    [x + lean, base - high],
  ];
  const label = (x: number, joints: number, bars: number) => (
    <text x={x} y={SHAPES.height - 14} fontSize={12} textAnchor="middle" className="fill-current">
      {t(`experiments.truss.trick.${waysToMove(joints, bars) === 0 ? "stiff" : "moves"}`)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SHAPES.width} ${SHAPES.height}`}
      role="img"
      aria-label={t("experiments.truss.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        at={[
          [24, base],
          [24 + s, base],
          [24 + s / 2, base - (s * Math.sqrt(3)) / 2],
        ]}
        frame={TRIANGLE}
      />
      <Frame at={square(156)} frame={SQUARE} faint />
      <Frame at={leaning(156)} frame={SQUARE} />
      <Frame at={square(316)} frame={[...SQUARE, [0, 2]]} />
      {label(24 + s / 2, 3, 3)}
      {label(156 + s / 2 + lean / 2, 4, 4)}
      {label(316 + s / 2, 4, 5)}
    </svg>
  );
}
