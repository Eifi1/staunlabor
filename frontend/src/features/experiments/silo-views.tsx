/**
 * The drawings of the page of "More grain, but no more pressure below":
 * `SiloView`, `FillChart`, `LayersView`, `BoxChart`.
 *
 * `silo-page.tsx` holds the state and the play, `silo-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/silo.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOX_RUN,
  boxFloorKg,
  floorPa,
  heldShare,
  MOST_HEIGHT_M,
  waterPa,
  type Silo,
  type SiloFigures,
} from "./simulate/silo";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const GRAIN_HUE = 3;
/** How high the drawn walls are, m: the first that holds the height set. */
const WALLS_M = [3, 6, 12, 25, MOST_HEIGHT_M] as const;

const wallFor = (heightM: number): number => WALLS_M.find((wall) => heightM <= wall) ?? MOST_HEIGHT_M;

// ── the two silos ────────────────────────────────────────────────────────────

/** The scene in its own units: the two silos' middles, the wall's top and foot, half a silo's width at naught and
 *  for each metre, how wide the greatest pressure is drawn. */
const SCENE = { width: 480, height: 348, wheat: 122, water: 358, top: 34, foot: 234, half: 16, perM: 3, press: 56 };

/** One silo: its filling, the pressure on both walls and the floor as filled shapes, and what they come to. */
function Vessel({
  middle,
  half,
  level,
  wide,
  floor,
  hue,
  fill,
  lines,
}: {
  middle: number;
  half: number;
  /** The filling's surface. */
  level: number;
  /** How wide the sideways pressure is drawn, from the surface to the foot in equal steps. */
  wide: readonly number[];
  /** How deep the pressure on the floor is drawn. */
  floor: number;
  hue: string;
  fill: string;
  lines: readonly string[];
}) {
  const { top, foot } = SCENE;
  const at = (k: number) => level + ((foot - level) * k) / (wide.length - 1);
  const shape = (sign: 1 | -1) => {
    const wall = middle + sign * (half + 2);
    const edge = wide.map((w, k) => `L${(wall + sign * w).toFixed(1)},${at(k).toFixed(1)}`).join(" ");
    return `M${wall},${level.toFixed(1)} ${edge} L${wall},${foot} Z`;
  };
  return (
    <g>
      <rect x={middle - half} y={level} width={2 * half} height={foot - level} fill={fill} />
      <path d={`${shape(1)} ${shape(-1)}`} fill={hue} fillOpacity={0.75} />
      <rect x={middle - half} y={foot + 2} width={2 * half} height={floor} fill={hue} fillOpacity={0.75} />
      <path
        d={`M${middle - half},${top} V${foot} H${middle + half} V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={middle} y={20} fontSize={13} fontWeight={600}>
          {lines[0]}
        </text>
        {lines.slice(1).map((line, k) => (
          <text key={k} x={middle} y={SCENE.foot + 74 + 16 * k}>
            {line}
          </text>
        ))}
      </g>
    </g>
  );
}

/**
 * Two silos of one size, wheat in the left, water in the right, filled to the same height: outside each wall how hard
 * the filling presses on it at every depth, under the floor how hard on the floor, all to one scale; below, the
 * pressures and who carries how much. `silo` is as full as it is now, `full` how high it is to be filled.
 */
export function SiloView({ silo, shown, full }: { silo: Silo; shown: SiloFigures; full: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.silo.scene.${key}`, o);
  const { foot, top } = SCENE;
  const half = SCENE.half + SCENE.perM * silo.diameter_m;
  const level = foot - ((foot - top) * silo.height_m) / wallFor(full);
  // The most water at the height set: the widest shape there is.
  const scale = full > 0 ? SCENE.press / waterPa(full) : 0;
  const steps = Array.from({ length: 25 }, (_, k) => (silo.height_m * k) / 24);
  const kpa = (pa: number) => formatNumber(pa / 1000, 0, locale);
  const tonnes = (mass: number) => formatSig(mass, locale, 3);
  const height = formatNumber(silo.height_m, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.silo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern id="silo-grain" width={7} height={7} patternUnits="userSpaceOnUse">
          <rect width={7} height={7} fill={hue(GRAIN_HUE)} fillOpacity={0.2} />
          <circle cx={1.8} cy={1.8} r={1.3} fill={hue(GRAIN_HUE)} fillOpacity={0.7} />
          <circle cx={5.3} cy={5.3} r={1.3} fill={hue(GRAIN_HUE)} fillOpacity={0.7} />
        </pattern>
        <pattern id="silo-water" width={8} height={8} patternUnits="userSpaceOnUse">
          <rect width={8} height={8} fill={hue(WATER_HUE)} fillOpacity={0.25} />
        </pattern>
      </defs>
      <Vessel
        middle={SCENE.wheat}
        half={half}
        level={level}
        wide={steps.map((x) => scale * silo.side * floorPa(silo, x))}
        floor={scale * shown.floor_pa}
        hue={hue(GRAIN_HUE)}
        fill="url(#silo-grain)"
        lines={[
          p("wheat", { height }),
          p("floor", { kpa: kpa(shown.floor_pa) }),
          p("side", { kpa: kpa(shown.side_pa) }),
          p("carry", { floor: tonnes(shown.floor_t), wall: tonnes(shown.wall_t) }),
        ]}
      />
      <Vessel
        middle={SCENE.water}
        half={half}
        level={level}
        wide={steps.map((x) => scale * waterPa(x))}
        floor={scale * shown.water_pa}
        hue={hue(WATER_HUE)}
        fill="url(#silo-water)"
        lines={[
          p("water", { height }),
          p("floor", { kpa: kpa(shown.water_pa) }),
          p("side", { kpa: kpa(shown.water_pa) }),
          p("carry", { floor: tonnes(shown.water_t), wall: "0" }),
        ]}
      />
    </svg>
  );
}

// ── the pressure while filling ───────────────────────────────────────────────

const CHART = { width: 340, height: 190, left: 38, right: 326, top: 24, base: 156 };

/** The pressure on the floor over the height filled: water a straight line that leaves the chart, wheat a curve that
 *  flattens out, its limit dashed, a dot at the height set. */
export function FillChart({ silo, shown }: { silo: Silo; shown: SiloFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.silo.chart.${key}`);
  const span = wallFor(silo.height_m);
  const limit = shown.reach_m === null ? null : floorPa(silo, 40 * shown.reach_m);
  const most = limit === null ? waterPa(span) : Math.min(waterPa(span), 2.5 * limit);
  const x = (m: number) => CHART.left + ((CHART.right - CHART.left) * m) / span;
  const y = (pa: number) => CHART.base - ((CHART.base - CHART.top) * pa) / most;
  const curve = Array.from({ length: 81 }, (_, k) => (span * k) / 80)
    .map((m) => `${x(m).toFixed(1)},${y(floorPa(silo, m)).toFixed(1)}`)
    .join(" ");
  // Where water's line meets the chart's top or its right edge.
  const out = Math.min(span, (span * most) / waterPa(span));
  const steep = out < 0.7 * span;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.silo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {limit !== null && limit < most && (
        <line
          x1={CHART.left}
          x2={CHART.right}
          y1={y(limit)}
          y2={y(limit)}
          stroke={hue(GRAIN_HUE)}
          strokeDasharray="4 3"
        />
      )}
      <line x1={x(0)} y1={y(0)} x2={x(out)} y2={y(waterPa(out))} stroke={hue(WATER_HUE)} strokeWidth={2} />
      <polyline points={curve} fill="none" stroke={hue(GRAIN_HUE)} strokeWidth={2.5} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <circle
        cx={x(silo.height_m)}
        cy={y(shown.floor_pa)}
        r={5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={x(out) + (steep ? 6 : -8)} y={CHART.top + (steep ? 10 : 2)} textAnchor={steep ? "start" : "end"}>
          {c("water")}
        </text>
        <text x={CHART.right - 4} y={Math.min(CHART.base - 6, y(floorPa(silo, 0.8 * span)) + 16)} textAnchor="end">
          {c("wheat")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 4} y={y(part * most) + 3} textAnchor="end">
            {formatSig((part * most) / 1000, locale, 2)}
          </text>
        ))}
        {[0, 0.5, 1].map((part) => (
          <text
            key={part}
            x={x(part * span)}
            y={CHART.base + 13}
            textAnchor={part === 0 ? "start" : part === 1 ? "end" : "middle"}
          >
            {formatNumber(part * span, 1, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick: three layers ──────────────────────────────────────────────────

const LAYERS = { width: 340, left: 78, right: 326, top: 30, row: 34, thick: 20 };
/** How deep the three layers lie, m. */
const DEPTHS_M = [1, 5, 25] as const;

/** Three equally heavy layers of wheat: the part of each one's weight the wall holds, filled, and the rest that is
 *  passed on downwards. */
export function LayersView({ silo }: { silo: Silo }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.silo.layers.${key}`, o);
  const wide = LAYERS.right - LAYERS.left;
  return (
    <svg
      viewBox={`0 0 ${LAYERS.width} ${LAYERS.top + LAYERS.row * DEPTHS_M.length}`}
      role="img"
      aria-label={t("experiments.silo.view_layers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        <text x={LAYERS.left} y={16}>
          {c("wall")}
        </text>
        <text x={LAYERS.right} y={16} textAnchor="end">
          {c("down")}
        </text>
      </g>
      {DEPTHS_M.map((depth, k) => {
        const held = heldShare(silo, depth);
        const y = LAYERS.top + k * LAYERS.row;
        return (
          <g key={depth}>
            <rect x={LAYERS.left} y={y} width={wide} height={LAYERS.thick} fill="none" stroke="currentColor" />
            <rect x={LAYERS.left} y={y} width={wide * held} height={LAYERS.thick} fill={hue(GRAIN_HUE)} />
            <text x={6} y={y + 9} fontSize={10} className="fill-current">
              {c("depth", { depth: formatNumber(depth, 0, locale) })}
            </text>
            <text x={6} y={y + 21} fontSize={10} fontWeight={600} className="fill-current">
              {`${formatNumber(100 * held, 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Janssen's cell ───────────────────────────────────────────────────────────

const BOX = { width: 340, height: 200, left: 34, right: 326, top: 24, base: 166, corn: 400, floor: 80 };

/** Janssen's weighings: the load on the floor of his 40 cm cell over the corn poured in, his law through them, and
 *  dashed what a liquid's floor would carry. */
export function BoxChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.silo.box.${key}`);
  const x = (kg: number) => BOX.left + ((BOX.right - BOX.left) * kg) / BOX.corn;
  const y = (kg: number) => BOX.base - ((BOX.base - BOX.top) * kg) / BOX.floor;
  const curve = Array.from({ length: 81 }, (_, k) => (BOX.corn * k) / 80)
    .map((kg) => `${x(kg).toFixed(1)},${y(boxFloorKg(kg)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.silo.view_box")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(BOX.floor)}
        y2={y(BOX.floor)}
        stroke={hue(WATER_HUE)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <polyline points={curve} fill="none" stroke={hue(GRAIN_HUE)} strokeWidth={2.5} />
      <path d={`M${BOX.left},${BOX.top} V${BOX.base} H${BOX.right}`} fill="none" stroke="currentColor" />
      {BOX_RUN.map(([corn, floor]) => (
        <circle key={corn} cx={x(corn)} cy={y(floor)} r={3.5} fill="currentColor" />
      ))}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={BOX.right} y={BOX.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={x(BOX.floor) + 6} y={BOX.top + 8}>
          {c("liquid")}
        </text>
        <text x={BOX.right - 4} y={y(50)} textAnchor="end">
          {c("wheat")}
        </text>
        {[0, 40, 80].map((kg) => (
          <text key={kg} x={BOX.left - 4} y={y(kg) + 3} textAnchor="end">
            {formatNumber(kg, 0, locale)}
          </text>
        ))}
        {[0, 200, 400].map((kg) => (
          <text
            key={kg}
            x={x(kg)}
            y={BOX.base + 13}
            textAnchor={kg === 0 ? "start" : kg === BOX.corn ? "end" : "middle"}
          >
            {formatNumber(kg, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
