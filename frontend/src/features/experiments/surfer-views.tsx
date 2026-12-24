/**
 * The main drawing of the surfer who throws dice: `WebView`, the pages as discs
 * with their links, the surfer on them, and a press on two pages after each
 * other to put a link in or take it out.
 *
 * Apart from `surfer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `surfer-charts.tsx` the
 * charts, `surfer-sections.tsx` the text below. Every number drawn is the
 * port's (`simulate/surfer.ts`); where a page stands is the drawing's own.
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Links, Network, Walk } from "./simulate/surfer";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the web's own pages, the link farm's, the surfer. */
export const PAGE_HUE = 0;
export const FARM_HUE = 4;
export const SURFER_HUE = 2;

const FRAME = { width: 440, height: 400 } as const;
/** The radius a page with every share would have, px: a disc's area is the share. */
const WHOLE = 78;

type Point = readonly [number, number];
const PLACES: Record<Network, readonly Point[]> = {
  eleven: [
    [40, 42],
    [150, 95],
    [320, 95],
    [42, 150],
    [205, 222],
    [58, 240],
    [108, 340],
    [180, 362],
    [235, 24],
    [330, 196],
    [345, 306],
  ],
  three: [
    [110, 105],
    [330, 105],
    [220, 275],
  ],
  ring: [
    [220, 62],
    [330, 125],
    [330, 250],
    [220, 313],
    [110, 250],
    [110, 125],
  ],
};

/** A page's name: its letter, or the farm's page by its number. */
export const letter = (page: number) => String.fromCharCode(65 + page);

const radius = (share: number) => WHOLE * Math.sqrt(Math.max(0, share));

/** Where every page stands, the farm's round the last page of the web, open towards the drawing's middle. */
function places(network: Network, shares: readonly number[]): Point[] {
  const base = PLACES[network];
  const farm = shares.length - base.length;
  if (farm <= 0) return [...base];
  const [x, y] = base[base.length - 1];
  const size = radius(shares[shares.length - 1]);
  const away = Math.max(58, radius(shares[base.length - 1]) + size + 6);
  const out = Math.atan2(y - FRAME.height / 2, x - FRAME.width / 2);
  const step = Math.min(0.7, (1.7 * Math.PI) / farm);
  const ring = Array.from({ length: farm }, (_, k): Point => {
    const turn = out + (k - (farm - 1) / 2) * step;
    return [x + away * Math.cos(turn), y + away * Math.sin(turn)];
  });
  return [...base, ...ring];
}

/** The line of a link from rim to rim, moved aside where one runs the other way too. */
function lineOf(from: Point, to: Point, rFrom: number, rTo: number, both: boolean) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  const [ux, uy] = [dx / length, dy / length];
  const aside = both ? 5 : 0;
  const start = Math.min(rFrom + 1, length / 2);
  const end = Math.max(length - rTo - 2, length / 2);
  return {
    ux,
    uy,
    from: [from[0] + ux * start - uy * aside, from[1] + uy * start + ux * aside] as Point,
    to: [from[0] + ux * end - uy * aside, from[1] + uy * end + ux * aside] as Point,
  };
}

/** One link: as thick as the share it carries, its head at the page it leads to. */
function Link({ line, carries, lit }: { line: ReturnType<typeof lineOf>; carries: number; lit: boolean }) {
  const hue = useChartHue();
  const { ux, uy, from, to } = line;
  const width = 0.9 + 13 * carries;
  const head = 5 + width;
  const half = 2.6 + 0.75 * width;
  const neck: Point = [to[0] - ux * head, to[1] - uy * head];
  const colour = lit ? hue(SURFER_HUE) : "currentColor";
  return (
    <g opacity={lit ? 1 : 0.55}>
      <line x1={from[0]} y1={from[1]} x2={neck[0]} y2={neck[1]} stroke={colour} strokeWidth={width} />
      <path
        d={`M ${to[0]} ${to[1]} L ${neck[0] - uy * half} ${neck[1] + ux * half} L ${neck[0] + uy * half} ${neck[1] - ux * half} z`}
        fill={colour}
      />
    </g>
  );
}

/** Where a page's percentage may stand, as angles from its middle: below first, never above, where the surfer stands. */
const SIDES = [2, 1, 3, 0, 4, -1, -3].map((eighth) => (eighth * Math.PI) / 4);

/** The place of a page's percentage on the side with the most room between its links: an arrow's head stays in sight. */
function labelSpot(page: number, at: readonly Point[], links: Links, r: number) {
  const [x, y] = at[page];
  const met = links.flatMap((out, other) => (other !== page && out.includes(page) ? [other] : []));
  const towards = [...links[page], ...met].map((other) => Math.atan2(at[other][1] - y, at[other][0] - x));
  const room = (side: number) =>
    Math.min(Math.PI, ...towards.map((angle) => Math.abs(Math.atan2(Math.sin(angle - side), Math.cos(angle - side)))));
  const spots = SIDES.map((side) => {
    const along = Math.cos(side);
    const anchor = along > 0.3 ? "start" : along < -0.3 ? "end" : "middle";
    return {
      room: room(side),
      anchor: anchor as "start" | "end" | "middle",
      x: x + (Math.max(r, 8) + 4) * along,
      y: y + 4 + (Math.max(r, 8) + 8) * Math.sin(side),
    };
  }).filter((spot) => {
    const left = spot.x - (spot.anchor === "start" ? 0 : spot.anchor === "end" ? 38 : 19);
    return left > 2 && left + 38 < FRAME.width - 2 && spot.y > 12 && spot.y < FRAME.height - 4;
  });
  const below = spots[0];
  return below.room > 0.6 ? below : spots.reduce((best, spot) => (spot.room > best.room + 1e-9 ? spot : best));
}

interface PageProps {
  page: number;
  at: Point;
  /** Where the percentage of a page too small to hold it stands. */
  spot: ReturnType<typeof labelSpot>;
  share: number;
  /** The surfer's own share so far, null before the first click. */
  met: number | null;
  farm: boolean;
  chosen: boolean;
  label: string;
  onPress?: (page: number) => void;
}

/** Whether a page took the focus from the keyboard rather than a press: only then is its dashed ring drawn. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A page: a ring as large as its share, filled as far as the surfer has met it; a button to draw links with. */
function Page({ page, at, spot, share, met, farm, chosen, label, onPress }: PageProps) {
  const locale = useLocale();
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const [x, y] = at;
  const r = radius(share);
  const colour = hue(farm ? FARM_HUE : PAGE_HUE);
  const big = r > 27;
  const percent = `${formatNumber(100 * share, 1, locale)} %`;
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress?.(page);
  };
  return (
    <g
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={label}
      aria-pressed={onPress ? chosen : undefined}
      className={`outline-none ${onPress ? "cursor-pointer" : ""}`}
      onClick={() => onPress?.(page)}
      onKeyDown={onPress ? press : undefined}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <circle cx={x} cy={y} r={farm ? Math.max(r, 11) : Math.max(r, 22)} fill="transparent" />
      <circle cx={x} cy={y} r={Math.max(r, 1)} className="fill-surface" stroke={colour} strokeWidth={1.8} />
      {met !== null && <circle cx={x} cy={y} r={radius(met)} fill={colour} fillOpacity={0.32} />}
      {(chosen || focused) && (
        <circle
          cx={x}
          cy={y}
          r={Math.max(r, 9) + 5}
          fill="none"
          stroke={hue(SURFER_HUE)}
          strokeWidth={2.4}
          strokeDasharray={chosen ? undefined : "4 3"}
        />
      )}
      {!farm && (
        <g textAnchor="middle" fill="var(--text-primary)" paintOrder="stroke" stroke="var(--bg-surface-2)">
          <text x={x} y={big ? y - 2 : y + 4} fontSize={big ? 17 : 12} fontWeight={600} strokeWidth={0}>
            {letter(page)}
          </text>
          <text
            x={big ? x : spot.x}
            y={big ? y + 15 : spot.y}
            textAnchor={big ? "middle" : spot.anchor}
            fontSize={11.5}
            strokeWidth={big ? 0 : 3}
          >
            {percent}
          </text>
        </g>
      )}
    </g>
  );
}

/** Where the surfer is: on the way from the last page to this one, on the page's rim once there. */
function Surfer({ from, to, r, way, jumped }: { from: Point; to: Point; r: number; way: number; jumped: boolean }) {
  const hue = useChartHue();
  const colour = hue(SURFER_HUE);
  const end: Point = [to[0], to[1] - r];
  const u = way * way * (3 - 2 * way);
  // A jump flies over the web in an arc, a click runs along its link.
  const lift = jumped ? 46 * 4 * u * (1 - u) : 0;
  const x = from[0] + (end[0] - from[0]) * u;
  const y = from[1] + (end[1] - from[1]) * u - lift;
  return (
    <g pointerEvents="none">
      {jumped && way < 1 && (
        <path
          d={`M ${from[0]} ${from[1]} Q ${(from[0] + end[0]) / 2} ${(from[1] + end[1]) / 2 - 92} ${end[0]} ${end[1]}`}
          fill="none"
          stroke={colour}
          strokeWidth={1.4}
          strokeDasharray="4 4"
        />
      )}
      <circle cx={x} cy={y - 14} r={4.6} fill={colour} stroke="var(--bg-surface)" strokeWidth={1} />
      <path
        d={`M ${x - 6.5} ${y} q 0 -9 6.5 -9 q 6.5 0 6.5 9 z`}
        fill={colour}
        stroke="var(--bg-surface)"
        strokeWidth={1}
      />
    </g>
  );
}

/**
 * The web: every page a ring whose area is its share, filled as far as the
 * surfer has met it so far; every link as thick as the share it carries; the
 * surfer on the way (`way` 0 to 1 of the last click). A press chooses a page
 * (`chosen`), a second puts the link in or takes it out (`onPress`).
 */
export function WebView({
  network,
  links,
  shares,
  d,
  walk,
  way,
  chosen,
  onPress,
}: {
  network: Network;
  links: Links;
  shares: readonly number[];
  d: number;
  walk: Walk;
  way: number;
  chosen: number | null;
  onPress?: (page: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = places(network, shares);
  const own = PLACES[network].length;
  const moved = walk.clicks > 0 && way < 1;
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="group"
      aria-label={t("experiments.surfer.view_web")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {links.map((out, page) =>
        out.map((to) => (
          <Link
            key={`${page}-${to}`}
            line={lineOf(at[page], at[to], radius(shares[page]), radius(shares[to]), links[to].includes(page))}
            carries={(d * shares[page]) / out.length}
            lit={moved && !walk.jumped && walk.came_from === page && walk.page === to}
          />
        )),
      )}
      {shares.map((share, page) => (
        <Page
          key={page}
          page={page}
          at={at[page]}
          spot={labelSpot(page, at, links, radius(share))}
          share={share}
          met={walk.clicks ? walk.visits[page] / walk.clicks : null}
          farm={page >= own}
          chosen={chosen === page}
          label={t(page >= own ? "experiments.surfer.farm_page_label" : "experiments.surfer.page_label", {
            page: page >= own ? String(page - own + 1) : letter(page),
            share: formatNumber(100 * share, 1, locale),
          })}
          onPress={page >= own ? undefined : onPress}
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
