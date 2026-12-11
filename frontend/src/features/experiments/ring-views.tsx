/**
 * The drawings of the ring exhibit's page: `FlightView`.
 *
 * Apart from `ring-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `ring-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STAGE, VIEW_FRAME } from "./stage";

/** The exhibit's four rings, in the order the defaults give them. */
export const KINDS = ["aluminium", "copper", "slit", "cold"] as const;
export type Kind = (typeof KINDS)[number];

/** The hues: the coil's current, the ring's, and each ring's line. */
export const HUE = { coil: 1, ring: 0, aluminium: 2, copper: 3, slit: 6, cold: 4 } as const;

/** The tall view: up to this height above the coil, m. */
const FLIGHT_TOP_M = 3;

/** A ring's colour in the drawings. */
export function ringFill(kind: Kind, hue: (i: number) => string): string {
  return kind === "slit" ? hue(HUE.aluminium) : hue(HUE[kind]);
}

/** The coil with its core standing up out of it and the ring, up to three
 *  metres, with the highest point of this flight. */
export function FlightView({ kind, z, peak }: { kind: Kind; z: number; peak: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ground = 200;
  const scale = 174 / FLIGHT_TOP_M;
  const top = ground - 12;
  const y = (m: number) => top - Math.min(m, FLIGHT_TOP_M) * scale;
  const above = z > FLIGHT_TOP_M;
  return (
    <svg
      viewBox="0 0 160 210"
      role="img"
      aria-label={t("experiments.ring.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3].map((m) => (
        <g key={m}>
          <line x1={26} x2={30} y1={y(m)} y2={y(m)} stroke="currentColor" vectorEffect="non-scaling-stroke" />
          <text x={23} y={y(m) + 3} fontSize={8} textAnchor="end" fill="currentColor">
            {`${m} m`}
          </text>
        </g>
      ))}
      <line x1={30} x2={30} y1={y(0)} y2={y(FLIGHT_TOP_M)} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={8} x2={152} y1={ground} y2={ground} stroke="currentColor" />
      {/* The core, a long iron rod, and the coil round its foot. */}
      <rect x={75} y={y(0.6)} width={10} height={ground - y(0.6)} className="fill-current" fillOpacity={0.3} />
      <rect x={62} y={top} width={36} height={ground - top} rx={1.5} fill={hue(HUE.coil)} fillOpacity={0.55} />
      {peak > 0.005 && (
        <g>
          <line
            x1={40}
            x2={150}
            y1={y(peak)}
            y2={y(peak)}
            stroke="currentColor"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          <text x={150} y={y(peak) - 3} fontSize={8} textAnchor="end" fill="currentColor">
            {`${formatNumber(peak, 2, locale)} m`}
          </text>
        </g>
      )}
      {/* The ring edge on; the slit one in two pieces, its cut a gap. */}
      {(kind === "slit"
        ? [
            [64, 21],
            [87, 9],
          ]
        : [[64, 32]]
      ).map(([x, width]) => (
        <rect
          key={x}
          x={x}
          y={y(z) - 4}
          width={width}
          height={4}
          rx={1}
          fill={ringFill(kind, hue)}
          stroke="currentColor"
          strokeWidth={0.6}
        />
      ))}
      {above && (
        <text x={80} y={y(FLIGHT_TOP_M) - 8} fontSize={8} textAnchor="middle" fill="currentColor">
          {`↑ ${formatNumber(z, 2, locale)} m`}
        </text>
      )}
    </svg>
  );
}
