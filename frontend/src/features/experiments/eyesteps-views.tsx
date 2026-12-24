/**
 * The drawings of the page on how chance makes an eye: `PairView`, `ClimbView`, `StationsView`.
 *
 * Apart from `eyesteps-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `eyesteps-sections.tsx` the text below it, and this file the
 * drawings. Every eye's shape, its spot of light and its stripes' contrast are the port's
 * (`simulate/eyesteps.ts`); how thick the layers are drawn is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  LENS_STEPS,
  look,
  MATTHIESSEN,
  PERIODS,
  route,
  type Eye,
  type EyeFigures,
  type Setup,
} from "./simulate/eyesteps";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE_CELLS = 0;
const HUE_LIGHT = 1;

/** Stripes in degrees as a reader wants them: whole ones from ten up; a dash where the eye tells none apart. */
export const degreesOf = (deg: number | null, locale: string) =>
  deg === null ? "–" : `${formatNumber(deg, deg < 10 ? 1 : 0, locale)}°`;

/** Where an eye stands in a drawing: the middle of its opening, and how long its strip is there. */
interface Place {
  x: number;
  y: number;
  strip: number;
}

type Spot = readonly [x: number, y: number];
const path = (points: readonly Spot[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The strip's place from one end (−1) to the other (1), so far outside it. */
function onStrip({ x, y, strip }: Place, shown: EyeFigures, along: number, outside: number): Spot {
  const bend = (shown.bend_deg * Math.PI) / 180;
  if (bend === 0) return [x + (strip / 2) * along, y + outside];
  const radius = strip / (2 * bend);
  const middle = y - radius * Math.cos(bend);
  const turn = bend * along;
  return [x + (radius + outside) * Math.sin(turn), middle + (radius + outside) * Math.cos(turn)];
}

const stretch = (place: Place, shown: EyeFigures, outside: number, from = -1, to = 1) =>
  Array.from({ length: 49 }, (_, k) => onStrip(place, shown, from + ((to - from) * k) / 48, outside));

/** Where on the strip, −1 to 1, a ray lands that enters beside the middle of the opening and aims at the spot's edge. */
function landing(place: Place, shown: EyeFigures, focused: number, side: number): number {
  const bend = (shown.bend_deg * Math.PI) / 180;
  if (bend === 0) return side;
  const radius = place.strip / (2 * bend);
  const [enters, deep] = [(side * shown.opening * place.strip) / 2, shown.depth * place.strip];
  // From the opening (enters, 0) to the back's level (enters · (1 − focused), deep), against the circle round (0, up).
  const up = -radius * Math.cos(bend);
  const [dx, dy] = [-enters * focused, deep];
  const a = dx * dx + dy * dy;
  const b = enters * dx - up * dy;
  const c = enters * enters + up * up - radius * radius;
  const far = (-b + Math.sqrt(Math.max(b * b - a * c, 0))) / a;
  const at = [enters + far * dx, far * dy - up];
  return Math.atan2(at[0], at[1]) / bend;
}

/** One eye cut open, with the light of a distant point coming in from above. */
function EyeSection({ place, eye, shown, from }: { place: Place; eye: Eye; shown: EyeFigures; from: number }) {
  const hue = useChartHue();
  const thick = Math.max(place.strip / 40, 2.5);
  const { x, y } = place;
  const half = (shown.opening * place.strip) / 2;
  const strength = eye.lens / LENS_STEPS;
  // How much of the way to one point the light has come at the back: 1 in focus, more past it.
  const focused = (strength * shown.depth) / ((MATTHIESSEN / 2) * shown.opening);
  // The light drawn enters just inside the edges; in a shallow cup it lands there at once.
  const inside = 0.96;
  const [left, right] = [landing(place, shown, focused, -inside), landing(place, shown, focused, inside)];
  const lit = stretch(place, shown, 0, Math.min(left, right), Math.max(left, right));
  const cone: Spot[] = [
    [x - inside * half, from],
    [x - inside * half, y],
    ...stretch(place, shown, 0, left, right),
    [x + inside * half, y],
    [x + inside * half, from],
  ];
  return (
    <g fill="none">
      <polygon points={path(cone)} fill={hue(HUE_LIGHT)} fillOpacity={0.25} />
      <polyline points={path(stretch(place, shown, 1.6 * thick))} stroke="currentColor" strokeWidth={1.4 * thick} />
      <polyline points={path(stretch(place, shown, 0.5 * thick))} stroke={hue(HUE_CELLS)} strokeWidth={thick} />
      <polyline points={path(lit)} stroke={hue(HUE_LIGHT)} strokeWidth={1.4 * thick} data-part="spot" />
      {eye.lens > 0 && (
        <ellipse
          cx={x}
          cy={y}
          rx={half}
          // A full lens in a wide-open strip, which chance alone can make, would cover the words above.
          ry={Math.min(half * strength, y - from)}
          fill="var(--bg-surface)"
          fillOpacity={0.6}
          stroke="currentColor"
          strokeWidth={1.5}
          data-part="lens"
        />
      )}
    </g>
  );
}

/** The two eyes' view in its own units. */
const VIEW = { width: 560, height: 300, middles: [140, 420], skin: 92, strip: 196, reach: 128 } as const;
const PATCH = { width: 44, gap: 6, top: 192, height: 50, cycles: 3 } as const;

/** Stripes as this eye gets them: full black and white at full contrast, plain grey at none. */
function Stripes({ middle, shown }: { middle: number; shown: EyeFigures }) {
  const locale = useLocale();
  const start = middle - (PERIODS.length * PATCH.width + (PERIODS.length - 1) * PATCH.gap) / 2;
  const bar = PATCH.width / (2 * PATCH.cycles);
  return PERIODS.map((period, k) => {
    const x = start + k * (PATCH.width + PATCH.gap);
    return (
      <g key={period}>
        <rect x={x} y={PATCH.top} width={PATCH.width} height={PATCH.height} fill="#808080" />
        {Array.from({ length: 2 * PATCH.cycles }, (_, n) => (
          <rect
            key={n}
            x={x + n * bar}
            y={PATCH.top}
            width={bar}
            height={PATCH.height}
            fill={n % 2 === 0 ? "#000" : "#fff"}
            fillOpacity={shown.stripes[k]}
          />
        ))}
        <text x={x + PATCH.width / 2} y={PATCH.top + PATCH.height + 17} fontSize={14} textAnchor="middle">
          {formatNumber(period, 0, locale)}°
        </text>
      </g>
    );
  });
}

/** Both eyes after the same tries: on the left only the better stays, on the right everything does. */
export function PairView({ setup, better, any }: { setup: Setup; better: Eye; any: Eye }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.eyesteps.pair.${key}`, o);
  const eyes = [
    { name: "better", eye: better, middle: VIEW.middles[0] },
    { name: "any", eye: any, middle: VIEW.middles[1] },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.eyesteps.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={280} y1={12} x2={280} y2={288} stroke="currentColor" strokeOpacity={0.3} />
      {eyes.map(({ name, eye, middle }) => {
        const shown = look(setup, eye);
        const half = (shown.opening * VIEW.strip) / 2 + 4;
        return (
          <g key={name} className="fill-current" fontSize={15} data-eye={name}>
            <text x={middle} y={24} textAnchor="middle">
              {v(name)}
            </text>
            <path
              d={`M${middle - VIEW.reach},${VIEW.skin + 5}H${middle - half}M${middle + half},${VIEW.skin + 5}H${middle + VIEW.reach}`}
              stroke="currentColor"
              strokeWidth={2}
            />
            <EyeSection place={{ x: middle, y: VIEW.skin, strip: VIEW.strip }} eye={eye} shown={shown} from={36} />
            <Stripes middle={middle} shown={shown} />
            <text x={middle} y={285} textAnchor="middle">
              {v("finest", { deg: degreesOf(shown.finest_deg, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units; the finest stripes on its upright axis, from coarse to fine, degrees. */
const PLOT = { width: 560, height: 250, left: 56, right: 544, top: 32, base: 204 } as const;
const STRIPES = { coarse: 200, fine: 0.7, marks: [100, 30, 10, 3, 1] } as const;
/** The tries the chart has room for at first. */
const ROOM = 600;

/** How fine both eyes see, try by try. */
export function ClimbView({ better, any }: { better: readonly (number | null)[]; any: readonly (number | null)[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const room = Math.max(ROOM, Math.ceil(better.length / ROOM) * ROOM);
  const x = (tries: number) => PLOT.left + (tries / room) * (PLOT.right - PLOT.left);
  const y = (deg: number | null) => {
    const kept = Math.min(Math.max(deg ?? STRIPES.coarse, STRIPES.fine), STRIPES.coarse);
    const up = Math.log(STRIPES.coarse / kept) / Math.log(STRIPES.coarse / STRIPES.fine);
    return PLOT.base - up * (PLOT.base - PLOT.top);
  };
  const line = (seen: readonly (number | null)[]) => path(seen.map((deg, k) => [x(k), y(deg)] as const));
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.eyesteps.view_climb")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={15} className="fill-current">
        <path d={`M${PLOT.left},${PLOT.top}V${PLOT.base}H${PLOT.right}`} fill="none" stroke="currentColor" />
        {STRIPES.marks.map((deg) => (
          <g key={deg}>
            <line x1={PLOT.left} x2={PLOT.right} y1={y(deg)} y2={y(deg)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={PLOT.left - 6} y={y(deg) + 5} textAnchor="end">
              {formatNumber(deg, 0, locale)}°
            </text>
          </g>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <text key={k} x={x((k * room) / 3)} y={PLOT.base + 18} textAnchor={k === 3 ? "end" : "middle"}>
            {formatNumber((k * room) / 3, 0, locale)}
          </text>
        ))}
        <text x={8} y={18}>
          {t("experiments.eyesteps.climb.up")}
        </text>
        <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.height - 8} textAnchor="middle">
          {t("experiments.eyesteps.climb.along")}
        </text>
      </g>
      <polyline points={line(any)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={line(better)} fill="none" stroke={hue(HUE_CELLS)} strokeWidth={3} />
    </svg>
  );
}

/** The stations of the shortest way in their own units, and after how many steps each stands. */
const ROW = { width: 560, height: 132, skin: 40, strip: 88, words: 104 } as const;
const STATIONS = [0, 40, 114, 180] as const;

/** Five eyes of the shortest way up, each a little better than the one before it. */
export function StationsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const way = route(setup);
  const steps = [...STATIONS, way.length - 1];
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role="img"
      aria-label={t("experiments.eyesteps.view_stations")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {steps.map((step, k) => {
        const x = (ROW.width / steps.length) * (k + 0.5);
        const shown = look(setup, way[step]);
        return (
          <g key={step} className="fill-current" fontSize={15} textAnchor="middle" data-part="station">
            <EyeSection place={{ x, y: ROW.skin, strip: ROW.strip }} eye={way[step]} shown={shown} from={8} />
            <text x={x} y={ROW.words}>
              {t("experiments.eyesteps.stations.step", { n: formatNumber(step, 0, locale) })}
            </text>
            <text x={x} y={ROW.words + 19}>
              {degreesOf(shown.finest_deg, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
