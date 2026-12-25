/**
 * The drawings of the page of a telescope as large as the earth: `DishView`, `WavesView`, `SkyView`, `TrickView`.
 *
 * Apart from `radiodish-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `radiodish-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/radiodish.ts`); the shores alone are a drawing's (`radiodish-land.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SHORES } from "./radiodish-land";
import {
  LOWEST_DEG,
  SIDE_POINTS,
  SIDE_UAS,
  picture,
  sky,
  tracksKm,
  view,
  viewOf,
  type Place,
  type Scene,
  type Watch,
} from "./simulate/radiodish";
import { STAGE, VIEW_FRAME } from "./stage";

const DISH_HUE = 3;
const PAIR_HUE = 1;
const EARTH_KM = 6371;

/** Brightness as a glow from black over red and orange to near white: a colour out of nothing, radio waves have none. */
const glow = (share: number): [number, number, number] => [
  255 * Math.min(1, 1.9 * share),
  255 * Math.min(1, Math.max(0, 1.5 * share - 0.35)),
  255 * Math.min(1, Math.max(0, 2.6 * share - 1.75)),
];

/** A picture's points as a bitmap of 256 glows, for an `<image>`; what lies below naught is black. */
function glowImage(points: ArrayLike<number>): string {
  const row = Math.ceil(SIDE_POINTS / 4) * 4;
  const head = 54 + 4 * 256;
  const bytes = new Uint8Array(head + row * SIDE_POINTS);
  const numbers = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]);
  numbers.setUint32(2, bytes.length, true);
  numbers.setUint32(10, head, true);
  numbers.setUint32(14, 40, true);
  numbers.setInt32(18, SIDE_POINTS, true);
  numbers.setInt32(22, SIDE_POINTS, true);
  numbers.setUint16(26, 1, true);
  numbers.setUint16(28, 8, true);
  // A bitmap's colours are blue, green, red, and its lines run from the lowest up.
  for (let k = 0; k < 256; k++) bytes.set(glow(k / 255).reverse(), 54 + 4 * k);
  for (let at = 0; at < points.length; at++) {
    const line = SIDE_POINTS - 1 - Math.floor(at / SIDE_POINTS);
    bytes[head + line * row + (at % SIDE_POINTS)] = 255 * Math.min(1, Math.max(0, points[at]));
  }
  return `data:image/bmp;base64,${btoa(String.fromCharCode(...bytes))}`;
}

/** The glow, `size` wide, with a bar of 50 µas in its corner. */
function Glow({
  points,
  x,
  y,
  size,
  bar,
}: {
  points: ArrayLike<number>;
  x: number;
  y: number;
  size: number;
  bar?: string;
}) {
  const href = useMemo(() => glowImage(points), [points]);
  const length = (50 / SIDE_UAS) * size;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={size} height={size} fill="#000000" />
      <image href={href} width={size} height={size} preserveAspectRatio="none" />
      {bar && (
        <>
          <rect x={6} y={size - 28} width={length + 12} height={22} rx={3} fill="#000000" fillOpacity={0.72} />
          <path d={`M12,${size - 11} h${length}`} stroke="#ffffff" strokeWidth={2} />
          <text x={12 + length / 2} y={size - 16} fontSize={11} textAnchor="middle" fill="#ffffff">
            {bar}
          </text>
        </>
      )}
    </g>
  );
}

/** The main drawing in its own units: the globe on the left, the picture on the right. */
const MAIN = { width: 560, height: 296, x: 138, y: 158, radius: 100, picture: 290, top: 26, size: 262 };

/** Where each name stands beside its dish: how far below the dish its line is. */
const NAME_DY: Record<Place, number> = {
  chile: 14,
  hawaii: 14,
  mexico: 14,
  arizona: -6,
  spain: 14,
  greenland: -7,
  france: -6,
  pole: 14,
};

const onGlobe = (km: number) => (km / EARTH_KM) * MAIN.radius;

/** A shore as M87 sees it: what lies on the far side is drawn along the rim, so that the near part closes. */
function shorePath(shore: readonly number[], hours: number): string | null {
  const points: string[] = [];
  let near = false;
  for (let i = 0; i < shore.length; i += 2) {
    const [lon, lat] = [(shore[i] * Math.PI) / 180, (shore[i + 1] * Math.PI) / 180];
    const seen = viewOf([Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], hours);
    near ||= seen.height_deg > 0;
    const out = seen.height_deg > 0 ? 1 : 1 / Math.max(1e-6, Math.hypot(seen.east_km, seen.north_km));
    const x = MAIN.x + seen.east_km * out * MAIN.radius;
    points.push(`${x.toFixed(1)},${(MAIN.y - seen.north_km * out * MAIN.radius).toFixed(1)}`);
  }
  return near ? `M${points.join(" L")} Z` : null;
}

/** The dishes on the near side, each pair that sees M87 joined by a line. */
function Dishes({ places, hours }: { places: readonly Place[]; hours: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const seen = places
    .map((place) => ({ place, ...view(place, hours) }))
    .filter((v) => v.height_deg > 0)
    .map((v) => ({
      place: v.place,
      up: v.height_deg >= LOWEST_DEG,
      x: MAIN.x + onGlobe(v.east_km),
      y: MAIN.y - onGlobe(v.north_km),
    }));
  const up = seen.filter((d) => d.up);
  const pairs = up.flatMap((a, i) => up.slice(i + 1).map((b) => ({ key: `${a.place} ${b.place}`, a, b })));
  return (
    <>
      {pairs.map(({ key, a, b }) => (
        <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hue(PAIR_HUE)} strokeWidth={2} />
      ))}
      {seen.map((d) => (
        <circle
          key={d.place}
          cx={d.x}
          cy={d.y}
          r={5}
          fill={d.up ? hue(DISH_HUE) : "var(--bg-surface-2)"}
          stroke="currentColor"
          strokeWidth={1.4}
        />
      ))}
      {seen.map((d) => {
        const name = t(`experiments.radiodish.places.${d.place}`);
        const left = d.x < MAIN.x;
        // Held inside the drawing: a name at the rim moves in, over the globe.
        const width = 7 * [...name].reduce((n, letter) => n + (letter > "⺀" ? 1.8 : 1), 0);
        const x = left ? Math.max(4 + width, d.x - 6) : Math.min(MAIN.picture - 8 - width, d.x + 6);
        return (
          <text
            key={d.place}
            x={x}
            y={d.y + NAME_DY[d.place]}
            fontSize={12.5}
            textAnchor={left ? "end" : "start"}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3.5}
            paintOrder="stroke"
          >
            {name}
          </text>
        );
      })}
    </>
  );
}

/**
 * On the left the earth as M87 sees it, with the reader's dishes: full where M87 stands high enough, hollow where it does
 * not, each pair that measures joined. On the right the picture so far.
 */
export function DishView({ watch, hours, points }: { watch: Watch; hours: number; points: ArrayLike<number> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.radiodish.view.${key}`, values);
  const empty = useMemo(() => tracksKm(watch).length === 0, [watch]);
  return (
    <svg
      viewBox={`0 0 ${MAIN.width} ${MAIN.height}`}
      role="img"
      aria-label={t("experiments.radiodish.view_dishes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={13.5} className="fill-current">
        {v("earth")}
      </text>
      <text x={MAIN.picture} y={18} fontSize={13.5} className="fill-current">
        {v("picture")}
      </text>
      <circle cx={MAIN.x} cy={MAIN.y} r={MAIN.radius} className="fill-current" fillOpacity={0.08} />
      {SHORES.map((shore, i) => {
        const d = shorePath(shore, hours);
        return d && <path key={i} d={d} className="fill-current" fillOpacity={0.28} />;
      })}
      <circle cx={MAIN.x} cy={MAIN.y} r={MAIN.radius} fill="none" stroke="currentColor" />
      <Dishes places={watch.places} hours={hours} />
      <text x={MAIN.x} y={MAIN.height - 8} fontSize={12.5} textAnchor="middle" className="fill-current">
        {v("after", { hours: formatNumber(hours, 1, locale) })}
      </text>
      <Glow points={points} x={MAIN.picture} y={MAIN.top} size={MAIN.size} bar={empty ? undefined : v("bar")} />
      {empty && (
        <text
          x={MAIN.picture + MAIN.size / 2}
          y={MAIN.top + MAIN.size / 2}
          fontSize={14}
          textAnchor="middle"
          fill="#ffffff"
        >
          {v("empty")}
        </text>
      )}
    </svg>
  );
}

/** The two small drawings in their own units, a square under a line of words. */
const SMALL = { width: 320, height: 262, left: 50, top: 24, size: 220 };
/** The plane of waves reaches so far out, km. */
const PLANE_KM = 12000;

function SmallFrame({ name, title, children }: { name: string; title: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SMALL.width / 2} y={16} fontSize={12} textAnchor="middle" className="fill-current">
        {title}
      </text>
      {children}
    </svg>
  );
}

/** Every stripe pattern so far as a dot: how far apart, east by east and north by north, its pair stood. Each has a twin
 *  opposite, since a pair can be read from either end. */
export function WavesView({ watch }: { watch: Watch }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.radiodish.view.${key}`);
  const dots = useMemo(() => tracksKm(watch).flatMap(([e, n]) => [[e, n] as const, [-e, -n] as const]), [watch]);
  const middle = { x: SMALL.left + SMALL.size / 2, y: SMALL.top + SMALL.size / 2 };
  const scale = SMALL.size / 2 / PLANE_KM;
  const path = dots.map(([e, n]) => `M${(middle.x + e * scale).toFixed(1)},${(middle.y - n * scale).toFixed(1)}h0`);
  return (
    <SmallFrame name={t("experiments.radiodish.view_waves")} title={v("waves")}>
      {[5000, 10000].map((km) => (
        <circle
          key={km}
          cx={middle.x}
          cy={middle.y}
          r={km * scale}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="3 4"
        />
      ))}
      <path
        d={`M${SMALL.left},${middle.y} h${SMALL.size} M${middle.x},${SMALL.top} v${SMALL.size}`}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <path d={path.join("")} fill="none" stroke={hue(PAIR_HUE)} strokeWidth={4} strokeLinecap="round" />
      {/* The two distances last, on their halo: with many dishes the arcs would run through the numbers. */}
      {[5000, 10000].map((km) => (
        <text
          key={km}
          x={middle.x - 3}
          y={middle.y - km * scale - 3}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {`${formatNumber(km, 0, locale)} km`}
        </text>
      ))}
      <text x={SMALL.left + SMALL.size + 4} y={middle.y + 4} fontSize={11} className="fill-current">
        {v("east")}
      </text>
      <text x={middle.x + 4} y={SMALL.top + SMALL.size + 11} fontSize={11} className="fill-current">
        {v("south")}
      </text>
    </SmallFrame>
  );
}

/** What stands in the sky, as large as in the picture above it. */
export function SkyView({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const points = useMemo(() => sky(scene), [scene]);
  return (
    <SmallFrame name={t("experiments.radiodish.view_sky")} title={t("experiments.radiodish.view.sky")}>
      <Glow points={points} x={SMALL.left} y={SMALL.top} size={SMALL.size} bar={t("experiments.radiodish.view.bar")} />
    </SmallFrame>
  );
}

/** The trick's dishes, one more in each picture. */
const NIGHTS: readonly Place[] = ["chile", "spain", "mexico", "hawaii", "arizona"];
const TRICK = { width: 320, height: 344, size: 148, left: 8, step: 156, top: 22, row: 172 };

/** The picture after twelve hours with two, three, four and five dishes, not cleaned. */
export function TrickView({ start }: { start: Watch }) {
  const { t } = useTranslation();
  const pictures = useMemo(
    () =>
      [2, 3, 4, 5].map((n) =>
        picture({ ...start, places: NIGHTS.slice(0, n), hours: 12, scene: "ring", clean: false }),
      ),
    [start],
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.radiodish.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {pictures.map((points, i) => {
        const x = TRICK.left + (i % 2) * TRICK.step;
        const y = TRICK.top + Math.floor(i / 2) * TRICK.row;
        return (
          <g key={i}>
            <text x={x} y={y - 6} fontSize={12} className="fill-current">
              {t("experiments.radiodish.view.dishes", { n: String(i + 2) })}
            </text>
            <Glow points={points} x={x} y={y} size={TRICK.size} />
          </g>
        );
      })}
    </svg>
  );
}
