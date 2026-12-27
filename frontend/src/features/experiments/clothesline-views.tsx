/**
 * The drawings of the clothes line's page: `LineView`, `CloseView`, `PullChart`, `TrianglesView`, and how a length and a
 * force are written.
 *
 * Apart from `clothesline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `clothesline-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/clothesline.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { givenN, pullN, type ClotheslineFigures, type Line } from "./simulate/clothesline";
import { STAGE, VIEW_FRAME } from "./stage";

/** What is stretched: a clothes line with a towel, or a slackline with somebody on it. */
export type Kind = "line" | "slack";

const NBSP = "\u00a0";

interface Parts {
  value: number;
  digits: number;
  unit: string;
}

/** Metres in the unit that suits them, down to hundredths of a millimetre. */
export function lengthParts(metres: number): Parts {
  const mm = 1000 * metres;
  if (mm < 1) return { value: mm, digits: 2, unit: "mm" };
  if (mm < 10) return { value: mm, digits: 1, unit: "mm" };
  if (metres < 1) return { value: 100 * metres, digits: 1, unit: "cm" };
  return { value: metres, digits: 2, unit: "m" };
}

export function lengthText(metres: number, locale: string): string {
  const { value, digits, unit } = lengthParts(metres);
  return `${formatNumber(value, digits, locale)}${NBSP}${unit}`;
}

export function forceText(newtons: number, locale: string): string {
  return `${formatNumber(newtons, 0, locale)}${NBSP}N`;
}

/** The scene in its own units: the posts, how high each kind of line is tied, the ground. */
const SCENE = { width: 520, height: 280, left: 40, wide: 440, ground: 262 } as const;
const LEVEL: Readonly<Record<Kind, number>> = { line: 62, slack: 156 };
/** A towel and somebody on the line, m. */
const TOWEL = { wide: 0.5, long: 0.7 } as const;
const TALL_M = 1.75;

/** The line from post to post through its lowest point, `depth` under its ends. Each half is a parabola: straight but for the
 *  line's own weight, whose share of the weight in the middle is `own`. */
function hanging(level: number, depth: number, own: number): string {
  const [left, middle, right] = [SCENE.left, SCENE.left + SCENE.wide / 2, SCENE.left + SCENE.wide];
  const bend = level + (depth * (1 + own)) / 2;
  const low = (level + depth).toFixed(2);
  return (
    `M${left},${level} Q${(left + middle) / 2},${bend.toFixed(2)} ${middle},${low} ` +
    `Q${(middle + right) / 2},${bend.toFixed(2)} ${right},${level}`
  );
}
/** The line's own share of what hangs in the middle: what is left besides the load. */
const ownShare = (line: Line) => {
  const own = (line.own_kg_m * line.span_m) / 2;
  return own / (own + line.load_kg);
};

/** Somebody standing with the feet at the drawing's origin and the arms out, `tall` high. */
function Walker({ tall }: { tall: number }) {
  return (
    <g data-testid="load" fill="none" stroke="currentColor" strokeWidth={0.06 * tall} strokeLinecap="round">
      <circle cx={0} cy={-0.92 * tall} r={0.07 * tall} fill="currentColor" stroke="none" />
      <path d={`M0,${-0.8 * tall} V${-0.46 * tall} L${-0.05 * tall},0 M0,${-0.46 * tall} L${0.06 * tall},0`} />
      <path d={`M${-0.36 * tall},${-0.84 * tall} L0,${-0.77 * tall} L${0.36 * tall},${-0.86 * tall}`} />
    </g>
  );
}

/** The line between its posts, span and sag to one scale, with what hangs on it; dashed the straight way across. */
export function LineView({ line, shown, kind }: { line: Line; shown: ClotheslineFigures; kind: Kind }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = SCENE.wide / line.span_m;
  const level = LEVEL[kind];
  const depth = scale * shown.sag_m;
  const middle = SCENE.left + SCENE.wide / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.clothesline.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.width / 2} y={24} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.clothesline.scene.sizes", {
          sag: lengthText(shown.sag_m, locale),
          pull: forceText(shown.pull_n, locale),
        })}
      </text>
      <path d={`M12,${SCENE.ground} H${SCENE.width - 12}`} stroke="currentColor" strokeWidth={1.5} />
      {[SCENE.left, SCENE.left + SCENE.wide].map((x) => (
        <path key={x} d={`M${x},${level - 6} V${SCENE.ground}`} stroke="currentColor" strokeWidth={6} />
      ))}
      <path
        d={`M${SCENE.left},${level} h${SCENE.wide}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 5"
      />
      {kind === "line" && line.load_kg > 0 && (
        <rect
          data-testid="load"
          x={middle - (scale * TOWEL.wide) / 2}
          y={level + depth}
          width={scale * TOWEL.wide}
          height={scale * TOWEL.long}
          rx={2}
          fill={hue(1)}
          fillOpacity={0.55}
          stroke={hue(1)}
        />
      )}
      <path
        data-testid="line"
        d={hanging(level, depth, ownShare(line))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={kind === "slack" ? 4 : 2.5}
      />
      {kind === "slack" && line.load_kg > 0 && (
        <g transform={`translate(${middle} ${level + depth - 2})`}>
          <Walker tall={scale * TALL_M} />
        </g>
      )}
    </svg>
  );
}

/** The magnified line in its own units: the straight way's height, the most room under it. */
const CLOSE = { height: 176, level: 50, deep: 90 } as const;
const MAGNIFY = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000];

/** The same line, its sag magnified by a round number until it is seen. */
export function CloseView({ line, shown }: { line: Line; shown: ClotheslineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.clothesline.scene.${key}`, values);
  const drawn = (SCENE.wide / line.span_m) * shown.sag_m;
  const times = MAGNIFY.filter((m) => m * drawn <= CLOSE.deep).at(-1) ?? 1;
  const depth = times * drawn;
  const middle = SCENE.left + SCENE.wide / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.clothesline.view_close")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={middle} y={26} fontSize={15} textAnchor="middle" className="fill-current">
        {times === 1 ? s("to_scale") : s("magnified", { times: formatNumber(times, 0, locale) })}
      </text>
      <path
        d={`M${SCENE.left},${CLOSE.level} h${SCENE.wide}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 5"
      />
      <path d={`M${middle},${CLOSE.level} v${depth.toFixed(2)}`} stroke="currentColor" strokeWidth={1.5} />
      <path d={hanging(CLOSE.level, depth, ownShare(line))} fill="none" stroke={hue(0)} strokeWidth={3} />
      {[SCENE.left, SCENE.left + SCENE.wide].map((x) => (
        <circle key={x} cx={x} cy={CLOSE.level} r={5} fill="currentColor" />
      ))}
      <text x={middle} y={CLOSE.level + depth + 24} fontSize={15} textAnchor="middle" className="fill-current">
        {s("sag", { sag: lengthText(shown.sag_m, locale) })}
      </text>
    </svg>
  );
}

/** The chart in its own units: the sag along, the pull up. */
const CHART = { width: 340, height: 236, left: 54, right: 326, top: 30, base: 184 } as const;
const SAMPLES = 60;

/** The next round number up: 1, 2 or 5 and its tens. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5].find((m) => m * ten >= value) ?? 10) * ten;
}

/** What the line must pull with to carry its load, and what it pulls with when stretched so far, over the sag. */
export function PullChart({ line, shown }: { line: Line; shown: ClotheslineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.clothesline.chart.${key}`, values);
  const sagTo = roundUp(2 * shown.sag_m);
  const pullTo = roundUp(1.8 * shown.pull_n);
  const [unit, per] = sagTo >= 1 ? ["m", 1] : sagTo >= 0.01 ? ["cm", 100] : ["mm", 1000];
  const x = (sag: number) => CHART.left + (sag / sagTo) * (CHART.right - CHART.left);
  const y = (pull: number) => CHART.base - (pull / pullTo) * (CHART.base - CHART.top);
  const curve = (pullAt: (sag: number) => number, from: number) =>
    Array.from({ length: SAMPLES + 1 }, (_, k) => from + ((sagTo - from) * k) / SAMPLES)
      .map((sag) => [sag, pullAt(sag)])
      .filter(([, pull]) => pull <= pullTo)
      .map(([sag, pull], k) => `${k ? "L" : "M"}${x(sag).toFixed(2)},${y(pull).toFixed(2)}`)
      .join(" ");
  // The needed pull leaves the chart at its top about where F·L/(4s) reaches it.
  const first = (shown.weight_n * line.span_m) / (4 * pullTo);
  const digits = (top: number) => (top < 1 ? 2 : top < 2 || top === 5 ? 1 : 0);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.clothesline.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {c("pull")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path
        d={curve((sag) => pullN(shown.weight_n, line.span_m, sag), Math.min(first * 1.001, sagTo / 2))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      <path
        d={curve((sag) => givenN(line.span_m, line.tight_n, line.stiff_n, sag), 0)}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <circle cx={x(shown.sag_m)} cy={y(shown.pull_n)} r={5} fill={hue(0)} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <g key={share} fontSize={12} className="fill-current">
          <text x={CHART.left - 6} y={y(share * pullTo) + 4} textAnchor="end">
            {formatNumber(share * pullTo, share === 0.5 ? digits(pullTo) : 0, locale)}
          </text>
          <text x={x(share * sagTo)} y={CHART.base + 17} textAnchor={share === 1 ? "end" : "middle"}>
            {formatNumber(share * sagTo * per, share === 0 ? 0 : digits(sagTo * per), locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {c("sag", { unit })}
      </text>
    </svg>
  );
}

/** Three sags of a line of 5 m, each half of the one before, m. */
const SAGS = [1, 0.5, 0.25] as const;
const TRIANGLES = { width: 340, height: 212, left: 20, row: 70, half: 26, span: 5 } as const;

/** The pull taken apart at three sags: half the weight upright, always as high, and the pull along the line, ever longer. */
export function TrianglesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TRIANGLES.width} ${TRIANGLES.height}`}
      role="img"
      aria-label={t("experiments.clothesline.view_triangles")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SAGS.map((sag, k) => {
        const top = 18 + k * TRIANGLES.row;
        const base = top + 10 + TRIANGLES.half;
        const far = TRIANGLES.left + (TRIANGLES.half * TRIANGLES.span) / 2 / sag;
        return (
          <g key={sag}>
            <text x={TRIANGLES.left} y={top} fontSize={12} className="fill-current">
              {t("experiments.clothesline.scene.triangle", {
                sag: `${formatNumber(100 * sag, 0, locale)}${NBSP}cm`,
                times: formatNumber(pullN(1, TRIANGLES.span, sag), 1, locale),
              })}
            </text>
            <path d={`M${TRIANGLES.left},${base} H${far}`} stroke="currentColor" strokeDasharray="3 4" />
            <path d={`M${far},${base} v${-TRIANGLES.half}`} stroke={hue(2)} strokeWidth={4} />
            <path
              d={`M${TRIANGLES.left},${base} L${far},${base - TRIANGLES.half}`}
              stroke={hue(0)}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
