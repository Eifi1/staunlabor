/**
 * The drawings of the page of "Water that stands": `JellyView`, `MeltChart`, `NetChart`.
 *
 * `jelly-page.tsx` holds the state and the play, `jelly-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/jelly.ts`); the forty lines and the crossings where knots may come are the bridged rubber's
 * (`simulate/vulcanise.ts`), a picture only.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COLDEST_C, figures, HOTTEST_C, THRESHOLD_G, type Jelly, type JellyFigures } from "./simulate/jelly";
import { BOX_H, BOX_W, CHAINS, cluster, net } from "./simulate/vulcanise";
import { STAGE, VIEW_FRAME } from "./stage";

const CHAIN_HUE = 0;
const KNOT_HUE = 2;

// ── the net and the piece on the plate ───────────────────────────────────────

/** The scene in its own units: the net's box and its scale; the plate's middle and height, and the piece's size where
 *  nothing presses it. */
const SCENE = {
  width: 480,
  height: 276,
  left: 8,
  top: 24,
  scale: 3.5,
  plate: 421,
  table: 206,
  tall: 92,
  foot: 34,
  head: 25,
  /** Pressed flatter than this it is drawn no lower. */
  flattest: 0.45,
};
/** Half a knot's length, the gap between its three strands, and how far the next one is turned. */
const KNOT = { half: 6, gap: 1.7, turn: 137.5 };

const px = (x: number) => (SCENE.left + SCENE.scale * x).toFixed(1);
const py = (y: number) => (SCENE.top + SCENE.scale * y).toFixed(1);

/** The picture is the same for everybody: its chains and crossings are made once. */
const NET = net();
const PATHS = NET.chains.map((chain) => `M${chain.map(([x, y]) => `${px(x)},${py(y)}`).join(" L")}`);

/** The piece on its plate: as much lower as its weight makes it and wider for it, a heap where it cannot stand, a
 *  puddle where it is liquid. */
function Piece({ shown, says }: { shown: JellyFigures; says: string }) {
  const hue = useChartHue();
  const { plate, table, tall, foot, head, flattest } = SCENE;
  const drawn = Math.max(flattest, 1 - (shown.sag ?? 1));
  const wide = 1 / Math.sqrt(drawn);
  const [low, high, top] = [foot * wide, head * wide, table - tall * drawn];
  return (
    <g>
      {shown.state === "liquid" ? (
        <ellipse cx={plate} cy={table - 4} rx={50} ry={5} fill={hue(CHAIN_HUE)} fillOpacity={0.45} />
      ) : (
        <path
          d={`M${plate - low},${table} L${plate - high},${top + 8} Q${plate - high},${top} ${plate - high + 8},${top} H${plate + high - 8} Q${plate + high},${top} ${plate + high},${top + 8} L${plate + low},${table} Z`}
          fill={hue(CHAIN_HUE)}
          fillOpacity={0.45}
          stroke={hue(CHAIN_HUE)}
          strokeWidth={1.5}
        />
      )}
      <path
        d={`M${plate - 54},${table - 4} Q${plate - 50},${table + 5} ${plate - 30},${table + 5} H${plate + 30} Q${plate + 50},${table + 5} ${plate + 54},${table - 4}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line
        x1={plate - 50}
        x2={plate + 50}
        y1={table - tall}
        y2={table - tall}
        stroke="currentColor"
        strokeDasharray="3 3"
        strokeOpacity={0.6}
      />
      <text x={plate} y={table + 26} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {says}
      </text>
    </g>
  );
}

/**
 * Forty chains in a flat box of water with the knots the jelly has: the largest piece coloured. Beside it a piece of the
 * jelly on a plate, five centimetres high, at its temperature.
 */
export function JellyView({ jelly, shown }: { jelly: Jelly; shown: JellyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.jelly.scene.${key}`, o);
  const { members } = cluster(NET, shown.knots);
  const inPiece = new Set(members.length > 1 ? members : []);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.jelly.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.scale * BOX_W}
        height={SCENE.scale * BOX_H}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        {PATHS.map((d, i) => !inPiece.has(i) && <path key={i} d={d} stroke="currentColor" strokeOpacity={0.4} />)}
        {PATHS.map((d, i) => inPiece.has(i) && <path key={i} d={d} stroke={hue(CHAIN_HUE)} strokeWidth={1.8} />)}
      </g>
      <g stroke={hue(KNOT_HUE)} strokeWidth={1.3} strokeLinecap="round">
        {NET.bridges.slice(0, shown.knots).map(([, , x, y], k) => (
          <g key={k} transform={`translate(${px(x)} ${py(y)}) rotate(${(k * KNOT.turn) % 180})`}>
            {[-KNOT.gap, 0, KNOT.gap].map((side) => (
              <line key={side} x1={-KNOT.half} x2={KNOT.half} y1={side} y2={side} />
            ))}
          </g>
        ))}
      </g>
      <g fontSize={12} className="fill-current">
        <text x={SCENE.left} y={16} fontWeight={600}>
          {p("piece", { count: n(members.length), all: n(CHAINS) })}
        </text>
        <text x={SCENE.plate} y={16} fontWeight={600} textAnchor="middle">
          {`${formatNumber(jelly.now_c, 1, locale)} °C`}
        </text>
        <text x={SCENE.left + 20} y={256}>
          {p("knots", { count: n(shown.knots) })}
        </text>
      </g>
      <g stroke={hue(KNOT_HUE)} strokeWidth={1.3} strokeLinecap="round">
        {[-KNOT.gap, 0, KNOT.gap].map((side) => (
          <line key={side} x1={SCENE.left + 1} x2={SCENE.left + 13} y1={252 + side} y2={252 + side} />
        ))}
      </g>
      <Piece shown={shown} says={p(shown.state)} />
    </svg>
  );
}

// ── warming ──────────────────────────────────────────────────────────────────

const CHART = { width: 340, height: 204, left: 38, right: 328, top: 44, base: 170 };

/** A dashed stroke with its words, the charts' key. */
function DashKey({ x, y, says }: { x: number; y: number; says: string }) {
  return (
    <g>
      <line x1={x} x2={x + 18} y1={y - 3} y2={y - 3} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x + 24} y={y} fontSize={10} className="fill-current">
        {says}
      </text>
    </g>
  );
}

/** Over the temperature: the grams of helices left in 100 g of this jelly on warming, and the grams below which the net
 *  falls apart; a dot at the temperature now. */
export function MeltChart({ jelly, shown }: { jelly: Jelly; shown: JellyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.jelly.melt.${key}`, o);
  const steps = 100;
  const curve = Array.from({ length: steps + 1 }, (_, k) => {
    const now_c = Math.min(HOTTEST_C, jelly.set_c + ((HOTTEST_C - jelly.set_c) * k) / steps);
    return { now_c, grams: figures({ ...jelly, now_c }).helices_g };
  });
  const most = Math.max(1.8 * THRESHOLD_G, 1.08 * curve[0].grams);
  const x = (celsius: number) =>
    CHART.left + ((CHART.right - CHART.left) * (celsius - COLDEST_C)) / (HOTTEST_C - COLDEST_C);
  const y = (grams: number) => CHART.base - ((CHART.base - CHART.top) * grams) / most;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jelly.view_melt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(THRESHOLD_G)}
        y2={y(THRESHOLD_G)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline
        points={curve.map((at) => `${x(at.now_c).toFixed(1)},${y(at.grams).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(KNOT_HUE)}
        strokeWidth={2.5}
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <circle
        cx={x(jelly.now_c)}
        cy={y(shown.helices_g)}
        r={4.5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {c("up")}
      </text>
      <DashKey x={4} y={28} says={c("holds", { grams: formatNumber(THRESHOLD_G, 2, locale) })} />
      <g fontSize={10} className="fill-current">
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("along")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 4} y={y(part * curve[0].grams) + 3} textAnchor="end">
            {formatNumber(part * curve[0].grams, 2, locale)}
          </text>
        ))}
        {[5, 15, 25, 35, 45].map((celsius) => (
          <text key={celsius} x={x(celsius)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(celsius, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick: how little it takes ───────────────────────────────────────────

/** The grams of helices up to which the stiffness was measured, 14 % of 4.7 g, and the chart's ends. */
const MEASURED_G = 0.14 * 4.7;
const ENDS = { grams: 1.4, kpa: 1.3 };

/** Stiffness over the grams of helices in 100 g: nothing up to a third of a gram, then steeply up; dashed where nobody
 *  measured it for this curve. A dot for the jelly set, where it lies on the chart. */
export function NetChart({ shown }: { shown: JellyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.jelly.net.${key}`);
  const x = (grams: number) => CHART.left + ((CHART.right - CHART.left) * grams) / ENDS.grams;
  const y = (pa: number) => CHART.base - ((CHART.base - CHART.top) * pa) / 1000 / ENDS.kpa;
  // Set at 5 °C, 0.615 of the gelatine is helices: the amounts of gelatine that give the chart's grams.
  const share = figures({ gelatine_g: 1, set_c: COLDEST_C, now_c: COLDEST_C }).share;
  const line = (from: number, to: number) =>
    Array.from({ length: 41 }, (_, k) => {
      const grams = from + ((to - from) * k) / 40;
      const at = figures({ gelatine_g: grams / share, set_c: COLDEST_C, now_c: COLDEST_C });
      return `${x(grams).toFixed(1)},${y(at.stiffness_pa).toFixed(1)}`;
    }).join(" ");
  const inside = shown.helices_g <= ENDS.grams && shown.stiffness_pa <= 1000 * ENDS.kpa;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jelly.view_net")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline
        points={`${x(0)},${y(0)} ${line(THRESHOLD_G, MEASURED_G)}`}
        fill="none"
        stroke={hue(KNOT_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={line(MEASURED_G, ENDS.grams)}
        fill="none"
        stroke={hue(KNOT_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {inside && (
        <circle
          cx={x(shown.helices_g)}
          cy={y(shown.stiffness_pa)}
          r={4.5}
          fill="currentColor"
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      )}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {c("up")}
      </text>
      <DashKey x={4} y={28} says={c("beyond")} />
      <g fontSize={10} className="fill-current">
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={x(0.05)} y={y(120)} fontWeight={600}>
          {c("liquid")}
        </text>
        {[0, 0.5, 1].map((kpa) => (
          <text key={kpa} x={CHART.left - 4} y={y(1000 * kpa) + 3} textAnchor="end">
            {formatNumber(kpa, 1, locale)}
          </text>
        ))}
        {[0, THRESHOLD_G, 0.7, 1, 1.3].map((grams) => (
          <text key={grams} x={x(grams)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(grams, grams === THRESHOLD_G ? 2 : 1, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
