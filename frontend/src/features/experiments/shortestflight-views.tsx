/**
 * The drawings of the page `shortestflight`: `FlightView`, the same string on Mercator's map and on the globe, and `StringChart`, how
 * long the string is for every place of the finger.
 *
 * The page (`shortestflight-page.tsx`) holds the state and the play, `shortestflight-sections.tsx` the text below it, and
 * `shortestflight-geometry.ts` where a place lies on the drawing. Every way and length is the port's (`simulate/shortestflight.ts`).
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GLOBE,
  globeCoasts,
  globeLatitude,
  globeLine,
  globeLines,
  MAP,
  MAP_COASTS,
  MAP_LINES,
  mapLatitude,
  mapShifts,
  onGlobe,
  onMap,
  pathOf,
  type Spot,
} from "./shortestflight-geometry";
import { figures, PLACES, stringKm, ways, type Flight, type Point, type Town } from "./simulate/shortestflight";
import { STAGE, VIEW_FRAME } from "./stage";

const VIEW = { width: 560, height: 326 };
/** Parts of each half of the string and of the map's straight line. */
const STEPS = 40;
const STRING_HUE = 1;
const FONT = 16;
/** Roughly how wide a letter is at that size, a Chinese one twice as wide. */
const LETTER = 8.6;
/** How far a name's line stands above and below its dot. */
const ABOVE = -11;
const BELOW = 23;
/** Two places closer than this are the same town. */
const SAME_DEG = 1e-6;

/** The town at a place, or null where a check case has set one that is none of the page's. */
export function townAt(lat: number, lon: number): Town | null {
  const names = Object.keys(PLACES) as Town[];
  return names.find((n) => Math.abs(PLACES[n][0] - lat) < SAME_DEG && Math.abs(PLACES[n][1] - lon) < SAME_DEG) ?? null;
}

/** The two towns' names, "A" and "B" for places that are none of the page's towns. */
export function useTownNames(flight: Flight): readonly [string, string] {
  const { t } = useTranslation();
  const start = townAt(flight.start_lat, flight.start_lon);
  const goal = townAt(flight.goal_lat, flight.goal_lon);
  return [t(`experiments.shortestflight.towns.${start ?? "a"}`), t(`experiments.shortestflight.towns.${goal ?? "b"}`)];
}

const widthOf = (name: string) => [...name].reduce((sum, letter) => sum + (letter > "\u2e80" ? FONT : LETTER), 0);

interface Panel {
  left: number;
  right: number;
}

/** Where the two names stand: on the side away from the string, or one above and one below where they would touch. */
function namesAt(
  names: readonly [string, string],
  [a, b]: readonly [Spot, Spot],
  finger: number,
  panel: Panel,
): Spot[] {
  const half = names.map((name) => widthOf(name) / 2);
  const clear = Math.abs(a[0] - b[0]) > half[0] + half[1] + 8;
  const side = finger < (a[1] + b[1]) / 2 ? BELOW : ABOVE;
  const firstUp = a[1] <= b[1];
  const lift = clear ? [side, side] : firstUp ? [ABOVE, BELOW] : [BELOW, ABOVE];
  return [a, b].map(([x, y], i): Spot => [
    Math.max(panel.left + half[i], Math.min(panel.right - half[i], x)),
    y + lift[i],
  ]);
}

/** The towns' dots and names on one of the two pictures. */
function Towns({
  names,
  spots,
  finger,
  panel,
}: {
  names: readonly [string, string];
  spots: readonly [Spot, Spot];
  finger: number;
  panel: Panel;
}) {
  const places = namesAt(names, spots, finger, panel);
  return (
    <g className="pointer-events-none">
      {spots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={1.75} />
      ))}
      <g
        fontSize={FONT}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {places.map(([x, y], i) => (
          <text key={i} x={x} y={y}>
            {names[i]}
          </text>
        ))}
      </g>
    </g>
  );
}

/** The string in colour over the map's straight line, dashed. */
function Lines({ string, line }: { string: string; line: string }) {
  const hue = useChartHue();
  return (
    <g fill="none" strokeLinejoin="round" className="pointer-events-none">
      <path d={line} stroke="currentColor" strokeWidth={2.25} strokeDasharray="6 5" />
      <path d={string} stroke={hue(STRING_HUE)} strokeWidth={3.5} />
    </g>
  );
}

/** The ring where the finger holds the string, taken by mouse or finger. */
function Finger({ at, onTake }: { at: Spot; onTake?: (e: PointerEvent<SVGGElement>) => void }) {
  const hue = useChartHue();
  return (
    <g ref={onTake ? holdTouch : undefined} className={onTake ? "cursor-ns-resize" : undefined} onPointerDown={onTake}>
      {/* A larger, unseen target for a finger. */}
      <circle cx={at[0]} cy={at[1]} r={26} fill="transparent" />
      <circle cx={at[0]} cy={at[1]} r={8} fill="var(--bg-surface)" stroke={hue(STRING_HUE)} strokeWidth={3.5} />
    </g>
  );
}

/** What stays while the string moves: the land and the lines of both pictures. */
function useGround(middle: Point) {
  const [lat, lon] = middle;
  return useMemo(() => ({ coasts: globeCoasts([lat, lon]), lines: globeLines([lat, lon]) }), [lat, lon]);
}

/** Mercator's map with its land, turned so that the way lies in the middle. */
function MapGround({ middle }: { middle: number }) {
  return (
    <>
      <rect {...rectOf} fill="var(--bg-surface)" />
      <path d={MAP_LINES.join("")} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      {mapShifts(middle).map((x) => (
        <path
          key={x}
          d={MAP_COASTS}
          transform={`translate(${x.toFixed(1)} 0)`}
          fill="currentColor"
          fillOpacity={0.35}
          fillRule="evenodd"
        />
      ))}
    </>
  );
}

const rectOf = { x: MAP.left, y: MAP.top, width: MAP.width, height: MAP.height, rx: 4 };
const MAP_PANEL: Panel = { left: MAP.left + 4, right: MAP.left + MAP.width - 4 };
const GLOBE_PANEL: Panel = { left: MAP.left + MAP.width + 10, right: VIEW.width - 6 };

/**
 * The string between two towns, on the map and on the globe, which is seen from straight above the shortest way's middle. Given
 * `onFinger`, the ring is taken on either of them.
 */
export function FlightView({ flight, onFinger }: { flight: Flight; onFinger?: (latDeg: number) => void }) {
  const { t } = useTranslation();
  const clip = useId().replace(/:/g, "");
  const names = useTownNames(flight);
  const { string, line, middle } = useMemo(() => ways(flight, STEPS), [flight]);
  const ground = useGround(middle);
  const held = useRef<"map" | "globe" | null>(null);
  const [holding, setHolding] = useState(false);
  const [start, finger, goal] = [string[0], string[STEPS], string[2 * STEPS]];
  const flat = (place: Point) => onMap(place, finger[1]);
  const round = (place: Point): Spot => onGlobe(place, middle) ?? [GLOBE.x, GLOBE.y];
  const fingerOnGlobe = onGlobe(finger, middle);
  const grab = (on: "map" | "globe", e: PointerEvent<SVGGElement>) => {
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
    held.current = on;
    setHolding(true);
  };
  const release = () => {
    held.current = null;
    setHolding(false);
  };
  const s = (key: string) => t(`experiments.shortestflight.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.shortestflight.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onFinger ? "select-none" : ""} ${holding ? "cursor-ns-resize" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!held.current || !onFinger) return;
        const to = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (to) onFinger(held.current === "map" ? mapLatitude(to[1]) : globeLatitude(to, middle));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <rect {...rectOf} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <MapGround middle={finger[1]} />
        <Lines string={pathOf(string.map(flat))} line={pathOf(line.map(flat))} />
        <Finger at={flat(finger)} onTake={onFinger && ((e) => grab("map", e))} />
        <Towns names={names} spots={[flat(start), flat(goal)]} finger={flat(finger)[1]} panel={MAP_PANEL} />
      </g>
      <rect {...rectOf} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="var(--bg-surface)" />
      <path d={ground.lines} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      <path d={ground.coasts} fill="currentColor" fillOpacity={0.35} fillRule="evenodd" />
      <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <Lines string={globeLine(string, middle)} line={globeLine(line, middle)} />
      {fingerOnGlobe && <Finger at={fingerOnGlobe} onTake={onFinger && ((e) => grab("globe", e))} />}
      <Towns
        names={names}
        spots={[round(start), round(goal)]}
        finger={(fingerOnGlobe ?? [0, GLOBE.y])[1]}
        panel={GLOBE_PANEL}
      />
      <g fontSize={FONT} textAnchor="middle" className="fill-current">
        <text x={MAP.left + MAP.width / 2} y={VIEW.height - 12}>
          {s("map")}
        </text>
        <text x={GLOBE.x} y={VIEW.height - 12}>
          {s("globe")}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame and its scales: the finger's latitude, and the string from 9000 to 12 000 km. */
const CHART = { width: 360, height: 236, left: 56, right: 348, top: 28, base: 186 };
const LATS = { from: 30, to: 80 };
const KM = { from: 9000, to: 12_000 };
const chartX = (lat: number) => CHART.left + ((lat - LATS.from) / (LATS.to - LATS.from)) * (CHART.right - CHART.left);
const chartY = (km: number) => CHART.base - ((km - KM.from) / (KM.to - KM.from)) * (CHART.base - CHART.top);
const TICKS_DEG = [30, 40, 50, 60, 70, 80];
const TICKS_KM = [9000, 10_000, 11_000, 12_000];

/** How long the string of the page's start is for every latitude of the finger, with the two marked places. */
export function StringChart({ flight }: { flight: Flight }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.shortestflight.chart.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const { best_deg, line_deg, great_km } = figures(flight);
  const curve = Array.from({ length: 2 * (LATS.to - LATS.from) + 1 }, (_, i): Spot => {
    const finger_deg = LATS.from + i / 2;
    return [chartX(finger_deg), chartY(stringKm({ ...flight, finger_deg }))];
  });
  const onLine = stringKm({ ...flight, finger_deg: line_deg });
  const line: Spot = [chartX(line_deg), chartY(onLine)];
  const best: Spot = [chartX(best_deg), chartY(great_km)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shortestflight.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={12} className="fill-current">
        {TICKS_KM.map((km) => (
          <g key={km}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={chartY(km)}
              y2={chartY(km)}
              stroke="currentColor"
              strokeOpacity={0.25}
            />
            <text x={CHART.left - 6} y={chartY(km) + 4} textAnchor="end">
              {n(km)}
            </text>
          </g>
        ))}
        {TICKS_DEG.map((lat) => (
          <text key={lat} x={chartX(lat)} y={CHART.base + 18} textAnchor="middle">
            {`${n(lat)}°`}
          </text>
        ))}
        <text x={8} y={16}>
          {c("km")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {c("lat")}
        </text>
      </g>
      <path d={pathOf(curve)} fill="none" stroke={hue(STRING_HUE)} strokeWidth={3} />
      {[line, best].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} fill="var(--bg-surface)" stroke={hue(STRING_HUE)} strokeWidth={3} />
      ))}
      <g fontSize={13} className="fill-current">
        <text x={line[0] + 11} y={line[1] - 5}>
          {c("on_line", { km: n(onLine) })}
        </text>
        <text x={best[0]} y={best[1] + 21} textAnchor="middle">
          {c("tight", { km: n(great_km) })}
        </text>
      </g>
    </svg>
  );
}
