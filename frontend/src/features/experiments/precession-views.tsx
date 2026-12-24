/**
 * The drawings of the page of the pole star that will not stay: `SkyScene`, `TurnsChart`.
 *
 * Apart from `precession-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `precession-sections.tsx` the text below it, and this file the drawings.
 * Every angle and year drawn is the port's (`simulate/precession.ts`); that the
 * earth's bulge is drawn some fifty times too thick, the caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIRST_YEAR,
  LAST_YEAR,
  NEAR_DEG,
  STARS,
  STAR_NAMES,
  START_YEAR,
  TILT_DEG,
  ecliptic,
  passage,
  rates,
  type PrecessionFigures,
  type Setup,
  type StarName,
} from "./simulate/precession";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the earth, red for the axis, its pole and the pull. */
const EARTH_HUE = 2;
const POLE_HUE = 4;

type Translate = (key: string, values?: Record<string, string>) => string;

/** A year as the page writes it: no thousands mark below 10 000, "BC" before the year 1. */
export function yearText(year: number, t: Translate, locale: string): string {
  const size = year > 0 ? Math.round(year) : Math.max(1, Math.round(-year));
  const digits = size < 10_000 ? String(size) : formatNumber(size, 0, locale);
  return year > 0 ? digits : t("experiments.precession.play.bc", { year: digits });
}

/** The scene in its own units: the globe at the left, the sky at the right, pixels a degree of sky. */
const SCENE = { width: 480, height: 272 } as const;
const GLOBE = { x: 92, y: 172, r: 44, axis: 92, seenFrom: 20, flat: 0.16, arrow: 20 } as const;
const SKY = { x: 332, y: 146, perDeg: 3 } as const;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where a direction stands on the map: seen from the earth, the pole of 2000 on top, longitudes clockwise. */
function onSky(lon: number, off: number): [number, number] {
  const [angle, r] = [rad(lon - 90), off * SKY.perDeg];
  return [SKY.x + r * Math.sin(angle), SKY.y - r * Math.cos(angle)];
}

const points = (at: [number, number][]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const path = (stars: readonly (readonly [number, number])[]) => points(stars.map((star) => onSky(...ecliptic(star))));

/** Five figures of stars to find one's way by (Yale Bright Star Catalogue, for 2000, degrees):
 *  the Little and the Big Dipper, Cassiopeia, Cepheus, and the Swan's long axis and its wings. */
const FIGURE_LINES = [
  [
    STARS.polaris,
    [263.054, 86.586],
    [251.492, 82.037],
    [236.015, 77.794],
    STARS.kochab,
    [230.182, 71.834],
    [244.376, 75.755],
    [236.015, 77.794],
  ],
  [
    [206.885, 49.313],
    [200.981, 54.925],
    [193.507, 55.96],
    [183.857, 57.032],
    [165.932, 61.751],
    [165.46, 56.383],
    [178.457, 53.695],
    [183.857, 57.032],
  ],
  [
    [2.295, 59.15],
    [10.127, 56.537],
    [14.177, 60.717],
    [21.454, 60.235],
    [28.599, 63.67],
  ],
  [STARS.alderamin, [322.165, 70.561], STARS.errai, [342.42, 66.201], [332.714, 58.201], STARS.alderamin],
  [STARS.deneb, [305.557, 40.257], [292.68, 27.96]],
  [STARS.fawaris, [305.557, 40.257], [311.553, 33.97]],
] as const;

/** Each named star's dot (larger where brighter), and its name's place and anchor beside it. */
const LABELS: Record<StarName, { r: number; dx: number; dy: number; anchor: "start" | "middle" | "end" }> = {
  polaris: { r: 3.2, dx: 0, dy: -10, anchor: "middle" },
  errai: { r: 2.4, dx: -7, dy: -1, anchor: "end" },
  alderamin: { r: 2.8, dx: 7, dy: 5, anchor: "start" },
  deneb: { r: 3.6, dx: -7, dy: 4, anchor: "end" },
  fawaris: { r: 2.6, dx: 5, dy: -6, anchor: "start" },
  vega: { r: 4.2, dx: 8, dy: 10, anchor: "start" },
  tau_herculis: { r: 2.2, dx: 7, dy: 6, anchor: "start" },
  thuban: { r: 2.3, dx: -4, dy: 26, anchor: "end" },
  kochab: { r: 3.1, dx: -15, dy: 22, anchor: "middle" },
};

/** The pole's way since 2000, one round of it at most, a point every third degree. */
function way(turned: number): string {
  const all = Math.sign(turned) * Math.min(360, Math.abs(turned));
  const steps = Math.max(1, Math.ceil(Math.abs(all) / 3));
  return points(Array.from({ length: steps + 1 }, (_, i) => onSky(90 - (all * i) / steps, TILT_DEG)));
}

function Sky({ shown }: { shown: PrecessionFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [poleX, poleY] = onSky(shown.pole_deg, TILT_DEG);
  const [nearX, nearY] = onSky(...ecliptic(STARS[shown.nearest]));
  return (
    <g>
      {FIGURE_LINES.map((stars, k) => (
        <polyline key={k} points={path(stars)} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      ))}
      <circle
        cx={SKY.x}
        cy={SKY.y}
        r={TILT_DEG * SKY.perDeg}
        fill="none"
        stroke={hue(POLE_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="3 4"
      />
      <polyline points={way(shown.turned_deg)} fill="none" stroke={hue(POLE_HUE)} strokeWidth={2.6} />
      <path d={`M${SKY.x - 4},${SKY.y} h8 M${SKY.x},${SKY.y - 4} v8`} stroke="currentColor" />
      <text x={SKY.x} y={SKY.y + 17} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.precession.scene.middle")}
      </text>
      <text x={SKY.x + 98} y={SKY.y - 99} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.precession.scene.dipper")}
      </text>
      <line x1={poleX} y1={poleY} x2={nearX} y2={nearY} stroke={hue(POLE_HUE)} strokeDasharray="2 2" />
      {STAR_NAMES.map((star) => {
        const [x, y] = onSky(...ecliptic(STARS[star]));
        const { r, dx, dy, anchor } = LABELS[star];
        return (
          <g key={star}>
            <circle cx={x} cy={y} r={r} className="fill-current" />
            <text
              x={x + dx}
              y={y + dy}
              fontSize={12}
              fontWeight={star === shown.nearest ? 700 : 400}
              textAnchor={anchor}
              className="fill-current"
            >
              {t(`experiments.precession.stars.${star}`)}
            </text>
          </g>
        );
      })}
      <circle cx={poleX} cy={poleY} r={6.5} fill="none" stroke={hue(POLE_HUE)} strokeWidth={2.4} />
    </g>
  );
}

/** Where the globe's axis points on the drawing: right, up and towards the reader, of a length of one. */
function axisSeen(poleLon: number): { right: number; up: number; toward: number } {
  const [tilt, lon, from] = [rad(TILT_DEG), rad(poleLon), rad(GLOBE.seenFrom)];
  const front = Math.sin(tilt) * Math.cos(lon);
  return {
    right: Math.sin(tilt) * Math.sin(lon),
    up: Math.cos(tilt) * Math.cos(from) - front * Math.sin(from),
    toward: front * Math.cos(from) + Math.cos(tilt) * Math.sin(from),
  };
}

/** The two pulls on the bulge where it stands farthest out of the plane of the earth's path, both towards
 *  that plane: those on the far side of the globe (`near` false, drawn under it), or those on the near side. */
function Pulls({ poleLon, strength, near }: { poleLon: number; strength: number; near: boolean }) {
  const hue = useChartHue();
  const { x, y, r, arrow, seenFrom } = GLOBE;
  const [tilt, lon, from] = [rad(TILT_DEG), rad(poleLon), rad(seenFrom)];
  const right = -r * Math.cos(tilt) * Math.sin(lon);
  const up = r * (Math.sin(tilt) * Math.cos(from) + Math.cos(tilt) * Math.cos(lon) * Math.sin(from));
  const toward = Math.sin(tilt) * Math.sin(from) - Math.cos(tilt) * Math.cos(lon) * Math.cos(from);
  const length = arrow * strength;
  // The one above the plane is pulled down (side 1), the one below it up.
  return [1, -1]
    .filter((side) => side * toward >= 0 === near)
    .map((side) => (
      <line
        key={side}
        x1={x + side * right}
        y1={y - side * up}
        x2={x + side * right}
        y2={y - side * up + side * length}
        stroke={hue(POLE_HUE)}
        strokeWidth={2.4}
        markerEnd="url(#precession-head)"
      />
    ));
}

/** The earth from the side, a little from above: its bulge, its axis on the cone, the upright of its path. */
function Globe({ setup, shown }: { setup: Setup; shown: PrecessionFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, r, axis, seenFrom, flat } = GLOBE;
  const seen = axisSeen(shown.pole_deg);
  const [tipX, tipY] = [x + axis * seen.right, y - axis * seen.up];
  const thin = r * (1 - flat * setup.bulge);
  const lean = (Math.atan2(seen.right, seen.up) * 180) / Math.PI;
  const depth = seen.toward * seen.toward;
  const cone = axis * Math.sin(rad(TILT_DEG));
  const coneY = y - axis * Math.cos(rad(TILT_DEG)) * Math.cos(rad(seenFrom));
  const [sun, moon] = rates();
  const strength = shown.rate_arcsec / (sun + moon);
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={74} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
      <text x={x} y={64} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.precession.scene.upright")}
      </text>
      <ellipse
        cx={x}
        cy={coneY}
        rx={cone}
        ry={cone * Math.sin(rad(seenFrom))}
        fill="none"
        stroke={hue(POLE_HUE)}
        strokeDasharray="3 4"
      />
      <line
        x1={x - 0.7 * axis * seen.right}
        y1={y + 0.7 * axis * seen.up}
        x2={tipX}
        y2={tipY}
        stroke={hue(POLE_HUE)}
        strokeWidth={2.4}
      />
      {strength > 0 && <Pulls poleLon={shown.pole_deg} strength={strength} near={false} />}
      <g transform={`translate(${x} ${y}) rotate(${lean.toFixed(2)})`}>
        <ellipse
          rx={r}
          ry={Math.sqrt(r * r * depth + thin * thin * (1 - depth))}
          fill={hue(EARTH_HUE)}
          fillOpacity={0.6}
          stroke="currentColor"
        />
        <path
          d={`M${-r},0 A${r},${(r * Math.abs(seen.toward)).toFixed(2)} 0 0 ${seen.toward > 0 ? 0 : 1} ${r},0`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      </g>
      {strength > 0 && <Pulls poleLon={shown.pole_deg} strength={strength} near />}
      <circle cx={tipX} cy={tipY} r={4} fill={hue(POLE_HUE)} />
    </g>
  );
}

/**
 * Left the earth from outside, its axis going round the upright of its path;
 * right the northern sky as one sees it from below, the pole's circle among
 * the stars, the way it has gone since 2000, and the nearest named star.
 */
export function SkyScene({ setup, shown }: { setup: Setup; shown: PrecessionFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.precession.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="precession-head"
          viewBox="0 0 8 8"
          refX={6}
          refY={4}
          markerWidth={4.5}
          markerHeight={4.5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(POLE_HUE)} />
        </marker>
      </defs>
      <text x={10} y={26} fontSize={16} fontWeight={600} className="fill-current">
        {yearText(setup.year, t, locale)}
      </text>
      <Globe setup={setup} shown={shown} />
      <Sky shown={shown} />
    </svg>
  );
}

/** The chart of the stars' turns, in its own units: a row a star, its name at the left, its distance at the right. */
const TURNS = { width: 340, height: 192, left: 92, right: 300, top: 8, row: 18 } as const;
const TURNS_BASE = TURNS.top + STAR_NAMES.length * TURNS.row;
const yearX = (year: number) =>
  TURNS.left + ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * (TURNS.right - TURNS.left);

/** One star's row: a bar while it stands within `NEAR_DEG`, a dot where it is nearest, hollow if it never is so near. */
function TurnRow({ star, row }: { star: StarName; row: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { least_deg, years, half_span } = passage(star);
  const y = TURNS.top + (row + 0.5) * TURNS.row;
  return (
    <g>
      <text x={TURNS.left - 6} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
        {t(`experiments.precession.stars.${star}`)}
      </text>
      <line x1={TURNS.left} y1={y} x2={TURNS.right} y2={y} stroke="currentColor" strokeOpacity={0.15} />
      {years.map((year) => {
        const from = yearX(Math.max(FIRST_YEAR, year - (half_span ?? 0)));
        const to = yearX(Math.min(LAST_YEAR, year + (half_span ?? 0)));
        return (
          <g key={year}>
            {half_span !== null && (
              <rect x={from} y={y - 5} width={to - from} height={10} fill={hue(EARTH_HUE)} fillOpacity={0.6} />
            )}
            <circle
              cx={yearX(year)}
              cy={y}
              r={2.6}
              fill={half_span === null ? "none" : hue(POLE_HUE)}
              stroke={hue(POLE_HUE)}
            />
          </g>
        );
      })}
      <text x={TURNS.width - 4} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(least_deg, 1, locale)}°`}
      </text>
    </g>
  );
}

/** When each of the nine named stars stands within `NEAR_DEG` of the pole, and how near it comes at best. */
export function TurnsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${TURNS.width} ${TURNS.height}`}
      role="img"
      aria-label={t("experiments.precession.view_turns", { deg: formatNumber(NEAR_DEG, 0, locale) })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line
        x1={yearX(START_YEAR)}
        y1={TURNS.top}
        x2={yearX(START_YEAR)}
        y2={TURNS_BASE}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="2 3"
      />
      {STAR_NAMES.map((star, row) => (
        <TurnRow key={star} star={star} row={row} />
      ))}
      <line x1={TURNS.left} y1={TURNS_BASE} x2={TURNS.right} y2={TURNS_BASE} stroke="currentColor" />
      {[-10_000, START_YEAR, 10_000, 20_000].map((year) => (
        <text key={year} x={yearX(year)} y={TURNS_BASE + 15} fontSize={10} textAnchor="middle" className="fill-current">
          {yearText(year, t, locale)}
        </text>
      ))}
    </svg>
  );
}
