/**
 * The drawings of the page on why the night is black: `ForestView`, `SkyView`, `CoverChart`, `ShellChart`,
 * and `pretty`, the page's way of writing numbers from tiny to vast.
 *
 * Apart from `nightdark-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `nightdark-sections.tsx` the text below it, and this file the drawings. Every
 * trunk, star and share is the port's (`simulate/nightdark.ts`). The night and the wood keep their colours
 * in light and dark: they are what is shown, not the page's paint.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AGE_YR,
  covered,
  DEPTH_M,
  PATCH,
  PATCH_REACH,
  shells,
  STAR_AT_ONE,
  starField,
  trunks,
  VIEW_RAD,
  YEARS,
  type NightFigures,
  type Setup,
  type Star,
} from "./simulate/nightdark";
import { STAGE, VIEW_FRAME } from "./stage";

const PAINT = {
  light: "#e6eef2",
  ground: "#66774c",
  night: "#0b1020",
  star: "#ffe9a8",
  words: "#e8ebf5",
} as const;
/** A trunk's colour close by and far off, as red, green and blue. */
const [NEAR, FAR] = [
  [52, 38, 28],
  [128, 134, 118],
] as const;

/** A number as text, with a power of ten where it is tiny or vast. */
export function pretty(value: number, locale: string): string {
  if (value === 0 || (value >= 0.01 && value < 1e5)) return formatSig(value, locale, 3);
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return `${formatNumber(mantissa, 1, locale)} · 10${superscriptNumber(exponent)}`;
}

const [WIDTH, HEIGHT] = PATCH;
/** The horizon's height in the drawing, and how high above the ground the eye is, m. */
const HORIZON = 138;
const EYE_M = 1.6;

/** A trunk's colour `far` metres off: the haze takes it, never as light as a gap. */
function bark(far: number): string {
  const haze = 1 - Math.exp(-far / 90);
  const part = (k: number) => Math.round(NEAR[k] + haze * (FAR[k] - NEAR[k]));
  return `rgb(${part(0)} ${part(1)} ${part(2)})`;
}

/** What one sees looking level into the forest: trunks without crowns, the light behind them in the gaps. */
export function ForestView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const seen = useMemo(() => trunks(setup).reverse(), [setup]);
  const scale = WIDTH / VIEW_RAD;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.nightdark.view_forest")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={WIDTH} height={HEIGHT} fill={PAINT.light} />
      <rect y={HORIZON} width={WIDTH} height={HEIGHT - HORIZON} fill={PAINT.ground} />
      {seen.map(([from, to, far]) => (
        <rect
          key={from}
          x={from * scale}
          width={(to - from) * scale}
          height={Math.min(HEIGHT, HORIZON + (EYE_M * scale) / far)}
          fill={bark(far)}
        />
      ))}
    </svg>
  );
}

/** How many stars one path holds: a run over the years redraws only the last. */
const HANDFUL = 150;

/** A star's disc, and where it reaches over an edge its copies on the other side. */
function disc([far, x, y]: Star): string {
  const r = STAR_AT_ONE / far;
  let path = "";
  for (const cx of [x - WIDTH, x, x + WIDTH]) {
    for (const cy of [y - HEIGHT, y, y + HEIGHT]) {
      if (cx + r <= 0 || cx - r >= WIDTH || cy + r <= 0 || cy - r >= HEIGHT) continue;
      path += `M${(cx - r).toFixed(1)},${cy.toFixed(1)}a${r.toFixed(2)},${r.toFixed(2)} 0 1 1 ${(2 * r).toFixed(2)},0a${r.toFixed(2)},${r.toFixed(2)} 0 1 1 ${(-2 * r).toFixed(2)},0z`;
    }
  }
  return path;
}

const Handful = memo(function Handful({ seed, from, to }: { seed: number; from: number; to: number }) {
  return <path d={starField(seed).slice(from, to).map(disc).join("")} fill={PAINT.star} />;
});

/** The patch of sky: every star whose light has had time to come, each disc as bright as the next. */
export function SkyView({ setup, shown }: { setup: Setup; shown: NightFigures }) {
  const { t } = useTranslation();
  const field = starField(setup.seed);
  const count = field.filter(([far]) => far <= shown.lengths).length;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.nightdark.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={WIDTH} height={HEIGHT} fill={shown.lengths >= PATCH_REACH ? PAINT.star : PAINT.night} />
      {shown.lengths < PATCH_REACH &&
        Array.from({ length: Math.ceil(count / HANDFUL) }, (_, k) => (
          <Handful key={k} seed={setup.seed} from={k * HANDFUL} to={Math.min(count, (k + 1) * HANDFUL)} />
        ))}
      {count === 0 && (
        <text x={WIDTH / 2} y={HEIGHT / 2 + 5} fontSize={14} textAnchor="middle" fill={PAINT.words}>
          {/* By chance a patch may hold no star where the whole sky already has some. */}
          {t(`experiments.nightdark.scene.${shown.covered < 0.01 ? "none" : "empty"}`)}
        </text>
      )}
    </svg>
  );
}

/** Both charts, in their own units. */
const CHART = { width: 380, height: 206, left: 40, right: 366, top: 26, base: 166 } as const;
const chartY = (share: number, top = 1) => CHART.base - (share / top) * (CHART.base - CHART.top);
const SAMPLES = 160;

/** The levels across a chart, in percent, and the name of what goes up. */
function Levels({ levels, top, title }: { levels: readonly number[]; top: number; title: string }) {
  const locale = useLocale();
  return (
    <>
      {levels.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={chartY(share, top)}
            x2={CHART.right}
            y2={chartY(share, top)}
            stroke="currentColor"
            strokeOpacity={share ? 0.15 : 1}
          />
          <text x={CHART.left - 4} y={chartY(share, top) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      <text x={4} y={13} fontSize={11} className="fill-current">
        {title}
      </text>
    </>
  );
}

/**
 * The share covered over how far one sees: metres of forest, or the years light has been under way, on a
 * scale of powers of ten, with today marked. The dot is the law's, the ring counted in the picture above.
 */
export function CoverChart({ setup, shown }: { setup: Setup; shown: NightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.nightdark.chart.${key}`);
  const sky = setup.place === "sky";
  const [low, high] = sky ? YEARS.map(Math.log10) : [0, DEPTH_M[1]];
  const x = (v: number) => CHART.left + ((v - low) / (high - low)) * (CHART.right - CHART.left);
  const line = Array.from({ length: SAMPLES + 1 }, (_, k) => {
    const at = low + (k / SAMPLES) * (high - low);
    return `${x(at).toFixed(1)},${chartY(covered((sky ? 10 ** at : at) / shown.free)).toFixed(1)}`;
  }).join(" ");
  const ticks = sky ? [9, 12, 15, 18, 21, 24] : [0, 100, 200, 300];
  const here = x(sky ? Math.log10(shown.reach) : shown.reach);
  const today = x(Math.log10(AGE_YR));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.nightdark.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Levels levels={[0, 0.5, 1]} top={1} title={c("covered")} />
      {ticks.map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {sky ? `10${superscriptNumber(v)}` : formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {c(sky ? "years" : "metres")}
      </text>
      {sky && (
        <>
          <line x1={today} y1={CHART.top} x2={today} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
          <text x={today + 5} y={CHART.top + 22} fontSize={11} className="fill-current">
            {c("today")}
          </text>
        </>
      )}
      <polyline points={line} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <circle cx={here} cy={chartY(shown.drawn)} r={6.5} fill="none" stroke={hue(1)} strokeWidth={2} />
      <circle cx={here} cy={chartY(shown.covered)} r={4} fill={hue(0)} />
    </svg>
  );
}

/** The trick's shells: how many, and how thick, in free lines of sight. */
const SHELLS = 8;
const SHELL = 0.5;

/** Shell by shell from the nearest: what each one's stars would cover (frame), and what is not hidden (filled). */
export function ShellChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const top = 0.6;
  const wide = (CHART.right - CHART.left) / SHELLS;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.nightdark.view_shells")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Levels levels={[0, 0.25, 0.5]} top={top} title={t("experiments.nightdark.shells.share")} />
      {shells(SHELLS, SHELL).map(([offered, kept], k) => {
        const box = { x: CHART.left + (k + 0.15) * wide, width: 0.7 * wide };
        return (
          <g key={k}>
            <rect {...box} y={chartY(kept, top)} height={CHART.base - chartY(kept, top)} fill={hue(0)} />
            <rect
              {...box}
              y={chartY(offered, top)}
              height={CHART.base - chartY(offered, top)}
              fill="none"
              stroke={hue(1)}
              strokeWidth={1.75}
            />
            <text
              x={box.x + box.width / 2}
              y={CHART.base + 15}
              fontSize={11}
              textAnchor="middle"
              className="fill-current"
            >
              {k + 1}
            </text>
          </g>
        );
      })}
      <text x={CHART.right} y={CHART.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.nightdark.shells.axis")}
      </text>
    </svg>
  );
}
