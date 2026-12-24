/**
 * The drawings of the page on the planet that turns back: `OrbitsView` (the
 * two orbits from the north and the line of sight between the planets, with
 * the lines it has left behind), `SkyView` (the planet's road among the stars
 * and, under it, the same road unrolled over the days) and `TrickView` (the
 * same moment with the sun at rest and with the earth at rest).
 *
 * Apart from `retrograde-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `retrograde-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/retrograde.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aDay,
  fromEarth,
  place,
  sight,
  star,
  STARS,
  turned,
  type Body,
  type Loop,
  type Planet,
  type Star,
} from "./simulate/retrograde";
import { STAGE, VIEW_FRAME } from "./stage";

const EARTH_HUE = 0;
const PLANET_HUE = 1;
const BACK_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** Noon of 1 January 2000, from which the engine counts its days, as the browser counts. */
const NOON_2000 = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86_400_000;

/** A day of the engine's as a date in the reader's language. */
export function dateOf(day: number, locale: string, year = true): string {
  const format = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: year ? "long" : "short",
    ...(year && { year: "numeric" }),
    timeZone: "UTC",
  });
  return format.format(NOON_2000 + day * DAY_MS);
}

/** The days shown before a planet turns back and after it turns on. */
const MARGIN_D: Record<Planet, number> = { venus: 30, mars: 90, jupiter: 90 };

/** The first and the last day of a loop's play. */
export const spanOf = (planet: Planet, loop: Loop) => ({
  from: loop.start - MARGIN_D[planet],
  to: loop.end + MARGIN_D[planet],
});

const isBack = (loop: Loop, day: number) => day > loop.start && day < loop.end;
/** Days evenly from one to another, both with them. */
const days = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** From the north, turned so that the planet stands above the earth as they pass. */
function useTurned(planet: Planet, loop: Loop) {
  return useMemo(() => {
    const [x, y] = fromEarth(planet, loop.middle);
    const [cos, sin] = [y / Math.hypot(x, y), x / Math.hypot(x, y)];
    return (at: readonly number[]): [number, number] => [at[0] * cos - at[1] * sin, at[0] * sin + at[1] * cos];
  }, [planet, loop]);
}

/** A body's whole orbit about the day `day`. */
const orbitOf = (body: Body, day: number) => days(day, day + 360 / aDay(body), 120).map((at) => place(body, at));

const ORBITS = { width: 420, height: 324, x: 210, y: 192, radius: 118 };
/** The lines of sight left behind, from the first day of the play to its last. */
const LINES = 26;

/**
 * The two orbits to scale, seen from the north: the earth, the planet and the
 * line from one through the other to the stars, with the lines of the days
 * before; those on which the planet goes back in a colour of their own.
 */
export function OrbitsView({ planet, loop, day }: { planet: Planet; loop: Loop; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const turn = useTurned(planet, loop);
  const orbits = useMemo(
    () => ({ earth: orbitOf("earth", loop.middle), planet: orbitOf(planet, loop.middle) }),
    [planet, loop],
  );
  const past = useMemo(() => {
    const { from, to } = spanOf(planet, loop);
    return days(from, to, LINES).map((at) => ({ at, earth: place("earth", at), planet: place(planet, at) }));
  }, [planet, loop]);
  const reach = Math.max(...[...orbits.earth, ...orbits.planet].map(([x, y]) => Math.hypot(x, y)));
  const scale = ORBITS.radius / reach;
  const px = (at: readonly number[]): [number, number] => {
    const [x, y] = turn(at);
    return [ORBITS.x + x * scale, ORBITS.y - y * scale];
  };
  /** From the earth through the planet and on, past the picture's edge. */
  const through = (earth: readonly number[], there: readonly number[]) => {
    const [a, b] = [px(earth), px(there)];
    const far = 900 / Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x1: a[0], y1: a[1], x2: a[0] + (b[0] - a[0]) * far, y2: a[1] + (b[1] - a[1]) * far };
  };
  const [earth, there] = [place("earth", day), place(planet, day)];
  const [e, p] = [px(earth), px(there)];
  const colour = isBack(loop, day) ? hue(BACK_HUE) : "currentColor";
  return (
    <svg
      viewBox={`0 0 ${ORBITS.width} ${ORBITS.height}`}
      role="img"
      aria-label={t("experiments.retrograde.view_orbits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {past
        .filter(({ at }) => at < day)
        .map(({ at, ...then }) => (
          <line
            key={at}
            {...through(then.earth, then.planet)}
            stroke={isBack(loop, at) ? hue(BACK_HUE) : "currentColor"}
            strokeOpacity={isBack(loop, at) ? 0.55 : 0.25}
          />
        ))}
      <polyline points={line(orbits.earth.map(px))} fill="none" stroke={hue(EARTH_HUE)} strokeWidth={1.5} />
      <polyline points={line(orbits.planet.map(px))} fill="none" stroke={hue(PLANET_HUE)} strokeWidth={1.5} />
      <line {...through(earth, there)} stroke={colour} strokeWidth={2.5} />
      <circle cx={ORBITS.x} cy={ORBITS.y} r={6} className="fill-current" />
      <circle cx={e[0]} cy={e[1]} r={6} fill={hue(EARTH_HUE)} />
      <circle cx={p[0]} cy={p[1]} r={6} fill={hue(PLANET_HUE)} />
      <text x={e[0] + 10} y={e[1] + 14} fontSize={12} className="fill-current" {...HALO}>
        {t("experiments.retrograde.scene.earth")}
      </text>
      <text x={p[0] + 11} y={p[1] + 5} fontSize={12} className="fill-current" {...HALO}>
        {t(`experiments.retrograde.planets.${planet}`)}
      </text>
      {scale > 40 && (
        <text x={ORBITS.x} y={ORBITS.y + 19} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
          {t("experiments.retrograde.scene.sun")}
        </text>
      )}
      <text x={12} y={20} fontSize={12} className="fill-current" {...HALO}>
        {t("experiments.retrograde.scene.to_stars")}
      </text>
      <text x={12} y={ORBITS.height - 12} fontSize={13} className="fill-current" {...HALO}>
        {dateOf(day, locale)}
      </text>
    </svg>
  );
}

const SKY = { width: 420, height: 330, sky: 172, first: 184, last: 320 };
/** How many degrees of the sky the picture is wide: Jupiter's loop is half as long as Mars's. */
const WIDE_DEG: Record<Planet, number> = { venus: 52, mars: 46, jupiter: 24 };
/** The road is drawn in this many steps. */
const ROAD_STEPS = 150;
/** The length drawn to measure by, degrees. */
const RULER_DEG = 5;

/** The stars in the picture, with their names, east to the left. */
function StarsView({ at }: { at: (lon: number, lat: number) => [number, number] }) {
  const { t } = useTranslation();
  const seen = (Object.keys(STARS) as Star[])
    .map((name) => ({ name, xy: at(...star(name)) }))
    .filter(({ xy: [x, y] }) => x > 4 && x < SKY.width - 4 && y > 24 && y < SKY.sky - 14);
  return (
    <>
      {seen.map(({ name, xy: [x, y] }) => {
        const right = x < SKY.width - 90;
        // At the left, under a star, the sun's road has its name.
        return (
          <g key={name}>
            <circle cx={x} cy={y} r={2.5} className="fill-current" />
            <text
              x={right ? x + 6 : x - 6}
              y={x > 110 ? y + 12 : y - 6}
              fontSize={10}
              textAnchor={right ? "start" : "end"}
              className="fill-current"
              {...HALO}
            >
              {t(`experiments.retrograde.stars.${name}`)}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** The words along the edges: east and west, the sun's road, a length to measure by. */
function SkyWords({ sun, perDeg, under }: { sun: number; perDeg: number; under: boolean }) {
  const { t } = useTranslation();
  const right = SKY.width - 10;
  return (
    <g fontSize={11}>
      <text x={8} y={16} className="fill-current" {...HALO}>
        {t("experiments.retrograde.sky.east")}
      </text>
      <text x={right} y={16} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.retrograde.sky.west")}
      </text>
      {sun > 40 && sun < SKY.sky - 24 && (
        <>
          <line x1={0} y1={sun} x2={SKY.width} y2={sun} stroke="currentColor" strokeDasharray="1 5" strokeWidth={1.5} />
          <text x={8} y={under ? sun + 12 : sun - 5} fontSize={10} className="fill-current" {...HALO}>
            {t("experiments.retrograde.sky.sun_road")}
          </text>
        </>
      )}
      <line
        x1={right - RULER_DEG * perDeg}
        y1={SKY.sky - 7}
        x2={right}
        y2={SKY.sky - 7}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={right - RULER_DEG * perDeg - 5} y={SKY.sky - 4} textAnchor="end" className="fill-current" {...HALO}>
        {`${RULER_DEG}°`}
      </text>
    </g>
  );
}

/**
 * The planet's road among the stars, east to the left as one sees it from the
 * earth's north, up and across to one scale; under it the same road with the
 * days running down, so the way back shows even where the road runs over
 * itself. Pale is what is still to come.
 */
export function SkyView({ planet, loop, day }: { planet: Planet; loop: Loop; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { from, to } = spanOf(planet, loop);
  const perDeg = SKY.width / WIDE_DEG[planet];
  const road = useMemo(() => {
    const [a, b] = [sight(planet, loop.start), sight(planet, loop.end)];
    const seen = days(from, to, ROAD_STEPS).map((at) => ({ at, ...sight(planet, at) }));
    return { seen, lon: a.lon - turned(a.lon - b.lon) / 2, lat: sight(planet, loop.middle).lat };
  }, [planet, loop, from, to]);
  const at = (lon: number, lat: number): [number, number] => [
    SKY.width / 2 - turned(lon - road.lon) * perDeg,
    SKY.sky / 2 + 6 - (lat - road.lat) * perDeg,
  ];
  const down = (when: number) => SKY.first + ((when - from) / (to - from)) * (SKY.last - SKY.first);
  const now = sight(planet, day);
  const walked = [...road.seen.filter((s) => s.at < day), { at: day, ...now }];
  const back = walked.filter((s) => isBack(loop, s.at));
  const both = (points: readonly { at: number; lon: number; lat: number }[], colour: string, width: number) => (
    <g fill="none" stroke={colour} strokeWidth={width} strokeLinejoin="round" clipPath={`url(#${id})`}>
      <polyline points={line(points.map((s) => at(s.lon, s.lat)))} />
      <polyline points={line(points.map((s) => [at(s.lon, 0)[0], down(s.at)]))} />
    </g>
  );
  // The road leaves the picture at the left; the sun's road is named on its other side.
  const last = road.seen[road.seen.length - 1];
  const here = at(now.lon, now.lat);
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.retrograde.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={id}>
          <rect x={0} y={0} width={SKY.width} height={SKY.sky} />
          <rect x={0} y={SKY.sky} width={SKY.width} height={SKY.height - SKY.sky} />
        </clipPath>
      </defs>
      <g opacity={0.35}>{both(road.seen, "currentColor", 1.5)}</g>
      {both(walked, "currentColor", 2)}
      {both(back, hue(BACK_HUE), 3)}
      <SkyWords sun={at(0, 0)[1]} perDeg={perDeg} under={last.lat > 0} />
      <StarsView at={at} />
      <line x1={0} y1={SKY.sky} x2={SKY.width} y2={SKY.sky} stroke="currentColor" strokeOpacity={0.5} />
      {[loop.start, loop.middle, loop.end].map((when) => (
        <g key={when}>
          <line x1={0} y1={down(when)} x2={8} y2={down(when)} stroke="currentColor" />
          <text x={12} y={down(when) + 4} fontSize={11} className="fill-current" {...HALO}>
            {dateOf(when, locale, false)}
          </text>
        </g>
      ))}
      <circle cx={here[0]} cy={here[1]} r={5.5} fill={hue(PLANET_HUE)} />
      <circle cx={here[0]} cy={down(day)} r={4.5} fill={hue(PLANET_HUE)} />
    </svg>
  );
}

const TRICK = { width: 420, height: 226, left: 104, right: 314, y: 122, radius: 96 };

/**
 * One moment twice, to one scale: at the left the sun rests and both planets
 * go round it; at the right the earth rests, the planet's great circle goes
 * round the earth and carries a small one, the earth's own orbit. The line
 * from the earth to the planet is the same in both.
 */
export function TrickView({ planet, loop, day }: { planet: Planet; loop: Loop; day: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const turn = useTurned(planet, loop);
  const still = useMemo(() => {
    const half = 180 / Math.abs(aDay("earth") - aDay(planet));
    const [earth, there] = [orbitOf("earth", loop.middle), orbitOf(planet, loop.middle)];
    const road = days(loop.middle - half, loop.middle + half, 240).map((at) => fromEarth(planet, at));
    // The larger circle is the one about the earth; for a planet inside it is the sun's.
    const outside = planet !== "venus";
    const away = earth.map((v) => v.map((x) => -x));
    return { earth, there, road, outside, great: outside ? there : away, small: outside ? away : there };
  }, [planet, loop]);
  const reach = Math.max(...still.road.map(([x, y]) => Math.hypot(x, y)));
  const scale = TRICK.radius / reach;
  const at =
    (x0: number) =>
    (v: readonly number[], o: readonly number[] = [0, 0]) => {
      const [x, y] = turn([v[0] + o[0], v[1] + o[1]]);
      return [x0 + x * scale, TRICK.y - y * scale] as [number, number];
    };
  const [sun, rest] = [at(TRICK.left), at(TRICK.right)];
  const [earth, there] = [place("earth", day), place(planet, day)];
  const away = earth.map((x) => -x);
  const carrier = still.outside ? there : away;
  const [e, p, c, q] = [sun(earth), sun(there), rest(carrier), rest(fromEarth(planet, day))];
  const between = (a: [number, number], b: [number, number], colour: string, width: number, dash?: string) => (
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={colour} strokeWidth={width} strokeDasharray={dash} />
  );
  const dot = ([x, y]: [number, number], r: number, colour?: string) => (
    <circle cx={x} cy={y} r={r} fill={colour} className={colour ? undefined : "fill-current"} />
  );
  const ring = (points: [number, number][], colour: string) => (
    <polyline points={line(points)} fill="none" stroke={colour} strokeWidth={1.5} />
  );
  const [great, small] = still.outside ? [PLANET_HUE, EARTH_HUE] : [EARTH_HUE, PLANET_HUE];
  const o: [number, number] = [TRICK.right, TRICK.y];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.retrograde.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ring(
        still.earth.map((v) => sun(v)),
        hue(EARTH_HUE),
      )}
      {ring(
        still.there.map((v) => sun(v)),
        hue(PLANET_HUE),
      )}
      {between(e, p, hue(BACK_HUE), 2.5)}
      {dot([TRICK.left, TRICK.y], 5)}
      {dot(e, 5, hue(EARTH_HUE))}
      {dot(p, 5, hue(PLANET_HUE))}
      <g opacity={0.45}>
        {ring(
          still.road.map((v) => rest(v)),
          "currentColor",
        )}
      </g>
      {ring(
        still.great.map((v) => rest(v)),
        hue(great),
      )}
      {ring(
        still.small.map((v) => rest(v, carrier)),
        hue(small),
      )}
      {between(o, c, "currentColor", 1, "3 3")}
      {between(c, q, "currentColor", 1, "3 3")}
      {between(o, q, hue(BACK_HUE), 2.5)}
      {dot(o, 5, hue(EARTH_HUE))}
      {dot(q, 5, hue(PLANET_HUE))}
      <text x={TRICK.left} y={17} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
        {t("experiments.retrograde.trick.sun_rests")}
      </text>
      <text x={TRICK.right} y={17} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
        {t("experiments.retrograde.trick.earth_rests")}
      </text>
    </svg>
  );
}
