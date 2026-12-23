/**
 * The drawing one walks on: `BridgesView`, Königsberg on its river, which turns
 * into its net as `net` goes from 0 to 1, or a net of dots and lines from the
 * start; the number of bridges at each place, the bridges crossed with their
 * turn, and the walker.
 *
 * Apart from `bridges-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bridges-views.tsx` the
 * trick's drawings. Which places a bridge joins is the port's
 * (`simulate/bridges.ts`); where a place lies on the sheet is this drawing's,
 * the town after the plan's plain shape and to no scale.
 */

import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { here, isTown, onward, type Setup } from "./bridges-state";
import { counts, netOf, SITES, type NetName } from "./simulate/bridges";
import { STAGE, VIEW_FRAME } from "./stage";

const FRAME = { width: 480, height: 300 } as const;
const PLACE_R = 16;
const WATER_HUE = 0;
export const ODD_HUE = 1;
const WALKED_HUE = 2;
const ONWARD_HUE = 3;

type Point = readonly [x: number, y: number];
const LETTERS = "ABCDEF";

const ring = (n: number, rx: number, ry: number, y = 150): Point[] =>
  Array.from({ length: n }, (_, k) => {
    const turn = (2 * Math.PI * k) / n;
    return [240 + rx * Math.sin(turn), y - ry * Math.cos(turn)];
  });

const TOWN_PLACES: readonly Point[] = [
  [182, 44],
  [182, 150],
  [182, 256],
  [400, 150],
];
const PLACES: Record<NetName, readonly Point[]> = {
  old: TOWN_PLACES,
  today: TOWN_PLACES,
  house: [
    [165, 262],
    [315, 262],
    [315, 128],
    [165, 128],
    [240, 42],
  ],
  star: ring(5, 126, 117, 159),
  // As in Euler's third figure: his islands A and B in the middle, C, D, E and F round them.
  euler: [
    [196, 152],
    [336, 152],
    [92, 46],
    [92, 258],
    [282, 258],
    [282, 46],
  ],
  own: ring(6, 170, 106),
};

/** The four pieces of land, by place, and the banks' ends of each bridge between them. */
const LANDS = [
  "M-9 -9H489V70Q440 82 380 74T240 80T100 74T-9 80z",
  "M96 116H232Q250 116 250 134V166Q250 184 232 184H96Q78 184 78 166V134Q78 116 96 116z",
  "M-9 309H489V228Q430 218 370 226T240 220T100 226T-9 220z",
  "M330 112H489V188H330Q304 188 304 162V138Q304 112 330 112z",
] as const;
const BANKS: readonly (readonly [Point, Point])[] = [
  [
    [122, 76],
    [122, 116],
  ],
  [
    [222, 79],
    [222, 116],
  ],
  [
    [122, 184],
    [122, 224],
  ],
  [
    [222, 184],
    [222, 221],
  ],
  [
    [250, 150],
    [304, 150],
  ],
  [
    [352, 74],
    [352, 112],
  ],
  [
    [352, 188],
    [352, 225],
  ],
  [
    [446, 188],
    [446, 222],
  ],
  [
    [36, 78],
    [36, 222],
  ],
  [
    [446, 76],
    [446, 112],
  ],
];
/** How far a line of the town's net bends out of the straight. */
const TOWN_BENDS = [52, -52, 52, -52, 0, 0, 0, 46, 190, -46] as const;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [mix(ax, bx, t), mix(ay, by, t)];
const f = (value: number) => value.toFixed(1);

interface Line {
  from: Point;
  /** The curve's control point. */
  bend: Point;
  to: Point;
}

/** The point halfway along a line. */
const middle = ({ from, bend, to }: Line): Point => between(between(from, bend, 0.5), between(bend, to, 0.5), 0.5);
const curve = ({ from, bend, to }: Line) =>
  `M${f(from[0])} ${f(from[1])}Q${f(bend[0])} ${f(bend[1])} ${f(to[0])} ${f(to[1])}`;

/** A line from place to place, bent so many units out of the straight. */
function arc(from: Point, to: Point, out: number): Line {
  const [mx, my] = between(from, to, 0.5);
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  return { from, bend: [mx - (dy / long) * out, my + (dx / long) * out], to };
}

/** Where a site's line runs in a net of dots: straight if it is alone between its two. */
function dotLine(name: NetName, site: number, built: readonly number[]): Line {
  const [a, b] = SITES[name][site];
  const [from, to] = [PLACES[name][a], PLACES[name][b]];
  // Euler's E and F: round the outside of B, as his river has it.
  if (name === "euler" && a === 4 && b === 5) return { from, bend: [site % 2 ? 580 : 520, 152], to };
  const twin = site % 2 ? site - 1 : site + 1;
  return arc(from, to, built.includes(twin) ? (site % 2 ? 26 : -26) : 0);
}

/** A bridge of the town, `net` of the way to its line in the net. */
function townLine(site: number, net: number): Line {
  const [a, b] = SITES.old[site];
  const [one, other] = BANKS[site];
  const line = arc(TOWN_PLACES[a], TOWN_PLACES[b], TOWN_BENDS[site]);
  // The banks' ends run from north to south; from the Vorstadt one goes the other way.
  const [from, to] = a === 2 ? [other, one] : [one, other];
  return {
    from: between(from, line.from, net),
    bend: between(between(from, to, 0.5), line.bend, net),
    to: between(to, line.to, net),
  };
}

const onKey = (act: () => void) => (e: KeyboardEvent) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  act();
};
/** What makes a shape of the drawing a button. */
const button = (label: string, act: () => void) => ({
  role: "button",
  tabIndex: 0,
  "aria-label": label,
  className: "cursor-pointer outline-none focus-visible:stroke-primary",
  onClick: act,
  onKeyDown: onKey(act),
});

/** What a place and a bridge are called: the town's by name, the dots' by letter. */
export function useBridgeNames(net: NetName) {
  const { t } = useTranslation();
  const placeOf = (place: number) => (isTown(net) ? t(`experiments.bridges.lands.n${place}`) : LETTERS[place]);
  const bridgeOf = (site: number) => {
    const [a, b] = SITES[net][site];
    return isTown(net)
      ? t(`experiments.bridges.sites.s${site}`)
      : t("experiments.bridges.line", { a: LETTERS[a], b: LETTERS[b] });
  };
  return { placeOf, bridgeOf };
}

function Bridge({ line, town, state }: { line: Line; town: number; state: "free" | "crossed" | "empty" }) {
  const hue = useChartHue();
  const d = curve(line);
  if (state === "empty")
    return <path d={d} fill="none" stroke="currentColor" strokeWidth={2.4} strokeDasharray="3 6" />;
  const width = mix(4, 15, town);
  return (
    <g fill="none">
      <path d={d} stroke="var(--text-primary)" strokeWidth={width} />
      {/* The planks: in the town a bridge is a way, in the net a line. */}
      {state === "free" && town > 0.05 && (
        <path d={d} stroke="var(--bg-surface)" strokeWidth={Math.max(0, width - 4)} />
      )}
      {state === "crossed" && <path d={d} stroke={hue(WALKED_HUE)} strokeWidth={Math.max(5, width - 4)} />}
    </g>
  );
}

/** The turns at which a bridge was crossed, on a small plate at its middle. */
function Turns({ line, turns }: { line: Line; turns: readonly number[] }) {
  const [x, y] = middle(line);
  const text = turns.join("·");
  const half = 5 + 3.7 * text.length;
  return (
    <g pointerEvents="none">
      <rect
        x={x - half}
        y={y - 9.5}
        width={2 * half}
        height={19}
        rx={9.5}
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth={1.2}
      />
      <text x={x} y={y + 4.4} fontSize={12.5} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {text}
      </text>
    </g>
  );
}

/** How many bridges end at a place, coloured where the number is odd; ringed while a line starts here. */
export function Count({ at: [x, y], count, chosen }: { at: Point; count: number; chosen?: boolean }) {
  const hue = useChartHue();
  const isOdd = count % 2 === 1;
  return (
    <g pointerEvents="none">
      {chosen && <circle cx={x} cy={y} r={PLACE_R + 5} fill="none" stroke="var(--text-primary)" strokeWidth={2.5} />}
      <circle cx={x} cy={y} r={PLACE_R} fill="var(--bg-surface)" />
      <circle
        cx={x}
        cy={y}
        r={PLACE_R}
        fill={isOdd ? hue(ODD_HUE) : "none"}
        fillOpacity={0.35}
        stroke={isOdd ? hue(ODD_HUE) : "currentColor"}
        strokeWidth={isOdd ? 3.5 : 1.8}
      />
      <text x={x} y={y + 5.5} fontSize={16} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
        {count}
      </text>
    </g>
  );
}

/** Where a place's name stands: left or right of its circle, for a dot on its outer side. */
function nameAt(net: NetName, place: number): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  const [x, y] = PLACES[net][place];
  if (isTown(net))
    return place === 3 ? { x: x + 24, y: y + 5, anchor: "start" } : { x: x - 23, y: y + 5, anchor: "end" };
  const [dx, dy] = net === "euler" && place < 2 ? [2 * place - 1, 0] : [x - 240, y - 150];
  const long = Math.hypot(dx, dy) || 1;
  return { x: x + (dx / long) * 30, y: y + (dy / long) * 30 + 5, anchor: "middle" };
}

/** How far beside its place the walker stands: on the side the name leaves free. */
const walkerSide = (net: NetName, place: number) => (nameAt(net, place).x > PLACES[net][place][0] + 15 ? -25 : 25);

/** Someone out walking, their feet at the origin. */
function Walker({ at: [x, y] }: { at: Point }) {
  return (
    <g
      transform={`translate(${f(x)} ${f(y)})`}
      stroke="var(--bg-surface)"
      strokeWidth={1.2}
      fill="var(--text-primary)"
      pointerEvents="none"
    >
      <path d="M-5.5 0 -2.5 -11 -5 -19Q0 -24 5 -19L2.5 -11 5.5 0H1.5L0 -7 -1.5 0z" strokeLinejoin="round" />
      <circle cy={-25.5} r={4.6} />
    </g>
  );
}

export function BridgesView({
  setup,
  net,
  onPlace,
  onBridge,
}: {
  setup: Setup;
  /** How far the town has turned into its net, 0 to 1. */
  net: number;
  onPlace?: (place: number) => void;
  onBridge?: (site: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { net: name, built, crossed, tap, from } = setup;
  const { placeOf, bridgeOf } = useBridgeNames(name);
  const town = isTown(name) ? 1 - net : 0;
  const places = PLACES[name];
  const ends = counts(netOf(name, built));
  const stand = here(setup);
  const next = onward(setup);
  // In the town the free sites are to be seen while one builds; between dots one draws.
  const sites = SITES[name].flatMap((_, site) =>
    built.includes(site) || (tap === "build" && isTown(name)) ? [site] : [],
  );
  const lineOf = (site: number) => (isTown(name) ? townLine(site, net) : dotLine(name, site, built));
  const stateOf = (site: number) => (!built.includes(site) ? "empty" : crossed.includes(site) ? "crossed" : "free");
  const landed = onPlace && !(tap === "build" && isTown(name));
  const placeButton = (place: number) =>
    landed
      ? button(t("experiments.bridges.place", { name: placeOf(place), count: String(ends[place]) }), () =>
          onPlace(place),
        )
      : {};
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role={onBridge ? "group" : "img"}
      aria-label={t(`experiments.bridges.${isTown(name) ? "view_town" : "view_net"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {town > 0 && (
        <g opacity={town}>
          <rect width={FRAME.width} height={FRAME.height} fill={hue(WATER_HUE)} opacity={0.3} />
          {LANDS.map((d, place) => {
            const [x, y] = places[place];
            // The land draws together towards its dot.
            const size = mix(0.12, 1, town);
            return (
              <path
                key={place}
                d={d}
                transform={`translate(${x} ${y}) scale(${size.toFixed(3)}) translate(${-x} ${-y})`}
                fill="var(--bg-surface-2)"
                stroke="currentColor"
                strokeWidth={1.5}
                {...(town === 1 && placeButton(place))}
              />
            );
          })}
        </g>
      )}
      {/* A glow under the bridges that lead on from here. */}
      {onBridge &&
        tap === "walk" &&
        next.map((site) => (
          <path
            key={site}
            d={curve(lineOf(site))}
            fill="none"
            stroke={hue(ONWARD_HUE)}
            strokeWidth={mix(16, 25, town)}
            strokeOpacity={0.6}
          />
        ))}
      {sites.map((site) => (
        <Bridge key={site} line={lineOf(site)} town={town} state={stateOf(site)} />
      ))}
      {places.map((at, place) => {
        const { x, y, anchor } = nameAt(name, place);
        return (
          <g key={place}>
            <Count at={at} count={ends[place]} chosen={from === place} />
            <text
              x={x}
              y={y}
              fontSize={14.5}
              fontWeight={600}
              textAnchor={anchor}
              fill="var(--text-primary)"
              stroke="var(--bg-surface-2)"
              strokeWidth={4}
              strokeLinejoin="round"
              paintOrder="stroke"
              pointerEvents="none"
            >
              {placeOf(place)}
            </text>
          </g>
        );
      })}
      {onBridge &&
        sites.map((site) => (
          <path
            key={site}
            d={curve(lineOf(site))}
            fill="none"
            stroke="transparent"
            strokeWidth={24}
            {...button(t(`experiments.bridges.bridge.${stateOf(site)}`, { name: bridgeOf(site) }), () =>
              onBridge(site),
            )}
          />
        ))}
      {/* Over the bridges, or a line's broad reach would take the taps on its ends. */}
      {onPlace &&
        town < 1 &&
        places.map(([x, y], place) => (
          <circle key={place} cx={x} cy={y} r={23} fill="transparent" {...placeButton(place)} />
        ))}
      {crossed.map(
        (site, k) =>
          crossed.indexOf(site) === k && (
            <Turns
              key={site}
              line={lineOf(site)}
              turns={crossed.flatMap((s, turn) => (s === site ? [turn + 1] : []))}
            />
          ),
      )}
      {stand !== null && <Walker at={[places[stand][0] + walkerSide(name, stand), places[stand][1] + 14]} />}
    </svg>
  );
}
