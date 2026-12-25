/**
 * The drawings of the falling chimney's page: `FallView`, `PullChart`, `TrickView`. The page
 * (`chimneyfall-page.tsx`) holds the state and the play, `chimneyfall-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/chimneyfall.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bending,
  demand,
  DENSITY,
  G0,
  lean,
  pullPa,
  weakest,
  type Chimney,
  type Fall,
  type Moment,
} from "./simulate/chimneyfall";
import { STAGE, VIEW_FRAME } from "./stage";

const PULL_HUE = 4;
const PRESS_HUE = 2;
const STONE_HUE = 1;

/** The scene in its own units: the foot, the column's drawn length, the least width a slender one is drawn with. */
const SCENE = { width: 560, height: 292, footX: 190, ground: 262, length: 205, thinnest: 4 };
/** The bands the front edge is coloured in, from foot to top, and the stone's radius. */
const BANDS = 24;
const STONE_R = 6;

/** Metres as the page writes them: finer for a model on the table. */
export const metres = (m: number, height: number, locale: string) => formatNumber(m, height < 3 ? 2 : 1, locale);

const degrees = (rad: number) => (rad * 180) / Math.PI;

/** One piece from its lower end: a slab turned by `angle`, its bricks' joints across it. */
function Piece({ x, y, angle, length, width }: { x: number; y: number; angle: number; length: number; width: number }) {
  const courses = Math.max(0, Math.round((12 * length) / SCENE.length) - 1);
  return (
    <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${degrees(angle).toFixed(2)})`}>
      <rect
        x={-width / 2}
        y={-length}
        width={width}
        height={length}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      {Array.from({ length: courses }, (_, k) => {
        const at = (-length * (k + 1)) / (courses + 1);
        return (
          <line key={k} x1={-width / 2} x2={width / 2} y1={at} y2={at} stroke="currentColor" strokeOpacity={0.35} />
        );
      })}
    </g>
  );
}

/** The front edge while the column is whole, coloured where it is pulled and where it is pressed, the stronger the fuller. */
function FrontEdge({
  chimney,
  angle,
  x,
  y,
  width,
}: { chimney: Chimney; angle: number } & Record<"x" | "y" | "width", number>) {
  const hue = useChartHue();
  const pulls = Array.from({ length: BANDS }, (_, k) => pullPa(chimney, angle, (k + 0.5) / BANDS));
  const most = Math.max(...pulls.map(Math.abs));
  const band = SCENE.length / BANDS;
  return (
    <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${degrees(angle).toFixed(2)})`}>
      {pulls.map((pull, k) => (
        <rect
          key={k}
          x={width / 2 - 1}
          y={-(k + 1) * band}
          width={5}
          height={band}
          fill={hue(pull > 0 ? PULL_HUE : PRESS_HUE)}
          fillOpacity={0.25 + (0.75 * Math.abs(pull)) / most}
        />
      ))}
    </g>
  );
}

/** What the front edge's two colours mean, at the scene's right top. */
function EdgeLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "pulled", hue: PULL_HUE, y: 20 },
    { key: "pressed", hue: PRESS_HUE, y: 38 },
  ];
  return (
    <g>
      {rows.map((row) => (
        <g key={row.key}>
          <rect x={SCENE.width - 20} y={row.y - 10} width={12} height={12} fill={hue(row.hue)} />
          <text x={SCENE.width - 26} y={row.y} fontSize={13} textAnchor="end" className="fill-current">
            {t(`experiments.chimneyfall.scene.${row.key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The column from the side at one moment of its fall, always drawn equally tall: whole, with its front edge coloured by
 * pull and push, or in two pieces on a hinge; beside its top the stone let go at the same instant.
 */
export function FallView({ chimney, fall, at }: { chimney: Chimney; fall: Fall; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { footX, ground, length } = SCENE;
  const width = Math.max(SCENE.thinnest, length / chimney.slender);
  const broken = fall.break_s !== null && at.t >= fall.break_s ? (fall.break_share ?? 1) : 1;
  // Turned about its axis, a wide column would sink into the ground: it is raised by what its front corner needs.
  const y = ground - (width / 2) * Math.sin(at.lower);
  const joint = {
    x: footX + broken * length * Math.sin(at.lower),
    y: y - broken * length * Math.cos(at.lower),
  };
  const start = lean(chimney);
  const drop = chimney.height_m * Math.cos(start);
  const stone = {
    x: footX + length * Math.sin(start) + (width / 2) * Math.cos(start) + STONE_R + 8,
    y: ground - STONE_R - length * Math.cos(start) * (1 - at.stone_m / drop),
  };
  const s = (key: string, o: Record<string, string>) => t(`experiments.chimneyfall.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.chimneyfall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <Piece x={footX} y={y} angle={at.lower} length={broken * length} width={width} />
      {broken < 1 ? (
        <Piece x={joint.x} y={joint.y} angle={at.upper} length={(1 - broken) * length} width={width} />
      ) : (
        <FrontEdge chimney={chimney} angle={at.lower} x={footX} y={y} width={width} />
      )}
      <circle cx={stone.x} cy={stone.y} r={STONE_R} fill={hue(STONE_HUE)} />
      <text x={8} y={20} fontSize={13} className="fill-current">
        {s("time", { t: formatNumber(at.t, 2, locale) })}
      </text>
      {broken < 1 && (
        <text x={8} y={38} fontSize={13} fontWeight={600} className="fill-current">
          {s("broken", { m: metres(broken * chimney.height_m, chimney.height_m, locale) })}
        </text>
      )}
      <EdgeLegend />
      <text x={8} y={SCENE.height - 11} fontSize={13} className="fill-current">
        {s("height", { m: formatNumber(chimney.height_m, chimney.height_m < 10 ? 2 : 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 196, left: 30, right: 308, top: 34, base: 160 };

/** The chart's span in kPa: from the push at the foot as it stands to a little over what the fall reaches, and over the
 *  strength where that is not far beyond. */
function chartSpan(chimney: Chimney, fall: Fall) {
  const standing = (DENSITY * G0 * chimney.height_m) / 1000;
  const peak = (weakest(chimney, fall.break_rad ?? Math.PI / 2)?.pull_pa ?? 0) / 1000;
  return {
    low: -1.05 * standing,
    high: 1.15 * Math.max(peak, Math.min(chimney.strength_kpa, 2 * peak), 0.3 * standing),
  };
}

/**
 * The pull along the front edge from the foot to the top at this moment, or at the break once it has broken: pressed left
 * of the middle line, pulled right of it, its greatest place marked, the strength dashed.
 */
export function PullChart({ chimney, fall, angle }: { chimney: Chimney; fall: Fall; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { low, high } = chartSpan(chimney, fall);
  const x = (kpa: number) => CHART.left + ((kpa - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const points = Array.from({ length: 61 }, (_, k) => k / 60)
    .map((share) => `${x(pullPa(chimney, angle, share) / 1000).toFixed(1)},${y(share).toFixed(1)}`)
    .join(" ");
  const worst = weakest(chimney, angle);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.chimneyfall.chart.${key}`, o);
  const strength = c("strength", { n: formatNumber(chimney.strength_kpa, 0, locale) });
  const shown = chimney.strength_kpa <= high;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chimneyfall.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.top} x2={x(0)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} />
      {shown && (
        <line
          x1={x(chimney.strength_kpa)}
          y1={CHART.top}
          x2={x(chimney.strength_kpa)}
          y2={CHART.base}
          stroke={hue(PULL_HUE)}
          strokeDasharray="4 3"
        />
      )}
      <polyline points={points} fill="none" stroke={hue(PRESS_HUE)} strokeWidth={2} />
      {worst && worst.pull_pa >= 0 && (
        <circle cx={x(worst.pull_pa / 1000)} cy={y(worst.share)} r={4.5} fill={hue(PULL_HUE)} />
      )}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("height")}
      </text>
      <text x={CHART.right} y={CHART.top - 6} fontSize={9} textAnchor="end" className="fill-current">
        {shown ? strength : `${strength} →`}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(chimney.height_m, chimney.height_m < 10 ? 1 : 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={x(0)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={CHART.left} y={CHART.height - 8} fontSize={9} className="fill-current">
        {c("pressed")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {c("pulled")}
      </text>
    </svg>
  );
}

/** The trick's two charts one over the other, foot left and top right. */
const TRICK = { width: 320, height: 236, left: 20, right: 300, base: 104, top: 30, under: 208, crest: 146 };

/**
 * Why it bends: over the column's length what gravity alone would give each piece crosswise (level) and what the stiff
 * turn asks of it (rising), equal at two thirds; below, the bending moment that makes up the difference, greatest at one
 * third.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (share: number) => TRICK.left + share * (TRICK.right - TRICK.left);
  const y = (times: number) => TRICK.base - (times / demand(1)) * (TRICK.base - TRICK.top);
  const most = bending(1 / 3, Math.PI / 2);
  const under = (share: number) => TRICK.under - (bending(share, Math.PI / 2) / most) * (TRICK.under - TRICK.crest);
  const curve = Array.from({ length: 61 }, (_, k) => k / 60)
    .map((share) => `${x(share).toFixed(1)},${under(share).toFixed(1)}`)
    .join(" ");
  const c = (key: string) => t(`experiments.chimneyfall.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.chimneyfall.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${x(2 / 3)},${y(1)} ${x(1)},${y(1)} ${x(1)},${y(demand(1))}`}
        fill={hue(PULL_HUE)}
        fillOpacity={0.25}
      />
      <polygon
        points={`${x(2 / 3)},${y(1)} ${x(0)},${y(1)} ${x(0)},${y(demand(0))}`}
        fill={hue(PRESS_HUE)}
        fillOpacity={0.2}
      />
      <line x1={x(0)} y1={TRICK.base} x2={x(1)} y2={TRICK.base} stroke="currentColor" />
      <line x1={x(2 / 3)} y1={y(1)} x2={x(2 / 3)} y2={TRICK.base} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={x(0)} y1={y(1)} x2={x(1)} y2={y(1)} stroke={hue(STONE_HUE)} strokeWidth={2} />
      <line x1={x(0)} y1={y(demand(0))} x2={x(1)} y2={y(demand(1))} stroke={hue(PULL_HUE)} strokeWidth={2} />
      <text x={x(0) + 2} y={y(1) - 5} fontSize={10} className="fill-current">
        {c("gravity")}
      </text>
      <text x={x(1)} y={TRICK.top - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("turn")}
      </text>
      <text x={x(2 / 3)} y={TRICK.base + 12} fontSize={10} textAnchor="middle" className="fill-current">
        ⅔
      </text>
      <line x1={x(0)} y1={TRICK.under} x2={x(1)} y2={TRICK.under} stroke="currentColor" />
      <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={x(1 / 3)} y1={TRICK.crest} x2={x(1 / 3)} y2={TRICK.under} stroke="currentColor" strokeDasharray="3 3" />
      <text x={x(0) + 2} y={TRICK.crest - 10} fontSize={10} className="fill-current">
        {c("bending")}
      </text>
      <text x={x(1 / 3)} y={TRICK.under + 13} fontSize={10} textAnchor="middle" className="fill-current">
        ⅓
      </text>
      <text x={x(0)} y={TRICK.under + 13} fontSize={10} className="fill-current">
        {c("foot")}
      </text>
      <text x={x(1)} y={TRICK.under + 13} fontSize={10} textAnchor="end" className="fill-current">
        {c("top")}
      </text>
    </svg>
  );
}
