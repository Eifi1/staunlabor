/**
 * The drawings of the storm's page: `SceneView` (the ring from above on its way in, whole and magnified), `WindChart`
 * (how fast it goes round over its distance from the middle, beside what the sea can keep up) and `TrickView` (the
 * speed its angular momentum demands against the speed the pressure can give).
 *
 * Apart from `hurricane-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `hurricane-sections.tsx` the text. Every number drawn is the port's (`simulate/hurricane.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  givenMs,
  MIDDLE_M,
  spunMs,
  stateAt,
  type HurricaneFigures,
  type State,
  type Storm,
  type Way,
} from "./simulate/hurricane";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: two round maps of one radius, the whole way left, its middle magnified right. */
const SCENE = { width: 440, height: 256, left: 112, right: 328, y: 130, radius: 98 };
/** Parts of the ring drawn, and points a trail is drawn through. */
const PARTS = 14;
const TRAIL = 70;
/** The magnified map's radius, km: the smallest in which the nearest point lies well inside. */
const ZOOMS = [100, 200, 400] as const;
const WIDEST_KM = 800;
/** The physical colour of the sea under the maps. */
const SEA = "#0284c7";

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const zoomFor = (closest: number) => ZOOMS.find((km) => closest <= 0.6 * km) ?? WIDEST_KM;

/** One round map: the ring's parts and their trails, seen from above, north of the equator anticlockwise. */
function RoundMap({ cx, km, trail, eyeKm }: { cx: number; km: number; trail: readonly State[]; eyeKm: number | null }) {
  const hue = useChartHue();
  const clip = useId();
  const scale = SCENE.radius / (km * 1000);
  const place = ([r, , , angle]: State, part: number) => {
    const a = angle + (2 * Math.PI * part) / PARTS;
    return [cx + r * scale * Math.cos(a), SCENE.y - r * scale * Math.sin(a)] as const;
  };
  const now = trail[trail.length - 1];
  return (
    <g>
      <clipPath id={clip}>
        <circle cx={cx} cy={SCENE.y} r={SCENE.radius} />
      </clipPath>
      <circle cx={cx} cy={SCENE.y} r={SCENE.radius} fill={SEA} fillOpacity={0.15} stroke="currentColor" />
      {eyeKm !== null && (
        <circle
          cx={cx}
          cy={SCENE.y}
          r={eyeKm * 1000 * scale}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <g clipPath={`url(#${clip})`}>
        {Array.from({ length: PARTS }, (_, part) => (
          <polyline
            key={part}
            points={points(trail.map((state) => place(state, part)))}
            fill="none"
            stroke={hue(0)}
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />
        ))}
      </g>
      {/* Outside the clip, whole even on the rim, where the ring starts. */}
      {now[0] <= km * 1000 &&
        Array.from({ length: PARTS }, (_, part) => {
          const [x, y] = place(now, part);
          return <circle key={part} cx={x} cy={y} r={3.5} fill={hue(0)} />;
        })}
      <circle cx={cx} cy={SCENE.y} r={1.5} className="fill-current" />
    </g>
  );
}

/**
 * The ring from above: left the whole way in, right the middle magnified, each with its map's radius over it; under
 * them how far the ring is and how fast it goes round. The free middle is drawn once the ring comes no nearer.
 */
export function SceneView({
  storm,
  trip,
  f,
  seconds,
}: {
  storm: Storm;
  trip: Way;
  f: HurricaneFigures;
  seconds: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.hurricane.scene.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const zoom = zoomFor(f.closest_km ?? MIDDLE_M / 1000);
  const trail = Array.from({ length: TRAIL + 1 }, (_, i) => stateAt(trip, (seconds * i) / TRAIL));
  const [r, , v] = trail[TRAIL];
  const eyeKm = seconds >= trip.times[trip.times.length - 1] ? f.closest_km : null;
  const label = { textAnchor: "middle", className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hurricane.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={18} fontSize={12} {...label}>
        {s("whole", { km: n(storm.start_km) })}
      </text>
      <text x={SCENE.right} y={18} fontSize={12} {...label}>
        {s("zoom", { km: n(zoom) })}
      </text>
      <RoundMap cx={SCENE.left} km={storm.start_km} trail={trail} eyeKm={eyeKm} />
      <RoundMap cx={SCENE.right} km={zoom} trail={trail} eyeKm={eyeKm} />
      <text x={SCENE.left} y={247} fontSize={13} fontWeight={600} {...label}>
        {s("distance", { km: n(r / 1000) })}
      </text>
      <text x={SCENE.right} y={247} fontSize={13} fontWeight={600} {...label}>
        {s("round", { v: n(v) })}
      </text>
    </svg>
  );
}

/** The two charts' frame in their own units. */
const CHART = { width: 330, height: 216, left: 30, right: 314, top: 46, base: 176 };

interface Entry {
  name: string;
  colour: string;
  dash?: string;
}

/** The chart's lines named above it, one under another. */
function Key({ entries }: { entries: readonly Entry[] }) {
  return (
    <g>
      {entries.map(({ name, colour, dash }, i) => (
        <g key={name}>
          <line
            x1={92}
            y1={9 + 12 * i}
            x2={108}
            y2={9 + 12 * i}
            stroke={colour}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={113} y={12 + 12 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The axes: metres a second up, the distance from the middle along, with their ends' figures. */
function Axes({ mostMs, farKm }: { mostMs: number; farKm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  const y = (v: number) => CHART.base - (v / mostMs) * (CHART.base - CHART.top);
  return (
    <g className="fill-current" fontSize={10.5}>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, mostMs / 2, mostMs].map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
          {n(v)}
        </text>
      ))}
      <text x={4} y={CHART.top - 10}>
        m/s
      </text>
      {[0, farKm / 2, farKm].map((v) => (
        <text key={v} x={CHART.left + (v / farKm) * (CHART.right - CHART.left)} y={CHART.base + 13} textAnchor="middle">
          {n(v)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 30} textAnchor="middle">
        {t("experiments.hurricane.chart.axis")}
      </text>
    </g>
  );
}

/** A distance in m and a speed in m/s to the chart's place. */
const placer = (mostMs: number, farKm: number) => (r: number, v: number) =>
  [
    CHART.left + (r / 1000 / farKm) * (CHART.right - CHART.left),
    CHART.base - (v / mostMs) * (CHART.base - CHART.top),
  ] as const;

const SAMPLES = 120;
/** `SAMPLES + 1` distances from `from` to `to`, m. */
const distances = (from: number, to: number) =>
  Array.from({ length: SAMPLES + 1 }, (_, i) => from + ((to - from) * i) / SAMPLES);

/**
 * How fast the ring goes round over its distance from the middle: solid the page's ring, dashed one that loses nothing
 * to friction as far in as it gets, and Emanuel's bound for the sea as a level line. The dot is the ring now.
 */
export function WindChart({ storm, trip, f, now }: { storm: Storm; trip: Way; f: HurricaneFigures; now: State }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.hurricane.chart.${key}`);
  const fastest = Math.max(f.bound_ms, f.bare_ms ?? 0, f.top_ms);
  const most = Math.ceil(fastest / 20) * 20;
  const place = placer(most, storm.start_km);
  const start = storm.start_km * 1000;
  const bare = distances(f.bare_km === null ? MIDDLE_M : f.bare_km * 1000, start);
  const every = Math.max(1, Math.floor(trip.states.length / SAMPLES));
  const ring = trip.states.filter((_, i) => i % every === 0 || i === trip.states.length - 1);
  const [x, y] = place(now[0], now[2]);
  const [, bound] = place(0, f.bound_ms);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hurricane.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key
        entries={[
          { name: s("ring"), colour: hue(0) },
          { name: s("bare"), colour: hue(1), dash: "4 3" },
          { name: s("bound"), colour: hue(3), dash: "1 3" },
        ]}
      />
      <Axes mostMs={most} farKm={storm.start_km} />
      <line
        x1={CHART.left}
        y1={bound}
        x2={CHART.right}
        y2={bound}
        stroke={hue(3)}
        strokeWidth={2}
        strokeDasharray="1 3"
      />
      <polyline
        points={points(bare.map((r) => place(r, spunMs(storm, r))))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <polyline points={points(ring.map(([r, , v]) => place(r, v)))} fill="none" stroke={hue(0)} strokeWidth={2} />
      <circle cx={x} cy={y} r={4} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}

/**
 * Why the ring cannot get to the middle, without friction: the speed its angular momentum demands rises without end
 * towards the middle, the speed the pressure can give does not; where they meet it comes no nearer.
 */
export function TrickView({ storm, f }: { storm: Storm; f: HurricaneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.hurricane.trick.${key}`);
  const far = f.bare_km === null ? 200 : Math.min(storm.start_km, Math.max(200, Math.ceil(f.bare_km / 50) * 100));
  const most = Math.ceil((1.3 * givenMs(storm, 0)) / 20) * 20;
  const place = placer(most, far);
  const all = distances(0, far * 1000);
  // Only as far up as the chart reaches: the demand has no end.
  const demand = distances(MIDDLE_M / 5, far * 1000).filter((r) => spunMs(storm, r) <= most);
  const meet = f.bare_km === null || f.bare_ms === null ? null : place(f.bare_km * 1000, f.bare_ms);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hurricane.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key
        entries={[
          { name: s("demand"), colour: hue(1), dash: "4 3" },
          { name: s("given"), colour: hue(2) },
        ]}
      />
      <Axes mostMs={most} farKm={far} />
      <polyline
        points={points(all.map((r) => place(r, givenMs(storm, r))))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2}
      />
      <polyline
        points={points(demand.map((r) => place(r, spunMs(storm, r))))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      {meet && f.bare_km !== null && (
        <g>
          <line x1={meet[0]} y1={meet[1]} x2={meet[0]} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
          <circle cx={meet[0]} cy={meet[1]} r={4} className="fill-current" />
          <text
            x={Math.min(meet[0] + 8, CHART.right - 44)}
            // Beside a low crossing the two curves run on down to the axis: its name stands above them.
            y={meet[1] > CHART.base - 30 ? meet[1] - 8 : CHART.base - 8}
            fontSize={11}
            fontWeight={600}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {`${formatNumber(f.bare_km, 0, locale)} km`}
          </text>
        </g>
      )}
    </svg>
  );
}
