/**
 * The drawings of the page of the braking that fills the battery: `PassView`, `BalanceView`, `StopChart`.
 *
 * Apart from `recuperation-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `recuperation-sections.tsx` the text below it. Every number drawn is the port's (`simulate/recuperation.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { APART_KM, PASSAGE, stopShare, type Pass, type PassFigures } from "./simulate/recuperation";
import { STAGE, VIEW_FRAME } from "./stage";

const BACK_HUE = 2;
const TYRES_HUE = 1;
const AIR_HUE = 0;
const DRIVE_HUE = 3;
const FRICTION_HUE = 4;

/** The scene in its own units: the valley's height and the summit's middle, and under them the battery's charge. */
const SCENE = { width: 560, height: 300, left: 50, right: 510, valley: 128, full: 170, empty: 262 };
/** How high the pass is drawn: so much for any, and more for every per cent of slope. */
const HILL = { least: 22, per_pct: 5 };
/** The part of the way on which the car tips from level to the slope. */
const EASE = 0.04;

/** What the battery has given by `place` (0: the start, 1: the end of the pass), kWh, below naught. */
function chargeAt(shown: PassFigures, place: number): number {
  return place <= 0.5 ? -shown.up_kwh * 2 * place : -shown.up_kwh + shown.down_kwh * (2 * place - 1);
}

/** The car, its wheels on the road at the origin. */
function Car({ colour }: { colour: string }) {
  return (
    <g>
      <path
        d="M-19,-5 L-19,-11 Q-18,-14 -13,-15 L-8,-22 L6,-22 L12,-15 Q19,-14 19,-9 L19,-5 Z"
        fill={colour}
        stroke="currentColor"
      />
      <circle cx={-11} cy={-5} r={5} className="fill-current" />
      <circle cx={11} cy={-5} r={5} className="fill-current" />
    </g>
  );
}

/** The car on the pass, and on the same way under it the battery's charge: down on the climb, up again on the descent. */
export function PassView({ trip, shown, place }: { trip: Pass; shown: PassFigures; place: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { left, right, valley, full, empty } = SCENE;
  const middle = (left + right) / 2;
  const tall = HILL.least + HILL.per_pct * trip.grade_pct;
  const top = valley - tall;
  const x = (at: number) => left + at * (right - left);
  const road = valley - tall * (1 - Math.abs(2 * place - 1));
  // Level in the valley and on the summit, so that no wheel stands in the ground there; on the slope as the road.
  const onto = Math.min(1, Math.min(place, 1 - place, Math.abs(place - 0.5)) / EASE);
  const lean = ((Math.atan(tall / (middle - left)) * 180) / Math.PI) * (place < 0.5 ? -onto : onto);
  const lowest = Math.max(shown.up_kwh, shown.net_kwh);
  const y = (charge: number) => full + (-charge / lowest) * (empty - full);
  const now = chargeAt(shown, place);
  const end = y(-shown.net_kwh);
  // The curve driven so far: over the summit once the car is.
  const driven = [[0, 0], ...(place > 0.5 ? [[0.5, -shown.up_kwh]] : []), [place, now]];
  const line = (points: number[][]) => points.map(([at, c]) => `${x(at).toFixed(1)},${y(c).toFixed(1)}`).join(" ");
  const whole = [
    [0, 0],
    [0.5, -shown.up_kwh],
    [1, -shown.net_kwh],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.recuperation.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M0,${valley} L${left},${valley} L${middle},${top} L${right},${valley} L${SCENE.width},${valley} L${SCENE.width},${valley + 6} L0,${valley + 6} Z`}
        fill="currentColor"
        fillOpacity={0.15}
      />
      <polyline
        points={`0,${valley} ${left},${valley} ${middle},${top} ${right},${valley} ${SCENE.width},${valley}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={middle} y={valley - 2} fontSize={16} textAnchor="middle" className="fill-current">
        {`${n(trip.height_m, 0)} m · ${n(trip.grade_pct, 1)} %`}
      </text>
      <g transform={`translate(${x(place).toFixed(1)} ${road.toFixed(1)}) rotate(${lean.toFixed(1)})`}>
        <Car colour={hue(BACK_HUE)} />
      </g>
      <text x={left} y={full - 9} fontSize={16} className="fill-current">
        {t("experiments.recuperation.play.charge")}
      </text>
      <line x1={left} y1={full} x2={right} y2={full} stroke="currentColor" strokeDasharray="4 4" />
      <line x1={right} y1={full} x2={right} y2={end} stroke="currentColor" strokeWidth={1.5} />
      <polyline points={line(whole)} fill="none" stroke={hue(BACK_HUE)} strokeWidth={2} strokeOpacity={0.4} />
      <polyline points={line(driven)} fill="none" stroke={hue(BACK_HUE)} strokeWidth={4} strokeLinejoin="round" />
      <circle cx={x(place)} cy={y(now)} r={6} fill={hue(BACK_HUE)} stroke="currentColor" />
      <text x={middle} y={y(-shown.up_kwh) + 22} fontSize={16} textAnchor="middle" className="fill-current">
        {`${n(-shown.up_kwh, 1)} kWh`}
      </text>
      <text x={SCENE.width - 6} y={end + 26} fontSize={16} textAnchor="end" className="fill-current">
        {`${n(-shown.net_kwh, 1)} kWh`}
      </text>
    </svg>
  );
}

/** The balance in its own units: five rows, each part's bar on the whole's. */
const BALANCE = { width: 330, row: 22, top: 8, bar: 122, long: 142 };

/** Where the electricity has gone: back, into tyres and air, lost in motor and battery, and in the friction brakes. */
export function BalanceView({ shown }: { shown: PassFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const parts = [
    { key: "back", kwh: shown.back_kwh, colour: hue(BACK_HUE) },
    { key: "tyres", kwh: shown.tyres_kwh, colour: hue(TYRES_HUE) },
    { key: "air", kwh: shown.air_kwh, colour: hue(AIR_HUE) },
    { key: "drive", kwh: shown.drive_kwh, colour: hue(DRIVE_HUE) },
    { key: "friction", kwh: shown.friction_kwh, colour: hue(FRICTION_HUE) },
  ];
  const all = parts.reduce((sum, part) => sum + part.kwh, 0);
  return (
    <svg
      viewBox={`0 0 ${BALANCE.width} ${2 * BALANCE.top + parts.length * BALANCE.row}`}
      role="img"
      aria-label={t("experiments.recuperation.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map((part, i) => {
        const y = BALANCE.top + i * BALANCE.row;
        return (
          <g key={part.key}>
            <text x={BALANCE.bar - 6} y={y + 15} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.recuperation.balance.${part.key}`)}
            </text>
            <rect
              x={BALANCE.bar}
              y={y + 4}
              width={BALANCE.long}
              height={14}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            <rect x={BALANCE.bar} y={y + 4} width={(BALANCE.long * part.kwh) / all} height={14} fill={part.colour} />
            <text x={BALANCE.width - 6} y={y + 15} fontSize={11} textAnchor="end" className="fill-current">
              {`${formatNumber(part.kwh, 1, locale)} kWh`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart in its own units; the way between two stops on a log scale. */
const STOPS = { width: 330, height: 200, left: 40, right: 316, top: 18, base: 162, most: 0.8 };
const POINTS = 60;
/** The two speeds, km/h: the shortest way drawn, a stop's usual way there, and where the line's name stands. */
const ROADS = [
  { key: "town", speed: 50, from: 0.3, usual: 0.5, name: { km: 0.33, share: 0.19 }, hue: TYRES_HUE },
  { key: "motorway", speed: 120, from: 1, usual: 20, name: { km: 3, share: 0.35 }, hue: BACK_HUE },
] as const;

/** What a stop on a level road returns, over the way since the last one. */
export function StopChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [near, far] = APART_KM;
  const x = (km: number) => STOPS.left + (Math.log(km / near) / Math.log(far / near)) * (STOPS.right - STOPS.left);
  const y = (share: number) => STOPS.base - (share / STOPS.most) * (STOPS.base - STOPS.top);
  const curve = (speed: number, from: number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => {
      // The last point exactly at the end, where the power's rounding would pass it.
      const km = i === POINTS ? far : from * (far / from) ** (i / POINTS);
      return `${x(km).toFixed(1)},${y(stopShare(speed, km)).toFixed(1)}`;
    }).join(" ");
  const ceiling = PASSAGE * PASSAGE;
  return (
    <svg
      viewBox={`0 0 ${STOPS.width} ${STOPS.height}`}
      role="img"
      aria-label={t("experiments.recuperation.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={STOPS.left} y1={STOPS.top} x2={STOPS.left} y2={STOPS.base} stroke="currentColor" />
      <line x1={STOPS.left} y1={STOPS.base} x2={STOPS.right} y2={STOPS.base} stroke="currentColor" />
      <line
        x1={STOPS.left}
        y1={y(ceiling)}
        x2={STOPS.right}
        y2={y(ceiling)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={STOPS.right} y={y(ceiling) - 4} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(100 * ceiling, 0, locale)} %`}
      </text>
      {ROADS.map((road) => (
        <g key={road.key}>
          <polyline
            points={curve(road.speed, road.from)}
            fill="none"
            stroke={hue(road.hue)}
            strokeWidth={2.5}
            strokeDasharray={road.key === "town" ? "7 3" : undefined}
          />
          <circle cx={x(road.usual)} cy={y(stopShare(road.speed, road.usual))} r={4.5} fill={hue(road.hue)} />
          <text x={x(road.name.km)} y={y(road.name.share)} fontSize={11} className="fill-current">
            {t(`experiments.recuperation.trick.${road.key}`)}
          </text>
        </g>
      ))}
      {[0, 0.2, 0.4, 0.6].map((share) => (
        <text key={share} x={STOPS.left - 5} y={y(share) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[0.5, 1, 2, 5, 10, 20].map((km) => (
        <text key={km} x={x(km)} y={STOPS.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(km, km < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={STOPS.right} y={STOPS.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.recuperation.trick.axis")}
      </text>
    </svg>
  );
}
