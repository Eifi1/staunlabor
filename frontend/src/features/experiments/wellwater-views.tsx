/**
 * The drawings of the page of the well that flows by itself: `LandView`, `NeighbourChart`, `HoseView`.
 *
 * Apart from `wellwater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `wellwater-sections.tsx` the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/wellwater.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_L_S,
  NEIGHBOUR_KM,
  THICKNESS_M,
  figures,
  groundM,
  headM,
  naturalM,
  sandTopM,
  type Setup,
  type WellFigures,
} from "./simulate/wellwater";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const SAND_HUE = 3;
const NEXT_HUE = 4;

/** The land in its own units: the hill's line, the length of a km, and the height of 75 m with the length of a metre. */
const LAND = { width: 560, height: 272, hill: 62, km: 48, summit: 44, metre: 1.32 } as const;
const landX = (km: number) => LAND.hill + LAND.km * km;
const landY = (metres: number) => LAND.summit + LAND.metre * (75 - metres);
/** Left of the hill's line the sand comes up to the land; past the last kilometre the picture ends. */
const [WEST, EAST] = [-LAND.hill / LAND.km, (LAND.width - LAND.hill) / LAND.km];
const LAND_KM = Array.from({ length: 121 }, (_, k) => WEST + ((EAST - WEST) * k) / 120);
/** Where the head is drawn: every 0.1 km, and close by both wells, where the cones are steep. */
const HEAD_KM = Array.from({ length: Math.ceil(EAST * 10) + 1 }, (_, k) => Math.min(EAST, k / 10));
const CLOSE_KM = [-0.05, -0.02, -0.005, 0, 0.005, 0.02, 0.05];

const pointsOf = (places: readonly number[], height: (km: number) => number) =>
  places.map((km) => `${landX(km).toFixed(1)},${landY(height(km)).toFixed(1)}`);

/** A well from the land to the middle of the sand: the water in it, a tube above the land up to the head, and a
 *  fountain as strong as what comes up by itself. */
function Well({ km, level, rises, colour }: { km: number; level: number; rises: number; colour: string }) {
  const x = landX(km);
  const mouth = landY(groundM(km));
  const foot = landY(sandTopM(km) - THICKNESS_M / 2);
  const water = Math.min(foot, landY(level));
  const jet = rises > 0 ? 6 + rises / 4 : 0;
  return (
    <g>
      {water < mouth && (
        <rect
          x={x - 2.5}
          y={water}
          width={5}
          height={mouth - water}
          fill={colour}
          fillOpacity={0.35}
          stroke={colour}
          strokeDasharray="2 2"
        />
      )}
      <rect x={x - 3.5} y={mouth} width={7} height={foot - mouth} fill="var(--bg-surface-2)" stroke="currentColor" />
      <rect
        x={x - 2.5}
        y={Math.max(water, mouth)}
        width={5}
        height={foot - Math.max(water, mouth)}
        fill={colour}
        fillOpacity={0.85}
      />
      {jet > 0 && (
        <path
          d={`M${x},${mouth} q-3,${-jet} -9,0 M${x},${mouth} q3,${-jet} 9,0 M${x},${mouth} q-1.5,${-1.7 * jet} -5,0 M${x},${mouth} q1.5,${-1.7 * jet} 5,0`}
          fill="none"
          stroke={colour}
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** The land's words: the rain, the clay, the sand and the pressure line, each clear of the reader's well. */
function LandWords({ place }: { place: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.wellwater.scene.${key}`);
  const east = Math.abs(place - 8.7) < 0.5 ? 7.7 : 8.7;
  const line = place > 2.85 && place < 4.85 ? 5.75 : 3.9;
  return (
    <g fontSize={13} className="fill-current">
      <text x={6} y={16}>
        {w("rain")}
      </text>
      <text x={landX(east)} y={landY(8)} textAnchor="middle">
        {w("clay")}
      </text>
      <text x={landX(east)} y={landY(sandTopM(east) - THICKNESS_M / 2) + 4} textAnchor="middle">
        {w("sand")}
      </text>
      <text x={landX(2.4)} y={LAND.height - 8} textAnchor="middle">
        {w("clay")}
      </text>
      <text x={landX(line)} y={landY(naturalM(line)) - 6} fontSize={13} textAnchor="middle">
        {w("head")}
      </text>
    </g>
  );
}

/** What each well gives, over its place, with a thin line down to its mouth. */
function WellWords({ setup, shown }: { setup: Setup; shown: WellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const flow = (key: string, litres: number) =>
    t(`experiments.wellwater.scene.${key}`, { q: formatNumber(litres, 1, locale) });
  const mine = landX(setup.place_km);
  const next = landX(NEIGHBOUR_KM);
  const near = mine < 200;
  const past = mine > next;
  return (
    <g fontSize={13} className="fill-current">
      <path
        d={`M${mine},8 V${landY(groundM(setup.place_km)) - 2} M${next},24 V${landY(groundM(NEIGHBOUR_KM)) - 2}`}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeWidth={0.8}
      />
      <text x={near ? mine + 5 : mine - 5} y={17} textAnchor={near ? "start" : "end"} fontWeight={700}>
        {flow("mine", shown.given_l_s)}
      </text>
      <text x={past ? next - 5 : next + 5} y={33} textAnchor={past ? "end" : "start"}>
        {flow("next", shown.neighbour_l_s)}
      </text>
    </g>
  );
}

/**
 * The land cut open from the rain's hill on the left across the valley: clay, the sand that comes up to the land at the
 * hill, both wells. Dashed the pressure line without wells, drawn through how high the water would stand in a tube at
 * each place now, with both wells' cones. Heights are much enlarged.
 */
export function LandView({ setup, shown }: { setup: Setup; shown: WellFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const top = (km: number) => Math.min(groundM(km), sandTopM(km));
  const bottom = (km: number) => Math.min(groundM(km), sandTopM(km) - THICKNESS_M);
  const land = pointsOf(LAND_KM, groundM);
  const sand = [...pointsOf(LAND_KM, top), ...pointsOf([...LAND_KM].reverse(), bottom)].join(" ");
  const close = [setup.place_km, NEIGHBOUR_KM].flatMap((well) => CLOSE_KM.map((off) => well + off));
  const places = [...HEAD_KM, ...close].sort((a, b) => a - b);
  return (
    <svg
      viewBox={`0 0 ${LAND.width} ${LAND.height}`}
      role="img"
      aria-label={t("experiments.wellwater.view_land")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`0,${LAND.height} ${land.join(" ")} ${LAND.width},${LAND.height}`}
        className="fill-current"
        fillOpacity={0.16}
      />
      <polygon points={sand} fill={hue(SAND_HUE)} fillOpacity={0.35} />
      <polyline points={land.join(" ")} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path
        d="M14,24 l-3,9 M26,22 l-3,9 M38,24 l-3,9 M50,22 l-3,9 M20,36 l-3,9 M32,34 l-3,9 M44,36 l-3,9"
        stroke={hue(WATER_HUE)}
        strokeWidth={1.5}
        fill="none"
      />
      <polyline
        points={pointsOf(HEAD_KM, naturalM).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      <Well km={NEIGHBOUR_KM} level={shown.neighbour_level_m} rises={shown.neighbour_l_s} colour={hue(NEXT_HUE)} />
      <Well
        km={setup.place_km}
        level={shown.level_m}
        rises={shown.by_itself ? shown.given_l_s : 0}
        colour={hue(WATER_HUE)}
      />
      <polyline
        points={pointsOf(places, (km) => headM(setup, shown, km)).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <LandWords place={setup.place_km} />
      <WellWords setup={setup} shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 204, left: 36, right: 346, top: 56, base: 166 } as const;
const TAKES = Array.from({ length: 121 }, (_, k) => (k * MOST_L_S) / 120);
const chartX = (take: number) => CHART.left + (take / MOST_L_S) * (CHART.right - CHART.left);

/** A dashed upright at a take, its words above the frame: to its right while there is room, so that the words of the
 *  take that stops the neighbour's, always the larger one, stay clear of the other's line. */
function Mark({ take, row, words }: { take: number; row: number; words: string }) {
  if (!(take > 0 && take <= MOST_L_S)) return null;
  const x = chartX(take);
  const right = take > 0.74 * MOST_L_S;
  return (
    <g>
      <line
        x1={x}
        y1={row + 4}
        x2={x}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <text
        x={right ? x + 3 : x - 3}
        y={row}
        fontSize={10}
        textAnchor={right ? "end" : "start"}
        className="fill-current"
      >
        {words}
      </text>
    </g>
  );
}

/**
 * What the neighbour's well still gives over what the reader's takes, for the place and the sand as they are set; dashed
 * the take from which the reader's needs a pump and the one that stops the neighbour's; the dot is now.
 */
export function NeighbourChart({ setup, shown }: { setup: Setup; shown: WellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.wellwater.chart.${key}`);
  const most = shown.neighbour_alone_l_s;
  const y = (litres: number) => CHART.base - (litres / (most * 1.1)) * (CHART.base - CHART.top);
  const course = TAKES.filter((take) => take <= shown.limit_l_s).map((take) => {
    const left = figures({ ...setup, take_l_s: take }).neighbour_l_s;
    return `${chartX(take).toFixed(1)},${y(left).toFixed(1)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wellwater.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <Mark take={shown.free_l_s} row={30} words={c("pump")} />
      {shown.stops_l_s <= shown.limit_l_s && <Mark take={shown.stops_l_s} row={46} words={c("dry")} />}
      <polyline points={course.join(" ")} fill="none" stroke={hue(NEXT_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <circle
        cx={chartX(shown.given_l_s)}
        cy={y(shown.neighbour_l_s)}
        r={5}
        fill={hue(NEXT_HUE)}
        stroke="var(--bg-surface-2)"
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_next")}
        </text>
        {[0, most].map((litres) => (
          <text key={litres} x={CHART.left - 5} y={y(litres) + 3} textAnchor="end">
            {formatNumber(litres, litres > 0 ? 1 : 0, locale)}
          </text>
        ))}
        {[0, 20, 40, MOST_L_S].map((take) => (
          <text key={take} x={chartX(take)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(take, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 29} textAnchor="end">
          {c("axis_mine")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's hose, in its own units: from the barrel up on the left, down and up again to its open end. */
const HOSE = { width: 360, height: 170, brim: 44, mouth: 96, low: 142 } as const;

/**
 * The trick: a hose from a barrel on a slope down across a hollow and up to an open end lower than the barrel's water;
 * dashed the height of the barrel's water, up to which the water would climb in a longer hose if none ran out.
 */
export function HoseView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const h = (key: string) => t(`experiments.wellwater.hose.${key}`);
  const { brim, mouth, low } = HOSE;
  return (
    <svg
      viewBox={`0 0 ${HOSE.width} ${HOSE.height}`}
      role="img"
      aria-label={t("experiments.wellwater.view_hose")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={24} y={brim} width={44} height={34} fill={water} fillOpacity={0.4} />
      <path d={`M24,${brim - 10} V${brim + 34} H68 V${brim - 10}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <path
        d={`M68,${brim + 28} C110,${brim + 28} 110,${low} 160,${low} H200 Q236,${low} 236,${mouth}`}
        fill="none"
        stroke={water}
        strokeWidth={7}
        strokeLinecap="butt"
      />
      <line x1={68} y1={brim} x2={340} y2={brim} stroke={water} strokeDasharray="5 4" />
      <path
        d={`M233,${mouth} q-6,-46 -18,0 M239,${mouth} q6,-46 18,0 M236,${mouth} V${mouth - 32}`}
        fill="none"
        stroke={water}
        strokeWidth={2}
      />
      <g fontSize={11} className="fill-current">
        <text x={24} y={22}>
          {h("barrel")}
        </text>
        <text x={340} y={brim - 6} textAnchor="end">
          {h("height")}
        </text>
        <text x={180} y={low + 20} textAnchor="middle">
          {h("hose")}
        </text>
        <text x={264} y={mouth + 4}>
          {h("open")}
        </text>
      </g>
    </svg>
  );
}
