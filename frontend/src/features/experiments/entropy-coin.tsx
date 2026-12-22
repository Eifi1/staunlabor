/**
 * The second card on how much is in a message: a bent coin's tosses, several
 * to a word: `CoinCard` with its two drawings.
 *
 * Apart from `entropy-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Every number is the port's (`simulate/entropy.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { EntropyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { blocks, entropyOf, LEAST_SHARE, MOST_BLOCK, MOST_SHARE, type Blocks } from "./simulate/entropy";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";

/** Both charts in their own units: the axes. */
const CHART = { width: 360, height: 220, left: 36, right: 340, base: 184, top: 22 };
const MARKS = [0, 0.25, 0.5, 0.75, 1] as const;

/** The bits a toss, from 0 to 1, up the left side, and the axis' name. */
function BitsAxis({ label }: { label: string }) {
  const locale = useLocale();
  const y = (bits: number) => CHART.base - bits * (CHART.base - CHART.top);
  return (
    <>
      {MARKS.map((bits) => (
        <g key={bits}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={y(bits)}
            y2={y(bits)}
            stroke="currentColor"
            strokeOpacity={bits === 0 ? 1 : 0.15}
          />
          <text x={CHART.left - 5} y={y(bits) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(bits, bits % 0.5 === 0 ? 1 : 2, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {label}
      </text>
    </>
  );
}

/**
 * The bits a toss takes when `n` tosses share a word, for one to eight: a dot
 * each, the block set ringed. None falls below the coin's entropy (the line),
 * and none lies more than the nth part of a bit above it (dashed).
 */
function BlockChart({ found }: { found: Blocks }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + 16 + ((n - 1) / (MOST_BLOCK - 1)) * (CHART.right - CHART.left - 32);
  const y = (bits: number) => CHART.base - bits * (CHART.base - CHART.top);
  const tosses = Array.from({ length: MOST_BLOCK }, (_, i) => i + 1);
  // The bound H + 1/n, drawn from where it comes down into the chart.
  const bound = Array.from({ length: 71 }, (_, i) => 1 + i / 10)
    .filter((n) => found.entropy + 1 / n <= 1.05)
    .map((n) => `${x(n).toFixed(1)},${y(found.entropy + 1 / n).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.entropy.view_blocks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BitsAxis label={t("experiments.entropy.coin.axis_bits")} />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(found.entropy)}
        y2={y(found.entropy)}
        stroke={hue(2)}
        strokeWidth={2.5}
      />
      <polyline points={bound.join(" ")} fill="none" stroke={hue(2)} strokeWidth={1.5} strokeDasharray="5 4" />
      {tosses.map((n) => (
        <g key={n}>
          {n === found.block && (
            <circle cx={x(n)} cy={y(found.per_toss[n - 1])} r={9} fill="none" stroke="currentColor" strokeWidth={2} />
          )}
          <circle cx={x(n)} cy={y(found.per_toss[n - 1])} r={4.5} fill={hue(0)} />
          <text x={x(n)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {n}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.entropy.coin.axis_block")}
      </text>
    </svg>
  );
}

/** What a toss holds, against how often the coin falls heads: a whole bit for a
 *  fair coin, nothing for one that always falls the same. A dot at the coin set. */
function CoinCurve({ share }: { share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (p: number) => CHART.left + p * (CHART.right - CHART.left);
  const y = (bits: number) => CHART.base - bits * (CHART.base - CHART.top);
  // At its ends the curve is naught: a coin that always falls the same.
  const bits = (p: number) => (p <= 0 || p >= 1 ? 0 : entropyOf([p, 1 - p]));
  const grid = Array.from({ length: 101 }, (_, i) => i / 100);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.entropy.view_coin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BitsAxis label={t("experiments.entropy.coin.axis_entropy")} />
      <polyline
        points={grid.map((p) => `${x(p).toFixed(1)},${y(bits(p)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
      />
      <line x1={x(share)} x2={x(share)} y1={y(0)} y2={y(bits(share))} stroke="currentColor" strokeDasharray="4 3" />
      <circle cx={x(share)} cy={y(bits(share))} r={5} fill={hue(0)} />
      {MARKS.map((p) => (
        <text key={p} x={x(p)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {`${100 * p} %`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.entropy.coin.axis_share")}
      </text>
    </svg>
  );
}

/** A coin bent to fall heads more often than not, and how many of its tosses share a word. */
export function CoinCard({ setup, onSetup }: { setup: EntropyRequest; onSetup: (next: EntropyRequest) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.entropy.coin.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const found = useMemo(() => blocks(setup.share, setup.block), [setup.share, setup.block]);
  const mean = found.per_toss[setup.block - 1];
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BlockChart found={found} />
            <figcaption className="text-center text-caption text-muted">{c("caption_blocks")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CoinCurve share={setup.share} />
            <figcaption className="text-center text-caption text-muted">{c("caption_curve")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={c("share")}
            unit="%"
            value={setup.share * 100}
            min={LEAST_SHARE * 100}
            max={MOST_SHARE * 100}
            step={1}
            digits={0}
            marks={[50, 70, 90]}
            hint={c("share_hint")}
            onChange={(v) =>
              onSetup({ ...setup, share: Math.min(MOST_SHARE, Math.max(LEAST_SHARE, Math.round(v) / 100)) })
            }
          />
          <SliderField
            label={c("block")}
            unit=""
            value={setup.block}
            min={1}
            max={MOST_BLOCK}
            step={1}
            digits={0}
            hint={c("block_hint")}
            onChange={(v) => onSetup({ ...setup, block: Math.min(MOST_BLOCK, Math.max(1, Math.round(v))) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {setup.block === 1
              ? c("status_one", { h: n(found.entropy, 3) })
              : c("status", {
                  n: n(setup.block),
                  words: n(found.words),
                  mean: n(mean, 3),
                  h: n(found.entropy, 3),
                })}
          </p>
          <Figures
            tiles={[
              { key: "entropy", label: c("entropy_tile"), value: found.entropy, digits: 3, unit: "bit" },
              { key: "mean", label: c("mean_tile"), value: mean, digits: 3, unit: "bit" },
              { key: "shortest", label: c("shortest_tile"), value: found.shortest, digits: 0, unit: "bit" },
              { key: "longest", label: c("longest_tile"), value: found.longest, digits: 0, unit: "bit" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
