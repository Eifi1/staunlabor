/**
 * The drawings of the page `silentchain`: `ChainView`, the cord with light and heavy balls in turn and under it the one with equal
 * balls, both seen from above at one moment; `ArrivalChart`, how much gets to the last ball over the hand's beat; `EdgeView`, the
 * two standing patterns at the gap's edges. The page (`silentchain-page.tsx`) holds the state and the play,
 * `silentchain-sections.tsx` the text. Every swing drawn is the port's (`simulate/silentchain.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BALLS, BOUNDS, figures, swings, type Setup } from "./simulate/silentchain";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 3;
const HEAVY_HUE = 2;
const EVEN_HUE = 4;

/** Under this share of the hand's swing the words say "less than". */
const LEAST = 0.001;

/** A share as whole per cent, with a digit where it is small, and "< 0.1" where next to nothing is left. */
export function percent(share: number, locale: string): string {
  if (share < LEAST) return `< ${formatNumber(100 * LEAST, 1, locale)}`;
  return formatNumber(100 * share, share < 0.1 ? 1 : 0, locale);
}

/** The scene in its own units: the hand's place, a ball's distance to the next, the two chains' rest lines; the hand's swing where
 *  nothing swings much wider, and the widest swing there is room for. */
const SCENE = { width: 560, height: 290, hand: 28, apart: 25.4, bases: [88, 228], swing: 20, room: 42 };

/** A ball's radius: by the cube root of its mass, as if all were of one material. */
const radius = (grams: number) => 1.7 * Math.cbrt(grams);

function Chain({
  setup,
  even,
  phase,
  base,
  scale,
}: {
  setup: Setup;
  even: boolean;
  phase: number;
  base: number;
  scale: number;
}) {
  const hue = useChartHue();
  const chain = useMemo(() => swings(setup, even), [setup, even]);
  const [along, ahead] = [Math.cos(phase), Math.sin(phase)];
  const mean = (setup.light_g + setup.heavy_g) / 2;
  const balls = chain.map(([re, im], ball) => {
    const heavy = ball % 2 === 1;
    return {
      x: SCENE.hand + SCENE.apart * ball,
      // The real part of (re + i·im)·e^{i·phase}; up on the screen is away from the reader.
      y: base - scale * (re * along - im * ahead),
      r: radius(even ? mean : heavy ? setup.heavy_g : setup.light_g),
      fill: hue(even ? EVEN_HUE : heavy ? HEAVY_HUE : LIGHT_HUE),
    };
  });
  return (
    <>
      <line
        x1={SCENE.hand}
        y1={base}
        x2={SCENE.width}
        y2={base}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 5"
      />
      <polyline
        points={balls.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {balls.map(({ x, y, r, fill }) => (
        <circle key={x} cx={x} cy={y} r={r} fill={fill} />
      ))}
      <rect
        x={balls[0].x - 14}
        y={balls[0].y - 11}
        width={28}
        height={22}
        rx={7}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
    </>
  );
}

/** Both chains at the moment `phase` of the hand's beat, radians, drawn to one scale. */
export function ChainView({ setup, phase }: { setup: Setup; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.silentchain.scene.${key}`, o);
  const f = useMemo(() => figures(setup), [setup]);
  const widest = useMemo(
    () => Math.max(...[false, true].flatMap((even) => swings(setup, even).map(([re, im]) => Math.hypot(re, im)))),
    [setup],
  );
  const scale = Math.min(SCENE.swing, SCENE.room / widest);
  const grams = (g: number) => formatNumber(g, 0, locale);
  const rows = [
    {
      even: false,
      says: s("mixed", { light: grams(setup.light_g), heavy: grams(setup.heavy_g) }),
      arrives: f.arrives,
    },
    { even: true, says: s("even", { mean: grams((setup.light_g + setup.heavy_g) / 2) }), arrives: f.even_arrives },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.silentchain.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ even, says, arrives }, row) => (
        <g key={says}>
          <text x={10} y={SCENE.bases[row] - 66} fontSize={15} className="fill-current">
            {says}
          </text>
          <text x={SCENE.width - 10} y={SCENE.bases[row] - 66} fontSize={15} textAnchor="end" className="fill-current">
            {s("last", { pct: percent(arrives, locale) })}
          </text>
          <Chain setup={setup} even={even} phase={phase} base={SCENE.bases[row]} scale={scale} />
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 320, height: 208, left: 40, right: 306, top: 28, base: 152, most: 8 };
const chartX = (hz: number) => CHART.left + (hz / CHART.most) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - share * (CHART.base - CHART.top);
/** The curve's beats: every 0.02 Hz from the slowest to the fastest. */
const BEATS = Array.from({ length: 351 }, (_, i) => Math.min(BOUNDS.beat_hz[1], BOUNDS.beat_hz[0] + i / 50));

/** How much of the hand's swing gets to the last ball over the hand's beat, in both chains, the gap shaded; the dots are the
 *  reader's beat. */
export function ArrivalChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.silentchain.chart.${key}`);
  const { left, right, top, base } = CHART;
  const { light_g, heavy_g } = setup;
  const curves = useMemo(() => {
    const all = BEATS.map((beat_hz) => figures({ light_g, heavy_g, beat_hz }));
    const line = (share: (i: number) => number) =>
      BEATS.map((hz, i) => `${chartX(hz).toFixed(1)},${chartY(share(i)).toFixed(1)}`).join(" ");
    return { mixed: line((i) => all[i].arrives), even: line((i) => all[i].even_arrives) };
  }, [light_g, heavy_g]);
  const f = figures(setup);
  const gap = [chartX(f.low_end_hz), chartX(f.high_start_hz)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.silentchain.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={gap[0]} y={top} width={gap[1] - gap[0]} height={base - top} fill="currentColor" fillOpacity={0.12} />
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={chartY(share)}
            x2={right}
            y2={chartY(share)}
            stroke="currentColor"
            strokeOpacity={share ? 0.25 : 1}
          />
          <text x={left - 6} y={chartY(share) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <polyline points={curves.even} fill="none" stroke={hue(EVEN_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      <polyline points={curves.mixed} fill="none" stroke={hue(HEAVY_HUE)} strokeWidth={2.2} />
      {gap[1] - gap[0] > 36 && (
        <text
          x={(gap[0] + gap[1]) / 2}
          y={base - 7}
          fontSize={10}
          textAnchor="middle"
          paintOrder="stroke"
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          className="fill-current"
        >
          {c("gap")}
        </text>
      )}
      <circle cx={chartX(setup.beat_hz)} cy={chartY(f.even_arrives)} r={3.5} fill={hue(EVEN_HUE)} />
      <circle cx={chartX(setup.beat_hz)} cy={chartY(f.arrives)} r={4.5} fill={hue(HEAVY_HUE)} />
      {[0, 2, 4, 6, 8].map((hz) => (
        <text key={hz} x={chartX(hz)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {hz}
        </text>
      ))}
      <text x={6} y={16} fontSize={10} className="fill-current">
        {c("share")}
      </text>
      <text x={right} y={base + 29} fontSize={10} textAnchor="end" className="fill-current">
        {c("beat")}
      </text>
      <line x1={left} y1={197} x2={left + 18} y2={197} stroke={hue(HEAVY_HUE)} strokeWidth={2.2} />
      <text x={left + 23} y={200} fontSize={10} className="fill-current">
        {c("mixed")}
      </text>
      <line x1={184} y1={197} x2={202} y2={197} stroke={hue(EVEN_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      <text x={207} y={200} fontSize={10} className="fill-current">
        {c("even")}
      </text>
    </svg>
  );
}

/** The two patterns' drawing: eight balls each, one under the other. */
const EDGE = { width: 320, height: 176, first: 23, apart: 39, bases: [54, 138], swing: 17, balls: 8 };

/** The wave at the gap's two edges, the same in length: at the lower one the light balls rest in its nodes, at the upper one the
 *  heavy ones. Drawn at one end of the swing, dashed at the other. */
export function EdgeView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(setup);
  const rows = [
    { key: "low", hz: f.low_end_hz, moving: 1 },
    { key: "high", hz: f.high_start_hz, moving: 0 },
  ];
  return (
    <svg
      viewBox={`0 0 ${EDGE.width} ${EDGE.height}`}
      role="img"
      aria-label={t("experiments.silentchain.view_edges")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, hz, moving }, row) => {
        const base = EDGE.bases[row];
        const balls = Array.from({ length: EDGE.balls }, (_, i) => ({
          heavy: i % 2 === 1,
          x: EDGE.first + EDGE.apart * i,
          out: i % 2 === moving ? (Math.floor(i / 2) % 2 ? -EDGE.swing : EDGE.swing) : 0,
        }));
        const line = (side: number) => balls.map(({ x, out }) => `${x},${base - side * out}`).join(" ");
        return (
          <g key={key}>
            <text x={8} y={base - 38} fontSize={10} className="fill-current">
              {t(`experiments.silentchain.edges.${key}`, { hz: formatNumber(hz, 2, locale) })}
            </text>
            <polyline points={line(-1)} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
            <polyline points={line(1)} fill="none" stroke="currentColor" strokeWidth={1.5} />
            {balls.map(({ heavy, x, out }) => (
              <circle
                key={x}
                cx={x}
                cy={base - out}
                r={radius(heavy ? setup.heavy_g : setup.light_g)}
                fill={hue(heavy ? HEAVY_HUE : LIGHT_HUE)}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
