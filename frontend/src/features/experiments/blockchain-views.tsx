/**
 * The drawings of the chain of blocks (`experiments.blockchain`): `ChainView`, the five blocks under one another, each naming the
 * fingerprint of the one before it, with the crack where it names an old one, and how everybody else's copy ends; and `RaceChart`,
 * the forger's chance to draw level over the blocks the others have found meanwhile.
 *
 * Apart from `blockchain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state. Every number
 * drawn is the port's (`simulate/blockchain.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { catchUp, ENTRIES, MOST_BEHIND, SETTLED, type Block } from "./simulate/blockchain";
import { STAGE, VIEW_FRAME } from "./stage";

const BLOCK_HUE = 0;
const CHANCE_HUE = 3;
const BAD = "var(--danger)";

/** The chain in its own units: a block's place and size, the gap a link crosses, and where a link leaves and arrives. */
const CHAIN = {
  width: 360,
  height: 312,
  x: 8,
  y: 8,
  block: 40,
  gap: 16,
  wide: 344,
  text: 34,
  leaves: 262,
  arrives: 104,
};
/** So many of a fingerprint's 64 digits are shown. */
const SHOWN = 8;

const topOf = (k: number) => CHAIN.y + k * (CHAIN.block + CHAIN.gap);

/** The block the forger is at just now, from 1, and the nonce he tries. */
export interface Working {
  number: number;
  nonce: number;
}

/** One block: its number, its entry and nonce; under them the fingerprint it names and its own. */
function BlockRow({ k, block, forged, trying }: { k: number; block: Block; forged: boolean; trying: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.blockchain.scene.${key}`);
  const y = topOf(k);
  const right = CHAIN.x + CHAIN.wide - 24;
  const [payer, payee] = ENTRIES[k];
  const sound = block.worked && trying === null;
  return (
    <g fontSize={12} fill="var(--text-primary)">
      <rect
        x={CHAIN.x}
        y={y}
        width={CHAIN.wide}
        height={CHAIN.block}
        rx={6}
        fill={sound ? hue(BLOCK_HUE) : "none"}
        fillOpacity={0.14}
        stroke={sound ? hue(BLOCK_HUE) : BAD}
        strokeWidth={1.5}
        strokeDasharray={sound ? undefined : "5 3"}
      />
      <text x={CHAIN.x + 13} y={y + 26} textAnchor="middle" fontSize={16} fontWeight={700}>
        {formatNumber(k + 1, 0, locale)}
      </text>
      <text x={CHAIN.text} y={y + 16} fontWeight={600} fill={forged ? BAD : undefined}>
        {`${payer} > ${payee}: ${block.amount}`}
      </text>
      <text x={right} y={y + 16} textAnchor="end">
        {`${s("nonce")} ${formatNumber(trying ?? block.nonce, 0, locale)}`}
      </text>
      <text x={CHAIN.text} y={y + 32}>
        {s("before")}{" "}
        <tspan className="font-mono" fill={block.linked ? undefined : BAD}>
          {block.before.slice(0, SHOWN)}
        </tspan>
      </text>
      <text x={right} y={y + 32} textAnchor="end">
        {s("own")} <tspan className="font-mono">{trying === null ? block.own.slice(0, SHOWN) : "…"}</tspan>
      </text>
      {trying === null && (
        <text x={right + 12} y={y + 32} textAnchor="middle" fontWeight={700} fill={block.worked ? undefined : BAD}>
          {block.worked ? "✓" : "✗"}
        </text>
      )}
    </g>
  );
}

/** The link from a block's own fingerprint to the next block's mention of it, or the crack where the two differ. */
function LinkMark({ k, whole }: { k: number; whole: boolean }) {
  const y = topOf(k) - CHAIN.gap;
  const middle = (CHAIN.leaves + CHAIN.arrives) / 2;
  return (
    <g data-testid={whole ? "link" : "crack"}>
      <line
        x1={CHAIN.leaves}
        y1={y}
        x2={CHAIN.arrives}
        y2={y + CHAIN.gap}
        stroke={whole ? "currentColor" : BAD}
        strokeWidth={whole ? 2.5 : 2}
        strokeDasharray={whole ? undefined : "4 5"}
      />
      {!whole && (
        <>
          <circle cx={middle} cy={y + CHAIN.gap / 2} r={7.5} fill="var(--bg-surface-2)" stroke={BAD} />
          <text x={middle} y={y + CHAIN.gap / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={BAD}>
            ✗
          </text>
        </>
      )}
    </g>
  );
}

/** The chain as it stands; `forged` is the entry changed, from 1 (0: none), `end` the last fingerprint in everybody else's copy. */
export function ChainView({
  chain,
  forged,
  end,
  working = null,
}: {
  chain: readonly Block[];
  forged: number;
  end: string;
  working?: Working | null;
}) {
  const { t } = useTranslation();
  const same = chain[chain.length - 1].own === end;
  const foot = topOf(chain.length) + 6;
  const right = CHAIN.x + CHAIN.wide - 24;
  return (
    <svg
      viewBox={`0 0 ${CHAIN.width} ${CHAIN.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.blockchain.view_chain")}
    >
      {chain.map((block, k) => (
        <BlockRow
          key={k}
          k={k}
          block={block}
          forged={forged === k + 1}
          trying={working?.number === k + 1 ? working.nonce : null}
        />
      ))}
      {chain.slice(1).map((block, k) => (
        <LinkMark key={k} k={k + 1} whole={block.linked} />
      ))}
      <g fontSize={12} fill="var(--text-primary)" data-testid={same ? "same-end" : "other-end"}>
        <text x={right} y={foot} textAnchor="end">
          {t("experiments.blockchain.scene.others")} <tspan className="font-mono">{end.slice(0, SHOWN)}</tspan>
        </text>
        <text x={right + 12} y={foot} textAnchor="middle" fontWeight={700} fill={same ? undefined : BAD}>
          {same ? "=" : "≠"}
        </text>
      </g>
    </svg>
  );
}

/** The chart in its own units; its scale goes from certainty down to `floor`, a factor of ten a step. */
const CHART = { width: 360, height: 212, left: 66, right: 344, top: 16, bottom: 164, floor: 1e-6 };
const across = (behind: number) => CHART.left + (behind / MOST_BEHIND) * (CHART.right - CHART.left);
const level = (chance: number) =>
  CHART.top + (Math.log10(chance) / Math.log10(CHART.floor)) * (CHART.bottom - CHART.top);
const BEHIND = Array.from({ length: MOST_BEHIND + 1 }, (_, behind) => behind);

/** The chance to draw level after so many blocks of the others, for the share the reader set; the large dot is his number of blocks. */
export function RaceChart({ share, behind }: { share: number; behind: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const color = hue(CHANCE_HUE);
  const points = BEHIND.map((z) => ({ z, chance: catchUp(share, z) })).filter(({ chance }) => chance >= CHART.floor);
  const now = catchUp(share, behind);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.blockchain.view_race")}
      data-no-dock
    >
      <g stroke="currentColor" fontSize={12}>
        {[0, 2, 4, 6].map((power) => (
          <g key={power}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={level(10 ** -power)}
              y2={level(10 ** -power)}
              strokeOpacity={power === 6 ? 1 : 0.25}
            />
            <text x={CHART.left - 6} y={level(10 ** -power) + 4} textAnchor="end" fill="currentColor" stroke="none">
              {`${formatNumber(10 ** (2 - power), Math.max(0, power - 2), locale)}\u00a0%`}
            </text>
          </g>
        ))}
        <line
          x1={CHART.left}
          x2={CHART.right}
          y1={level(SETTLED)}
          y2={level(SETTLED)}
          strokeDasharray="6 4"
          strokeOpacity={0.7}
        />
        {[0, 5, 10, 15, 20, 25, 30].map((z) => (
          <g key={z}>
            <line x1={across(z)} x2={across(z)} y1={CHART.bottom} y2={CHART.bottom + 5} />
            <text x={across(z)} y={CHART.bottom + 19} textAnchor="middle" fill="currentColor" stroke="none">
              {formatNumber(z, 0, locale)}
            </text>
          </g>
        ))}
      </g>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.bottom + 38}
        fontSize={12}
        textAnchor="middle"
        fill="currentColor"
      >
        {t("experiments.blockchain.chart.blocks")}
      </text>
      {points.map(({ z, chance }) => (
        <circle key={z} cx={across(z)} cy={level(chance)} r={2.5} fill={color} />
      ))}
      {now >= CHART.floor ? (
        <circle
          cx={across(behind)}
          cy={level(now)}
          r={6}
          fill={color}
          stroke="var(--text-primary)"
          strokeWidth={1.5}
          data-testid="now"
        />
      ) : (
        <path
          d={`M${across(behind) - 6},${CHART.bottom - 12} h12 l-6,10 Z`}
          fill={color}
          stroke="var(--text-primary)"
          data-testid="below"
        />
      )}
    </svg>
  );
}
