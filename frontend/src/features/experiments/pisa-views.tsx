/**
 * The drawings of the leaning tower's page: `TowerView`, `LeanChart`, `HistoryView`. The page (`pisa-page.tsx`) holds
 * the state and the play, `pisa-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/pisa.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, FULL_M, HEIGHT_M, HISTORY, type Figures, type Tower } from "./simulate/pisa";
import { STAGE, VIEW_FRAME } from "./stage";

const WEIGHT_HUE = 4;
const GROUND_HUE = 2;

const radians = (deg: number) => (deg * Math.PI) / 180;
const place = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The scene in its own units: the middle of the tower's base, a metre, the ground's surface above that base. */
const SCENE = { width: 560, height: 356, x: 300, base: 312, metre: 4, sunk: 12 };
/** The tower's wall over its foundation, 15.5 m of 19.6; the bell chamber over the wall; a storey, an eighth of 58.36 m. */
const WALL = 0.79;
const BELLS = 0.76;
const STOREY_M = FULL_M / 8;
/** The ground's push is drawn as this many arrows; an even one is this long. */
const ARROWS = 7;
const ARROW = 13;

/** The storeys from the foot up, the last cut where the building stops: each its foot and its top, m. */
function storeysOf(height: number): [number, number][] {
  const count = Math.ceil(height / STOREY_M - 1e-9);
  return Array.from({ length: count }, (_, k) => [k * STOREY_M, Math.min(height, (k + 1) * STOREY_M)]);
}

/** One storey: its wall, its ledge and the columns before it (the lowest has none). */
function Storey({ half, foot, top, columns }: { half: number; foot: number; top: number; columns: boolean }) {
  const { x, base, metre } = SCENE;
  const [low, high] = [base - foot * metre, base - top * metre];
  return (
    <g>
      <rect
        x={x - half}
        y={high}
        width={2 * half}
        height={low - high}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {columns &&
        Array.from({ length: 7 }, (_, k) => x - half + ((k + 1) * half) / 4).map((at) => (
          <line key={at} x1={at} y1={low} x2={at} y2={high + 3} stroke="currentColor" strokeOpacity={0.35} />
        ))}
      <line x1={x - half - 3} y1={high} x2={x + half + 3} y2={high} stroke="currentColor" strokeWidth={2.2} />
    </g>
  );
}

/** The foundation and the storeys, upright; the scene leans them. */
function Building({ tower }: { tower: Tower }) {
  const { x, base, metre } = SCENE;
  const wide = tower.width_m * metre;
  const half = (wide * WALL) / 2;
  const storeys = storeysOf(tower.height_m);
  return (
    <g>
      {storeys.map(([foot, top], k) => (
        <Storey key={k} half={k >= 7 ? half * BELLS : half} foot={foot} top={top} columns={k > 0} />
      ))}
      <rect
        x={x - wide / 2}
        y={base - SCENE.sunk + 2}
        width={wide}
        height={SCENE.sunk - 2}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.2}
      />
    </g>
  );
}

/** The ground's push under the foundation: arrows longer to the south the further the centre is out. */
function GroundPush({ tower, shown }: { tower: Tower; shown: Figures }) {
  const hue = useChartHue();
  if (shown.north_kpa === null || shown.south_kpa === null) return null;
  const [north, south] = [shown.north_kpa, shown.south_kpa];
  const { x, base, metre } = SCENE;
  const half = (tower.width_m * metre) / 2 - 4;
  return (
    <g stroke={hue(GROUND_HUE)} fill={hue(GROUND_HUE)}>
      {Array.from({ length: ARROWS }, (_, k) => k / (ARROWS - 1)).map((share) => {
        const at = x + half * (2 * share - 1);
        const long = (2 * ARROW * (north + (south - north) * share)) / (north + south);
        return (
          <g key={share}>
            <line x1={at} y1={base + 3 + long} x2={at} y2={base + 5} strokeWidth={2} />
            <path d={`M${at - 3.5},${base + 6} L${at},${base + 1} L${at + 3.5},${base + 6} Z`} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

/** The centre of gravity and its weight's line straight down to the height of the base. */
function Plumb({ tower, shown, lean }: { tower: Tower; shown: Figures; lean: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, base, metre } = SCENE;
  const centre = ((tower.width_m / 2) * metre) / Math.tan(radians(shown.edge_deg));
  const [cx, cy] = [x + centre * Math.sin(radians(lean)), base - centre * Math.cos(radians(lean))];
  const left = x - (tower.width_m * metre) / 2 - 12;
  return (
    <g>
      <line x1={left + 4} y1={cy - 4} x2={cx} y2={cy} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={cx} y1={cy} x2={cx} y2={base + 20} stroke={hue(WEIGHT_HUE)} strokeWidth={2.2} />
      <circle cx={cx} cy={cy} r={5.5} fill={hue(WEIGHT_HUE)} />
      <text x={left} y={cy} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.pisa.scene.centre")}
      </text>
    </g>
  );
}

/** What is written over the scene: the lean, how far the centre is out, how far the edge is. */
function Readings({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pisa.scene.${key}`, values);
  const lines =
    shown.now_deg === null || shown.offset_m === null || shown.room_m === null
      ? [s("falls")]
      : [
          s("lean", { deg: n(shown.now_deg, 1) }),
          s("offset", { m: n(shown.offset_m, 1) }),
          s("room", { m: n(shown.room_m, 1) }),
        ];
  return (
    <>
      {lines.map((line, k) => (
        <text key={line} x={10} y={22 + 18 * k} fontSize={13} className="fill-current">
          {line}
        </text>
      ))}
    </>
  );
}

/**
 * The tower from the side, to scale, north left and south right: leaning as far as the ground lets it, its centre of
 * gravity with the line its weight pulls along, the ground's push as arrows under the foundation, and, once soil is
 * taken out, the tube that reaches under the north side. A tower that falls is drawn as its centre passes the edge.
 */
export function TowerView({ tower, shown }: { tower: Tower; shown: Figures }) {
  const { t } = useTranslation();
  const { x, base, metre, sunk } = SCENE;
  const lean = shown.now_deg ?? shown.edge_deg;
  const half = (tower.width_m * metre) / 2;
  const surface = base - sunk;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pisa.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={surface}
        width={SCENE.width}
        height={SCENE.height - surface}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <line x1={0} y1={surface} x2={SCENE.width} y2={surface} stroke="currentColor" />
      <line x1={x} y1={surface} x2={x} y2={18} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="4 4" />
      {tower.eased_arcsec > 0 && shown.outcome === "stands" && (
        <line
          x1={x - half - 90}
          y1={surface - 8}
          x2={x - half * 0.6}
          y2={base + 18}
          stroke="currentColor"
          strokeWidth={4}
          strokeOpacity={0.6}
        />
      )}
      <g transform={`rotate(${lean.toFixed(3)} ${x} ${base})`}>
        <Building tower={tower} />
        <GroundPush tower={tower} shown={shown} />
      </g>
      <Plumb tower={tower} shown={shown} lean={lean} />
      <Readings shown={shown} />
      <text x={12} y={SCENE.height - 12} fontSize={13} className="fill-current">
        {t("experiments.pisa.scene.north")}
      </text>
      <text x={SCENE.width - 12} y={SCENE.height - 12} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.pisa.scene.south")}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units, and the lean at its top, degrees. */
const CHART = { width: 320, height: 192, left: 30, right: 308, top: 24, base: 158, most: 30 };

/**
 * The lean over the height built, for the ground and the foundation chosen: low for a long while, then steeply up
 * towards the height at which the ground no longer holds (dashed). Above it the lean that brings the centre over the
 * edge; the dot is the reader's tower.
 */
export function LeanChart({ tower, shown }: { tower: Tower; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.pisa.chart.${key}`);
  const [low, high] = HEIGHT_M;
  const x = (m: number) => CHART.left + ((m - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - (deg / CHART.most) * (CHART.base - CHART.top);
  const heights = Array.from({ length: 201 }, (_, k) => low + ((high - low) * k) / 200);
  const all = heights.map((height_m) => ({ height_m, now: figures({ ...tower, height_m, eased_arcsec: 0 }) }));
  const curve = all.flatMap(({ height_m, now }) =>
    now.lean_deg !== null && now.lean_deg <= CHART.most ? [place(x(height_m), y(now.lean_deg))] : [],
  );
  const edge = all.flatMap(({ height_m, now }) =>
    now.edge_deg <= CHART.most ? [place(x(height_m), y(now.edge_deg))] : [],
  );
  const critical = shown.critical_m;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pisa.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.left} y2={CHART.top} stroke="currentColor" />
      {[0, 10, 20, 30].map((deg) => (
        <text key={deg} x={CHART.left - 4} y={y(deg) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${deg}°`}
        </text>
      ))}
      {[20, 30, 40, 50, 60, 70].map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {m}
        </text>
      ))}
      <polyline points={edge.join(" ")} fill="none" stroke={hue(WEIGHT_HUE)} strokeWidth={1.6} />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(GROUND_HUE)} strokeWidth={2.2} />
      {critical <= high && (
        <line
          x1={x(critical)}
          y1={CHART.top}
          x2={x(critical)}
          y2={CHART.base}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      {shown.now_deg !== null && shown.now_deg <= CHART.most && (
        <circle cx={x(tower.height_m)} cy={y(shown.now_deg)} r={4.5} fill={hue(GROUND_HUE)} />
      )}
      <text x={CHART.left} y={12} fontSize={9} className="fill-current">
        {c("lean")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("height")}
      </text>
      {critical <= high && (
        <text x={CHART.right} y={12} fontSize={9} textAnchor="end" className="fill-current">
          {t("experiments.pisa.chart.critical", { m: formatNumber(critical, 1, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The history's frame in its own units: the years and the degrees at its ends. */
const PAST = { width: 320, height: 186, left: 30, right: 304, top: 22, base: 146, from: 1150, to: 2025, most: 6 };
/** When the tower was built (Burland and others 2003, Fig. 3). */
const BUILT: [number, number][] = [
  [1173, 1178],
  [1272, 1278],
  [1360, 1370],
];
/** Where a year's lean is written beside its dot. */
const NOTES: Record<number, { dx: number; dy: number; end: boolean }> = {
  1360: { dx: 8, dy: 8, end: false },
  1817: { dx: -4, dy: -8, end: true },
  1990: { dx: -4, dy: -7, end: true },
  2001: { dx: 0, dy: 17, end: true },
};

/** The foundation's lean through eight centuries, joined by straight lines, and the years in which the tower was
 *  built. */
export function HistoryView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (year: number) => PAST.left + ((year - PAST.from) / (PAST.to - PAST.from)) * (PAST.right - PAST.left);
  const y = (deg: number) => PAST.base - (deg / PAST.most) * (PAST.base - PAST.top);
  return (
    <svg
      viewBox={`0 0 ${PAST.width} ${PAST.height}`}
      role="img"
      aria-label={t("experiments.pisa.view_history")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BUILT.map(([from, to]) => (
        <rect
          key={from}
          x={x(from)}
          y={PAST.top}
          width={x(to) - x(from)}
          height={PAST.base - PAST.top}
          fill={hue(WEIGHT_HUE)}
          fillOpacity={0.35}
        />
      ))}
      <line x1={PAST.left} y1={PAST.base} x2={PAST.right} y2={PAST.base} stroke="currentColor" />
      <polyline
        points={HISTORY.map(([year, deg]) => place(x(year), y(deg))).join(" ")}
        fill="none"
        stroke={hue(GROUND_HUE)}
        strokeWidth={2}
      />
      {HISTORY.map(([year, deg]) => (
        <circle key={year} cx={x(year)} cy={y(deg)} r={3.2} fill={hue(GROUND_HUE)} />
      ))}
      {HISTORY.filter(([year]) => year in NOTES).map(([year, deg]) => (
        <text
          key={year}
          x={x(year) + NOTES[year].dx}
          y={y(deg) + NOTES[year].dy}
          fontSize={9}
          textAnchor={NOTES[year].end ? "end" : "start"}
          className="fill-current"
        >
          {`${year}: ${formatNumber(deg, 1, locale)}°`}
        </text>
      ))}
      {[0, 2, 4, 6].map((deg) => (
        <text key={deg} x={PAST.left - 4} y={y(deg) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${deg}°`}
        </text>
      ))}
      {[1200, 1400, 1600, 1800, 2000].map((year) => (
        <text key={year} x={x(year)} y={PAST.base + 18} fontSize={9} textAnchor="middle" className="fill-current">
          {year}
        </text>
      ))}
      <text x={PAST.left} y={12} fontSize={9} className="fill-current">
        {t("experiments.pisa.history.lean")}
      </text>
      <text x={PAST.right} y={PAST.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pisa.history.year")}
      </text>
    </svg>
  );
}
