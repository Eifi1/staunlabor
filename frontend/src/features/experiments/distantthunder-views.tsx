/**
 * The drawings of far thunder's page: `LanesView`, `BandChart`, `ReachChart`, and how a distance is written (`kmText`).
 *
 * Apart from `distantthunder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `distantthunder-sections.tsx` the text below it, and this file the drawings. Every share and
 * every decibel drawn is the port's (`simulate/distantthunder.ts`). All three views are 360 wide, so that their words
 * keep their size on a phone.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BANDS_HZ, type DistantthunderFigures, type Way } from "./simulate/distantthunder";
import { STAGE, VIEW_FRAME } from "./stage";

const TONE_HUE = 0;
const FLASH_HUE = 1;
const HARD_SPACE = "\u00a0";

/** A distance in the unit that suits it: metres under a kilometre, above it kilometres with `digits` decimals. */
export function kmText(metres: number, locale: string, digits = 1): string {
  if (metres < 1000) return `${formatNumber(metres, 0, locale)}${HARD_SPACE}m`;
  return `${formatNumber(metres / 1000, digits, locale)}${HARD_SPACE}km`;
}

/** A share of the pressure in percent: naught where less than a twentieth of a percent is left. */
function shareText(left: number, locale: string): string {
  const percent = 100 * left;
  return `${formatNumber(percent, percent < 0.05 || percent >= 9.95 ? 0 : 1, locale)}${HARD_SPACE}%`;
}

/** The scene: the lanes from the flash to the ear, the first one's middle, their spacing, and the ground. */
const LANES = { width: 360, height: 256, from: 74, to: 306, top: 42, gap: 21, ground: 226 } as const;
/** Half a wave's height at the flash. */
const SWING = 9;
/** The lowest tone's wave as drawn, how much shorter each next one is, and how fast all run, in the drawing's units. */
const WAVE = 58;
const SHORTER = 0.7;
const PACE = 10;
/** The points along a lane; the shortest wave drawn, 4.8 long, has six or more. */
const POINTS = 300;

/** One tone's wave from the flash to the ear, `seconds` into the run, its swing shrinking as the air takes its share. */
function lanePath(band: number, middle: number, lost: number, seconds: number): string {
  const wave = WAVE * SHORTER ** band;
  return Array.from({ length: POINTS + 1 }, (_, k) => {
    const share = k / POINTS;
    const along = share * (LANES.to - LANES.from);
    const swing = SWING * 10 ** ((-lost * share) / 20);
    const y = middle - swing * Math.sin((2 * Math.PI * (along - PACE * seconds)) / wave);
    return `${k === 0 ? "M" : "L"}${(LANES.from + along).toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** The flash, the ground and whoever stands listening at the lanes' end. */
function Ground() {
  const hue = useChartHue();
  const { ground, to, width } = LANES;
  return (
    <g>
      <polyline
        points={`22,8 12,62 24,70 9,132 21,140 11,${ground}`}
        fill="none"
        stroke={hue(FLASH_HUE)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <line x1={to} y1={LANES.top - 12} x2={to} y2={ground - 26} stroke="currentColor" strokeDasharray="4 3" />
      <g stroke="currentColor" strokeLinecap="round" fill="none">
        <circle cx={to} cy={ground - 20} r={4} className="fill-current" />
        <line x1={to} y1={ground - 14} x2={to} y2={ground - 7} strokeWidth={5} />
        <path d={`M${to - 2},${ground - 6} V${ground - 1} M${to + 2},${ground - 6} V${ground - 1}`} strokeWidth={2} />
      </g>
    </g>
  );
}

/** Eight tones on their way from the flash to the ear, high ones on top, and what of each one's pressure arrives. */
export function LanesView({ way, shown, seconds }: { way: Way; shown: DistantthunderFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, top, gap, ground, width, height } = LANES;
  const delay = `${formatNumber(shown.delay_s, 1, locale)}${HARD_SPACE}s`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.distantthunder.view_lanes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground />
      <text x={from - 6} y={18} fontSize={11} textAnchor="end" className="fill-current">
        Hz
      </text>
      <text x={width - 6} y={18} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.distantthunder.chart.arrives")}
      </text>
      {BANDS_HZ.map((hz, band) => {
        const middle = top + (BANDS_HZ.length - 1 - band) * gap;
        return (
          <g key={hz}>
            <line x1={from} y1={middle} x2={to} y2={middle} stroke="currentColor" strokeOpacity={0.3} />
            <path
              d={lanePath(band, middle, shown.lost_db[band], seconds)}
              fill="none"
              stroke={hue(TONE_HUE)}
              strokeWidth={1.5}
            />
            <text x={from - 6} y={middle + 4} fontSize={11} textAnchor="end" className="fill-current">
              {hz}
            </text>
            <text x={width - 6} y={middle + 4} fontSize={12} textAnchor="end" className="fill-current">
              {shareText(shown.left[band], locale)}
            </text>
          </g>
        );
      })}
      <text x={(from + to) / 2} y={ground + 20} fontSize={13} textAnchor="middle" className="fill-current">
        {`${kmText(way.distance_m, locale)} · ${delay}`}
      </text>
    </svg>
  );
}

/** The chart of the octaves in its own units, down to where a thousandth of the pressure is left. */
const BANDS = { width: 360, height: 214, left: 38, right: 354, top: 40, base: 176, low: -60 } as const;
const bandY = (db: number) => BANDS.top + (db / BANDS.low) * (BANDS.base - BANDS.top);
const bandWide = (BANDS.right - BANDS.left) / BANDS_HZ.length;

/** What the thunder is given in each octave (the outlines, all alike) and what the air leaves of it. */
export function BandChart({ shown }: { shown: DistantthunderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.distantthunder.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${BANDS.width} ${BANDS.height}`}
      role="img"
      aria-label={t("experiments.distantthunder.view_bands")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("level")}
      </text>
      <path d={`M${BANDS.left},${BANDS.top} V${BANDS.base} H${BANDS.right}`} fill="none" stroke="currentColor" />
      {[0, -20, -40, -60].map((db) => (
        <text key={db} x={BANDS.left - 5} y={bandY(db) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      {BANDS_HZ.map((hz, i) => {
        const x = BANDS.left + i * bandWide + 5;
        const wide = bandWide - 10;
        const lost = shown.lost_db[i];
        const y = Math.min(bandY(-lost), BANDS.base);
        return (
          <g key={hz}>
            <rect x={x} y={y} width={wide} height={BANDS.base - y} fill={hue(TONE_HUE)} fillOpacity={0.7} />
            <rect x={x} y={BANDS.top} width={wide} height={BANDS.base - BANDS.top} fill="none" stroke="currentColor" />
            <text x={x + wide / 2} y={BANDS.top - 6} fontSize={11} textAnchor="middle" className="fill-current">
              {lost < 0.05 ? "0" : `−${formatNumber(lost, lost < 9.95 ? 1 : 0, locale)}`}
            </text>
            <text x={x + wide / 2} y={BANDS.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
              {hz}
            </text>
          </g>
        );
      })}
      <text x={BANDS.right} y={BANDS.base + 31} fontSize={11} textAnchor="end" className="fill-current">
        {c("pitch")}
      </text>
    </svg>
  );
}

/** The chart of the reach in its own units; both ways by powers of ten, up from 50 m to 1000 km. */
const REACH = { width: 360, height: 224, left: 46, right: 346, top: 28, base: 184 } as const;
const REACH_KM = [0.05, 1000] as const;
const reachX = (band: number) => REACH.left + ((band + 0.5) / BANDS_HZ.length) * (REACH.right - REACH.left);
const reachY = (km: number) =>
  REACH.base - (Math.log(km / REACH_KM[0]) / Math.log(REACH_KM[1] / REACH_KM[0])) * (REACH.base - REACH.top);
/** The foghorn's octave: the older diaphones blew at about 250 Hz. */
const HORN_BAND = BANDS_HZ.indexOf(250);

/** After how many kilometres a tenth of each tone's pressure is left, and the flash's distance across it. */
export function ReachChart({ way, shown }: { way: Way; shown: DistantthunderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.distantthunder.chart.${key}`);
  const here = way.distance_m / 1000;
  const points = shown.reach_km.map((km, band) => ({ km, band, x: reachX(band), y: reachY(km) }));
  const horn = points[HORN_BAND];
  return (
    <svg
      viewBox={`0 0 ${REACH.width} ${REACH.height}`}
      role="img"
      aria-label={t("experiments.distantthunder.view_reach")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("reach")}
      </text>
      <path d={`M${REACH.left},${REACH.top} V${REACH.base} H${REACH.right}`} fill="none" stroke="currentColor" />
      {[0.1, 1, 10, 100, 1000].map((km) => (
        <text key={km} x={REACH.left - 5} y={reachY(km) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(km, km < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <line
        x1={REACH.left}
        y1={reachY(here)}
        x2={REACH.right}
        y2={reachY(here)}
        stroke={hue(FLASH_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline
        points={points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(TONE_HUE)}
        strokeWidth={2}
      />
      {points.map(({ km, band, x, y }) => (
        <g key={band}>
          <circle
            cx={x}
            cy={y}
            r={4.5}
            stroke={hue(TONE_HUE)}
            strokeWidth={2}
            fill={km >= here ? hue(TONE_HUE) : "var(--bg-surface-2)"}
          />
          <text x={x} y={REACH.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
            {BANDS_HZ[band]}
          </text>
        </g>
      ))}
      <text
        x={horn.x + 8}
        y={horn.y - 8}
        fontSize={12}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {c("foghorn")}
      </text>
      <text x={REACH.right} y={REACH.base + 32} fontSize={11} textAnchor="end" className="fill-current">
        {c("pitch")}
      </text>
    </svg>
  );
}
