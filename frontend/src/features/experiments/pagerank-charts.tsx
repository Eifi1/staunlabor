/**
 * The charts of the surfer who starts over on chosen pages: `BarsView` (each
 * page's share from the start pages, beside its share with every page as one)
 * and `VotesView` (the shares seen from each single page, and their mean).
 *
 * Every number drawn is the port's (`simulate/pagerank.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COUNTS_FROM, PAGE_HUE, SHOP_HUE, letter, usePageNames } from "./pagerank-views";
import { NOTHING, figures, views, type PagerankFigures, type Walk, type Web } from "./simulate/pagerank";
import { STAGE, VIEW_FRAME } from "./stage";

const BARS = { width: 440, row: 22, top: 26, left: 128, right: 376 } as const;

/** Each page's share seen from the start pages, with the surfer's counts filled in, and a stroke where it stood with
 *  every page a start; the farm's pages in one row. */
export function BarsView({ web, shown, walk }: { web: Web; shown: PagerankFigures; walk: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const names = usePageNames(web.web);
  const own = names.length;
  const sum = (x: readonly number[]) => x.slice(own).reduce((a, b) => a + b, 0);
  const rows = names.map((name, page) => ({
    name: web.web === "town" ? `${letter(page)}  ${name}` : name,
    share: shown.shares[page],
    before: shown.everywhere[page],
    met: walk.clicks >= COUNTS_FROM ? walk.visits[page] / walk.clicks : 0,
    hue: web.web === "town" && page === own - 1 ? SHOP_HUE : PAGE_HUE,
  }));
  if (web.farm > 0)
    rows.push({
      name: t("experiments.pagerank.farm_pages"),
      share: sum(shown.shares),
      before: sum(shown.everywhere),
      met: walk.clicks >= COUNTS_FROM ? sum(walk.visits) / walk.clicks : 0,
      hue: SHOP_HUE,
    });
  const top = Math.min(
    1,
    Math.ceil(10 * Math.max(...rows.map((row) => Math.max(row.share, row.before, row.met)))) / 10,
  );
  const wide = (v: number) => (v / top) * (BARS.right - BARS.left);
  const height = BARS.top + rows.length * BARS.row + 6;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${height}`}
      role="img"
      aria-label={t("experiments.pagerank.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        <text x={BARS.left} y={15}>
          0
        </text>
        <text x={BARS.right} y={15} textAnchor="end">{`${formatNumber(100 * top, 0, locale)} %`}</text>
      </g>
      {rows.map((row, k) => {
        const y = BARS.top + k * BARS.row;
        const colour = hue(row.hue);
        return (
          <g key={row.name}>
            <text x={8} y={y + 13} fontSize={11} fill="var(--text-primary)">
              {row.name}
            </text>
            <rect x={BARS.left} y={y + 3} width={wide(row.met)} height={13} fill={colour} fillOpacity={0.4} />
            <rect
              x={BARS.left}
              y={y + 3}
              width={wide(row.share)}
              height={13}
              fill="none"
              stroke={colour}
              strokeWidth={1.6}
            />
            <line
              x1={BARS.left + wide(row.before)}
              x2={BARS.left + wide(row.before)}
              y1={y}
              y2={y + 19}
              stroke="var(--text-primary)"
              strokeWidth={2}
            />
            <text x={BARS.width - 8} y={y + 13} fontSize={11} textAnchor="end" fill="var(--text-primary)">
              {`${formatNumber(100 * row.share, 1, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const VOTES = { width: 440, left: 112, top: 40, row: 20, right: 434 } as const;

/** The shares seen from each single page, a line for each start, a column for each page; the farm's pages share a
 *  line and a column; under them the mean of all lines, each page's one vote. */
export function VotesView({ web }: { web: Web }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const names = usePageNames(web.web);
  const own = names.length;
  const seen = useMemo(() => views(web), [web]);
  const mean = useMemo(() => figures(web).everywhere, [web]);
  const v = (key: string, o?: Record<string, number>) => t(`experiments.pagerank.votes.${key}`, o);
  /** A view as the columns show it: the web's own pages, then the farm's together. */
  const columns = (x: readonly number[]) =>
    web.farm > 0 ? [...x.slice(0, own), x.slice(own).reduce((a, b) => a + b, 0)] : x.slice(0, own);
  const rows = seen.map((view, page) => ({
    name:
      page === own
        ? v("farm", { count: web.farm })
        : web.web === "town"
          ? `${letter(page)}  ${names[page]}`
          : names[page],
    cells: columns(view),
  }));
  const count = rows[0].cells.length;
  const step = (VOTES.right - VOTES.left) / count;
  const foot = VOTES.top + rows.length * VOTES.row + 6;
  const line = (cells: readonly number[], y: number, bold: boolean) =>
    cells.map((share, page) => {
      const x = VOTES.left + page * step;
      const colour = hue(web.web === "town" && page >= own - 1 ? SHOP_HUE : PAGE_HUE);
      const whole = Math.round(100 * share);
      return (
        <g key={page}>
          <rect
            x={x + 1}
            y={y + 1}
            width={step - 2}
            height={VOTES.row - 2}
            fill={share < NOTHING ? "none" : colour}
            fillOpacity={Math.min(0.45, 0.06 + 0.8 * share)}
          />
          <text
            x={x + step / 2}
            y={y + 14}
            fontSize={10}
            fontWeight={bold ? 700 : 400}
            textAnchor="middle"
            fill="var(--text-primary)"
          >
            {share < NOTHING ? "" : whole < 1 ? "<1" : formatNumber(whole, 0, locale)}
          </text>
        </g>
      );
    });
  return (
    <svg
      viewBox={`0 0 ${VOTES.width} ${foot + VOTES.row + 8}`}
      role="img"
      aria-label={t("experiments.pagerank.view_votes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        <text x={8} y={32}>
          {v("from")}
        </text>
        <text x={VOTES.right} y={14} textAnchor="end">
          {v("share")}
        </text>
        {rows[0].cells.map((_, page) => (
          <text
            key={page}
            x={VOTES.left + (page + 0.5) * step}
            y={32}
            textAnchor="middle"
            fontSize={page < own ? 11 : 9}
          >
            {page < own ? letter(page) : v("farm_column")}
          </text>
        ))}
      </g>
      {rows.map((row, k) => {
        const y = VOTES.top + k * VOTES.row;
        return (
          <g key={row.name}>
            <text x={8} y={y + 14} fontSize={10.5} fill="var(--text-primary)">
              {row.name}
            </text>
            {line(row.cells, y, false)}
          </g>
        );
      })}
      <line x1={8} x2={VOTES.right} y1={foot - 3} y2={foot - 3} stroke="currentColor" />
      <text x={8} y={foot + 14} fontSize={10.5} fontWeight={700} fill="var(--text-primary)">
        {v("mean")}
      </text>
      {line(columns(mean), foot, true)}
    </svg>
  );
}
