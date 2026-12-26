/**
 * The drawings of the clove hitch's page: `HitchView`, `TensionBars`, `HoldChart`, and how a force is written.
 *
 * Apart from `knothold-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `knothold-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/knothold.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FRICTION, threshold, type KnotholdFigures, type Setup } from "./simulate/knothold";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A force as the page writes it: tenths below 10 N, whole newtons from there and at naught. */
export function forceText(newtons: number, locale: string): string {
  return `${formatNumber(newtons, newtons > 0 && newtons < 9.95 ? 1 : 0, locale)}${NBSP}N`;
}

/** The scene in its own units: the post's middle, its edges, the free end's top and the weight. */
const SCENE = { width: 360, height: 304, x: 180, y: 145, top: 90, base: 200, end: 46, weight: 236 } as const;
/** How thick the rope is drawn at the least and at the most: between them, to scale with the post. */
const ROPE = { least: 2.5, most: 22 } as const;
/** How far the free end is drawn in, and the weight down, once the rope slips. */
const SLIP = 18;

interface Strand {
  /** Its number along the rope from the free end, as in the bars and the text; none for a piece without one of its own. */
  mark?: { n: number; x: number; y: number };
  path: string;
}

/** The strands seen from the front, the lower ones first, and where the load hangs. */
function strands(way: Setup["way"], rope: number, slips: boolean): { all: Strand[]; load: number; free: number } {
  const { x, y, top, base, end, weight } = SCENE;
  const from = end + (slips ? SLIP : 0);
  const to = weight + (slips ? SLIP : 0);
  if (way === "turns") {
    const [free, load] = [x - 50, x + 50];
    return {
      free,
      load,
      all: [
        { path: `M${free},${from} V${y} L${free + 14},${base}`, mark: { n: 0, x: free, y: 78 } },
        { path: `M${x - 18},${top} L${x + 18},${base}`, mark: { n: 2, x, y } },
        { path: `M${load - 14},${top} L${load},${y} V${to}`, mark: { n: 4, x: load, y: 216 } },
      ],
    };
  }
  const wide = 52 + rope;
  const [free, load] = [x + rope / 2 + 3, x - rope / 2 - 3];
  const between = (inner: number, outer: number) => inner + 0.62 * (outer - inner);
  return {
    free,
    load,
    all: [
      { path: `M${free},${from} V${y} L${x + wide},${base}`, mark: { n: 0, x: free, y: 78 } },
      { path: `M${x - wide},${top} L${load},${y} V${to}`, mark: { n: 4, x: load, y: 216 } },
      // Over both: the strand that pins them down.
      { path: `M${x - wide},${base} L${x + wide},${top}`, mark: { n: 2, x: between(x, x + wide), y: between(y, top) } },
    ],
  };
}

/** A strand's number on a ground of its own. */
function Mark({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill="var(--bg-surface-2)" stroke="currentColor" />
      <text x={x} y={y + 4.5} fontSize={13} textAnchor="middle" className="fill-current">
        {n}
      </text>
    </g>
  );
}

/** The rope on the post from the front, a weight at its one end; the free end drawn in and the weight lower once it slips. */
export function HitchView({ setup, shown }: { setup: Setup; shown: KnotholdFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.knothold.scene.${key}`, values);
  const slips = !shown.holds;
  const { width, height, x, y, top, base } = SCENE;
  const rope = Math.min(ROPE.most, Math.max(ROPE.least, ((base - top) * setup.rope_mm) / setup.post_mm));
  const { all, load, free } = strands(setup.way, rope, slips);
  const down = SCENE.weight + (slips ? SLIP : 0);
  const wide = 52 + rope;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t(`experiments.knothold.view_scene.${setup.way}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text
        x={12}
        y={22}
        fontSize={15}
        fontWeight={600}
        className="fill-current"
        data-testid={slips ? "slips" : "holds"}
      >
        {s(slips ? "slips" : "holds")}
      </text>
      <rect
        x={10}
        y={top}
        width={width - 20}
        height={base - top}
        rx={4}
        fill={hue(3)}
        fillOpacity={0.22}
        stroke={hue(3)}
      />
      {all.map(({ path }) => (
        <g key={path} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* A ground a little wider than the rope: where one strand crosses over another, the upper one stands out. */}
          <path d={path} stroke="var(--bg-surface-2)" strokeWidth={rope + 3} />
          <path d={path} stroke={hue(0)} strokeWidth={rope} />
        </g>
      ))}
      {all.map(({ mark }) => mark && <Mark key={mark.n} {...mark} />)}
      {setup.way === "hitch" && (
        <>
          <Mark n={1} x={free + 0.62 * (x + wide - free)} y={y + 0.62 * (base - y)} />
          <Mark n={3} x={load - 0.62 * (load - x + wide)} y={y - 0.62 * (y - top)} />
        </>
      )}
      <rect
        x={load - 26}
        y={down}
        width={52}
        height={28}
        rx={3}
        fill={hue(1)}
        fillOpacity={0.45}
        stroke="currentColor"
      />
      {slips && (
        <path
          d={`M${load + 40},${down} v22 m-6,-7 l6,7 l6,-7`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          data-testid="down"
        />
      )}
      <g fontSize={13} className="fill-current">
        {/* Clear of the thickest rope's round end, which reaches 11 above `end`. */}
        <text x={free} y={30} textAnchor="middle">
          {s("free", { force: forceText(setup.hand_n, locale) })}
        </text>
        <text x={load + 54} y={down + 19}>
          {forceText(setup.load_n, locale)}
        </text>
        <text x={12} y={226}>
          {s("post", { size: `${formatNumber(setup.post_mm, 0, locale)}${NBSP}mm` })}
        </text>
        <text x={12} y={244}>
          {s("rope", { size: `${formatNumber(setup.rope_mm, 0, locale)}${NBSP}mm` })}
        </text>
      </g>
    </svg>
  );
}

const BARS = { width: 340, row: 30, left: 36, long: 226 } as const;

/** The tension along the rope, strand by strand, from the free end to the load. */
export function TensionBars({ setup, shown }: { setup: Setup; shown: KnotholdFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Without a crossing 0 and 1 are one strand, and so are 3 and 4.
  const rows = setup.way === "hitch" ? [0, 1, 2, 3, 4] : [0, 2, 4];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${rows.length * BARS.row + 8}`}
      role="img"
      aria-label={t("experiments.knothold.view_bars")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((n, k) => {
        const middle = 4 + BARS.row * (k + 0.5);
        const long = (BARS.long * shown.tensions_n[n]) / setup.load_n;
        return (
          <g key={n}>
            <Mark n={n} x={18} y={middle} />
            <rect x={BARS.left} y={middle - 8} width={long} height={16} fill={hue(0)} />
            <text x={BARS.left + long + 7} y={middle + 5} fontSize={13} className="fill-current">
              {forceText(shown.tensions_n[n], locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units; its legend stands above it. */
const CHART = { width: 340, height: 250, left: 46, right: 326, top: 58, base: 202 } as const;
/** The post in rope diameters, from the page's thickest rope on its thinnest post to the reverse, on a logarithmic axis. */
const TIMES = { from: 2, to: 500, samples: 60 } as const;

/** From which friction the hitch holds by itself, over how thick the post is against the rope; the dot is the reader's. */
export function HoldChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.knothold.chart.${key}`);
  const span = Math.log(TIMES.to / TIMES.from);
  const x = (times: number) => CHART.left + (Math.log(times / TIMES.from) / span) * (CHART.right - CHART.left);
  const y = (friction: number) => CHART.base - (friction / FRICTION[1]) * (CHART.base - CHART.top);
  const curve = Array.from({ length: TIMES.samples + 1 }, (_, k) => {
    const times = TIMES.from * Math.exp((span * k) / TIMES.samples);
    return `${x(times).toFixed(2)},${y(threshold(1 / times)).toFixed(2)}`;
  }).join(" L");
  const rows = [
    { text: c("alone"), opacity: 0.35 },
    { text: c("hand"), opacity: 0 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.knothold.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top} L${curve} L${CHART.right},${CHART.top} Z`}
        fill={hue(2)}
        fillOpacity={rows[0].opacity}
      />
      <path d={`M${curve}`} fill="none" stroke={hue(2)} strokeWidth={2.5} />
      <g fontSize={12} className="fill-current">
        {rows.map(({ text, opacity }, k) => (
          <g key={text}>
            <rect x={10} y={8 + 18 * k} width={20} height={12} fill={hue(2)} fillOpacity={opacity} stroke={hue(2)} />
            <text x={38} y={18 + 18 * k}>
              {text}
            </text>
          </g>
        ))}
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {/* Between two of the marks, which it would run into beside one. */}
        <text x={14} y={y(0.375) + 4} fontSize={14}>
          μ
        </text>
        {[0, 0.25, 0.5].map((level) => (
          <text key={level} x={CHART.left - 6} y={y(level) + 4} textAnchor="end">
            {formatNumber(level, level === 0.25 ? 2 : level ? 1 : 0, locale)}
          </text>
        ))}
        {[2, 10, 50, 200].map((times) => (
          <text key={times} x={x(times)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(times, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 37} textAnchor="end">
          {c("axis")}
        </text>
      </g>
      <circle
        cx={x(setup.post_mm / setup.rope_mm)}
        cy={y(setup.friction)}
        r={5.5}
        fill={setup.way === "hitch" ? hue(1) : "none"}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}
