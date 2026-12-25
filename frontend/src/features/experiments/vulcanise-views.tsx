/**
 * The drawings of the page of "Sulphur makes the tyre": `RubberView`, `ShareChart`, `LoopBars`, `MeasuredChart`.
 *
 * `vulcanise-page.tsx` holds the state and the play, `vulcanise-sections.tsx` the text below it. Every number drawn
 * is the port's (`simulate/vulcanise.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOX_H,
  BOX_W,
  CHAINS,
  cluster,
  DRAWN,
  figures,
  MEASURED,
  MOST_BRIDGES,
  net,
  type Rubber,
  type RubberFigures,
} from "./simulate/vulcanise";
import { STAGE, VIEW_FRAME } from "./stage";

const PIECE_HUE = 2;
const LOOP_HUE = 3;

// ── the net and the strip ────────────────────────────────────────────────────

/** The scene in its own units: the net's box and its scale; the strip's middle, clamp, rest length and half width, and
 *  how many times its length is drawn at most. */
const SCENE = {
  width: 480,
  height: 292,
  left: 8,
  top: 24,
  scale: 3.5,
  strip: 425,
  clamp: 40,
  rest: 38,
  half: 13,
  most: 4,
};

function px(x: number): string {
  return (SCENE.left + SCENE.scale * x).toFixed(1);
}
function py(y: number): string {
  return (SCENE.top + SCENE.scale * y).toFixed(1);
}

/** The picture is the same for everybody: its chains and bridges are made once. */
const NET = net();
const PATHS = NET.chains.map((chain) => `M${chain.map(([x, y]) => `${px(x)},${py(y)}`).join(" L")}`);

/** The strip with the kilogram on it, as far stretched as it is; without a net a stump that drips. */
function Strip({ times, weight, flows }: { times: number | null; weight: string; flows: string }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { strip, clamp, rest, half, most } = SCENE;
  const drawn = Math.min(most, times ?? 1);
  const end = clamp + rest * drawn;
  const thin = half / Math.sqrt(drawn);
  return (
    <g>
      <text x={strip} y={16} fontSize={11} textAnchor="middle" className="fill-current">
        {weight}
      </text>
      <rect x={strip - 24} y={clamp - 12} width={48} height={12} fill="currentColor" fillOpacity={0.6} />
      {times === null ? (
        <g fill={hue(PIECE_HUE)}>
          <path
            d={`M${strip - half},${clamp} C${strip - half},${clamp + 30} ${strip - 4},${clamp + 30} ${strip - 2},${clamp + 62} L${strip + 2},${clamp + 62} C${strip + 4},${clamp + 30} ${strip + half},${clamp + 30} ${strip + half},${clamp} Z`}
          />
          <ellipse cx={strip} cy={clamp + 84} rx={4} ry={7} />
          <ellipse cx={strip} cy={226} rx={34} ry={7} />
        </g>
      ) : (
        <g>
          <path
            d={`M${strip - half},${clamp} L${strip - thin},${clamp + 8} V${end - 4} H${strip + thin} V${clamp + 8} L${strip + half},${clamp} Z`}
            fill={hue(PIECE_HUE)}
          />
          <rect x={strip - 17} y={end - 4} width={34} height={26} rx={3} fill="currentColor" fillOpacity={0.6} />
        </g>
      )}
      <line
        x1={strip - 42}
        x2={strip + 42}
        y1={clamp + rest - 4}
        y2={clamp + rest - 4}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={strip} y={254} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {times === null ? flows : `${formatNumber(times, 2, locale)} ×`}
      </text>
    </g>
  );
}

/**
 * Forty chains in a flat box with the bridges set so far: the largest piece coloured, the bridges that closed a loop
 * marked. Beside it a strip of the rubber with a kilogram on it. The picture holds three bridges a chain at most.
 */
export function RubberView({ rubber, shown }: { rubber: Rubber; shown: RubberFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.vulcanise.scene.${key}`, o);
  const count = Math.min(DRAWN, Math.round(rubber.bridges * CHAINS));
  const { members, closing } = cluster(NET, count);
  const inPiece = new Set(members.length > 1 ? members : []);
  const loops = new Set(closing);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.vulcanise.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.scale * BOX_W}
        height={SCENE.scale * BOX_H}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        {PATHS.map((d, i) => !inPiece.has(i) && <path key={i} d={d} stroke="currentColor" strokeOpacity={0.4} />)}
        {PATHS.map((d, i) => inPiece.has(i) && <path key={i} d={d} stroke={hue(PIECE_HUE)} strokeWidth={2} />)}
      </g>
      {NET.bridges.slice(0, count).map(([, , x, y], k) => (
        <circle
          key={k}
          cx={px(x)}
          cy={py(y)}
          r={loops.has(k) ? 3.6 : 2.8}
          fill={loops.has(k) ? hue(LOOP_HUE) : "currentColor"}
          stroke="var(--bg-surface-2)"
          strokeWidth={0.8}
        />
      ))}
      <g fontSize={12} className="fill-current">
        <text x={SCENE.left} y={16} fontWeight={600}>
          {p("piece", { count: n(members.length), all: n(CHAINS) })}
        </text>
        <circle cx={SCENE.left + 5} cy={250} r={2.8} />
        <text x={SCENE.left + 16} y={254}>
          {p("joins", { count: n(count - closing.length) })}
        </text>
        <circle cx={SCENE.left + 5} cy={270} r={3.6} fill={hue(LOOP_HUE)} />
        <text x={SCENE.left + 16} y={274}>
          {p("closes", { count: n(closing.length) })}
        </text>
      </g>
      <Strip times={shown.stretch} weight={p("weight")} flows={p("flows")} />
    </svg>
  );
}

// ── one piece, and loops ─────────────────────────────────────────────────────

const CHART = { width: 340, height: 194, left: 34, right: 328, top: 34, base: 160, least: 0.1 };

/** Over the bridges for each chain, on a logarithmic axis: the share of the chains in one piece, and the share of the
 *  bridges that close a loop; a dot on each at the rubber set. */
export function ShareChart({ rubber, shown }: { rubber: Rubber; shown: RubberFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vulcanise.chart.${key}`);
  const span = Math.log(MOST_BRIDGES / CHART.least);
  const x = (b: number) => CHART.left + ((CHART.right - CHART.left) * Math.log(b / CHART.least)) / span;
  const y = (part: number) => CHART.base - (CHART.base - CHART.top) * part;
  const curve = Array.from({ length: 161 }, (_, k) => CHART.least * Math.exp((span * k) / 160)).map((bridges) => ({
    bridges,
    at: figures({ ...rubber, bridges }),
  }));
  const line = (key: "share" | "closing") =>
    curve.map(({ bridges, at }) => `${x(bridges).toFixed(1)},${y(at[key]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vulcanise.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={line("share")} fill="none" stroke={hue(PIECE_HUE)} strokeWidth={2.5} />
      <polyline points={line("closing")} fill="none" stroke={hue(LOOP_HUE)} strokeWidth={2.5} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {rubber.bridges >= CHART.least &&
        [shown.share, shown.closing].map((part, k) => (
          <circle
            key={k}
            cx={x(rubber.bridges)}
            cy={y(part)}
            r={4.5}
            fill="currentColor"
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
        ))}
      <g fontSize={10} className="fill-current">
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.right} y={CHART.top - 8} textAnchor="end" fontWeight={600}>
          {c("piece")}
        </text>
        <text x={x(4)} y={y(0.45)} fontWeight={600}>
          {c("loops")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 4} y={y(part) + 3} textAnchor="end">
            {`${formatNumber(100 * part, 0, locale)} %`}
          </text>
        ))}
        {[0.1, 1, 10, 100].map((b) => (
          <text key={b} x={x(b)} y={CHART.base + 13} textAnchor={b === CHART.least ? "start" : "middle"}>
            {formatNumber(b, b < 1 ? 1 : 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick: what the bridges are spent on ─────────────────────────────────

const BARS = { width: 340, left: 84, right: 326, top: 30, row: 34, thick: 20 };
const BAR_BRIDGES = [0.5, 1, 3, 14] as const;

/** Of all bridges the part that closes a loop, filled, and the rest that only joins, at four numbers of bridges. */
export function LoopBars({ rubber }: { rubber: Rubber }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.vulcanise.bars.${key}`, o);
  const wide = BARS.right - BARS.left;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.top + BARS.row * BAR_BRIDGES.length}`}
      role="img"
      aria-label={t("experiments.vulcanise.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        <text x={BARS.left} y={16}>
          {c("closes")}
        </text>
        <text x={BARS.right} y={16} textAnchor="end">
          {c("joins")}
        </text>
      </g>
      {BAR_BRIDGES.map((bridges, k) => {
        const { closing } = figures({ ...rubber, bridges });
        const y = BARS.top + k * BARS.row;
        return (
          <g key={bridges}>
            <rect x={BARS.left} y={y} width={wide} height={BARS.thick} fill="none" stroke="currentColor" />
            <rect x={BARS.left} y={y} width={wide * closing} height={BARS.thick} fill={hue(LOOP_HUE)} />
            <text x={6} y={y + 9} fontSize={10} className="fill-current">
              {c("each", { bridges: formatNumber(bridges, bridges < 1 ? 1 : 0, locale) })}
            </text>
            <text x={6} y={y + 21} fontSize={10} fontWeight={600} className="fill-current">
              {`${formatNumber(100 * closing, 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Wood's measurements ──────────────────────────────────────────────────────

const WOOD = { width: 340, height: 194, left: 34, right: 326, top: 24, base: 160, bridges: 36, mpa: 0.9 };

/** The rise of stiffness Wood measured, dots, over the bridges for each chain, and the reckoning for his rubber. */
export function MeasuredChart({ rubber }: { rubber: Rubber }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vulcanise.wood.${key}`);
  const x = (b: number) => WOOD.left + ((WOOD.right - WOOD.left) * b) / WOOD.bridges;
  const y = (mpa: number) => WOOD.base - ((WOOD.base - WOOD.top) * mpa) / WOOD.mpa;
  const curve = Array.from({ length: 73 }, (_, k) => k / 2)
    .map((b) => `${x(b).toFixed(1)},${y(figures({ ...rubber, bridges: b }).stiffness_pa / 1e6).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${WOOD.width} ${WOOD.height}`}
      role="img"
      aria-label={t("experiments.vulcanise.view_wood")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={curve} fill="none" stroke={hue(LOOP_HUE)} strokeWidth={2.5} />
      <path d={`M${WOOD.left},${WOOD.top} V${WOOD.base} H${WOOD.right}`} fill="none" stroke="currentColor" />
      {MEASURED.map(([b, mpa]) => (
        <circle key={b} cx={x(b)} cy={y(mpa)} r={3.5} fill="currentColor" />
      ))}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={WOOD.right} y={WOOD.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={x(18)} y={y(0.52)} textAnchor="end">
          {c("measured")}
        </text>
        <text x={x(21)} y={y(0.36)}>
          {c("reckoned")}
        </text>
        {[0, 0.4, 0.8].map((mpa) => (
          <text key={mpa} x={WOOD.left - 4} y={y(mpa) + 3} textAnchor="end">
            {formatNumber(mpa, 1, locale)}
          </text>
        ))}
        {[0, 10, 20, 30].map((b) => (
          <text key={b} x={x(b)} y={WOOD.base + 13} textAnchor={b === 0 ? "start" : "middle"}>
            {formatNumber(b, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
