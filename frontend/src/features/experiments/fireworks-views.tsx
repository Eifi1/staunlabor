/**
 * The drawings of the page of the ball of sparks: `BurstView`, `GrowthChart`, `TrickView`.
 *
 * Apart from `fireworks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `fireworks-sections.tsx` the text below it, and this file the drawings. Every way and width is the
 * port's (`simulate/fireworks.ts`), to scale; the stars are drawn far larger than they are.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { box, rim, STEPS, type Burst, type Point } from "./simulate/fireworks";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours a shell's stars burn in, by the metal in the mixture; chosen for the screen, no spectrum. */
export const COLOURS = {
  strontium: "#ff5a4d",
  sodium: "#ffd23f",
  barium: "#58e06f",
  copper: "#6aa5ff",
  aluminium: "#f4f7ff",
} as const;
export type Metal = keyof typeof COLOURS;

/** The night is dark in light mode too: its own colours. */
const NIGHT = { sky: "#070b1a", words: "#e6ebf7", faint: "#8390b0" } as const;

/** The chart's lines: with the air, and without it. */
const AIR_HUE = 2;
const FREE_HUE = 1;

const f1 = (v: number) => v.toFixed(1);

/** A star's place `at` steps after the burst, between two steps on the straight line. */
function placeAt(way: readonly Point[], at: number): readonly [number, number, number] {
  const i = Math.min(STEPS - 1, Math.floor(at));
  const part = at - i;
  const [a, b] = [way[i], way[i + 1]];
  return [a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1]), a[2] + part * (b[2] - a[2])];
}

/** The round length that comes closest under `most`: a scale bar's, or a chart's step. */
const roundUnder = (most: number) => [200, 100, 50, 20, 10, 5].find((m) => m <= most) ?? 2;

/** The scene: a line of words above, the sky in the middle, the scale below. */
const SCENE = { width: 440, height: 330, left: 14, right: 426, top: 40, bottom: 288 } as const;
/** How many steps of its way a star draws behind it, and how finely. */
const TAIL = 14;
const TAIL_EVERY = 2;

/** Where the sky's metres lie on the scene, so that all of the burst stays in it to the end. */
function useSky(ways: readonly Point[][], outline: readonly Point[][]) {
  return useMemo(() => {
    const seen = [...ways, ...outline].flatMap((way) => way.filter((_, j) => j % 10 === 0));
    const [wide, high, x, y] = box(seen);
    const { left, right, top, bottom } = SCENE;
    const k = Math.min((right - left) / wide, (bottom - top) / high);
    const [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
    return { k, at: (px: number, py: number) => `${f1(cx + k * (px - x))} ${f1(cy - k * (py - y))}` };
  }, [ways, outline]);
}

/**
 * The burst from the side: every star with its glowing trail, the outline the equally fast ones would have, the cross
 * where the shell burst and the ball's centre on its way down. `now` is seconds after the burst; once the stars have
 * burnt out they stay as faint points.
 */
export function BurstView({
  ways,
  outline,
  burn,
  now,
  metal,
}: {
  ways: readonly Point[][];
  outline: readonly Point[][];
  burn: number;
  now: number;
  metal: Metal;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { k, at } = useSky(ways, outline);
  const step = Math.min(STEPS, (now / burn) * STEPS);
  const out = now >= burn;
  const places = ways.map((way) => placeAt(way, step));
  // A line of no length with round ends is a dot: one path for all the stars before the centre, one for those behind.
  const dots = (near: boolean) =>
    places
      .filter(([, , z]) => z >= 0 === near)
      .map(([x, y]) => `M${at(x, y)}h0`)
      .join("");
  const first = Math.max(0, Math.ceil(step) - TAIL);
  const tails = ways
    .map((way, i) => {
      const past = way.slice(first, Math.ceil(step)).filter((_, j) => j % TAIL_EVERY === 0);
      const [x, y] = places[i];
      return `M${[...past, [x, y] as const].map((p) => at(p[0], p[1])).join("L")}`;
    })
    .join("");
  const ring = outline.map((way) => placeAt(way, step));
  const centres = Array.from({ length: 7 }, (_, i) => {
    const [, , x, y] = box(outline.map((way) => [...placeAt(way, (step * i) / 6), 0] as const));
    return at(x, y);
  });
  const [cx, cy] = centres[6].split(" ").map(Number);
  const [ox, oy] = at(0, 0).split(" ").map(Number);
  const bar = roundUnder(130 / k);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.fireworks.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fireworks.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={NIGHT.sky} />
      <polygon
        points={ring.map(([x, y]) => at(x, y)).join(" ")}
        fill="none"
        stroke={NIGHT.faint}
        strokeDasharray="4 4"
      />
      <g fill="none" stroke={COLOURS[metal]} strokeLinecap="round" opacity={out ? 0.35 : 1}>
        {!out && <path d={tails} strokeWidth={1.2} opacity={0.45} />}
        <path d={dots(false)} strokeWidth={3} opacity={0.6} />
        <path d={dots(true)} strokeWidth={4.4} />
      </g>
      <g stroke={NIGHT.words} fill="none" strokeWidth={1.6}>
        <path d={`M${f1(ox - 5)} ${f1(oy)}h10M${f1(ox)} ${f1(oy - 5)}v10`} />
        <polyline points={centres.join(" ")} strokeDasharray="2 2" />
        <circle cx={cx} cy={cy} r={4} />
      </g>
      <g fontSize={13} fill={NIGHT.words}>
        <text x={14} y={24}>
          {s(out ? "burnt" : "after", { s: formatNumber(Math.min(now, burn), 1, locale) })}
        </text>
        <line x1={14} x2={14 + bar * k} y1={312} y2={312} stroke={NIGHT.words} strokeWidth={2.5} />
        <text x={22 + bar * k} y={316.5}>
          {s("metres", { m: formatNumber(bar, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 246, left: 42, right: 304, top: 34, base: 186 } as const;

/** The ball's width over the time, with the air and without it, and the table's width for the shell. */
export function GrowthChart({
  held,
  free,
  air,
  table,
  burn,
  now,
}: {
  held: readonly number[];
  free: readonly number[];
  air: boolean;
  table: number;
  burn: number;
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const most = Math.max(free[STEPS], held[STEPS], table);
  const every = roundUnder(most / 2.5);
  const high = Math.ceil(most / every) * every;
  const x = (s: number) => left + (s / burn) * (right - left);
  const y = (m: number) => base - (m / high) * (base - top);
  const line = (widths: readonly number[]) =>
    widths.map((m, i) => `${f1(x((i / STEPS) * burn))},${f1(y(m))}`).join(" ");
  const step = Math.min(STEPS, Math.round((now / burn) * STEPS));
  const c = (key: string) => t(`experiments.fireworks.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fireworks.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.round(high / every) + 1 }, (_, i) => i * every).map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 0.5, 1, 1.5, 2]
        .filter((s) => s <= burn)
        .map((s) => (
          <text key={s} x={x(s)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(s, 1, locale)}
          </text>
        ))}
      <line
        x1={left}
        y1={y(table)}
        x2={right}
        y2={y(table)}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="2 4"
      />
      <g fill="none" strokeWidth={2.4}>
        <polyline points={line(free)} stroke={hue(FREE_HUE)} strokeDasharray="7 4" />
        <polyline points={line(held)} stroke={hue(AIR_HUE)} />
      </g>
      <circle
        cx={x((step / STEPS) * burn)}
        cy={y((air ? held : free)[step])}
        r={5}
        fill={hue(air ? AIR_HUE : FREE_HUE)}
      />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {c("axis")}
        </text>
        <text x={(left + right) / 2} y={base + 34} textAnchor="middle">
          {c("foot")}
        </text>
        {(["air", "free"] as const).map((key, i) => (
          <text key={key} x={i === 0 ? 90 : 230} y={base + 53} textAnchor="middle" fontWeight={600}>
            <tspan fill={hue(key === "air" ? AIR_HUE : FREE_HUE)}>{"\u25a0 "}</tspan>
            {c(key)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The trick's two bursts, the page's start with and without air, on one scale: 1 m is so long, and where each bursts. */
const TRICK = { width: 320, height: 266, scale: 0.53, y: 132 } as const;
const TWO: readonly { key: "free" | "air"; x: number; hue: number; burst: Burst }[] = [
  { key: "free", x: 108, hue: FREE_HUE, burst: { shell: "5", speed_m_s: 97, scatter: 0, drift_m_s: 0, air: false } },
  { key: "air", x: 262, hue: AIR_HUE, burst: { shell: "5", speed_m_s: 97, scatter: 0, drift_m_s: 0, air: true } },
];
/** The steps drawn: five moments, as far apart as each other. */
const MOMENTS = [12, 24, 36, 48, 60] as const;

/** The same burst twice, without air and with it, at five moments: every outline a circle, each lower than the last. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const drawn = useMemo(
    () =>
      TWO.map(({ key, x, hue: colour, burst }) => {
        const ways = rim(burst);
        const rings = MOMENTS.map((j) => ways.map((way) => way[j]));
        const place = (px: number, py: number) => `${f1(x + TRICK.scale * px)},${f1(TRICK.y - TRICK.scale * py)}`;
        return {
          key,
          x,
          colour,
          rings: rings.map((ring) => ring.map((p) => place(p[0], p[1])).join(" ")),
          centres: rings.map((ring) => place(box(ring)[2], box(ring)[3]).split(",")),
          wide: box(rings[MOMENTS.length - 1])[0],
        };
      }),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.fireworks.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {drawn.map(({ key, x, colour, rings, centres, wide }) => (
        <g key={key}>
          <g fill="none" stroke={hue(colour)} strokeWidth={1.8}>
            {rings.map((points, i) => (
              <polygon key={MOMENTS[i]} points={points} strokeOpacity={0.35 + 0.65 * (i / (rings.length - 1))} />
            ))}
          </g>
          {centres.map(([cx, cy], i) => (
            <circle key={MOMENTS[i]} cx={cx} cy={cy} r={1.6} fill="currentColor" />
          ))}
          <text x={x} y={20} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {t(`experiments.fireworks.trick.${key}`)}
          </text>
          <text x={x} y={258} fontSize={12} textAnchor="middle" className="fill-current">
            {t("experiments.fireworks.trick.wide", { m: formatNumber(wide, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
