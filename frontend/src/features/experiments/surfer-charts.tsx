/**
 * The charts of the surfer who throws dice: `SharesView` (each page's share,
 * reckoned and met so far), `NearView` (how far the run and the rounds still
 * are from the shares), `VotesView` (links to a page beside its share) and
 * `BoredomView` (the shares over the probability of following a link).
 *
 * Apart from `surfer-views.tsx`, the web itself, for the size limits (Marcel,
 * 2026-12-11). Every number drawn is the port's (`simulate/surfer.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_CLICKS, rounds, shares as sharesOf, type Links, type Walk, type WebFigures } from "./simulate/surfer";
import { STAGE, VIEW_FRAME } from "./stage";
import { FARM_HUE, PAGE_HUE, SURFER_HUE, letter } from "./surfer-views";

const BARS = { width: 440, height: 200, left: 40, right: 430, top: 14, foot: 172 } as const;

/** Each page's share as an outline, and how often the surfer has been there so far, filled; the farm's pages last. */
export function SharesView({ shares, walk, own }: { shares: readonly number[]; walk: Walk; own: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const met = shares.map((_, page) => (walk.clicks ? walk.visits[page] / walk.clicks : 0));
  // Up to the next tenth over the highest bar, but no surge of the first few clicks beyond it.
  const top = Math.min(1, Math.ceil(10 * Math.max(...shares) + 0.5) / 10);
  const slot = (BARS.right - BARS.left) / shares.length;
  const yOf = (v: number) => BARS.foot - (Math.min(v, top) / top) * (BARS.foot - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.surfer.view_shares")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={BARS.left} y1={BARS.foot} x2={BARS.right} y2={BARS.foot} stroke="currentColor" />
      {[0, top / 2, top].map((v) => (
        <text key={v} x={BARS.left - 4} y={yOf(v) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * v, 0, locale)} %`}
        </text>
      ))}
      {shares.map((share, page) => {
        const x = BARS.left + page * slot + 0.15 * slot;
        const colour = hue(page >= own ? FARM_HUE : PAGE_HUE);
        return (
          <g key={page}>
            <rect
              x={x}
              y={yOf(met[page])}
              width={0.7 * slot}
              height={BARS.foot - yOf(met[page])}
              fill={colour}
              fillOpacity={0.4}
            />
            <rect
              x={x}
              y={yOf(share)}
              width={0.7 * slot}
              height={BARS.foot - yOf(share)}
              fill="none"
              stroke={colour}
              strokeWidth={1.6}
            />
            <text
              x={x + 0.35 * slot}
              y={BARS.foot + 15}
              fontSize={11}
              textAnchor="middle"
              fontWeight={page === walk.page ? 700 : 400}
              fill={page === walk.page ? hue(SURFER_HUE) : "currentColor"}
            >
              {page >= own ? "·" : letter(page)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const NEAR = { width: 440, height: 240, left: 46, right: 428, top: 16, foot: 198, decades: 5 } as const;
/** The rounds the chart shows, enough to fall through its foot at the usual d. */
const SHOWN_ROUNDS = 100;

/**
 * How much of the share still lies on the wrong page, both axes in powers of
 * ten: the surfer's counts after so many clicks, about 1/√n (dashed), and the
 * rounds of reckoning after so many passes.
 */
export function NearView({ links, d, walk }: { links: Links; d: number; walk: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wrong = useMemo(() => rounds(links, d, SHOWN_ROUNDS), [links, d]);
  const n = (key: string) => t(`experiments.surfer.near.${key}`);
  const least = 10 ** -NEAR.decades;
  const xOf = (count: number) => NEAR.left + (Math.log10(count) / Math.log10(MOST_CLICKS)) * (NEAR.right - NEAR.left);
  const yOf = (v: number) => NEAR.top + (-Math.log10(v) / NEAR.decades) * (NEAR.foot - NEAR.top);
  const path = (points: (readonly [number, number])[]) =>
    points
      .filter(([, v]) => v >= least)
      .map(([k, v]) => `${xOf(k).toFixed(1)},${yOf(v).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${NEAR.width} ${NEAR.height}`}
      role="img"
      aria-label={t("experiments.surfer.view_near")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={NEAR.left} y1={NEAR.foot} x2={NEAR.right} y2={NEAR.foot} />
        <line x1={NEAR.left} y1={NEAR.top} x2={NEAR.left} y2={NEAR.foot} />
        <line
          x1={xOf(1)}
          y1={yOf(1)}
          x2={xOf(MOST_CLICKS)}
          y2={yOf(1 / Math.sqrt(MOST_CLICKS))}
          strokeDasharray="4 4"
          strokeOpacity={0.6}
        />
      </g>
      <g fontSize={10} className="fill-current">
        {[1, 0.1, 0.01, 0.001, 0.0001].map((v, k) => (
          <text key={v} x={NEAR.left - 4} y={yOf(v) + 4} textAnchor="end">
            {`${formatNumber(100 * v, Math.max(0, k - 2), locale)} %`}
          </text>
        ))}
        {[1, 10, 100, 1000, 10_000, 100_000].map((v) => (
          <text key={v} x={xOf(v)} y={NEAR.foot + 14} textAnchor={v === MOST_CLICKS ? "end" : "middle"}>
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={NEAR.right} y={NEAR.height - 8} textAnchor="end">
          {n("axis")}
        </text>
      </g>
      <polyline
        points={path(wrong.slice(1).map((v, k) => [k + 1, v] as const))}
        fill="none"
        stroke={hue(PAGE_HUE)}
        strokeWidth={2.2}
      />
      <polyline points={path([...walk.trail])} fill="none" stroke={hue(SURFER_HUE)} strokeWidth={2.2} />
      {walk.trail.map(([k, v]) =>
        v >= least ? <circle key={k} cx={xOf(k)} cy={yOf(v)} r={2.6} fill={hue(SURFER_HUE)} /> : null,
      )}
      <g fontSize={11} fontWeight={600} textAnchor="end">
        <text x={NEAR.right} y={NEAR.top + 8} fill={hue(SURFER_HUE)}>
          {n("surfer")}
        </text>
        <text x={NEAR.right} y={NEAR.top + 24} fill={hue(PAGE_HUE)}>
          {n("rounds")}
        </text>
      </g>
    </svg>
  );
}

const VOTES = { width: 440, row: 22, top: 30, middle: 176, count: 14, bar: 170 } as const;

/** Every page of the web, the most important on top: to the left the links to it, one stroke each, to the right its
 *  share. */
export function VotesView({ figures }: { figures: WebFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { order, shares, links_in: linksIn } = figures;
  const height = VOTES.top + order.length * VOTES.row + 8;
  const most = Math.max(...shares);
  return (
    <svg
      viewBox={`0 0 ${VOTES.width} ${height}`}
      role="img"
      aria-label={t("experiments.surfer.view_votes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        <text x={VOTES.middle - 16} y={18} textAnchor="end">
          {t("experiments.surfer.votes.links")}
        </text>
        <text x={VOTES.middle + 16} y={18}>
          {t("experiments.surfer.votes.share")}
        </text>
      </g>
      {order.map((page, k) => {
        const y = VOTES.top + k * VOTES.row;
        const width = (shares[page] / most) * VOTES.bar;
        return (
          <g key={page}>
            <text
              x={VOTES.middle}
              y={y + 14}
              fontSize={13}
              fontWeight={600}
              textAnchor="middle"
              fill="var(--text-primary)"
            >
              {letter(page)}
            </text>
            {Array.from({ length: linksIn[page] }, (_, i) => (
              <rect
                key={i}
                x={VOTES.middle - 16 - (i + 1) * VOTES.count + 2}
                y={y + 3}
                width={VOTES.count - 4}
                height={13}
                rx={2}
                fill="currentColor"
                fillOpacity={0.55}
              />
            ))}
            <rect x={VOTES.middle + 16} y={y + 3} width={width} height={13} rx={2} fill={hue(PAGE_HUE)} />
            <text x={VOTES.middle + 22 + width} y={y + 14} fontSize={11} className="fill-current">
              {`${formatNumber(100 * shares[page], 1, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const BORED = { width: 440, height: 250, left: 46, right: 424, top: 16, foot: 206, points: 50 } as const;
/** Where along the curves the first three pages' letters stand. */
const LETTERS_AT = 0.7;

/** Every page's share over the probability of following a link, from always bored to never; `d` marked. */
export function BoredomView({ links, d }: { links: Links; d: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () => Array.from({ length: BORED.points + 1 }, (_, k) => sharesOf(links, k / BORED.points)),
    [links],
  );
  const top = Math.min(1, Math.ceil(10 * Math.max(...curves.flat())) / 10);
  const xOf = (p: number) => BORED.left + p * (BORED.right - BORED.left);
  const yOf = (v: number) => BORED.foot - (v / top) * (BORED.foot - BORED.top);
  const at = curves[Math.round(LETTERS_AT * BORED.points)];
  const first = links
    .map((_, page) => page)
    .sort((a, b) => at[b] - at[a])
    .slice(0, 3);
  const order = [...links.map((_, page) => page).filter((page) => !first.includes(page)), ...first];
  return (
    <svg
      viewBox={`0 0 ${BORED.width} ${BORED.height}`}
      role="img"
      aria-label={t("experiments.surfer.view_boredom")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={BORED.left} y1={BORED.foot} x2={BORED.right} y2={BORED.foot} />
        <line x1={BORED.left} y1={BORED.top} x2={BORED.left} y2={BORED.foot} />
        <line x1={xOf(d)} y1={BORED.top} x2={xOf(d)} y2={BORED.foot} strokeDasharray="4 4" strokeOpacity={0.7} />
      </g>
      <g fontSize={10} className="fill-current">
        {[0, top / 2, top].map((v) => (
          <text key={v} x={BORED.left - 4} y={yOf(v) + 4} textAnchor="end">
            {`${formatNumber(100 * v, 0, locale)} %`}
          </text>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <text key={p} x={xOf(p)} y={BORED.foot + 14} textAnchor="middle">
            {formatNumber(p, p === 0 || p === 1 ? 0 : p === 0.5 ? 1 : 2, locale)}
          </text>
        ))}
        <text x={BORED.right} y={BORED.height - 10} textAnchor="end">
          {t("experiments.surfer.boredom.axis")}
        </text>
      </g>
      {order.map((page) => (
        <polyline
          key={page}
          points={curves.map((x, k) => `${xOf(k / BORED.points).toFixed(1)},${yOf(x[page]).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={first.includes(page) ? hue(PAGE_HUE) : "currentColor"}
          strokeOpacity={first.includes(page) ? 1 : 0.4}
          strokeWidth={first.includes(page) ? 2.2 : 1.2}
        />
      ))}
      {first.map((page) => (
        <text
          key={page}
          x={xOf(LETTERS_AT) - 4}
          y={yOf(at[page]) - 5}
          fontSize={12}
          fontWeight={600}
          textAnchor="end"
          fill={hue(PAGE_HUE)}
        >
          {letter(page)}
        </text>
      ))}
    </svg>
  );
}
