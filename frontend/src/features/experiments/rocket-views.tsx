/**
 * The drawings of the rocket exhibit's page: `RocketView`.
 *
 * Apart from `rocket-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rocket-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_PA, WATER_KG_M3, jetSpeed, pressurePa, waterKg, type Flight, type Rocket } from "./simulate/rocket";
import { STAGE, VIEW_FRAME } from "./stage";

export const HUE = { water: 0, pulse: 0, bare: 2, ideal: 0, first: 3, last: 1 } as const;
const PUFF = "#c8ced6";

export const bar = (pa: number) => pa / 1e5;

/** The bottle up close, upside down, its neck the nozzle: the water in it,
 *  the jet or the air's puff below it, the launcher while it stands there;
 *  beside it the flight, the height on a scale and the highest point so far. */
export function RocketView({
  rocket,
  flight,
  peak,
  top,
}: {
  rocket: Rocket;
  flight: Flight;
  peak: number;
  top: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const water = hue(HUE.water);
  const share = waterKg(rocket, flight) / (WATER_KG_M3 * rocket.volume_m3);
  const gauge = Math.max(0, pressurePa(rocket, flight.air_m3, flight.air_kg) - AIR_PA);
  const onPad = flight.y_m === 0 && flight.phase !== "landed" && flight.phase !== "fall";
  // The bottle: its nose up at 34, its body from 62 to 178, the shoulder to the neck at 198–212.
  const neck = { top: 198, bottom: 212 };
  const body = { top: 62, bottom: 178, left: 34, right: 86 };
  const level = neck.bottom - share * (neck.bottom - body.top);
  const outline = `M ${body.left} ${body.top} Q 60 34 ${body.right} ${body.top} V ${body.bottom} L 66 ${neck.top} V ${neck.bottom} H 54 V ${neck.top} L ${body.left} ${body.bottom} Z`;
  const jet = flight.phase === "water" && flight.t_s > 0 ? jetSpeed(gauge + AIR_PA) : 0;
  const jetLength = Math.min(40, jet * 1.4);
  // The flight: the ground at 240, the scale's top at 30.
  const ground = 240;
  const scale = (ground - 30) / top;
  const y = (m: number) => ground - Math.min(m, top) * scale;
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => k * top);
  const falling = flight.phase === "fall" || flight.phase === "landed";
  const ry = y(flight.y_m);
  return (
    <svg
      viewBox="0 0 320 256"
      role="img"
      aria-label={t("experiments.rocket.view", {
        height: formatNumber(flight.y_m, 1, locale),
        water: formatNumber(waterKg(rocket, flight) * 1000, 0, locale),
      })}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      <defs>
        <clipPath id={clip}>
          <path d={outline} />
        </clipPath>
      </defs>
      {/* The bottle up close. */}
      <rect
        x={0}
        y={level}
        width={120}
        height={neck.bottom - level}
        fill={water}
        opacity={0.5}
        clipPath={`url(#${clip})`}
      />
      <path d={outline} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {/* Its nose over the bottle's bottom, and three fins, the middle one edge on. */}
      <path
        d={`M ${body.left} ${body.top + 6} C ${body.left} 40 50 18 60 12 C 70 18 ${body.right} 40 ${body.right} ${body.top + 6} Z`}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        d={`M ${body.left} 150 L 18 196 H ${body.left} Z M ${body.right} 150 L 102 196 H ${body.right} Z`}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <line x1={60} x2={60} y1={168} y2={196} stroke="currentColor" strokeWidth={3} strokeOpacity={0.4} />
      {jetLength > 0 && (
        <path
          d={`M 55 ${neck.bottom} L 66 ${neck.bottom} L ${64 + jetLength / 8} ${neck.bottom + jetLength} L ${56 - jetLength / 8} ${neck.bottom + jetLength} Z`}
          fill={water}
          opacity={0.75}
        />
      )}
      {flight.phase === "air" && (
        <g fill={PUFF} opacity={0.8}>
          <circle cx={60} cy={neck.bottom + 10} r={9} />
          <circle cx={52} cy={neck.bottom + 22} r={8} />
          <circle cx={69} cy={neck.bottom + 24} r={9} />
        </g>
      )}
      {onPad && (
        <path
          d={`M 58 ${neck.top + 4} V 236 M 30 236 H 90 M 42 236 L 58 222 L 74 236`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <text x={60} y={252} fontSize={10} textAnchor="middle" fill="currentColor">
        {`${formatNumber(bar(gauge), 1, locale)} bar · ${formatNumber(waterKg(rocket, flight) * 1000, 0, locale)} ml`}
      </text>
      {/* The flight. */}
      <line x1={140} x2={312} y1={ground} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <line x1={172} x2={172} y1={y(0)} y2={y(top)} stroke="currentColor" strokeOpacity={0.4} />
      {ticks.map((m) => (
        <g key={m}>
          <line x1={168} x2={172} y1={y(m)} y2={y(m)} stroke="currentColor" />
          <text x={165} y={y(m) + 3} fontSize={9} textAnchor="end" fill="currentColor">
            {`${formatNumber(m, 0, locale)} m`}
          </text>
        </g>
      ))}
      {peak > 0.05 && (
        <g>
          <line
            x1={176}
            x2={312}
            y1={y(peak)}
            y2={y(peak)}
            stroke="currentColor"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          <text x={312} y={y(peak) - 3} fontSize={9} textAnchor="end" fill="currentColor">
            {`${formatNumber(peak, 1, locale)} m`}
          </text>
        </g>
      )}
      {/* The rocket, its nose up on the way up and down on the way down. */}
      <g transform={`translate(236 ${ry - 10})${falling ? " rotate(180 0 5)" : ""}`}>
        <path d="M -4 0 Q 0 -9 4 0 V 14 H -4 Z" fill={water} fillOpacity={0.5} stroke="currentColor" strokeWidth={1} />
        <path d="M -4 9 L -8 15 H -4 Z M 4 9 L 8 15 H 4 Z" className="fill-current" />
      </g>
      {flight.y_m > top && (
        <text x={236} y={22} fontSize={9} textAnchor="middle" fill="currentColor">
          {`↑ ${formatNumber(flight.y_m, 1, locale)} m`}
        </text>
      )}
    </svg>
  );
}
