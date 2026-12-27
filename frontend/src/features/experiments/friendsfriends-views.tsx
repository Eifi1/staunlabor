/**
 * The drawings of the page "Your friends have more friends than you": `NetView`, people as discs with their number of friends and
 * the friendships between them, and `MarketvilleView`, the girls of Marketville counted as people and as friends.
 *
 * Apart from `friendsfriends-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `friendsfriends-sections.tsx` the text below it.
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MARKETVILLE, PEOPLE, standing, type Link, type Lists, type NetName } from "./simulate/friendsfriends";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: fewer friends than one's friends have, more, and the chosen person's friendships. */
const HUE = { fewer: 0, more: 1, chosen: 2 } as const;

const WIDTH = 410;
const HEIGHT = 360;
const MIDDLE = { x: 205, y: 180 } as const;

interface Place {
  x: number;
  y: number;
}

/** Around the middle, clockwise from the top. */
const around = (part: number, wide: number, high: number): Place => ({
  x: MIDDLE.x + wide * Math.sin(2 * Math.PI * part),
  y: MIDDLE.y - high * Math.cos(2 * Math.PI * part),
});

/** The part of a turn from one to the next on a sunflower's spiral, which spreads any number evenly over a disc. */
const GOLDEN = (3 - Math.sqrt(5)) / 2;

const spiral = (_: unknown, i: number): Place => {
  const out = Math.sqrt((i + 0.5) / PEOPLE.town);
  return around(i * GOLDEN, 182 * out, 158 * out);
};

/** Where everyone stands: the eight girls as in Feld's figure, clockwise; the town with its likeliest friend in the middle. */
const PLACES: Readonly<Record<NetName, readonly Place[]>> = {
  eight: [
    { x: 45, y: 80 },
    { x: 150, y: 65 },
    { x: 270, y: 80 },
    { x: 365, y: 140 },
    { x: 300, y: 205 },
    { x: 250, y: 310 },
    { x: 150, y: 295 },
    { x: 120, y: 190 },
  ],
  star: [MIDDLE, ...Array.from({ length: 9 }, (_, i) => around(i / 9, 150, 140))],
  six: Array.from({ length: 6 }, (_, i) => around((i + 4.5) / 6, 145, 125)),
  town: Array.from({ length: PEOPLE.town }, spiral),
};

const sizeOf = (net: NetName, friends: number) =>
  net === "town" ? Math.min(17, 8.5 + 2 * Math.sqrt(friends)) : 15 + 1.5 * friends;

/** Everything the drawing needs: which net, its friendships, everyone's friends, the chosen person and the other one. */
export interface Scene {
  net: NetName;
  links: readonly Link[];
  known: Lists;
  person: number;
  other: number;
}

export function NetView({ scene, onPick }: { scene: Scene; onPick?: (person: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { net, links, known, person, other } = scene;
  const places = PLACES[net];
  const line = ([a, b]: Link) => `M${places[a].x} ${places[a].y}L${places[b].x} ${places[b].y}`;
  const own = links.filter((link) => link.includes(person));
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The picture keeps its shape in the middle of its box (`xMidYMid meet`).
    const scale = Math.min(box.width / WIDTH, box.height / HEIGHT);
    if (!(scale > 0)) return;
    const x = (event.clientX - box.left - box.width / 2) / scale + WIDTH / 2;
    const y = (event.clientY - box.top - box.height / 2) / scale + HEIGHT / 2;
    const far = places.map((place) => Math.hypot(place.x - x, place.y - y));
    const nearest = far.indexOf(Math.min(...far));
    if (far[nearest] < 34) onPick?.(nearest);
  };
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.friendsfriends.view", { people: String(known.length), links: String(links.length) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
      onClick={onPick && pick}
    >
      <path d={links.map(line).join("")} stroke="currentColor" strokeWidth={1.2} strokeOpacity={0.55} />
      <path d={own.map(line).join("")} stroke={hue(HUE.chosen)} strokeWidth={2.5} />
      <path
        d={own
          .filter((link) => other !== person && link.includes(other))
          .map(line)
          .join("")}
        stroke={hue(HUE.chosen)}
        strokeWidth={6}
      />
      {places.map((place, i) => (
        <Person key={i} place={place} net={net} known={known} person={i} />
      ))}
      <Ring place={places[person]} size={sizeOf(net, known[person].length)} />
      <Ring place={places[other]} size={sizeOf(net, known[other].length)} dashed />
    </svg>
  );
}

/** One person with the number of friends: a disc, a square for who has more friends than their friends have on average, a broken
 *  outline for who has as many, or none. */
function Person({ place: { x, y }, net, known, person }: { place: Place; net: NetName; known: Lists; person: number }) {
  const hue = useChartHue();
  const friends = known[person].length;
  const stands = standing(known, person);
  const size = sizeOf(net, friends);
  const color = stands === "fewer" || stands === "more" ? hue(HUE[stands]) : "currentColor";
  const box = {
    x: x - size,
    y: y - size,
    width: 2 * size,
    height: 2 * size,
    rx: stands === "more" ? size / 4 : size,
  };
  return (
    <>
      {/* A ground first, so that no line shows through behind the number. */}
      <rect {...box} fill="var(--bg-surface-2)" />
      <rect
        {...box}
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={stands === "same" || stands === "alone" ? "4 3" : undefined}
      />
      <text
        x={x}
        y={y + (net === "town" ? 4.3 : 5.5)}
        textAnchor="middle"
        fontSize={net === "town" ? 12 : 16}
        fill="var(--text-primary)"
        className="font-semibold tabular-nums"
      >
        {friends}
      </text>
    </>
  );
}

function Ring({ place, size, dashed = false }: { place: Place; size: number; dashed?: boolean }) {
  return (
    <circle
      cx={place.x}
      cy={place.y}
      // Round a square too: its corner stands 1.3 sizes off the middle.
      r={1.3 * size + 2}
      fill="none"
      stroke="var(--text-primary)"
      strokeWidth={2.5}
      strokeDasharray={dashed ? "5 4" : undefined}
    />
  );
}

/** The bars' foot, the first pair's middle, the pairs' pitch, a bar's width and the height of one per cent. */
const BARS = { foot: 184, first: 36, pitch: 48, wide: 20, percent: 4.2 } as const;

/** The girls of Marketville by their number of friends, in per cent: of the girls, and of the names on all their lists. */
export function MarketvilleView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const share = (counts: readonly number[]) => {
    const all = counts.reduce((sum, n) => sum + n, 0);
    return counts.map((n) => (100 * n) / all);
  };
  const bars = [
    { key: "people", shares: share(MARKETVILLE), color: hue(HUE.fewer), side: -BARS.wide },
    { key: "names", shares: share(MARKETVILLE.map((n, i) => n * (i + 1))), color: hue(HUE.more), side: 0 },
  ];
  return (
    <svg
      viewBox="0 0 360 226"
      role="img"
      aria-label={t("experiments.friendsfriends.view_marketville")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {bars.map(({ key, shares, color, side }) =>
        shares.map((percent, i) => {
          const x = BARS.first + BARS.pitch * i + side;
          const height = BARS.percent * percent;
          return (
            <g key={`${key}-${i}`}>
              <rect x={x} y={BARS.foot - height} width={BARS.wide - 1} height={height} fill={color} />
              <text
                x={x + (BARS.wide - 1) / 2}
                y={BARS.foot - height - 5}
                textAnchor="middle"
                fontSize={12}
                fill="var(--text-primary)"
                className="tabular-nums"
              >
                {formatNumber(percent, 0, locale)}
              </text>
            </g>
          );
        }),
      )}
      <line x1={12} x2={348} y1={BARS.foot} y2={BARS.foot} stroke="currentColor" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {MARKETVILLE.map((_, i) => (
          <text key={i} x={BARS.first + BARS.pitch * i} y={BARS.foot + 16}>
            {i + 1}
          </text>
        ))}
        <text x={180} y={BARS.foot + 34}>
          {t("experiments.friendsfriends.marketville_axis")}
        </text>
      </g>
    </svg>
  );
}
