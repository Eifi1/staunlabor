/**
 * The drawings of the shortest network's page: `NetworkView` and `ValleyChart`.
 *
 * Apart from `shortestnet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `shortestnet-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/shortestnet.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type NetworkFigures, type Setup, type Way } from "./simulate/shortestnet";
import { STAGE, VIEW_FRAME } from "./stage";

const ROAD_HUE = 0;
const PULL_HUE = 3;

/** The map: its middle, and how many units a kilometre is; the largest rectangle, 150 km each way, stands clear of the frame. */
const MAP = { width: 360, height: 344, x: 180, y: 152, km: 1.8 } as const;
/** An arrow's shortest length, what a pull of one road adds, and the smallest pull that gets one: under it the page says the crossings rest. */
const ARROW = { shortest: 9, long: 36, least: 0.001 } as const;
const BAR_KM = 50;

type Point = readonly [number, number];
const add = ([x, y]: Point, [dx, dy]: Point, by = 1): Point => [x + by * dx, y + by * dy];
const line = (from: Point, to: Point) =>
  `M${from.map((v) => v.toFixed(1)).join(",")} L${to.map((v) => v.toFixed(1)).join(",")}`;

/** The four towns, A to D clockwise from the upper left, and the two crossings, each with the outward direction and its two towns. */
function places(s: Setup): {
  towns: readonly Point[];
  crossings: readonly { at: Point; out: Point; joins: Point[] }[];
} {
  const [w, h] = [(s.width * MAP.km) / 2, (s.height * MAP.km) / 2];
  const middle: Point = [MAP.x, MAP.y];
  const towns: Point[] = [add(middle, [-w, -h]), add(middle, [w, -h]), add(middle, [w, h]), add(middle, [-w, h])];
  const half = (s.gap * MAP.km) / 2;
  const ends: readonly { out: Point; joins: Point[] }[] =
    s.way === "across"
      ? [
          { out: [-1, 0], joins: [towns[0], towns[3]] },
          { out: [1, 0], joins: [towns[1], towns[2]] },
        ]
      : [
          { out: [0, -1], joins: [towns[0], towns[1]] },
          { out: [0, 1], joins: [towns[3], towns[2]] },
        ];
  return { towns, crossings: ends.map(({ out, joins }) => ({ at: add(middle, out, half), out, joins })) };
}

/** Which way a crossing is pulled and how strongly; inwards hardly past the middle, where the other's arrow comes from, and none where they have met. */
function PullArrow({ at, out, pull, room }: { at: Point; out: Point; pull: number; room: number }) {
  const hue = useChartHue();
  if (Math.abs(pull) < ARROW.least || (pull < 0 && room <= 0)) return null;
  const long = ARROW.shortest + Math.abs(pull) * ARROW.long;
  const reach = pull > 0 ? long : -Math.min(long, Math.max(room, ARROW.shortest));
  const tip = add(at, out, reach);
  const back = add(tip, out, -7 * Math.sign(reach));
  const side: Point = [out[1], out[0]];
  return (
    <g stroke={hue(PULL_HUE)} fill={hue(PULL_HUE)} strokeWidth={3}>
      <path d={line(at, back)} />
      <path d={`${line(tip, add(back, side, 5))} L${add(back, side, -5).join(",")} Z`} strokeWidth={1} />
    </g>
  );
}

/** Four towns on a map, the network that joins them, the three shortest sides dashed, and the pull at the two crossings. */
export function NetworkView({ setup, shown }: { setup: Setup; shown: NetworkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { towns, crossings } = places(setup);
  const [a, b, c, d] = towns;
  const threeSides = setup.width >= setup.height ? [a, d, c, b] : [b, a, d, c];
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.shortestnet.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline
        points={threeSides.map((town) => town.join(",")).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <path
        d={[
          line(crossings[0].at, crossings[1].at),
          ...crossings.flatMap(({ at, joins }) => joins.map((town) => line(at, town))),
        ].join(" ")}
        stroke={hue(ROAD_HUE)}
        strokeWidth={6}
        strokeLinecap="round"
        data-testid="roads"
      />
      {crossings.map(({ at, out }, i) => (
        <g key={i}>
          <PullArrow at={at} out={out} pull={shown.pull} room={(setup.gap * MAP.km) / 2 - 4} />
          <circle cx={at[0]} cy={at[1]} r={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
        </g>
      ))}
      {towns.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={11} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
          <text x={x} y={y + 4.5} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
            {"ABCD"[i]}
          </text>
        </g>
      ))}
      <text x={12} y={332} fontSize={13} className="fill-current">
        {t("experiments.shortestnet.scene.angle", { angle: formatNumber(shown.angle_deg, 1, locale) })}
      </text>
      <path
        d={`M${350 - BAR_KM * MAP.km},312 v8 M${350 - BAR_KM * MAP.km},316 H350 M350,312 v8`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={350 - (BAR_KM * MAP.km) / 2} y={332} fontSize={13} textAnchor="middle" className="fill-current">
        {`${BAR_KM}\u00a0km`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 44, right: 346, top: 40, foot: 194 } as const;
const CURVE_STEPS = 60;
/** The chart's steps of length, km, the first that leaves it at most five lines. */
const TICKS = [5, 10, 20, 50, 100] as const;

/** The network's length for every distance of the crossings, to the right side by side, to the left one above the other: two valleys, or one. */
export function ValleyChart({ setup, shown }: { setup: Setup; shown: NetworkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.shortestnet.chart.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const lengthAt = (way: Way, gap: number) => figures({ ...setup, way, gap }).length_km;
  const ends = { up: setup.height, across: setup.width };
  const most = Math.max(lengthAt("up", ends.up), lengthAt("across", ends.across), shown.cross_km);
  const least = shown.shortest_km;
  const x = (way: Way, gap: number) => {
    const km = way === "across" ? gap : -gap;
    return CHART.left + ((CHART.right - CHART.left) * (km + ends.up)) / (ends.up + ends.across);
  };
  // A little air under the deeper valley.
  const floor = least - 0.08 * (most - least);
  const y = (km: number) => CHART.foot - ((CHART.foot - CHART.top) * (km - floor)) / (most - floor);
  const course = (way: Way) =>
    Array.from({ length: CURVE_STEPS + 1 }, (_, i) => (ends[way] * i) / CURVE_STEPS).map(
      (gap) => `${x(way, gap).toFixed(1)},${y(lengthAt(way, gap)).toFixed(1)}`,
    );
  const tick = TICKS.find((step) => (most - floor) / step <= 5) ?? TICKS[TICKS.length - 1];
  const lines = Array.from({ length: 8 }, (_, i) => (Math.ceil(floor / tick) + i) * tick).filter((km) => km <= most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shortestnet.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      <path d="M212,16 H234" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 5" />
      <text x={240} y={20} fontSize={13} className="fill-current">
        {w("sides")}
      </text>
      {lines.map((km) => (
        <g key={km}>
          <line x1={CHART.left} y1={y(km)} x2={CHART.right} y2={y(km)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={y(km) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {n(km)}
          </text>
        </g>
      ))}
      <path
        d={`M${CHART.left},${CHART.foot} H${CHART.right} M${x("up", 0)},${CHART.top} V${CHART.foot}`}
        stroke="currentColor"
      />
      <path
        d={`M${CHART.left},${y(shown.sides_km)} H${CHART.right}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <polyline
        points={[...course("up").reverse(), ...course("across")].join(" ")}
        fill="none"
        stroke={hue(ROAD_HUE)}
        strokeWidth={3}
      />
      <circle
        cx={x(setup.way, setup.gap)}
        cy={y(shown.length_km)}
        r={7}
        fill={hue(PULL_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        data-testid="ball"
      />
      {[
        { key: "up", at: CHART.left, km: ends.up, anchor: "start" },
        { key: "middle", at: x("up", 0), km: 0, anchor: "middle" },
        { key: "across", at: CHART.right, km: ends.across, anchor: "end" },
      ].map(({ key, at, km, anchor }) => (
        <text
          key={key}
          x={at}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor={anchor as "start"}
          className="fill-current"
        >
          {n(km)}
        </text>
      ))}
      <text x={12} y={CHART.foot + 35} fontSize={13} className="fill-current">
        {`←\u00a0${w("up")}`}
      </text>
      <text x={CHART.right} y={CHART.foot + 35} fontSize={13} textAnchor="end" className="fill-current">
        {`${w("across")}\u00a0→`}
      </text>
      <text x={180} y={CHART.foot + 55} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis_x")}
      </text>
    </svg>
  );
}
