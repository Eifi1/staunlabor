/**
 * The main drawing of the surfer who starts over on chosen pages: `WebView`,
 * the web, its link farm and the surfer; a press on a page makes it a start
 * page.
 *
 * Apart from `pagerank-charts.tsx`, the shares and the votes, for the size
 * limits. Every number drawn is the port's (`simulate/pagerank.ts`); where a page
 * stands is the drawing's own.
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NOTHING, WEBS, links as linksOf, type Walk, type Web, type WebName } from "./simulate/pagerank";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the web's own pages, the shop with its farm, the surfer and the start pages. */
export const PAGE_HUE = 0;
export const SHOP_HUE = 4;
const SURFER_HUE = 2;

const FRAME = { width: 440, height: 412 } as const;
/** The radius a page with every share would have, px: a disc's area is the share. */
const WHOLE = 60;

/** The surfer's counts are drawn from this many clicks on: after three, one visit would be a disc of a third. */
export const COUNTS_FROM = 20;

type Point = readonly [number, number];
const PLACES: Record<WebName, readonly Point[]> = {
  town: [
    [220, 72],
    [95, 125],
    [150, 218],
    [60, 218],
    [95, 328],
    [330, 125],
    [385, 218],
    [290, 218],
    [350, 330],
    [220, 305],
  ],
  four: [
    [170, 90],
    [90, 230],
    [300, 190],
    [300, 330],
  ],
};

/** A page's letter. */
export const letter = (page: number) => String.fromCharCode(65 + page);

/** The pages' names in the reader's language: the town's ten, or "page A" and so on. */
export function usePageNames(web: WebName): string[] {
  const { t } = useTranslation();
  return WEBS[web].map((_, page) =>
    web === "town"
      ? t(`experiments.pagerank.pages.${letter(page)}`)
      : t("experiments.pagerank.pages.plain", { page: letter(page) }),
  );
}

const radius = (share: number) => WHOLE * Math.sqrt(Math.max(0, share));

/** Where every page stands, the farm's in a fan under the shop. */
function places(web: WebName, shares: readonly number[]): Point[] {
  const base = PLACES[web];
  const farm = shares.length - base.length;
  if (farm <= 0) return [...base];
  const [x, y] = base[base.length - 1];
  const size = Math.max(...shares.slice(base.length).map(radius));
  const span = farm > 1 ? Math.min(0.7, 3.5 / (farm - 1)) : 0;
  const away = Math.max(58, radius(shares[base.length - 1]) + size + 8, span ? (2.5 * size) / span : 0);
  const fan = Array.from({ length: farm }, (_, k): Point => {
    const turn = Math.PI / 2 + (k - (farm - 1) / 2) * span;
    return [x + away * Math.cos(turn), y + away * Math.sin(turn)];
  });
  return [...base, ...fan];
}

/** One link from rim to rim, as thick as the share it carries, moved aside where one runs the other way too. */
function Link({
  from,
  to,
  rims,
  both,
  carries,
  colour,
}: {
  from: Point;
  to: Point;
  rims: Point;
  both: boolean;
  carries: number;
  colour: string | null;
}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const aside = both ? 4 : 0;
  const at = (way: number): Point => [from[0] + ux * way - uy * aside, from[1] + uy * way + ux * aside];
  const width = 0.8 + 12 * carries;
  const end = Math.max(length - rims[1] - 2, length / 2);
  const start = at(Math.min(rims[0] + 1, length / 2));
  const neck = at(end - 5 - width);
  const tip = at(end);
  const half = 2.6 + 0.75 * width;
  // A link the surfer never takes from here is there all the same: thin and dashed.
  const unused = carries < NOTHING;
  return (
    <g opacity={colour ? 1 : 0.55}>
      <line
        x1={start[0]}
        y1={start[1]}
        x2={neck[0]}
        y2={neck[1]}
        stroke={colour ?? "currentColor"}
        strokeWidth={width}
        strokeDasharray={unused ? "3 3" : undefined}
      />
      <path
        d={`M ${tip[0]} ${tip[1]} L ${neck[0] - uy * half} ${neck[1] + ux * half} L ${neck[0] + uy * half} ${neck[1] - ux * half} z`}
        fill={colour ?? "currentColor"}
      />
    </g>
  );
}

/** Where the name of a page of the town stands, clear of its links: by its letter, for its disc's radius `r`. */
function nameSpot(
  page: number,
  r: number,
  farm: boolean,
): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  const [x, y] = PLACES.town[page];
  const above = y - r - 12;
  const below = y + r + 15;
  switch (letter(page)) {
    case "C":
      return { x: x + r + 7, y: y + 4, anchor: "start" };
    case "D":
      return { x: 5, y: below, anchor: "start" };
    case "G":
      return { x: 436, y: above, anchor: "end" };
    case "H":
      return { x: x - 10, y: below, anchor: "middle" };
    case "E":
    case "I":
      return { x, y: below, anchor: "middle" };
    case "J":
      return { x, y: farm ? above : below, anchor: "middle" };
    default:
      return { x, y: above, anchor: "middle" };
  }
}

/** Whether a page took the focus from the keyboard rather than a press: only then is its dashed ring drawn. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** The mark of a start page: a small house. */
function House({ x, y }: { x: number; y: number }) {
  const hue = useChartHue();
  return (
    <path
      d={`M ${x - 6} ${y} L ${x} ${y - 5.5} L ${x + 6} ${y} h -1.8 v 5 h -8.4 v -5 z`}
      fill={hue(SURFER_HUE)}
      stroke="var(--bg-surface)"
      strokeWidth={1}
    />
  );
}

interface PageProps {
  page: number;
  at: Point;
  share: number;
  /** The surfer's own share so far, null while the clicks are few. */
  met: number | null;
  home: boolean;
  shop: boolean;
  /** Its name on the drawing and where; none on the web of four. */
  name: { text: string; x: number; y: number; anchor: "start" | "middle" | "end" } | null;
  label: string;
  onPress?: (page: number) => void;
}

/** A page of the web's own: a ring as large as its share, filled as far as the surfer has met it; a button that makes
 *  it a start page or takes that back. */
function Page({ page, at: [x, y], share, met, home, shop, name, label, onPress }: PageProps) {
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const r = radius(share);
  const colour = hue(shop ? SHOP_HUE : PAGE_HUE);
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress?.(page);
  };
  // The letter stands in the ring, or on a small one on a disc of its own.
  const plate = Math.max(r, 9);
  return (
    <g
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={label}
      aria-pressed={onPress ? home : undefined}
      className={`outline-none ${onPress ? "cursor-pointer" : ""}`}
      onClick={() => onPress?.(page)}
      onKeyDown={onPress ? press : undefined}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <circle cx={x} cy={y} r={Math.max(r, 24)} fill="transparent" />
      <circle
        cx={x}
        cy={y}
        r={plate}
        className="fill-surface"
        stroke={share < NOTHING ? "currentColor" : colour}
        strokeWidth={share < NOTHING ? 1 : 1.8}
        strokeDasharray={share < NOTHING ? "2 2" : undefined}
      />
      {met !== null && <circle cx={x} cy={y} r={radius(met)} fill={colour} fillOpacity={0.32} />}
      {focused && (
        <circle
          cx={x}
          cy={y}
          r={plate + 5}
          fill="none"
          stroke={hue(SURFER_HUE)}
          strokeWidth={2}
          strokeDasharray="4 3"
        />
      )}
      <g fill="var(--text-primary)">
        <text x={x} y={y + 4} fontSize={11.5} fontWeight={600} textAnchor="middle">
          {letter(page)}
        </text>
        {name && (
          <text x={name.x} y={name.y} fontSize={10.5} textAnchor={name.anchor}>
            {name.text}
          </text>
        )}
      </g>
      {home && <House x={x + 0.75 * plate + 4} y={y - 0.75 * plate - 2} />}
    </g>
  );
}

/** The surfer beside the page he is on, or on the way there: along the link, or in an arc over the web when he starts
 *  over. */
function Surfer({ from, to, r, way, jumped }: { from: Point; to: Point; r: number; way: number; jumped: boolean }) {
  const hue = useChartHue();
  const colour = hue(SURFER_HUE);
  const end: Point = [to[0] - Math.max(r, 9) - 8, to[1] + 5];
  const u = way * way * (3 - 2 * way);
  const lift = jumped ? 160 * u * (1 - u) : 0;
  const x = from[0] + (end[0] - from[0]) * u;
  const y = from[1] + (end[1] - from[1]) * u - lift;
  return (
    <g pointerEvents="none" fill={colour} stroke="var(--bg-surface)" strokeWidth={1}>
      {jumped && way < 1 && (
        <path
          d={`M ${from[0]} ${from[1]} Q ${(from[0] + end[0]) / 2} ${(from[1] + end[1]) / 2 - 80} ${end[0]} ${end[1]}`}
          fill="none"
          stroke={colour}
          strokeWidth={1.4}
          strokeDasharray="4 4"
        />
      )}
      <circle cx={x} cy={y - 12} r={4} />
      <path d={`M ${x - 5.5} ${y} q 0 -8 5.5 -8 q 5.5 0 5.5 8 z`} />
    </g>
  );
}

/**
 * The web: every page a ring whose area is its share seen from the start pages,
 * filled as far as the surfer has met it so far; every link as thick as the
 * share it carries, dashed where he never comes; the farm's pages in a fan under
 * the shop; the surfer on the way (`way` 0 to 1 of the last click).
 */
export function WebView({
  web,
  shares,
  walk,
  way,
  onPress,
}: {
  web: Web;
  shares: readonly number[];
  walk: Walk;
  way: number;
  onPress?: (page: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const names = usePageNames(web.web);
  const links = linksOf(web);
  const at = places(web.web, shares);
  const own = names.length;
  const moved = walk.clicks > 0 && way < 1;
  const rim = (page: number) => Math.max(radius(shares[page]), page < own ? 9 : 4);
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="group"
      aria-label={t("experiments.pagerank.view_web")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {links.map((out, page) =>
        out.map((to) => (
          <Link
            key={`${page}-${to}`}
            from={at[page]}
            to={at[to]}
            rims={[rim(page), rim(to)]}
            both={links[to].includes(page)}
            carries={(web.d * shares[page]) / out.length}
            colour={moved && !walk.jumped && walk.came_from === page && walk.page === to ? hue(SURFER_HUE) : null}
          />
        )),
      )}
      {shares.slice(own).map((share, k) => (
        <g key={k}>
          <circle
            cx={at[own + k][0]}
            cy={at[own + k][1]}
            r={rim(own + k)}
            className="fill-surface"
            stroke={hue(SHOP_HUE)}
            strokeWidth={1.4}
            strokeDasharray={share < NOTHING ? "2 2" : undefined}
          />
          {walk.clicks >= COUNTS_FROM && (
            <circle
              cx={at[own + k][0]}
              cy={at[own + k][1]}
              r={radius(walk.visits[own + k] / walk.clicks)}
              fill={hue(SHOP_HUE)}
              fillOpacity={0.32}
            />
          )}
        </g>
      ))}
      {names.map((name, page) => (
        <Page
          key={page}
          page={page}
          at={at[page]}
          share={shares[page]}
          met={walk.clicks >= COUNTS_FROM ? walk.visits[page] / walk.clicks : null}
          home={web.homes.includes(page)}
          shop={web.web === "town" && page === own - 1}
          name={web.web === "town" ? { text: name, ...nameSpot(page, rim(page), web.farm > 0) } : null}
          label={t("experiments.pagerank.page_label", {
            page: letter(page),
            name,
            share: formatNumber(100 * shares[page], 1, locale),
          })}
          onPress={onPress}
        />
      ))}
      <Surfer
        from={at[walk.came_from]}
        to={at[walk.page]}
        r={radius(shares[walk.page])}
        way={walk.clicks ? way : 1}
        jumped={walk.jumped}
      />
    </svg>
  );
}
