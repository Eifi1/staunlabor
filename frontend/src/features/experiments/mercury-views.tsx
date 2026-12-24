/**
 * The drawings of the page of the day longer than the year: `SkyView`, `TurnsView`.
 *
 * Apart from `mercury-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mercury-sections.tsx` the text below it, and this file the drawings.
 * Every place and angle is the port's (`simulate/mercury.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PLACES, PLANETS, rounds, sunAngleDeg, type MercuryFigures, type Place, type Setup } from "./simulate/mercury";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the sun, the planet and the one who stands on it. */
const SUN_HUE = 3;
const PLANET_HUE = 0;
const STAND_HUE = 4;

/** Three pictures in one: the orbit from above, the sky with the ground, and below them the lens. */
const VIEW = { width: 560, height: 350, title: 15 };
const ORBIT = { cx: 138, cy: 134, k: 80, planet: 16, stand: 28 };
const SKY = { cx: 420, cy: 138, r: 96, left: 290, right: 550, foot: 246, sun: 7 };
const LENS = { x: 12, y: 266, width: 536, height: 78, cx: 280, cy: 305, title: 260, k: 30, rise: 11 };
/** How far to either side the lens reaches, degrees, and the part of a lap its track covers there. */
export const LENS_DEG = LENS.width / 2 / LENS.k;
const TRACK_LAPS = 0.2;
const TRACK_POINTS = 120;

const RAD = Math.PI / 180;

/** The sun's angle from the lens's middle, west positive. */
export function lensOffset(place: Place, angleDeg: number): number {
  const off = angleDeg - PLACES[place];
  return off - 360 * Math.floor((off + 180) / 360);
}

const pointsOf = (places: readonly (readonly [number, number])[]) =>
  places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The orbit from above: the sun, the planet with its night side, and the one who stands on it. */
function OrbitPart({ setup, shown }: { setup: Setup; shown: MercuryFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sun = ORBIT.cx + setup.e * ORBIT.k;
  const x = sun + shown.x * ORBIT.k;
  const y = ORBIT.cy - shown.y * ORBIT.k;
  const away = Math.atan2(y - ORBIT.cy, x - sun) / RAD;
  const looks = -shown.looks_deg * RAD;
  const out = (r: number) => [x + r * Math.cos(looks), y + r * Math.sin(looks)] as const;
  const [footX, footY] = out(ORBIT.planet);
  const [headX, headY] = out(ORBIT.stand);
  return (
    <>
      <text x={ORBIT.cx} y={VIEW.title} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.mercury.scene.orbit")}
      </text>
      <ellipse
        cx={ORBIT.cx}
        cy={ORBIT.cy}
        rx={ORBIT.k}
        ry={ORBIT.k * Math.sqrt(1 - setup.e ** 2)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <circle cx={sun} cy={ORBIT.cy} r={10} fill={hue(SUN_HUE)} />
      <circle cx={x} cy={y} r={ORBIT.planet} fill={hue(PLANET_HUE)} />
      <path
        d={`M0,${-ORBIT.planet} A${ORBIT.planet},${ORBIT.planet} 0 0 1 0,${ORBIT.planet} Z`}
        transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${away.toFixed(2)})`}
        fill="black"
        fillOpacity={0.6}
      />
      <line x1={footX} y1={footY} x2={headX} y2={headY} stroke={hue(STAND_HUE)} strokeWidth={4} />
      <circle cx={headX} cy={headY} r={5} fill={hue(STAND_HUE)} />
    </>
  );
}

/** The sky from horizon to horizon with the sun in it, or below the ground, and the days gone. */
function SkyPart({ setup, shown }: { setup: Setup; shown: MercuryFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.mercury.scene.${key}`, o);
  const x = SKY.cx + SKY.r * Math.sin(shown.angle_deg * RAD);
  const y = SKY.cy - SKY.r * Math.cos(shown.angle_deg * RAD);
  const up = Math.abs(shown.angle_deg) <= 90;
  const days = setup.laps * PLANETS[setup.body].year_d;
  return (
    <>
      <text x={SKY.cx} y={VIEW.title} fontSize={14} textAnchor="middle" className="fill-current">
        {s("sky")}
      </text>
      <rect
        x={SKY.left}
        y={SKY.cy}
        width={SKY.right - SKY.left}
        height={SKY.foot - SKY.cy}
        className="fill-current"
        fillOpacity={0.14}
      />
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.r} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line x1={SKY.left} y1={SKY.cy} x2={SKY.right} y2={SKY.cy} stroke="currentColor" strokeWidth={1.5} />
      <text x={SKY.left + 6} y={SKY.foot - 8} fontSize={14} className="fill-current">
        {s("east")}
      </text>
      <text x={SKY.right - 6} y={SKY.foot - 8} fontSize={14} textAnchor="end" className="fill-current">
        {s("west")}
      </text>
      <line x1={SKY.cx} y1={SKY.cy} x2={SKY.cx} y2={SKY.cy - 16} stroke={hue(STAND_HUE)} strokeWidth={4} />
      <circle cx={SKY.cx} cy={SKY.cy - 19} r={5} fill={hue(STAND_HUE)} />
      <circle
        cx={x}
        cy={y}
        r={SKY.sun * shown.width_deg}
        fill={hue(SUN_HUE)}
        fillOpacity={up ? 1 : 0.15}
        stroke={hue(SUN_HUE)}
        strokeWidth={1.5}
      />
      <text x={SKY.cx} y={SKY.cy + 36} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {formatNumber(days, 0, locale)}
      </text>
      <text x={SKY.cx} y={SKY.cy + 54} fontSize={14} textAnchor="middle" className="fill-current">
        {s("days")}
      </text>
    </>
  );
}

/** A place in the lens: `off` degrees from its middle, a little lower the later in the lap. */
function lensPlace(lap: number, off: number): readonly [number, number] {
  const late = Math.max(-1, Math.min(1, (lap - 0.5) / TRACK_LAPS));
  return [LENS.cx + LENS.k * off, LENS.cy + LENS.rise * late];
}

/** The sky's strip round the reader's own place, to scale: the sun and its way there, drawn apart by the time. */
function LensPart({ setup, shown }: { setup: Setup; shown: MercuryFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const { turns, e, place, laps } = setup;
  const track = useMemo(
    () =>
      Array.from({ length: TRACK_POINTS + 1 }, (_, i) => {
        const lap = 0.5 + TRACK_LAPS * ((2 * i) / TRACK_POINTS - 1);
        return lensPlace(lap, sunAngleDeg(turns, e, place, lap) - PLACES[place]);
      }),
    [turns, e, place],
  );
  const [x, y] = lensPlace(laps, lensOffset(place, shown.angle_deg));
  // The horizon stands half a degree beside the middle, where the sun rises or sets twice.
  const horizon = LENS.cx + LENS.k * (Math.sign(PLACES[place]) * 90 - PLACES[place]);
  const right = LENS.x + LENS.width;
  return (
    <>
      <text x={LENS.cx} y={LENS.title} fontSize={14} textAnchor="middle" className="fill-current">
        {t(`experiments.mercury.scene.lens_${place}`)}
      </text>
      <clipPath id={clip}>
        <rect x={LENS.x} y={LENS.y} width={LENS.width} height={LENS.height} />
      </clipPath>
      <rect x={LENS.x} y={LENS.y} width={LENS.width} height={LENS.height} fill="var(--bg-surface)" />
      <g clipPath={`url(#${clip})`}>
        <circle cx={x} cy={y} r={(LENS.k * shown.width_deg) / 2} fill={hue(SUN_HUE)} />
        {place !== "noon" && (
          <rect
            x={place === "east" ? LENS.x : horizon}
            y={LENS.y}
            width={place === "east" ? horizon - LENS.x : right - horizon}
            height={LENS.height}
            fill="var(--bg-surface-2)"
            fillOpacity={0.75}
          />
        )}
        <polyline points={pointsOf(track)} fill="none" stroke="currentColor" strokeWidth={1.75} />
        <circle cx={x} cy={y} r={3.5} className="fill-current" />
      </g>
      <line
        x1={horizon}
        y1={LENS.y}
        x2={horizon}
        y2={LENS.y + LENS.height}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray={place === "noon" ? "4 4" : undefined}
      />
      <rect
        x={LENS.x}
        y={LENS.y}
        width={LENS.width}
        height={LENS.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <path
        d={`M${right - 14},${LENS.y + 66} v5 h${-LENS.k} v-5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={right - 50} y={LENS.y + 72} fontSize={14} textAnchor="end" className="fill-current">
        1°
      </text>
    </>
  );
}

/** The planet from above, the sun in its sky, and the lens on the place where the sun may turn round. */
export function SkyView({ setup, shown }: { setup: Setup; shown: MercuryFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mercury.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <OrbitPart setup={setup} shown={shown} />
      <SkyPart setup={setup} shown={shown} />
      <LensPart setup={setup} shown={shown} />
    </svg>
  );
}

/** Two of Mercury's years: turns, rounds and what is left of the one after the other. */
const TURNS_VIEW = { width: 560, height: 290, left: 34, right: 424, top: 34, bottom: 248, label: 432, foot: 270 };
const CHART_POINTS = 160;

/** Mercury's turns, its rounds of the sun, and their difference, the days, over two of its years. */
export function TurnsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { turns, e } = PLANETS.mercury;
  const v = TURNS_VIEW;
  const x = (laps: number) => v.left + (laps / 2) * (v.right - v.left);
  const y = (count: number) => v.bottom - (count / 3) * (v.bottom - v.top);
  const line = (count: (laps: number) => number) =>
    pointsOf(
      Array.from({ length: CHART_POINTS + 1 }, (_, i) => (2 * i) / CHART_POINTS).map(
        (laps) => [x(laps), y(count(laps))] as const,
      ),
    );
  const lines = [
    { key: "turns", colour: hue(PLANET_HUE), end: 3, points: line((laps) => turns * laps) },
    { key: "rounds", colour: "currentColor", end: 2, points: line((laps) => rounds(e, laps)) },
    { key: "day", colour: hue(SUN_HUE), end: 1, points: line((laps) => turns * laps - rounds(e, laps)) },
  ];
  const c = (key: string) => t(`experiments.mercury.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${v.width} ${v.height}`}
      role="img"
      aria-label={t("experiments.mercury.view_turns")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 1, 2, 3].map((count) => (
        <g key={count}>
          <line
            x1={v.left}
            y1={y(count)}
            x2={v.right}
            y2={y(count)}
            stroke="currentColor"
            strokeOpacity={count === 0 ? 0.8 : 0.25}
          />
          <text x={v.left - 8} y={y(count) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {count}
          </text>
        </g>
      ))}
      {[0.5, 1.5].map((laps) => (
        <g key={laps}>
          <line
            x1={x(laps)}
            y1={v.top}
            x2={x(laps)}
            y2={v.bottom}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <text x={x(laps)} y={v.top - 14} fontSize={14} textAnchor="middle" className="fill-current">
            {c("near")}
          </text>
        </g>
      ))}
      {lines.map(({ key, colour, end, points }) => (
        <g key={key}>
          <polyline points={points} fill="none" stroke={colour} strokeWidth={key === "day" ? 3.5 : 2} />
          <text x={v.label} y={y(end) + 5} fontSize={14} fontWeight={600} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <text x={x(1)} y={v.foot} fontSize={14} textAnchor="middle" className="fill-current">
        {c("year")}
      </text>
      <text x={x(2)} y={v.foot} fontSize={14} textAnchor="middle" className="fill-current">
        {c("years")}
      </text>
    </svg>
  );
}
