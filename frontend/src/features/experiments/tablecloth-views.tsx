/**
 * The drawings of the tablecloth trick's page: `SceneView`, `SpeedChart`, `SlideChart`.
 *
 * Apart from `tablecloth-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tablecloth-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/tablecloth.ts`).
 */

import { useRef, type PointerEvent, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  at,
  DROP_M,
  G,
  slideM,
  TARGET_M,
  type Course,
  type Moment,
  type Tablecloth,
  type TableclothFigures,
} from "./simulate/tablecloth";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the table's far edge, its top and the floor, the room kept to
 *  the right of the table's edge, the most pixels a metre takes, the cloth hanging before the pull. */
const SCENE = { width: 560, height: 260, x0: 24, top: 150, floor: 244, right: 160, most: 460, hang: 34 };
const CLOTH_HUE = 0;
const DISH_HUE = 2;
const MARK_HUE = 4;
/** How far an edge that lifts is drawn tipped, in degrees: a sign, not a computed angle. */
const TIP_DEG = 5;
/** The swipe's last stretch that sets its speed, ms. */
const SWIPE_MS = 90;

/** Pixels a metre for this table: the table and the room right of it fit the drawing. */
export const scaleOf = (tc: Tablecloth) =>
  Math.min(SCENE.most, (SCENE.width - SCENE.x0 - SCENE.right) / (tc.behind_m + tc.edge_m));

/** The outline of each dish from the side, in metres, its foot's middle at the origin, y up. */
const OUTLINES: Record<Tablecloth["dish"], [number, number][]> = {
  plate: [
    [-0.09, 0],
    [0.09, 0],
    [0.13, 0.02],
    [0.13, 0.025],
    [-0.13, 0.025],
    [-0.13, 0.02],
  ],
  glass: [
    [-0.032, 0],
    [0.032, 0],
    [0.038, 0.1],
    [-0.038, 0.1],
  ],
  bottle: [
    [-0.037, 0],
    [0.037, 0],
    [0.037, 0.2],
    [0.014, 0.24],
    [0.014, 0.3],
    [-0.014, 0.3],
    [-0.014, 0.24],
    [-0.037, 0.2],
  ],
};

/** A dish drawn at `x`, `y` (its foot's middle), turned by `deg` about its foot's front or back. */
function DishShape({ tc, x, y, deg, k }: { tc: Tablecloth; x: number; y: number; deg: number; k: number }) {
  const hue = useChartHue();
  const half = OUTLINES[tc.dish][1][0] * k;
  const pivot = deg > 0 ? half : deg < 0 ? -half : 0;
  const points = OUTLINES[tc.dish].map(([px, py]) => `${(px * k).toFixed(1)},${(-py * k).toFixed(1)}`).join(" ");
  const water = tc.dish === "glass" ? 0.08 * k : 0;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg.toFixed(1)},${pivot.toFixed(1)},0)`}>
      {water > 0 && (
        <rect x={-0.033 * k} y={-water} width={0.066 * k} height={water - 1} fill={hue(1)} fillOpacity={0.35} />
      )}
      <polygon points={points} fill={hue(DISH_HUE)} fillOpacity={0.3} stroke={hue(DISH_HUE)} strokeWidth={1.6} />
    </g>
  );
}

/** Where the dish is drawn and how it is turned at `m`: on the cloth or the table, falling, on the floor. */
function dishPlace(tc: Tablecloth, m: Moment, f: TableclothFigures, k: number) {
  const px = (x: number) => SCENE.x0 + (tc.behind_m + x) * k;
  const onCloth = m.cloth_m - tc.behind_m < m.dish_m && m.drop_m === 0;
  const lift =
    (m.phase === "cloth" && f.lifts_cloth ? -TIP_DEG : 0) + (m.phase === "table" && f.lifts_table ? TIP_DEG : 0);
  const y = SCENE.top - (onCloth ? 3 : 0) + (m.drop_m / DROP_M) * (SCENE.floor - SCENE.top);
  const x = Math.min(px(m.dish_m), SCENE.width - 30);
  if (m.phase === "floor") return { x, y: SCENE.floor - 4, deg: 90 };
  if (m.phase === "falling") return { x, y, deg: 70 * (m.drop_m / DROP_M) };
  return { x, y, deg: lift };
}

/** The cloth: on the table from its far edge to the table's edge, then over the edge and down
 *  at 45° to the hand, which has pulled `cloth_m` of it; past the edge its far end follows. */
function Cloth({
  tc,
  moment,
  k,
  hand,
}: {
  tc: Tablecloth;
  moment: Moment;
  k: number;
  hand?: (e: PointerEvent<SVGGElement>) => void;
}) {
  const hue = useChartHue();
  const edge = SCENE.x0 + (tc.behind_m + tc.edge_m) * k;
  const far = SCENE.x0 + moment.cloth_m * k;
  const pulled = moment.cloth_m * k;
  const past = Math.max(0, far - edge);
  const along = (s: number) => [edge + s / Math.SQRT2, SCENE.top + s / Math.SQRT2] as const;
  const [ax, ay] = along(past);
  const [hx, hy] = along(SCENE.hang + pulled);
  return (
    <g>
      {far < edge && <rect x={far} y={SCENE.top - 3} width={edge - far} height={3} fill={hue(CLOTH_HUE)} />}
      <line x1={ax} y1={ay} x2={hx} y2={hy} stroke={hue(CLOTH_HUE)} strokeWidth={3} />
      <g ref={hand ? holdTouch : undefined} className={hand ? "cursor-grab" : undefined} onPointerDown={hand}>
        <circle cx={hx} cy={hy} r={16} fill="transparent" />
        <circle cx={hx} cy={hy} r={6} fill="var(--bg-surface)" stroke={hue(CLOTH_HUE)} strokeWidth={2} />
      </g>
    </g>
  );
}

/** The table from the side: its top, two legs, the floor. */
function Table({ edge }: { edge: number }) {
  return (
    <g aria-hidden>
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" strokeOpacity={0.5} />
      <rect x={SCENE.x0} y={SCENE.top} width={edge - SCENE.x0} height={8} className="fill-current" fillOpacity={0.5} />
      <rect
        x={SCENE.x0 + 8}
        y={SCENE.top + 8}
        width={7}
        height={SCENE.floor - SCENE.top - 8}
        className="fill-current"
        fillOpacity={0.35}
      />
      <rect
        x={edge - 15}
        y={SCENE.top + 8}
        width={7}
        height={SCENE.floor - SCENE.top - 8}
        className="fill-current"
        fillOpacity={0.35}
      />
    </g>
  );
}

/** A swipe on the hand: its speed along the cloth over its last stretch, m/s, on release. */
function useSwipe(svg: RefObject<SVGSVGElement | null>, k: number, onSwipe?: (speed: number) => void) {
  const samples = useRef<[number, number][]>([]);
  const along = (e: PointerEvent<Element>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    return p ? (p[0] + p[1]) / Math.SQRT2 / k : null;
  };
  const record = (e: PointerEvent<Element>) => {
    const s = along(e);
    if (s !== null) samples.current = [...samples.current.filter(([t]) => e.timeStamp - t < 400), [e.timeStamp, s]];
  };
  const down = (e: PointerEvent<SVGGElement>) => {
    if (!onSwipe) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    samples.current = [];
    record(e);
  };
  const up = (e: PointerEvent<Element>) => {
    if (!onSwipe || samples.current.length === 0) return;
    record(e);
    const last = samples.current[samples.current.length - 1];
    const first = samples.current.find(([t]) => last[0] - t <= SWIPE_MS) ?? last;
    samples.current = [];
    const dt = (last[0] - first[0]) / 1000;
    if (dt > 0 && last[1] > first[1]) onSwipe((last[1] - first[1]) / dt);
  };
  return { down, move: record, up };
}

/**
 * The exhibit from the side: the table, the cloth on it running over the table's edge down to
 * the hand, the dish on the cloth; the dish's start (dashed) and how far it has gone; while an
 * edge lifts the dish is drawn a little tipped about the foot it turns on (a sign: the engine
 * says only that the edge lifts). The fall to the floor is drawn on a shorter scale than the
 * table. A swipe on the hand pulls the cloth at the swipe's speed.
 */
export function SceneView({
  tc,
  moment,
  shown,
  onSwipe,
}: {
  tc: Tablecloth;
  moment: Moment;
  shown: TableclothFigures;
  onSwipe?: (speed: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const k = scaleOf(tc);
  const swipe = useSwipe(svg, k, onSwipe);
  const start = SCENE.x0 + tc.behind_m * k;
  const edge = SCENE.x0 + (tc.behind_m + tc.edge_m) * k;
  const place = dishPlace(tc, moment, shown, k);
  const moved = moment.drop_m === 0 ? moment.dish_m : null;
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tablecloth.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={swipe.move}
      onPointerUp={swipe.up}
    >
      <Table edge={edge} />
      <line
        x1={start}
        y1={SCENE.top - 60}
        x2={start}
        y2={SCENE.top + 30}
        stroke={hue(MARK_HUE)}
        strokeDasharray="3 3"
      />
      <line
        x1={start + TARGET_M * k}
        y1={SCENE.top + 10}
        x2={start + TARGET_M * k}
        y2={SCENE.top + 30}
        stroke={hue(MARK_HUE)}
      />
      <text x={start + TARGET_M * k + 3} y={SCENE.top + 42} fontSize={13} className="fill-current">
        {t("experiments.tablecloth.play.two_cm")}
      </text>
      <Cloth tc={tc} moment={moment} k={k} hand={onSwipe ? swipe.down : undefined} />
      <DishShape tc={tc} x={place.x} y={place.y} deg={place.deg} k={k} />
      {moved !== null && moved > 5e-4 && (
        <g>
          <line
            x1={start}
            y1={SCENE.top + 22}
            x2={start + moved * k}
            y2={SCENE.top + 22}
            stroke={hue(MARK_HUE)}
            strokeWidth={2}
          />
          <text x={start} y={SCENE.top + 62} fontSize={16} className="fill-current">
            {`${formatNumber(100 * moved, 2, locale)} cm`}
          </text>
        </g>
      )}
      <text x={SCENE.width - 8} y={24} fontSize={18} textAnchor="end" className="fill-current">
        {`v = ${formatNumber(tc.speed_m_s, 2, locale)} m/s`}
      </text>
      {onSwipe && (
        <text x={SCENE.width - 8} y={46} fontSize={14} textAnchor="end" className="fill-current">
          {t("experiments.tablecloth.play.swipe")}
        </text>
      )}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 22 };

/** Where the speeds' chart ends: a little after the dish stops, leaves the table or the cloth. */
export const chartEnd = (c: Course) => Math.max(0.02, 1.1 * (c.stop_s ?? c.edge_s ?? c.slip_s));

/**
 * The dish's speed and the cloth's against the time since the pull began: the dish speeds up
 * at μ_D·g while the cloth slips under it (up to the cloth's speed, if it gets there), then the
 * table brakes it at μ_T·g; the area under its line is how far it goes. Where the cloth's speed
 * is far above the dish's, it is said at the top rather than drawn. The moment shown is marked.
 */
export function SpeedChart({ tc, c, time }: { tc: Tablecloth; c: Course; time: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = chartEnd(c);
  const peak = Math.max(c.slip_m_s, 1e-6);
  const top = Math.max(peak, Math.min(tc.speed_m_s, 3 * peak)) * 1.15;
  const x = (s: number) => CHART.left + (Math.min(s, end) / end) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const steps = Array.from({ length: 121 }, (_, i) => (i * end) / 120);
  const line = steps.map((s) => `${x(s).toFixed(1)},${y(at(tc, s, c).dish_m_s).toFixed(1)}`);
  const area = `${CHART.left},${CHART.base} ${line.join(" ")} ${CHART.right},${CHART.base}`;
  const clothShown = tc.speed_m_s <= top;
  const now = time === null ? null : Math.min(time, end);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tablecloth.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polygon points={area} fill={hue(DISH_HUE)} fillOpacity={0.15} />
      <polyline points={line.join(" ")} fill="none" stroke={hue(DISH_HUE)} strokeWidth={2} />
      {clothShown && (
        <line
          x1={CHART.left}
          y1={y(tc.speed_m_s)}
          x2={CHART.right}
          y2={y(tc.speed_m_s)}
          stroke={hue(CLOTH_HUE)}
          strokeWidth={2}
        />
      )}
      <text
        x={CHART.right}
        y={clothShown ? y(tc.speed_m_s) - 4 : CHART.top - 6}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {`${t("experiments.tablecloth.chart.cloth")} ${n(tc.speed_m_s, 2)} m/s${clothShown ? "" : " ↑"}`}
      </text>
      <circle cx={x(c.slip_s)} cy={y(c.slip_m_s)} r={3.5} fill={hue(DISH_HUE)} />
      <text
        x={x(c.slip_s) + 5}
        y={y(c.slip_m_s) + (y(c.slip_m_s) < CHART.top + 20 ? 14 : -6)}
        fontSize={9}
        className="fill-current"
      >
        {`${n(c.slip_s, 3)} s · ${n(c.slip_m_s, 2)} m/s`}
      </text>
      {now !== null && (
        <line x1={x(now)} y1={CHART.top} x2={x(now)} y2={CHART.base} stroke={hue(MARK_HUE)} strokeDasharray="3 2" />
      )}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {n(top, 2)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.tablecloth.chart.axis_time")} ${n(end, 2)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.tablecloth.chart.axis_speed")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units, on logarithmic axes: pull speeds and slides. */
const LOG = {
  width: 320,
  height: 200,
  left: 40,
  right: 308,
  base: 168,
  top: 16,
  vLow: 0.1,
  vHigh: 20,
  sLow: 1e-4,
  sHigh: 3,
};

/**
 * How far the dish slides against how fast the cloth is pulled, both on logarithmic axes: the
 * port's slide (none below the speed at which it leaves the cloth: there it rides along), the
 * fast pull's limit `μ_D·g·L²·(1 + μ_D/μ_T)/(2v²)` dashed, which falls by four for each doubling,
 * the table's edge and the 2 cm, and the speed set.
 */
export function SlideChart({ tc, shown }: { tc: Tablecloth; shown: TableclothFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lx = (v: number) => CHART_LOG.x(v);
  const ly = (s: number) => CHART_LOG.y(s);
  const speeds = Array.from({ length: 101 }, (_, i) => LOG.vLow * (LOG.vHigh / LOG.vLow) ** (i / 100));
  const curve = speeds
    .filter((v) => v >= shown.leave_m_s)
    .map((v) => [v, slideM({ ...tc, speed_m_s: v })] as const)
    .filter((p): p is readonly [number, number] => p[1] !== null && p[1] > 0)
    .map(([v, s]) => `${lx(v).toFixed(1)},${ly(s).toFixed(1)}`)
    .join(" ");
  const limit = (v: number) => (tc.cloth_mu * G * tc.behind_m ** 2 * (1 + tc.cloth_mu / tc.table_mu)) / (2 * v * v);
  // The limit only where a dish leaves the cloth at all: below, it was clipped to the chart's top.
  const fast = speeds
    .filter((v) => v >= shown.leave_m_s)
    .map((v) => `${lx(v).toFixed(1)},${ly(limit(v)).toFixed(1)}`)
    .join(" ");
  const ride = lx(Math.min(LOG.vHigh, Math.max(LOG.vLow, shown.leave_m_s)));
  const mark = (s: number, key: string, below = false) => (
    <g>
      <line x1={LOG.left} y1={ly(s)} x2={LOG.right} y2={ly(s)} stroke={hue(MARK_HUE)} strokeDasharray="4 3" />
      <text x={LOG.right - 2} y={ly(s) + (below ? 10 : -3)} fontSize={9} textAnchor="end" className="fill-current">
        {t(`experiments.tablecloth.trick.${key}`)}
      </text>
    </g>
  );
  const v = (n: number) => formatNumber(n, n < 1 ? 1 : 0, locale);
  return (
    <svg
      viewBox={`0 0 ${LOG.width} ${LOG.height}`}
      role="img"
      aria-label={t("experiments.tablecloth.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={LOG.left}
        y={LOG.top}
        width={ride - LOG.left}
        height={LOG.base - LOG.top}
        fill={hue(CLOTH_HUE)}
        fillOpacity={0.12}
      />
      <text x={LOG.left + 4} y={LOG.top + 12} fontSize={9} className="fill-current">
        {t("experiments.tablecloth.trick.rides")}
      </text>
      <line x1={LOG.left} y1={LOG.base} x2={LOG.right} y2={LOG.base} stroke="currentColor" />
      <line x1={LOG.left} y1={LOG.top} x2={LOG.left} y2={LOG.base} stroke="currentColor" />
      {mark(tc.edge_m, "edge")}
      {mark(TARGET_M, "two_cm", true)}
      <polyline points={fast} fill="none" stroke={hue(DISH_HUE)} strokeOpacity={0.6} strokeDasharray="5 3" />
      <polyline points={curve} fill="none" stroke={hue(DISH_HUE)} strokeWidth={2} />
      <line x1={lx(tc.speed_m_s)} y1={LOG.top} x2={lx(tc.speed_m_s)} y2={LOG.base} stroke={hue(CLOTH_HUE)} />
      {[0.1, 1, 10].map((s) => (
        <text key={s} x={lx(s)} y={LOG.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {v(s)}
        </text>
      ))}
      {[1e-3, 1e-2, 1e-1, 1].map((s) => (
        <text key={s} x={LOG.left - 4} y={ly(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * s, s < 0.01 ? 1 : 0, locale)}`}
        </text>
      ))}
      <text x={LOG.right} y={LOG.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tablecloth.trick.axis_speed")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.tablecloth.trick.axis_slide")}
      </text>
    </svg>
  );
}

/** The trick chart's axes: a speed and a slide to the drawing's units. */
const CHART_LOG = {
  x: (v: number) => LOG.left + (Math.log(v / LOG.vLow) / Math.log(LOG.vHigh / LOG.vLow)) * (LOG.right - LOG.left),
  y: (s: number) => {
    const c = Math.min(LOG.sHigh, Math.max(LOG.sLow, s));
    return LOG.base - (Math.log(c / LOG.sLow) / Math.log(LOG.sHigh / LOG.sLow)) * (LOG.base - LOG.top);
  },
};
