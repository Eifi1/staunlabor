/**
 * The drawings of the page why geese fly in a wedge: `SceneView`, `SideChart`, `AirView`, `ShareChart`.
 *
 * Apart from `vformation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `vformation-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/vformation.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { air, LEAST_BEHIND_M, MOST_BEHIND_M, places, saving, type Flock } from "./simulate/vformation";
import { STAGE, VIEW_FRAME } from "./stage";

const RISE_HUE = 2;
const SINK_HUE = 1;
const FRONT_HUE = 4;
const f1 = (x: number) => x.toFixed(1);

/** The view from above in its own units: the room kept at the sides for the last geese's figures, above and below for heads
 *  and tails, the most units a metre gets, and the side of a cell of the air. */
const SCENE = { width: 560, height: 322, side: 54, ends: 42, most: 70, cell: 14 } as const;
/** From how strong an up or down draught on a cell takes the next darker shade, in shares of a goose's own downwash. */
const SHADES = [
  [0.05, 0.1],
  [0.15, 0.2],
  [0.4, 0.34],
  [1, 0.5],
] as const;

/** Where the geese lie on the drawing: units a metre, and every goose's middle. */
function layout(flock: Flock, roomGapM: number) {
  const at = places(flock);
  const sides = at.map(([, side]) => side);
  const [low, high] = [Math.min(...sides), Math.max(...sides)];
  const deep = at[at.length - 1][0] * flock.behind_m;
  const across = ((high - low) / 2) * (flock.span_m + roomGapM) + flock.span_m / 2;
  const perM = Math.min(SCENE.most, (SCENE.width / 2 - SCENE.side) / across, (SCENE.height - 2 * SCENE.ends) / deep);
  const step = flock.span_m + flock.gap_m;
  const top = (SCENE.height - deep * perM) / 2;
  return {
    perM,
    geese: at.map(([row, side]) => ({
      side,
      x: SCENE.width / 2 + (side - (low + high) / 2) * step * perM,
      y: top + row * flock.behind_m * perM,
    })),
  };
}

/** The air of all geese together on a grid, one path a shade: rising air first, then sinking air. */
function draughts(flock: Flock, { perM, geese }: ReturnType<typeof layout>): { up: string[]; down: string[] } {
  const up = SHADES.map(() => "");
  const down = SHADES.map(() => "");
  const { cell } = SCENE;
  for (let y = 0; y < SCENE.height; y += cell) {
    for (let x = 0; x < SCENE.width; x += cell) {
      const w = geese.reduce(
        (sum, g) => sum + air((y + cell / 2 - g.y) / perM, (x + cell / 2 - g.x) / perM, flock.span_m),
        0,
      );
      const shade = SHADES.filter(([from]) => Math.abs(w) >= from).length - 1;
      if (shade >= 0) (w > 0 ? up : down)[shade] += `M${x},${y}h${cell}v${cell}h${-cell}z`;
    }
  }
  return { up, down };
}

/** A goose from above, flying up the drawing, its span to scale; the wings' line through its middle. */
function Goose({ x, y, perM, spanM }: { x: number; y: number; perM: number; spanM: number }) {
  const h = spanM / 2;
  const wings = `M${-h},0.1 Q${-h * 0.5},-0.2 0,-0.14 Q${h * 0.5},-0.2 ${h},0.1 Q${h * 0.5},0.06 0,0.16 Q${-h * 0.5},0.06 ${-h},0.1 Z`;
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) scale(${perM.toFixed(2)})`} className="fill-current text-primary">
      <path d={wings} />
      <ellipse cx={0} cy={0.08} rx={0.1} ry={0.32} />
      <path d="M-0.035,-0.15 L-0.03,-0.42 L0.03,-0.42 L0.035,-0.15 Z" />
      <ellipse cx={0} cy={-0.44} rx={0.045} ry={0.07} />
    </g>
  );
}

/** What the two colours of the air mean, in the corner a wedge leaves free. */
function AirLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    ["rising", RISE_HUE],
    ["sinking", SINK_HUE],
  ] as const;
  return (
    <g>
      {rows.map(([key, colour], k) => (
        <g key={key}>
          <rect x={SCENE.width - 22} y={9 + 18 * k} width={12} height={12} fill={hue(colour)} fillOpacity={0.5} />
          <text x={SCENE.width - 28} y={19 + 18 * k} fontSize={12} textAnchor="end" className="fill-current">
            {t(`experiments.vformation.scene.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The geese from above, flying up the drawing, to scale, the air of all of them in two colours and four shades, and at each
 * goose's outer wing tip the share of its induced drag the others spare it.
 */
export function SceneView({
  flock,
  savings,
  roomGapM = flock.gap_m,
}: {
  flock: Flock;
  savings: number[];
  /** The gap the drawing keeps room for, so a moving wedge does not change its scale. */
  roomGapM?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { geese: count, gap_m, behind_m, span_m } = flock;
  const { placed, shades } = useMemo(() => {
    const wedge = { geese: count, gap_m, behind_m, span_m };
    const found = layout(wedge, roomGapM);
    return { placed: found, shades: draughts(wedge, found) };
  }, [count, gap_m, behind_m, span_m, roomGapM]);
  const { perM, geese } = placed;
  const tip = (span_m / 2) * perM + 4;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.vformation.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SHADES.map(([from, opacity], k) => (
        <g key={from} fillOpacity={opacity}>
          <path d={shades.up[k]} fill={hue(RISE_HUE)} />
          <path d={shades.down[k]} fill={hue(SINK_HUE)} />
        </g>
      ))}
      {geese.map(({ x, y }, k) => (
        <Goose key={k} x={x} y={y} perM={perM} spanM={span_m} />
      ))}
      {geese.map(({ x, y, side }, k) => (
        <text
          key={k}
          x={side < 0 ? x - tip : x + tip}
          y={y - 4}
          fontSize={13}
          fontWeight={600}
          textAnchor={side < 0 ? "end" : "start"}
          className="fill-current text-primary"
        >
          {`${formatNumber(100 * savings[k], 0, locale)} %`}
        </text>
      ))}
      <g>
        <line x1={12} y1={26} x2={12 + perM} y2={26} stroke="currentColor" strokeWidth={2} />
        <text x={12} y={19} fontSize={12} className="fill-current">
          {`${formatNumber(1, 0, locale)} m`}
        </text>
      </g>
      <AirLegend />
    </svg>
  );
}

/** The chart over the gap, in its own units; its ends in cm and per cent, and the median gap of the filmed Canada geese. */
const SIDE_CHART = { width: 360, height: 210, left: 44, right: 348, top: 28, base: 164 } as const;
const GAPS_CM = { from: -60, to: 150 } as const;
const SHARES = { from: -100, to: 80 } as const;
const MEDIAN_GAP_CM = 19.8;

/**
 * What the second of two geese is spared over the gap between the wing tips, at the distance and span set: the best place a
 * little inside the tip, the loss behind the first goose's body; the dot is the gap set, held at the chart's edge beyond it.
 */
export function SideChart({ flock, rear }: { flock: Flock; rear: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = SIDE_CHART;
  const { behind_m, span_m, gap_m } = flock;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const x = (cm: number) => left + ((cm - GAPS_CM.from) / (GAPS_CM.to - GAPS_CM.from)) * (right - left);
  const y = (percent: number) => base - ((percent - SHARES.from) / (SHARES.to - SHARES.from)) * (base - top);
  const curve = useMemo(
    () =>
      Array.from({ length: 106 }, (_, k) => GAPS_CM.from + 2 * k).map(
        (cm) => [cm, 100 * saving(behind_m, span_m + cm / 100, span_m)] as const,
      ),
    [behind_m, span_m],
  );
  const c = (key: string, o?: Record<string, string>) => t(`experiments.vformation.chart.${key}`, o);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${SIDE_CHART.width} ${SIDE_CHART.height}`}
      role="img"
      aria-label={t("experiments.vformation.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-100, -50, 0, 50].map((percent) => (
        <g key={percent}>
          <line
            x1={left}
            y1={y(percent)}
            x2={right}
            y2={y(percent)}
            stroke="currentColor"
            strokeOpacity={percent === 0 ? 1 : 0.2}
          />
          <text x={left - 5} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(percent, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[-50, 0, 50, 100, 150].map((cm) => (
        <text key={cm} x={x(cm)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <line
        x1={x(MEDIAN_GAP_CM)}
        y1={top}
        x2={x(MEDIAN_GAP_CM)}
        y2={base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={x(MEDIAN_GAP_CM) + 6} y={y(-68)} fontSize={11} className="fill-current">
        {c("measured", { cm: formatNumber(MEDIAN_GAP_CM, 1, locale) })}
      </text>
      <polyline
        points={curve
          .filter(([, percent]) => percent >= SHARES.from)
          .map(([cm, percent]) => `${f1(x(cm))},${f1(y(percent))}`)
          .join(" ")}
        fill="none"
        stroke={hue(RISE_HUE)}
        strokeWidth={2.2}
      />
      <circle
        cx={x(clamp(100 * gap_m, GAPS_CM.from, GAPS_CM.to))}
        cy={y(clamp(100 * rear, SHARES.from, SHARES.to))}
        r={5}
        fill={hue(RISE_HUE)}
      />
      <text x={10} y={16} fontSize={11} className="fill-current">
        {c("axis")}
      </text>
      <text
        x={(left + right) / 2}
        y={SIDE_CHART.height - 10}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("foot")}
      </text>
    </svg>
  );
}

/** The view along the flight in its own units: where the first goose's middle lies, units a metre and a unit of downwash,
 *  the height of the wings, and how strong a draught is drawn at most. */
const AIR = { width: 360, height: 190, middle: 96, perM: 80, perW: 32, wings: 92, most: 2 } as const;

/** The trick: the air where the second goose flies, seen from behind, as arrows; the first goose's wing pale, the second's dark. */
export function AirView({ flock }: { flock: Flock }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { middle, perM, perW, wings, most } = AIR;
  const { behind_m, span_m, gap_m } = flock;
  const second = middle + (span_m + gap_m) * perM;
  const half = (span_m / 2) * perM;
  const arrows = Array.from({ length: 29 }, (_, k) => 12 + 12 * k).map((x) => {
    const w = air(behind_m, (x - middle) / perM, span_m);
    return { x, up: w > 0, length: Math.min(most, Math.abs(w)) * perW };
  });
  const wing = (x: number) =>
    `M${x - half},${wings} Q${x - half / 2},${wings - 7} ${x},${wings} Q${x + half / 2},${wings - 7} ${x + half},${wings}`;
  return (
    <svg
      viewBox={`0 0 ${AIR.width} ${AIR.height}`}
      role="img"
      aria-label={t("experiments.vformation.view_air")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {arrows.map(({ x, up, length }) => {
        const end = up ? wings - length : wings + length;
        const back = up ? 5 : -5;
        return (
          <g key={x} stroke={hue(up ? RISE_HUE : SINK_HUE)} strokeWidth={2} fill="none">
            <line x1={x} y1={wings} x2={x} y2={end} />
            {length > 5 && <path d={`M${x - 3.5},${f1(end + back)} L${x},${f1(end)} L${x + 3.5},${f1(end + back)}`} />}
          </g>
        );
      })}
      <g stroke="currentColor" fill="none" strokeLinecap="round">
        <path d={wing(middle)} strokeWidth={4} strokeOpacity={0.45} />
        <path d={wing(second)} strokeWidth={5} className="text-primary" />
      </g>
      <text x={middle} y={wings - 16} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.vformation.air.first")}
      </text>
      <text x={second} y={wings + 24} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.vformation.air.second")}
      </text>
    </svg>
  );
}

/** The chart over the distance behind, in its own units; its top in per cent. */
const SHARE_CHART = { width: 360, height: 200, left: 44, right: 348, top: 28, base: 156, most: 36 } as const;
/** Where along the distance the two curves' words stand, metres. */
const WORDS_AT_M = 2.4;

/** The trick's second drawing: what each of two geese is spared over how far one flies behind the other, and both together,
 *  which stays the same. */
export function ShareChart({ flock }: { flock: Flock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most } = SHARE_CHART;
  const { span_m, gap_m } = flock;
  const x = (m: number) => left + ((m - LEAST_BEHIND_M) / (MOST_BEHIND_M - LEAST_BEHIND_M)) * (right - left);
  const y = (percent: number) => base - (percent / most) * (base - top);
  const rear = (m: number) => 100 * saving(m, span_m + gap_m, span_m);
  const front = (m: number) => 100 * saving(-m, span_m + gap_m, span_m);
  const line = (of: (m: number) => number) =>
    Array.from({ length: 56 }, (_, k) => LEAST_BEHIND_M + 0.1 * k)
      .map((m) => `${f1(x(m))},${f1(y(of(m)))}`)
      .join(" ");
  const together = y(rear(1) + front(1));
  const s = (key: string) => t(`experiments.vformation.share.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${SHARE_CHART.width} ${SHARE_CHART.height}`}
      role="img"
      aria-label={t("experiments.vformation.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 10, 20, 30].map((percent) => (
        <g key={percent}>
          <line
            x1={left}
            y1={y(percent)}
            x2={right}
            y2={y(percent)}
            stroke="currentColor"
            strokeOpacity={percent === 0 ? 1 : 0.2}
          />
          <text x={left - 5} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(percent, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[1, 2, 3, 4, 5, 6].map((m) => (
        <text key={m} x={x(m)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <line
        x1={left}
        y1={together}
        x2={right}
        y2={together}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline points={line(rear)} fill="none" stroke={hue(RISE_HUE)} strokeWidth={2.2} />
      <polyline points={line(front)} fill="none" stroke={hue(FRONT_HUE)} strokeWidth={2.2} />
      <text x={left + 6} y={together - 6} fontSize={11} className="fill-current">
        {s("together")}
      </text>
      <text x={x(WORDS_AT_M)} y={y(rear(WORDS_AT_M)) + 20} fontSize={11} className="fill-current">
        {s("rear")}
      </text>
      <text x={x(WORDS_AT_M)} y={y(front(WORDS_AT_M)) - 8} fontSize={11} className="fill-current">
        {s("front")}
      </text>
      <text x={10} y={15} fontSize={11} className="fill-current">
        {s("axis")}
      </text>
      <text
        x={(left + right) / 2}
        y={SHARE_CHART.height - 10}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {s("foot")}
      </text>
    </svg>
  );
}
