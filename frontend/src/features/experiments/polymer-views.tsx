/**
 * The drawings of the page of a thread out of a beaker: `SceneView`, `LengthsView`,
 * `TrickView`.
 *
 * Apart from `polymer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `polymer-sections.tsx` the text below it,
 * `polymer-layout.ts` where each molecule lies. Every number drawn is the port's
 * (`simulate/polymer.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOX, layOut } from "./polymer-layout";
import {
  chains,
  meanLength,
  THREAD_LENGTH,
  type Batch,
  type Beaker,
  type PolymerFigures,
  type PolymerState,
} from "./simulate/polymer";
import { STAGE, VIEW_FRAME } from "./stage";

const RED_HUE = 4;
const BLUE_HUE = 2;
const FLORY_HUE = 1;

const SCENE = { width: 520, height: 344 };
const ROD = { x: 260, tip: 40, wide: 9 };

/** What hangs from the rod: a drop that falls back, a thread, or a lump of the net. */
function OnTheRod({ state }: { state: PolymerState }) {
  const { x, tip, wide } = ROD;
  const liquid = BOX.top - 8;
  const half = wide / 2;
  return (
    <g>
      {state === "short" && (
        <g fill="currentColor" fillOpacity={0.6}>
          <path d={`M${x - half},${tip - 3} Q${x},${tip + 18} ${x + half},${tip - 3} z`} />
          <circle cx={x} cy={tip + 30} r={5} />
        </g>
      )}
      {state === "thread" && (
        <path
          d={`M${x - half},${tip - 3} Q${x - 1},${tip + 8} ${x - 1},${tip + 18} L${x - 1},${liquid - 9} Q${x - 1},${liquid - 2} ${x - 9},${liquid} H${x + 9} Q${x + 1},${liquid - 2} ${x + 1},${liquid - 9} L${x + 1},${tip + 18} Q${x + 1},${tip + 8} ${x + half},${tip - 3} z`}
          fill="currentColor"
          fillOpacity={0.8}
        />
      )}
      {state === "net" && (
        <path
          d={`M${x - half - 4},${tip - 6} Q${x - 14},${liquid - 14} ${x - 96},${liquid} H${x + 96} Q${x + 14},${liquid - 14} ${x + half + 4},${tip - 6} z`}
          fill="currentColor"
          fillOpacity={0.28}
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      )}
      <path
        d={`M${x - half},0 V${tip - half} A${half},${half} 0 0 0 ${x + half},${tip - half} V0`}
        fill="currentColor"
        fillOpacity={0.18}
        stroke="currentColor"
      />
    </g>
  );
}

/** The beaker with every molecule in it, the largest drawn bold, and the rod above. */
export function SceneView({ beaker, shown }: { beaker: Beaker; shown: PolymerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => layOut(beaker), [beaker]);
  const { left, right, top, foot } = BOX;
  const [wallL, wallR, glass] = [left - 8, right + 8, foot + 8];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.polymer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${wallL},${top - 8} V${glass - 14} Q${wallL},${glass} ${wallL + 14},${glass} H${wallR - 14} Q${wallR},${glass} ${wallR},${glass - 14} V${top - 8} z`}
        fill="currentColor"
        fillOpacity={0.05}
      />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={lines.red} stroke={hue(RED_HUE)} strokeWidth={2} strokeOpacity={0.7} />
        <path d={lines.blue} stroke={hue(BLUE_HUE)} strokeWidth={2} strokeOpacity={0.7} />
        <path d={lines.boldRed} stroke={hue(RED_HUE)} strokeWidth={3.2} />
        <path d={lines.boldBlue} stroke={hue(BLUE_HUE)} strokeWidth={3.2} />
        <path d={lines.free} stroke="currentColor" strokeWidth={2.4} strokeOpacity={0.6} />
      </g>
      <OnTheRod state={shown.state} />
      <path
        d={`M${wallL - 6},${top - 40} Q${wallL},${top - 40} ${wallL},${top - 32} V${glass - 14} Q${wallL},${glass} ${wallL + 14},${glass} H${wallR - 14} Q${wallR},${glass} ${wallR},${glass - 14} V${top - 40}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <text x={ROD.x + 18} y={18} fontSize={15} className="fill-current">
        {t(`experiments.polymer.scene.${shown.state}`)}
      </text>
      <text x={ROD.x - 18} y={18} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.polymer.scene.longest", { n: formatNumber(shown.largest, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 420, height: 196, left: 44, right: 408, top: 18, foot: 150 };
/** The bars' lengths: each from here to just before twice as long; the last holds all beyond. */
const BINS = Array.from({ length: 11 }, (_, k) => 2 ** k);
const LAST = BINS.length - 1;
/** Flory's last bar is what the others leave: its chains have no longest. */
const FLORY_TO = BINS[LAST];

const binOf = (length: number) => Math.min(LAST, Math.floor(Math.log2(length)));

/** For each bar, the share of the small molecules that sit in molecules that long. */
function countedShares(beaker: Beaker): number[] {
  const shares = BINS.map(() => 0);
  for (const size of beaker.sizes) shares[binOf(size)] += size / beaker.arms.length;
  return shares;
}

/** The same by the formula, for two-armed molecules. */
function florysShares(progress: number, balance: number): number[] {
  const shares = BINS.map(() => 0);
  for (let n = 1; n < FLORY_TO; n += 1) shares[binOf(n)] += n * chains(n, progress, balance);
  shares[LAST] = Math.max(0, 1 - shares.reduce((sum, share) => sum + share, 0));
  return shares;
}

/** How long the molecules are that the small ones sit in, each bar twice as long as the one before. */
export function LengthsView({ beaker, batch }: { beaker: Beaker; batch: Batch }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const { progress, balance, branched } = batch;
  const counted = useMemo(() => countedShares(beaker), [beaker]);
  const flory = useMemo(() => (branched === 0 ? florysShares(progress, balance) : null), [progress, balance, branched]);
  const wide = (right - left) / BINS.length;
  const yOf = (share: number) => foot - share * (foot - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.polymer.view_lengths")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((share) => (
        <g key={share}>
          <line x1={left} y1={yOf(share)} x2={right} y2={yOf(share)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={left - 5} y={yOf(share) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      {counted.map((share, k) => (
        <g key={BINS[k]}>
          <rect
            x={left + k * wide + 3}
            y={yOf(share)}
            width={wide - 6}
            height={foot - yOf(share)}
            fill={hue(BLUE_HUE)}
            fillOpacity={0.65}
          />
          {flory && (
            <circle
              cx={left + (k + 0.5) * wide}
              cy={yOf(flory[k])}
              r={3.4}
              fill={hue(FLORY_HUE)}
              stroke="currentColor"
            />
          )}
          <text x={left + (k + 0.5) * wide} y={foot + 14} fontSize={9.5} textAnchor="middle" className="fill-current">
            {k === 0 ? "1" : `${BINS[k]}${k === LAST ? "+" : "–"}`}
          </text>
        </g>
      ))}
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <text x={right} y={foot + 32} fontSize={10.5} textAnchor="end" className="fill-current">
        {t("experiments.polymer.chart.axis")}
      </text>
      <rect x={left} y={foot + 24} width={9} height={9} fill={hue(BLUE_HUE)} fillOpacity={0.65} />
      <text x={left + 13} y={foot + 32} fontSize={10.5} className="fill-current">
        {t("experiments.polymer.chart.counted")}
      </text>
      {flory && (
        <>
          <circle cx={left + 98} cy={foot + 28.5} r={3.4} fill={hue(FLORY_HUE)} stroke="currentColor" />
          <text x={left + 105} y={foot + 32} fontSize={10.5} className="fill-current">
            {t("experiments.polymer.chart.flory")}
          </text>
        </>
      )}
    </svg>
  );
}

const TRICK = { width: 440, height: 262, left: 40, right: 424, top: 26, foot: 216, most: 200, from: 0.9 };
/** The three mixtures of the trick: the red hands for each blue one. */
const MIXES = [
  { key: "even", balance: 1, hue: RED_HUE },
  { key: "one", balance: 0.99, hue: FLORY_HUE },
  { key: "five", balance: 0.95, hue: BLUE_HUE },
] as const;

/** The trick: the mean length over the last ten per cent, for an even mixture and two that lack red hands. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, most, from } = TRICK;
  const xOf = (p: number) => left + ((p - from) / (1 - from)) * (right - left);
  const yOf = (length: number) => foot - (length / most) * (foot - top);
  const lengthOf = (p: number, balance: number) => meanLength(p, balance) ?? Infinity;
  const curve = (balance: number) =>
    Array.from({ length: 401 }, (_, k) => from + (k / 400) * (1 - from))
      .map((p) => [p, lengthOf(p, balance)] as const)
      .filter(([, length]) => length <= most)
      .map(([p, length]) => `${xOf(p).toFixed(1)},${yOf(length).toFixed(1)}`)
      .join(" ");
  const mark = yOf(THREAD_LENGTH);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.polymer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 50, 100, 150, 200].map((length) => (
        <g key={length}>
          <line x1={left} y1={yOf(length)} x2={right} y2={yOf(length)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 5} y={yOf(length) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(length, 0, locale)}
          </text>
        </g>
      ))}
      {[0.9, 0.92, 0.94, 0.96, 0.98, 1].map((p) => (
        <text key={p} x={xOf(p)} y={foot + 15} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(100 * p, 0, locale)}
        </text>
      ))}
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <text x={left + 6} y={top - 10} fontSize={11} className="fill-current">
        {t("experiments.polymer.trick.length")}
      </text>
      <text x={right} y={foot + 34} fontSize={11} textAnchor="end" className="fill-current">
        {`${t("experiments.polymer.trick.axis")}, %`}
      </text>
      <line x1={left} y1={mark} x2={right} y2={mark} stroke="currentColor" strokeDasharray="5 4" />
      <text x={left + 6} y={mark - 6} fontSize={11} className="fill-current">
        {t("experiments.polymer.trick.mark")}
      </text>
      {MIXES.map((mix, k) => (
        <g key={mix.key}>
          <polyline points={curve(mix.balance)} fill="none" stroke={hue(mix.hue)} strokeWidth={2.4} />
          <line
            x1={left + 8}
            y1={top + 12 + 17 * k}
            x2={left + 28}
            y2={top + 12 + 17 * k}
            stroke={hue(mix.hue)}
            strokeWidth={2.4}
          />
          <text x={left + 34} y={top + 16 + 17 * k} fontSize={11} className="fill-current">
            {t(`experiments.polymer.trick.${mix.key}`)}
          </text>
        </g>
      ))}
      {[0.9, 0.99].map((p) => (
        <circle key={p} cx={xOf(p)} cy={yOf(lengthOf(p, 1))} r={4} fill={hue(RED_HUE)} />
      ))}
    </svg>
  );
}
