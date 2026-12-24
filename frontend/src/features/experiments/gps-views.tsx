/**
 * The drawings of the satellites' page: `SkyView`, `FixesView`, `MissChart`.
 *
 * Apart from `gps-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `gps-sections.tsx` the text below it, and this file the drawings.
 * Every ring, crossing and dot is the port's (`simulate/gps.ts`). The sky and the lens are each to
 * scale; the satellites, the phone and the dots are not.
 */

import { memo, useId, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_KM,
  figures,
  MOST_CLOCK_MS,
  ORBIT_KM,
  placesKm,
  type GpsFigures,
  type Point,
  type Sky,
} from "./simulate/gps";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of satellites 1, 2 and 3 with their rings. */
const HUES = [0, 4, 2] as const;

/** The sky, a cut through the Earth's middle: that middle, km a unit, and where the sky ends. */
const SCENE = { width: 560, height: 272, x: 170, y: 222, km: 150, right: 338 };
/** The lens on the phone: its middle, its radius, and the km from middle to rim. */
const LENS = { x: 448, y: 136, r: 104, km: 3000 };
const LENS_KM = LENS.km / LENS.r;

const skyX = (km: number) => SCENE.x + km / SCENE.km;
const skyY = (km: number) => SCENE.y - km / SCENE.km;
const lensX = (km: number) => LENS.x + km / LENS_KM;
const lensY = (km: number) => LENS.y - (km - EARTH_KM) / LENS_KM;

/** Where the pointer is, as degrees at the Earth's middle from the vertical, to the right. */
function degreesAt(svg: SVGSVGElement, clientX: number, clientY: number): number | null {
  const at = svgPoint(svg, clientX, clientY);
  return at ? (Math.atan2(at[0] - SCENE.x, SCENE.y - at[1]) * 180) / Math.PI : null;
}

/** The rings of the satellites that are heard, in the sky's scale or the lens's. */
function Rings({ places, rings, lens = false }: { places: Point[]; rings: readonly number[]; lens?: boolean }) {
  const hue = useChartHue();
  return (
    <>
      {places.map(([x, y], i) => (
        <circle
          key={i}
          cx={lens ? lensX(x) : skyX(x)}
          cy={lens ? lensY(y) : skyY(y)}
          r={rings[i] / (lens ? LENS_KM : SCENE.km)}
          fill="none"
          stroke={hue(HUES[i])}
          strokeWidth={lens ? 3 : 1.75}
          strokeDasharray={i === 2 ? "8 5" : undefined}
        />
      ))}
    </>
  );
}

/** What lies round the phone, 6000 km across: the ground, the phone, the rings, their crossing. */
function Lens({ places, shown }: { places: Point[]; shown: GpsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId().replace(/:/g, "");
  const at = shown.crossing_km;
  const off = shown.off_km ?? 0;
  // Beyond the rim the crossing is marked on it, hollow, in the direction it lies.
  const pulled = off > LENS.km ? LENS.km / off : 1;
  return (
    <>
      <clipPath id={clip}>
        <circle cx={LENS.x} cy={LENS.y} r={LENS.r} />
      </clipPath>
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="var(--bg-surface)" />
      <g clipPath={`url(#${clip})`}>
        <circle cx={LENS.x} cy={lensY(0)} r={EARTH_KM / LENS_KM} fill="currentColor" fillOpacity={0.2} />
        <Rings places={places} rings={shown.rings_km} lens />
      </g>
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect
        x={LENS.x - 6}
        y={LENS.y - 22}
        width={12}
        height={22}
        rx={2.5}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {at && (
        <circle
          cx={LENS.x + (at[0] / LENS_KM) * pulled}
          cy={LENS.y - ((at[1] - EARTH_KM) / LENS_KM) * pulled}
          r={6}
          fill={pulled < 1 ? "var(--bg-surface)" : "currentColor"}
          stroke={pulled < 1 ? "currentColor" : "var(--bg-surface)"}
          strokeWidth={2}
        />
      )}
      <text x={LENS.x} y={SCENE.height - 10} fontSize={16} textAnchor="middle" className="fill-current">
        {t("experiments.gps.scene.lens", { km: formatNumber(2 * LENS.km, 0, locale) })}
      </text>
    </>
  );
}

/**
 * The Earth with the phone on top, the satellites on their orbit, a ring round each that is heard,
 * and a lens on the phone. Given `onMove`, a satellite is taken by mouse or finger.
 */
export function SkyView({
  sky,
  heard,
  shown,
  onMove,
}: {
  sky: Sky;
  /** How many satellites the phone hears: 1 and 2, or all three. */
  heard: number;
  shown: GpsFigures;
  onMove?: (satellite: number, degrees: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const grab = useRef<number | null>(null);
  const [holding, setHolding] = useState(false);
  const places = placesKm(sky);
  const listened = places.slice(0, heard);
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gps.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const degrees = degreesAt(e.currentTarget, e.clientX, e.clientY);
        if (degrees !== null) onMove(grab.current, degrees);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={SCENE.right} height={SCENE.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle
          cx={SCENE.x}
          cy={SCENE.y}
          r={ORBIT_KM / SCENE.km}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="2 5"
        />
        <circle cx={SCENE.x} cy={SCENE.y} r={EARTH_KM / SCENE.km} fill="currentColor" fillOpacity={0.2} />
        <Rings places={listened} rings={shown.rings_km} />
        <circle
          cx={SCENE.x}
          cy={skyY(EARTH_KM)}
          r={LENS.km / SCENE.km}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      </g>
      {places.map(([x, y], i) => (
        <g
          key={i}
          ref={onMove ? holdTouch : undefined}
          className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
          opacity={i < heard ? 1 : 0.4}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            if (!onMove) return;
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            grab.current = i;
            setHolding(true);
          }}
        >
          {/* A larger, unseen target round the satellite, for a finger. */}
          <circle cx={skyX(x)} cy={skyY(y)} r={24} fill="transparent" />
          <circle cx={skyX(x)} cy={skyY(y)} r={11.5} fill="var(--bg-surface)" stroke={hue(HUES[i])} strokeWidth={3} />
          <text x={skyX(x)} y={skyY(y) + 5.5} fontSize={16} textAnchor="middle" className="fill-current">
            {i + 1}
          </text>
        </g>
      ))}
      <Lens places={listened} shown={shown} />
    </svg>
  );
}

/** The cloud: its middle, half its height in units, and the widths it may show, m. */
const CLOUD = { width: 360, height: 212, x: 180, y: 94, half: 86 };
const WIDTHS_M = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10_000];

/** Two hundred places found one after the other, and the phone's own in the middle. */
export const FixesView = memo(function FixesView({ fixes, blur }: { fixes: readonly Point[]; blur: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const metres = WIDTHS_M.find((m) => m >= 3 * blur) ?? WIDTHS_M[WIDTHS_M.length - 1];
  const scale = CLOUD.half / metres;
  const foot = CLOUD.height - 12;
  return (
    <svg
      viewBox={`0 0 ${CLOUD.width} ${CLOUD.height}`}
      role="img"
      aria-label={t("experiments.gps.view_fixes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={CLOUD.width} height={CLOUD.y + CLOUD.half} />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill={hue(HUES[1])} fillOpacity={0.7}>
        {fixes.map(([across, up], i) => (
          <circle key={i} cx={CLOUD.x + across * scale} cy={CLOUD.y - up * scale} r={2.2} />
        ))}
      </g>
      <path
        d={`M${CLOUD.x - 9},${CLOUD.y} h18 M${CLOUD.x},${CLOUD.y - 9} v18`}
        stroke="currentColor"
        strokeWidth={2.5}
        fill="none"
      />
      <path
        d={`M12,${foot - 5} v10 M12,${foot} h${CLOUD.half} M${12 + CLOUD.half},${foot - 5} v10`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <text x={CLOUD.half + 20} y={foot + 4} fontSize={12} className="fill-current">
        {`${formatNumber(metres, 0, locale)} m`}
      </text>
    </svg>
  );
});

/** The miss over the correction: the correction, ms, to the right, km upwards. */
const MISS = { width: 360, height: 212, left: 50, right: 346, base: 166, top: 14, low: -500, high: 1500 };
const takenX = (ms: number) => MISS.left + ((ms + MOST_CLOCK_MS) / (2 * MOST_CLOCK_MS)) * (MISS.right - MISS.left);
const missY = (km: number) => MISS.base - ((km - MISS.low) / (MISS.high - MISS.low)) * (MISS.base - MISS.top);

/** By how much ring 3 misses the crossing of rings 1 and 2, for every correction of the clock. */
export function MissChart({ sky }: { sky: Sky }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = Array.from({ length: 101 }, (_, i) => (i - 50) / 10)
    .map((taken_ms) => [taken_ms, figures({ ...sky, taken_ms }).miss_km] as const)
    .flatMap(([ms, km]) => (km === null ? [] : [`${takenX(ms).toFixed(1)},${missY(km).toFixed(1)}`]))
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${MISS.width} ${MISS.height}`}
      role="img"
      aria-label={t("experiments.gps.view_miss")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${MISS.left},${MISS.top} V${MISS.base} H${MISS.right}`} fill="none" stroke="currentColor" />
      <line
        x1={MISS.left}
        y1={missY(0)}
        x2={MISS.right}
        y2={missY(0)}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeOpacity={0.7}
      />
      {[-500, 0, 500, 1000, 1500].map((km) => (
        <text key={km} x={MISS.left - 5} y={missY(km) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      {[-4, -2, 0, 2, 4].map((ms) => (
        <text key={ms} x={takenX(ms)} y={MISS.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale)}
        </text>
      ))}
      <polyline points={line} fill="none" stroke={hue(HUES[2])} strokeWidth={2.5} />
      <circle
        cx={takenX(sky.fast_ms)}
        cy={missY(0)}
        r={5}
        fill="currentColor"
        stroke="var(--bg-surface)"
        strokeWidth={1.5}
      />
      <text x={MISS.right} y={MISS.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.gps.miss.axis")}
      </text>
    </svg>
  );
}
