/**
 * The drawings of the falling cabins' page: `CabinView`, `ReadingChart`, `HeightChart`.
 *
 * Apart from `weightless-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `weightless-sections.tsx` the text below it, and this file the
 * drawings. Every force, height and reading is the port's (`simulate/weightless.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_RADIUS_M,
  MOST_SPEED_KM_S,
  MOST_UP,
  figures,
  flight,
  gravity,
  type CabinFigures,
  type Setup,
} from "./simulate/weightless";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the Earth's pull, the floor's push, the cabin and its way. */
const PULL_HUE = 4;
const PUSH_HUE = 2;
const CABIN_HUE = 1;

/** The scene: the cabin seen inside on the left, where it is on the right. */
const SCENE = { width: 570, height: 300 } as const;
const ROOM = { left: 18, right: 252, top: 36, foot: 288, person: 135, scale: 9 } as const;
/** The person's middle over the soles, how long an arrow of one ground weight is, how high one floats. */
const FIGURE = { sole: 60, unit: 50, floats: 34 } as const;

/** What the scale reads, whichever side pushes; nothing at all once one floats. */
export const readingKg = (shown: CabinFigures) => (shown.floats ? 0 : Math.abs(shown.scale_kg));

/** What moves by itself: seconds since the start, and how far round the cabin on the rail has come. */
export interface Clock {
  t: number;
  angle: number;
}

function Arrow({ x, y, length, hue }: { x: number; y: number; length: number; hue: string }) {
  const tip = y + length;
  const back = tip - Math.sign(length) * Math.min(9, Math.abs(length));
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={back} stroke={hue} strokeWidth={4} />
      <polygon points={`${x - 6},${back} ${x + 6},${back} ${x},${tip}`} fill={hue} />
    </g>
  );
}

/** A person round the middle of the body: standing, head down on the ceiling, or afloat with arms and legs loose. */
function Person({ y, floating, overhead }: { y: number; floating: boolean; overhead: boolean }) {
  const turn = floating ? 12 : overhead ? 180 : 0;
  return (
    <g
      transform={`translate(${ROOM.person},${y.toFixed(1)}) rotate(${turn})`}
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <circle cx={0} cy={-43} r={10} className="fill-current" stroke="none" />
      <line x1={0} y1={-28} x2={0} y2={14} />
      <polyline points={floating ? "-24,-30 0,-22 24,-32" : "-13,8 -10,-18 0,-22 10,-18 13,8"} />
      <polyline points={floating ? "-16,48 -14,30 0,14 14,28 20,46" : "-9,58 -8,34 0,14 8,34 9,58"} />
    </g>
  );
}

/** The cabin from inside: the scale with its reading, the person, the two forces, a ball let go. */
function Room({ shown, clock }: { shown: CabinFigures; clock: Clock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.weightless.scene.${key}`, o);
  const overhead = !shown.floats && shown.push < 0;
  const stand = ROOM.foot - ROOM.scale - FIGURE.sole;
  const sway = 5 * Math.sin(clock.t * 1.3);
  const y = shown.floats ? stand - FIGURE.floats + sway : overhead ? ROOM.top + ROOM.scale + FIGURE.sole : stand;
  const ball = shown.floats ? 152 - sway : overhead ? ROOM.top + 9 : ROOM.foot - 9;
  const label = { fontSize: 12, textAnchor: "middle", className: "fill-current" } as const;
  return (
    <g>
      <text x={ROOM.person} y={24} fontSize={17} fontWeight={700} textAnchor="middle" className="fill-current">
        {w("scale", { kg: formatNumber(readingKg(shown), 1, locale) })}
      </text>
      <rect
        x={ROOM.left}
        y={ROOM.top}
        width={ROOM.right - ROOM.left}
        height={ROOM.foot - ROOM.top}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <rect
        x={ROOM.person - 32}
        y={overhead ? ROOM.top : ROOM.foot - ROOM.scale}
        width={64}
        height={ROOM.scale}
        className="fill-current"
        fillOpacity={0.45}
      />
      <Person y={y} floating={shown.floats} overhead={overhead} />
      <circle cx={234} cy={ball} r={7} fill={hue(CABIN_HUE)} />
      <Arrow x={66} y={y} length={FIGURE.unit * shown.gravity_share} hue={hue(PULL_HUE)} />
      <text x={66} y={y - 8} {...label}>
        {w("pull")}
      </text>
      {!shown.floats && (
        <>
          <Arrow x={196} y={y} length={-FIGURE.unit * shown.push} hue={hue(PUSH_HUE)} />
          <text x={196} y={overhead ? y - 8 : y + 16} {...label}>
            {w(overhead ? "ceiling" : "floor")}
          </text>
        </>
      )}
    </g>
  );
}

/** The right half: its middle, and the line of words over it. */
const PLACE = { x: 412, title: 24 } as const;

function Title({ children }: { children: string }) {
  return (
    <text x={PLACE.x} y={PLACE.title} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
      {children}
    </text>
  );
}

/** The Earth and the rail round it, to scale with one another; the arrow is as long as the cabin is fast. */
const EARTH = { y: 166, r: 90, pillars: 24, speed: 4 } as const;

function RailView({ setup, shown, clock }: { setup: Setup; shown: CabinFigures; clock: Clock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rail = EARTH.r * (1 + (1000 * setup.height_km) / EARTH_RADIUS_M);
  const on = (angle: number, r: number) =>
    [PLACE.x + r * Math.sin(angle), EARTH.y - r * Math.cos(angle)].map((v) => v.toFixed(1));
  const degrees = (clock.angle * 180) / Math.PI;
  const [x, y] = on(clock.angle, rail);
  const speed = EARTH.speed * setup.speed_km_s;
  return (
    <g>
      <Title>
        {t("experiments.weightless.scene.rail", {
          height: formatNumber(setup.height_km, 0, locale),
          speed: formatNumber(setup.speed_km_s, 2, locale),
        })}
      </Title>
      <circle
        cx={PLACE.x}
        cy={EARTH.y}
        r={EARTH.r}
        className="fill-current"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <circle
        cx={PLACE.x}
        cy={EARTH.y}
        r={rail}
        fill="none"
        stroke="currentColor"
        strokeWidth={shown.floats ? 1 : 2}
        strokeDasharray={shown.floats ? "3 4" : undefined}
      />
      {!shown.floats &&
        Array.from({ length: EARTH.pillars }, (_, k) => {
          const angle = (2 * Math.PI * k) / EARTH.pillars;
          const [x1, y1] = on(angle, EARTH.r);
          const [x2, y2] = on(angle, rail);
          return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1.5} />;
        })}
      <g transform={`translate(${x},${y}) rotate(${degrees.toFixed(1)})`}>
        {speed > 0 && (
          <g>
            <line x1={6} y1={0} x2={6 + speed} y2={0} stroke={hue(CABIN_HUE)} strokeWidth={2.5} />
            <polygon points={`${6 + speed},-4 ${6 + speed},4 ${13 + speed},0`} fill={hue(CABIN_HUE)} />
          </g>
        )}
        <rect x={-6} y={-6} width={12} height={12} rx={2} fill={hue(CABIN_HUE)} />
      </g>
    </g>
  );
}

/** The shaft: its walls, how far the cabin may go before it starts anew, how many metres that is, a longest run. */
const SHAFT = { half: 34, top: 40, foot: 288, cabin: 44, metres: 30, longest: 6 } as const;

/** The lift in its shaft, let go from the top or pulled up from the foot, over and over; without its rope as it falls. */
function LiftView({ setup, shown, clock }: { setup: Setup; shown: CabinFigures; clock: Clock }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const room = SHAFT.foot - SHAFT.top - SHAFT.cabin;
  const size = Math.abs(setup.accel_m_s2);
  const run = size > 0 ? Math.min(SHAFT.longest, Math.sqrt((2 * SHAFT.metres) / size)) : SHAFT.longest;
  const gone = ((size * (clock.t % run) ** 2) / 2 / SHAFT.metres) * room;
  const y = setup.accel_m_s2 < 0 ? SHAFT.top + room - gone : SHAFT.top + (size > 0 ? gone : room / 2);
  const left = PLACE.x - SHAFT.half;
  return (
    <g>
      <Title>
        {size === 0
          ? t("experiments.weightless.scene.even")
          : `${setup.accel_m_s2 > 0 ? "↓" : "↑"} ${formatNumber(size, 2, locale)} m/s²`}
      </Title>
      {[left, left + 2 * SHAFT.half].map((x) => (
        <line key={x} x1={x} y1={SHAFT.top} x2={x} y2={SHAFT.foot} stroke="currentColor" strokeWidth={2.5} />
      ))}
      {Array.from({ length: 7 }, (_, k) => SHAFT.top + (k * (SHAFT.foot - SHAFT.top)) / 6).map((floor) => (
        <g key={floor} stroke="currentColor" strokeOpacity={0.5}>
          <line x1={left - 16} y1={floor} x2={left} y2={floor} />
          <line x1={left + 2 * SHAFT.half} y1={floor} x2={left + 2 * SHAFT.half + 16} y2={floor} />
        </g>
      ))}
      {!shown.floats && (
        <line x1={PLACE.x} y1={SHAFT.top} x2={PLACE.x} y2={y} stroke="currentColor" strokeWidth={1.5} />
      )}
      <rect
        x={left + 6}
        y={y}
        width={2 * SHAFT.half - 12}
        height={SHAFT.cabin}
        rx={3}
        fill={hue(CABIN_HUE)}
        fillOpacity={0.75}
      />
    </g>
  );
}

/** The aeroplane's height over time: the chart's room, and how many moments its line is drawn through. */
const FLIGHT = { left: 300, right: 546, top: 56, foot: 252, steps: 96 } as const;

/** The aeroplane's height over the seconds of its flight, the arc coloured, and where it is now. */
function PlaneView({ setup, shown }: { setup: Setup; shown: CabinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const x = (second: number) => FLIGHT.left + (second / shown.flight_s) * (FLIGHT.right - FLIGHT.left);
  const y = (height: number) => FLIGHT.foot - (height / shown.top_m) * (FLIGHT.foot - FLIGHT.top);
  const pull = (shown.flight_s - shown.arc_s) / 2;
  const way = (from: number, to: number) =>
    Array.from({ length: FLIGHT.steps + 1 }, (_, i) => from + ((to - from) * i) / FLIGHT.steps)
      .map((second) => `${x(second).toFixed(1)},${y(flight(setup.climb_m_s, second)[2]).toFixed(1)}`)
      .join(" ");
  const parts = [
    { key: "up", middle: pull / 2, seconds: pull },
    { key: "arc", middle: shown.flight_s / 2, seconds: shown.arc_s },
    { key: "out", middle: shown.flight_s - pull / 2, seconds: pull },
  ];
  return (
    <g>
      <Title>{t("experiments.weightless.scene.second", { s: n(setup.second, 0), all: n(shown.flight_s, 0) })}</Title>
      <polyline points={way(0, shown.flight_s)} fill="none" stroke="currentColor" strokeWidth={2} />
      <polyline points={way(pull, pull + shown.arc_s)} fill="none" stroke={hue(CABIN_HUE)} strokeWidth={4} />
      {[pull, pull + shown.arc_s].map((second) => (
        <line
          key={second}
          x1={x(second)}
          y1={FLIGHT.top}
          x2={x(second)}
          y2={FLIGHT.foot + 8}
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="3 3"
        />
      ))}
      <circle
        cx={x(setup.second)}
        cy={y(shown.height_m)}
        r={7}
        fill={hue(CABIN_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {parts.map((part) => (
        <text key={part.key} x={x(part.middle)} y={274} fontSize={13} textAnchor="middle" className="fill-current">
          {`${n(part.seconds, 0)} s`}
        </text>
      ))}
    </g>
  );
}

/**
 * A person on a scale in a cabin, with the Earth's pull and the floor's push as arrows, and beside
 * it where the cabin is: on its rail round the Earth, in its shaft, or on its arc.
 */
export function CabinView({ setup, shown, clock }: { setup: Setup; shown: CabinFigures; clock: Clock }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.weightless.view_cabin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Room shown={shown} clock={clock} />
      {setup.cabin === "station" && <RailView setup={setup} shown={shown} clock={clock} />}
      {setup.cabin === "lift" && <LiftView setup={setup} shown={shown} clock={clock} />}
      {setup.cabin === "plane" && <PlaneView setup={setup} shown={shown} />}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 38, right: 308, top: 24, base: 146 } as const;
const STEPS = 180;

/** What each cabin's chart runs along: its slider's own quantity, and the readings it must hold, kg. */
function alongOf(setup: Setup, shown: CabinFigures) {
  switch (setup.cabin) {
    case "lift":
      return { from: -MOST_UP, to: gravity(0), now: setup.accel_m_s2, key: "accel_m_s2", ticks: [0, 50, 100] };
    case "plane":
      return { from: 0, to: shown.flight_s, now: setup.second, key: "second", ticks: [0, 50, 100, 150] };
    default:
      return { from: 0, to: MOST_SPEED_KM_S, now: setup.speed_km_s, key: "speed_km_s", ticks: [-30, 0, 30, 70] };
  }
}

/** What the scale shows over the lift's acceleration, the flight's seconds or the speed on the rail, and now. */
export function ReadingChart({ setup, shown }: { setup: Setup; shown: CabinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, now, key, ticks } = alongOf(setup, shown);
  const [least, most] = [ticks[0], ticks[ticks.length - 1]];
  const x = (value: number) => CHART.left + ((value - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (kg: number) => CHART.base - ((kg - least) / (most - least)) * (CHART.base - CHART.top);
  const points = Array.from({ length: STEPS + 1 }, (_, i) => Math.min(to, from + ((to - from) * i) / STEPS))
    .map((value) => `${x(value).toFixed(1)},${y(figures({ ...setup, [key]: value }).scale_kg).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.weightless.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.5} />
      <circle cx={x(now)} cy={y(shown.scale_kg)} r={5} fill={hue(PUSH_HUE)} stroke="currentColor" />
      {ticks.map((kg) => (
        <text key={kg} x={CHART.left - 5} y={y(kg) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(kg, 0, locale)}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.weightless.chart.axis_kg")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {t(`experiments.weightless.chart.axis_${setup.cabin}`, {
          from: formatNumber(from, 0, locale),
          to: formatNumber(to, setup.cabin === "lift" ? 2 : 0, locale),
        })}
      </text>
    </svg>
  );
}

/** How far up the height's chart goes, km. */
const TOP_KM = 20_000;

/** How gravity fades with the height: the station still close to the ground's, a tenth only very far out. */
export function HeightChart({ shown }: { shown: CabinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (km: number) => CHART.left + (km / TOP_KM) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const share = (km: number) => gravity(1000 * km) / gravity(0);
  const points = Array.from({ length: STEPS + 1 }, (_, i) => (i * TOP_KM) / STEPS)
    .map((km) => `${x(km).toFixed(1)},${y(share(km)).toFixed(1)}`)
    .join(" ");
  const station = 400;
  const spots = [
    { key: "station", km: station, dx: 10, dy: 3, anchor: "start" },
    { key: "tenth", km: shown.tenth_km, dx: 0, dy: -14, anchor: "middle" },
  ] as const;
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.weightless.view_height")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2.5} />
      {spots.map((spot) => (
        <g key={spot.key}>
          <circle cx={x(spot.km)} cy={y(share(spot.km))} r={4.5} fill={hue(PULL_HUE)} stroke="currentColor" />
          <text
            x={x(spot.km) + spot.dx}
            y={y(share(spot.km)) + spot.dy}
            fontSize={10}
            textAnchor={spot.anchor}
            className="fill-current"
          >
            {t(`experiments.weightless.height.${spot.key}`, {
              km: n(spot.km),
              percent: n(100 * share(spot.km), 1),
            })}
          </text>
        </g>
      ))}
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
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.weightless.height.axis_share")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.weightless.height.axis_km", { km: n(TOP_KM) })}
      </text>
    </svg>
  );
}
