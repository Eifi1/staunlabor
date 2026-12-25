/**
 * The drawings of the page of the wall with a gap: `WallView`, `HelpView`, `FaceView`, `LossView`.
 *
 * Apart from `thermalbridge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `thermalbridge-sections.tsx` the text below it. Every number drawn is the port's (`simulate/thermalbridge.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LEAF_M, losses, type Field, type Wall, type WallFigures } from "./simulate/thermalbridge";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where water settles and where the air has over 80 %: the caption names them blue and orange, so on both grounds. */
const WET = "#2f6fde";
const DAMP = "#e58a00";
const GAP_HUE = 6;
const THICKER_HUE = 5;
const CLOSED_HUE = 2;

/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 3.5,
  paintOrder: "stroke",
  strokeLinejoin: "round",
} as const;

/** The false colours from the air outside to the air in the room. The picture brings its own ground, so they are the same
 *  on a light page and a dark one; the lightness turns once, and the lines every 5 °C carry the order in grey. */
const RAMP = ["#1f3b8c", "#3f78bd", "#8fbfdd", "#e9e2c8", "#f2b35f", "#dd6b35", "#a92a24"] as const;
const BANDS = 28;

function colourAt(share: number): string {
  const at = Math.min(1, Math.max(0, share)) * (RAMP.length - 1);
  const k = Math.min(RAMP.length - 2, Math.floor(at));
  return lerpHex(RAMP[k], RAMP[k + 1], at - k);
}

/** The wall cut open, in the picture's units: the inner face, the strip's middle, units to the metre. */
const SCENE = { width: 560, height: 300, inner: 170, middle: 150, perM: 350 } as const;
/** The coldest place's label stays this near the middle, m. */
const LABEL_M = 0.36;

/** Each cell's middle, from the cells' sizes. */
function middles(sizes: readonly number[]): number[] {
  let start = 0;
  return sizes.map((size) => {
    const middle = start + size / 2;
    start += size;
    return middle;
  });
}

/** How deep in the wall one row has cooled to `level`, m: it gets colder all the way out (the engine's test holds that). */
function depthOf(level: number, places: readonly number[], row: readonly number[]): number {
  if (level >= row[0]) return 0;
  const next = row.findIndex((celsius) => celsius <= level);
  if (next < 0) return places[places.length - 1];
  const share = (row[next - 1] - level) / (row[next - 1] - row[next]);
  return places[next - 1] + share * (places[next] - places[next - 1]);
}

/** The line of one temperature through the whole cut, top to bottom, as points of the picture. */
function useIsotherm(shown: Field): (level: number) => string[] {
  const { inner, middle, perM } = SCENE;
  const across = middles(shown.across);
  const deep = shown.across.reduce((sum, size) => sum + size, 0);
  const places = [0, ...across, deep];
  const n = across.length;
  // The outer face carries on the line through the last two cells, both brick.
  const beyond = (deep - across[n - 1]) / (across[n - 1] - across[n - 2]);
  const rows = shown.celsius.map((row, j) => [
    shown.face_c[j],
    ...row,
    row[n - 1] + beyond * (row[n - 1] - row[n - 2]),
  ]);
  const heights = middles(shown.along);
  return (level) => {
    const x = rows.map((row) => (inner + perM * depthOf(level, places, row)).toFixed(1));
    const down = x.map((at, j) => `${at},${(middle + perM * heights[j]).toFixed(1)}`);
    const up = x.map((at, j) => `${at},${(middle - perM * heights[j]).toFixed(1)}`);
    return [...up.reverse(), ...down];
  };
}

/** The wall's temperatures as bands of colour, with a line every 5 °C. */
function Colours({ wall, shown }: { wall: Wall; shown: Field }) {
  const isotherm = useIsotherm(shown);
  const { inner, height } = SCENE;
  const span = wall.inside_c - wall.outside_c;
  const deep = shown.across.reduce((sum, size) => sum + size, 0) * SCENE.perM;
  const fives = Array.from({ length: 11 }, (_, k) => -25 + 5 * k).filter(
    (c) => c > wall.outside_c && c < wall.inside_c,
  );
  return (
    <g data-testid="colours">
      <rect x={inner} y={0} width={deep} height={height} fill={colourAt(0.5 / BANDS)} />
      {Array.from({ length: BANDS - 1 }, (_, k) => (
        <polygon
          key={k}
          points={`${inner},-400 ${isotherm(wall.outside_c + (span * (k + 1)) / BANDS).join(" ")} ${inner},700`}
          fill={colourAt((k + 1.5) / BANDS)}
        />
      ))}
      {fives.map((c) => (
        <polyline key={c} points={isotherm(c).join(" ")} fill="none" stroke="#ffffff" strokeOpacity={0.75} />
      ))}
    </g>
  );
}

/** The layers' borders and the strip's, over the colours. */
function Outlines({ wall }: { wall: Wall }) {
  const { inner, middle, perM, height } = SCENE;
  const wool = wall.wool_cm / 100;
  const outer = inner + (2 * LEAF_M + wool) * perM;
  const half = (wall.width_cm / 200) * perM;
  return (
    <g stroke="#1b1b1b" strokeOpacity={0.75} fill="none">
      {[0, LEAF_M, LEAF_M + wool, 2 * LEAF_M + wool].map((at, k) => (
        <line key={k} x1={inner + at * perM} x2={inner + at * perM} y1={0} y2={height} />
      ))}
      {wall.bridge !== "none" && (
        <rect
          data-testid="strip"
          x={inner}
          y={middle - half}
          width={outer - inner}
          height={2 * half}
          strokeWidth={1.5}
        />
      )}
    </g>
  );
}

/** A bar on the inner face wherever the room's air there is over 80 % (orange) or drops water (blue). */
function Damp({ shown, figures }: { shown: Field; figures: WallFigures }) {
  const { inner, middle, perM } = SCENE;
  const heights = middles(shown.along);
  return (
    <g data-testid="damp">
      {shown.along.map((size, j) => {
        const start = heights[j] - size / 2;
        const celsius = shown.face_c[j];
        if (celsius > figures.mould_c) return null;
        const fill = celsius <= figures.dew_c ? WET : DAMP;
        const tall = size * perM + 0.3;
        return (
          <g key={j} fill={fill}>
            <rect x={inner - 8} y={middle + start * perM} width={6} height={tall} />
            <rect x={inner - 8} y={middle - start * perM - tall} width={6} height={tall} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * The cut through the wall, its strip in the middle: the room on the left, the air outside on the right, between them the
 * temperatures as colours with a line every 5 °C, the layers' borders, the coldest place on the inner face with its
 * temperature, a bar where it is damp, and the colours' scale.
 */
export function WallView({ wall, shown, figures }: { wall: Wall; shown: Field; figures: WallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const p = (key: string) => t(`experiments.thermalbridge.scene.${key}`);
  const { width, height, inner, middle, perM } = SCENE;
  const outer = inner + (2 * LEAF_M + wall.wool_cm / 100) * perM;
  const degrees = (c: number, digits = 1) => `${formatNumber(c, digits, locale)} °C`;
  const bridged = wall.bridge !== "none";
  const cold = bridged ? shown.face_c.indexOf(Math.min(...shown.face_c)) : 0;
  const coldY = middle + perM * (cold === 0 ? 0 : Math.min(LABEL_M, middles(shown.along)[cold]));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.thermalbridge.view_wall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={`${id}-scale`}>
          {RAMP.map((colour, k) => (
            <stop key={colour} offset={k / (RAMP.length - 1)} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={inner} height={height} fill={colourAt(1)} fillOpacity={0.14} />
      <rect x={outer} y={0} width={width - outer} height={height} fill={colourAt(0)} fillOpacity={0.14} />
      <Colours wall={wall} shown={shown} />
      <Outlines wall={wall} />
      <Damp shown={shown} figures={figures} />
      <g fontSize={15} className="fill-current">
        <text x={12} y={24}>
          {p("room")}
        </text>
        <text x={12} y={43}>
          {degrees(wall.inside_c)}
        </text>
        <text x={width - 12} y={24} textAnchor="end">
          {p("outside")}
        </text>
        <text x={width - 12} y={43} textAnchor="end">
          {degrees(wall.outside_c)}
        </text>
        <text x={inner - 14} y={coldY + 6} textAnchor="end" fontSize={18} fontWeight={600} data-testid="coldest">
          {degrees(figures.coldest_c)}
        </text>
        {bridged && (
          <text x={outer + 10} y={middle + 5}>
            {p(`strip.${wall.bridge}`)}
          </text>
        )}
      </g>
      <rect x={432} y={258} width={116} height={10} fill={`url(#${id}-scale)`} />
      <g fontSize={12} className="fill-current">
        <text x={432} y={284}>
          {degrees(wall.outside_c, 0)}
        </text>
        <text x={548} y={284} textAnchor="end">
          {degrees(wall.inside_c, 0)}
        </text>
      </g>
    </svg>
  );
}

/** The three bars: where they start, the longest one's length, a bar's height and the step to the next. */
const BARS = { width: 360, height: 128, left: 10, long: 270, tall: 13, step: 41 } as const;

/** What helps: the heat as the wall stands, with 10 cm more wool, and with the wool going through without a gap. */
export function HelpView({ figures }: { figures: WallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "now", watts: figures.heat_w, fill: hue(GAP_HUE) },
    { key: "thicker", watts: figures.thicker_w, fill: hue(THICKER_HUE) },
    { key: "closed", watts: figures.closed_w, fill: hue(CLOSED_HUE) },
  ];
  const most = Math.max(...rows.map((row) => row.watts));
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.thermalbridge.view_help")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, watts, fill }, k) => {
        const y = 16 + k * BARS.step;
        const long = (BARS.long * watts) / most;
        return (
          <g key={key} fontSize={11} className="fill-current">
            <text x={BARS.left} y={y}>
              {t(`experiments.thermalbridge.help.${key}`)}
            </text>
            <rect x={BARS.left} y={y + 5} width={long} height={BARS.tall} fill={fill} />
            <text x={BARS.left + long + 6} y={y + 15.5} data-testid={`help-${key}`}>
              {formatNumber(watts, 1, locale)} W
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const FACE = { width: 360, height: 180, left: 36, right: 350, top: 20, base: 148 } as const;

/** The wall's inner face from half a storey under the strip to half a storey over it: how warm it is, and the two
 *  temperatures at which the room's air there has 80 % humidity and drops water. */
export function FaceView({ wall, shown, figures }: { wall: Wall; shown: Field; figures: WallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.thermalbridge.face.${key}`);
  const reach = shown.along.reduce((sum, size) => sum + size, 0);
  const low = Math.floor(Math.min(figures.dew_c, figures.coldest_c)) - 1;
  const high = Math.ceil(Math.max(wall.inside_c, figures.mould_c));
  const x = (m: number) => FACE.left + ((m + reach) / (2 * reach)) * (FACE.right - FACE.left);
  const y = (celsius: number) => FACE.base - ((celsius - low) / (high - low)) * (FACE.base - FACE.top);
  const at = middles(shown.along).map((m, j) => [m, y(shown.face_c[j]).toFixed(1)] as const);
  const points = [...at.map(([m, f]) => `${x(-m).toFixed(1)},${f}`).reverse(), ...at.map(([m, f]) => `${x(m)},${f}`)];
  const half = wall.width_cm / 200;
  const lines = [
    { key: "mould", celsius: figures.mould_c, stroke: DAMP },
    { key: "dew", celsius: figures.dew_c, stroke: WET },
  ];
  return (
    <svg
      viewBox={`0 0 ${FACE.width} ${FACE.height}`}
      role="img"
      aria-label={t("experiments.thermalbridge.view_face")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {wall.bridge !== "none" && (
        <rect
          x={x(-half)}
          y={FACE.top}
          width={x(half) - x(-half)}
          height={FACE.base - FACE.top}
          fill="currentColor"
          fillOpacity={0.15}
        />
      )}
      <path
        d={`M${FACE.left},${FACE.top} V${FACE.base} H${FACE.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {lines.map(({ key, celsius, stroke }) => (
        <line
          key={key}
          x1={FACE.left}
          x2={FACE.right}
          y1={y(celsius)}
          y2={y(celsius)}
          stroke={stroke}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      ))}
      <polyline points={points.join(" ")} fill="none" stroke={hue(GAP_HUE)} strokeWidth={2.2} />
      <g fontSize={9.5} className="fill-current">
        {lines.map(({ key, celsius }) => (
          <text key={key} x={FACE.left + 4} y={y(celsius) - 3} style={HALO}>
            {`${c(key)} ${formatNumber(celsius, 1, locale)} °C`}
          </text>
        ))}
        {[low, high].map((celsius) => (
          <text key={celsius} x={FACE.left - 4} y={y(celsius) + 3} textAnchor="end">
            {formatNumber(celsius, 0, locale)}
          </text>
        ))}
        <text x={6} y={11}>
          °C
        </text>
        {[-1, 0, 1].map((m) => (
          <text key={m} x={x(m)} y={FACE.base + 12} textAnchor="middle">
            {formatNumber(m, 0, locale)}
          </text>
        ))}
        <text x={(FACE.left + FACE.right) / 2} y={FACE.height - 6} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}

const LOSS = { width: 360, height: 196, left: 34, right: 350, top: 20, base: 164, watts: 100, wool: 40 } as const;
/** Where the two lines are worked out, cm of wool; the closed wall with the first of `SAME`, the open one with the last. */
const WOOLS = [2, 3, 4, 5, 7, 10, 13, 16, 20, 25, 30, 35, 40] as const;
const SAME = [10, 40] as const;

/** The trick: the storey's heat over the wool's thickness, with the page's strip and without one. */
export function LossView({ wall }: { wall: Wall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.thermalbridge.loss.${key}`);
  const pairs = losses(wall, WOOLS);
  const x = (wool: number) => LOSS.left + (wool / LOSS.wool) * (LOSS.right - LOSS.left);
  const y = (watts: number) => LOSS.base - (watts / LOSS.watts) * (LOSS.base - LOSS.top);
  const lines = [
    { key: "gap", which: 0, hueAt: GAP_HUE, label: 40, dot: SAME[1] },
    { key: "closed", which: 1, hueAt: CLOSED_HUE, label: 12.5, dot: SAME[0] },
  ] as const;
  const wattsOf = (wool: number, which: 0 | 1) => pairs[WOOLS.findIndex((at) => at === wool)][which];
  const same = y(wattsOf(SAME[0], 1));
  return (
    <svg
      viewBox={`0 0 ${LOSS.width} ${LOSS.height}`}
      role="img"
      aria-label={t("experiments.thermalbridge.view_loss")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${LOSS.left},${LOSS.top} V${LOSS.base} H${LOSS.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line x1={x(SAME[0])} x2={x(SAME[1])} y1={same} y2={same} stroke="currentColor" strokeDasharray="4 3" />
      {lines.map(({ key, which, hueAt, label, dot }) => (
        <g key={key}>
          <polyline
            points={WOOLS.map((wool, k) => `${x(wool).toFixed(1)},${y(pairs[k][which]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(hueAt)}
            strokeWidth={2.2}
          />
          <circle cx={x(dot)} cy={y(wattsOf(dot, which))} r={4} fill={hue(hueAt)} />
          <text x={LOSS.right} y={y(label)} textAnchor="end" fontSize={10} className="fill-current" style={HALO}>
            {c(key)}
          </text>
        </g>
      ))}
      <g fontSize={9.5} className="fill-current">
        {[0, 50, 100].map((watts) => (
          <text key={watts} x={LOSS.left - 4} y={y(watts) + 3} textAnchor="end">
            {formatNumber(watts, 0, locale)}
          </text>
        ))}
        <text x={6} y={11}>
          {c("watts")}
        </text>
        {[0, 10, 20, 30, 40].map((wool) => (
          <text key={wool} x={x(wool)} y={LOSS.base + 12} textAnchor="middle">
            {formatNumber(wool, 0, locale)}
          </text>
        ))}
        <text x={(LOSS.left + LOSS.right) / 2} y={LOSS.height - 6} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}
