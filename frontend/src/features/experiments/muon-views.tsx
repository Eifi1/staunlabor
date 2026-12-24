/**
 * The drawings of the slow clock's page: `FlightView`, `LeftChart`, `LightClockView`.
 *
 * Apart from `muon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `muon-sections.tsx` the text below it, and this file the drawings.
 * Every time, way and count is the port's (`simulate/muon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CLOCK_SPEED, MUONS, gamma, lifeS, surviving, type MuonFigures, type Setup } from "./simulate/muon";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the muons as they are, those of a world where all clocks run alike, the light. */
const REAL_HUE = 2;
const ALIKE_HUE = 1;
const LIGHT_HUE = 4;

/** Millionths of a second and metres in the digits they need: 6.4, 0.63, 0.0047; 1917, 188, 1.4. */
export const microDigits = (seconds: number) => {
  const micro = seconds * 1e6;
  if (micro >= 1 || micro === 0) return 1;
  return micro >= 0.1 ? 2 : 4;
};
export const wayDigits = (metres: number) => (metres < 10 ? 1 : 0);

/** The lanes: their middles, the sky's top, the ground and the soil's foot, the lines of words under them. */
const SCENE = { width: 570, height: 300, lane: 176, top: 44, ground: 218, foot: 230, lines: [250, 267, 290] } as const;
const LANES = [97, 285, 473] as const;
/** The hundred: twenty in a row, five rows, how far apart, and where the lowest row's underside begins. */
const SWARM = { across: 20, dx: 7.6, dy: 6, r: 2.3, first: 50, sole: 78 } as const;
/** Steps through the hundred, so that those that decay early do not stand side by side. */
const SHUFFLE = 37;

/** A hundred muons `down` units below the top, once their own clock shows `clock`: whole, or a faint ring where one was. */
function Swarm({ x, down, clock, hue }: { x: number; down: number; clock: number; hue: string }) {
  return (
    <g>
      {Array.from({ length: MUONS }, (_, place) => {
        const alive = lifeS((place * SHUFFLE) % MUONS) > clock;
        const row = Math.floor(place / SWARM.across);
        const cx = x + ((place % SWARM.across) - (SWARM.across - 1) / 2) * SWARM.dx;
        const cy = SWARM.first + row * SWARM.dy + down;
        return alive ? (
          <circle key={place} cx={cx} cy={cy} r={SWARM.r} fill={hue} />
        ) : (
          <circle key={place} cx={cx} cy={cy} r={1.4} fill="none" stroke="currentColor" strokeOpacity={0.35} />
        );
      })}
    </g>
  );
}

interface Lane {
  title: string;
  way_m: number;
  /** How far the muons have come down, and where the ground stands. */
  down: number;
  ground: number;
  /** What our clock shows (null: not the muons' affair) and what theirs does. */
  ours: number | null;
  theirs: number;
  left: number;
  hue: string;
}

/** One lane: its name and way, the sky with the muons, the ground, the clocks and how many are left. */
function LaneView({ x, lane }: { x: number; lane: Lane }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.muon.scene.${key}`, o);
  const micro = (seconds: number) => ({ us: formatNumber(seconds * 1e6, microDigits(seconds), locale) });
  const left = x - SCENE.lane / 2;
  const clocks = lane.ours === null ? [] : [w("ours", micro(lane.ours))];
  clocks.push(w("theirs", micro(lane.theirs)));
  return (
    <g>
      <text x={x} y={17} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {lane.title}
      </text>
      <text x={x} y={35} fontSize={13} textAnchor="middle" className="fill-current">
        {w("way", { m: formatNumber(lane.way_m, wayDigits(lane.way_m), locale) })}
      </text>
      <rect
        x={left}
        y={SCENE.top}
        width={SCENE.lane}
        height={SCENE.foot - SCENE.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <rect
        x={left}
        y={lane.ground}
        width={SCENE.lane}
        height={SCENE.foot - lane.ground}
        className="fill-current"
        fillOpacity={0.3}
      />
      <line x1={left} y1={lane.ground} x2={left + SCENE.lane} y2={lane.ground} stroke="currentColor" strokeWidth={2} />
      <Swarm x={x} down={lane.down} clock={lane.theirs} hue={lane.hue} />
      {clocks.map((line, i) => (
        <text key={line} x={x} y={SCENE.lines[i]} fontSize={13} textAnchor="middle" className="fill-current">
          {line}
        </text>
      ))}
      <text x={x} y={SCENE.lines[2]} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {w("left", { n: String(lane.left) })}
      </text>
    </g>
  );
}

/**
 * The same hundred muons three times: as it would be if all clocks ran alike; as it is, seen from
 * the ground; and as it is for the muons, who hang still while a ground much nearer comes up to
 * them. The ways are to scale with one another. The last two always show the same muons left.
 */
export function FlightView({ setup, shown }: { setup: Setup; shown: MuonFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const fall = SCENE.ground - SWARM.sole;
  const lanes: Lane[] = [
    {
      title: t("experiments.muon.scene.alike"),
      way_m: setup.height_m,
      down: fall * setup.flown,
      ground: SCENE.ground,
      ours: shown.ours_now_s,
      theirs: shown.ours_now_s,
      left: shown.left_alike,
      hue: hue(ALIKE_HUE),
    },
    {
      title: t("experiments.muon.scene.for_us"),
      way_m: setup.height_m,
      down: fall * setup.flown,
      ground: SCENE.ground,
      ours: shown.ours_now_s,
      theirs: shown.theirs_now_s,
      left: shown.left,
      hue: hue(REAL_HUE),
    },
    {
      title: t("experiments.muon.scene.for_them"),
      way_m: shown.way_m,
      down: 0,
      ground: SWARM.sole + (fall / shown.gamma) * (1 - setup.flown),
      ours: null,
      theirs: shown.theirs_now_s,
      left: shown.left,
      hue: hue(REAL_HUE),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.muon.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lanes.map((lane, i) => (
        <LaneView key={LANES[i]} x={LANES[i]} lane={lane} />
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 184, left: 34, right: 308, top: 22, base: 142 } as const;
const STEPS = 80;

/** How many of a hundred are left over the way come down: as it is, and if all clocks ran alike (dashed). */
export function LeftChart({ setup, shown }: { setup: Setup; shown: MuonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (way: number) => CHART.left + way * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curve = (flight: number) =>
    Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS)
      .map((way) => `${x(way).toFixed(1)},${y(surviving(way * flight)).toFixed(1)}`)
      .join(" ");
  const lines = [
    { key: "real", flight: shown.theirs_s, now: shown.theirs_now_s, hue: hue(REAL_HUE), dash: undefined, at: 34 },
    { key: "alike", flight: shown.ours_s, now: shown.ours_now_s, hue: hue(ALIKE_HUE), dash: "5 3", at: 172 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.muon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={curve(line.flight)}
            fill="none"
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <circle cx={x(setup.flown)} cy={y(surviving(line.now))} r={4} fill={line.hue} />
          <line
            x1={line.at}
            y1={173}
            x2={line.at + 18}
            y2={173}
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={line.at + 23} y={176} fontSize={10} className="fill-current">
            {t(`experiments.muon.chart.${line.key}`)}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.muon.chart.axis_left")}
      </text>
      {[0, 50, 100].map((percent) => (
        <text
          key={percent}
          x={CHART.left - 5}
          y={y(percent / 100) + 3}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {percent}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.muon.chart.axis_way", { m: formatNumber(setup.height_m, 0, locale) })}
      </text>
    </svg>
  );
}

/** The light clock's drawing: units a part, the mirrors' heights, our clock's place and where the flying one starts. */
const CLOCK = { width: 340, height: 186, part: 22, base: 132, ours: 52, from: 120, mirror: 17 } as const;
/** The mirrors stand three parts apart. */
const RISE = 3;

function Mirrors({ x, faint = false }: { x: number; faint?: boolean }) {
  const top = CLOCK.base - RISE * CLOCK.part;
  return (
    <g stroke="currentColor" strokeWidth={3} strokeOpacity={faint ? 0.35 : 1}>
      <line x1={x - CLOCK.mirror} y1={top - 3} x2={x + CLOCK.mirror} y2={top - 3} />
      <line x1={x - CLOCK.mirror} y1={CLOCK.base + 3} x2={x + CLOCK.mirror} y2={CLOCK.base + 3} />
    </g>
  );
}

/**
 * Two light clocks through one tick: ours, its light straight up and down; and one flying past at
 * 0.8 of light's speed, drawn where it is at the tick's start, middle and end, its light askew.
 * To scale: 3 up, 4 on, 5 along.
 */
export function LightClockView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.muon.clock.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const along = RISE * gamma(CLOCK_SPEED);
  const on = CLOCK_SPEED * along;
  const { part, base, ours, from } = CLOCK;
  const top = base - RISE * part;
  const middle = from + on * part;
  const end = middle + on * part;
  const light = { fill: "none", stroke: hue(LIGHT_HUE), strokeWidth: 2.4 };
  return (
    <svg
      viewBox={`0 0 ${CLOCK.width} ${CLOCK.height}`}
      role="img"
      aria-label={t("experiments.muon.view_clock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Mirrors x={ours} />
      <polyline points={`${ours - 3},${base} ${ours},${top} ${ours + 3},${base}`} {...light} />
      <Mirrors x={from} faint />
      <Mirrors x={middle} />
      <Mirrors x={end} faint />
      <polyline points={`${from},${base} ${middle},${top} ${end},${base}`} {...light} />
      <g stroke="currentColor" strokeDasharray="3 3">
        <line x1={from + CLOCK.mirror} y1={base} x2={middle - CLOCK.mirror} y2={base} />
        <line x1={middle} y1={top} x2={middle} y2={base} />
      </g>
      <g fontSize={12} fontWeight={600} className="fill-current">
        <text x={ours + 9} y={base - 28}>
          {n(RISE)}
        </text>
        <text x={(from + middle) / 2 - 10} y={(top + base) / 2 - 5} textAnchor="middle">
          {n(along)}
        </text>
        <text x={(from + middle) / 2} y={base + 15} textAnchor="middle">
          {n(on)}
        </text>
        <text x={middle + 6} y={base - 18}>
          {n(RISE)}
        </text>
      </g>
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={ours} y={24}>
          {w("ours")}
        </text>
        <text x={middle} y={24}>
          {w("flying")}
        </text>
        <text x={ours} y={CLOCK.height - 14}>
          {w("tick", { n: n(2 * RISE) })}
        </text>
        <text x={middle} y={CLOCK.height - 14}>
          {w("tick", { n: n(2 * along) })}
        </text>
      </g>
    </svg>
  );
}
