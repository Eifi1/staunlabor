/**
 * The drawings of the page of the particle that goes through the earth: `SceneView`, `HourChart`, `WallChart`.
 *
 * Apart from `neutrino-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `neutrino-sections.tsx` the text below it, and this file the drawings. How many hits an hour has and how far
 * they fly off the sun's direction is the port's (`simulate/neutrino.ts`); where in the tank they light up is drawn from
 * the same seed, for the eye alone.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { hits, MOST_HOURS, type Wall } from "./simulate/neutrino";
import { draw } from "./simulate/stroop";
import { STAGE, VIEW_FRAME } from "./stage";

const NEUTRINO_HUE = 0;
const WATER_HUE = 1;
const LIGHT_HUE = 2;

/** The scene: the tank in the middle, and the way the sun takes round it in a day. */
const VIEW = { width: 560, height: 330, cx: 280, cy: 165 } as const;
const TANK = { left: 165, top: 48, width: 230, height: 234, inset: 22 } as const;
const SUN = { rx: 225, ry: 147, r: 9 } as const;
/** The streaks: how many, how far apart, how long, how long their way, and how many ways they fly in an hour. */
const STREAK = { count: 42, apart: 16, long: 26, way: 700, rounds: 0.8 } as const;
/** A flash: how long it stays, in hours, the electron's track, the cone's length and half its opening in water. */
const FLASH = { stays: 0.6, track: 16, long: 74, open_deg: 41.2, ring: 14, most: 24 } as const;
/** The draws for the flashes' places begin after those of the hours: four for each of an hour's hits. */
const PLACES_FROM = MOST_HOURS;
const placeDraw = (seed: number, hour: number, hit: number, which: number) =>
  draw(seed, PLACES_FROM + 4 * (400 * hour + hit) + which);

/** The hits up to `clock`: the whole hours', and of the running one those that have already lit up. */
export function hitsBy(clock: number, perHour: number, seed: number, counts: readonly number[]): number {
  const hour = Math.floor(clock);
  const before = counts.reduce((sum, count) => sum + count, 0);
  if (hour >= MOST_HOURS) return before;
  const now = Array.from({ length: hits(perHour, seed, hour) }, (_, k) => placeDraw(seed, hour, k, 3));
  return before + now.filter((moment) => hour + moment <= clock).length;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

interface Flash {
  key: string;
  x: number;
  y: number;
  /** The electron's direction, in degrees from straight down, against the clock. */
  turned: number;
  age: number;
}

/** The flashes that can be seen at `clock`, of its hour and the one before. */
function flashesAt(clock: number, perHour: number, seed: number, widest: number): Flash[] {
  const now = Math.floor(clock);
  return [now - 1, now]
    .filter((hour) => hour >= 0 && hour < MOST_HOURS)
    .flatMap((hour) =>
      Array.from({ length: Math.min(FLASH.most, hits(perHour, seed, hour)) }, (_, k) => {
        const at = (which: number) => placeDraw(seed, hour, k, which);
        return {
          key: `${hour}-${k}`,
          x: TANK.left + TANK.inset + at(0) * (TANK.width - 2 * TANK.inset),
          y: TANK.top + TANK.inset + at(1) * (TANK.height - 2 * TANK.inset),
          turned: ((15 * clock) % 360) + (2 * at(2) - 1) * widest,
          age: (clock - hour - at(3)) / FLASH.stays,
        };
      }),
    )
    .filter(({ age }) => age >= 0 && age < 1);
}

/** One struck electron: its short track, the cone of light it draws and the ring that light throws. */
function FlashMark({ flash }: { flash: Flash }) {
  const hue = useChartHue();
  const half = FLASH.long * Math.tan(rad(FLASH.open_deg));
  return (
    <g transform={`translate(${flash.x.toFixed(1)},${flash.y.toFixed(1)}) rotate(${flash.turned.toFixed(1)})`}>
      <g opacity={1 - flash.age}>
        <path d={`M0,0 L${-half},${FLASH.long} L${half},${FLASH.long} Z`} fill={hue(LIGHT_HUE)} fillOpacity={0.2} />
        <ellipse
          cy={FLASH.long}
          rx={half}
          ry={FLASH.ring}
          fill="none"
          stroke={hue(LIGHT_HUE)}
          strokeWidth={3}
          strokeOpacity={0.9}
        />
        <line y2={FLASH.track} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** The neutrinos: streaks that all come from the sun and cross everything. */
function Streaks({ clock }: { clock: number }) {
  const hue = useChartHue();
  return (
    <g transform={`translate(${VIEW.cx},${VIEW.cy}) rotate(${((15 * clock) % 360).toFixed(2)})`}>
      {Array.from({ length: STREAK.count }, (_, i) => {
        const x = (i - (STREAK.count - 1) / 2) * STREAK.apart;
        const y = ((i * 0.618034 + clock * STREAK.rounds) % 1) * STREAK.way - STREAK.way / 2;
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x}
            y2={y + STREAK.long}
            stroke={hue(NEUTRINO_HUE)}
            strokeWidth={1.8}
            strokeOpacity={0.6}
          />
        );
      })}
    </g>
  );
}

/** The tank at `clock` hours, noon at naught: the neutrinos straight through, the hits' flashes, the count. */
export function SceneView({
  clock,
  perHour,
  seed,
  widest,
  caught,
}: {
  clock: number;
  perHour: number;
  seed: number;
  widest: number;
  caught: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.neutrino.scene.${key}`, values);
  const around = rad(15 * clock);
  const day = Math.cos(around) >= 0;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.neutrino.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={TANK.left} y={TANK.top} width={TANK.width} height={TANK.height} />
      </clipPath>
      <rect
        x={TANK.left}
        y={TANK.top}
        width={TANK.width}
        height={TANK.height}
        fill={hue(WATER_HUE)}
        fillOpacity={0.16}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <Streaks clock={clock} />
      <g clipPath={`url(#${clip})`}>
        {flashesAt(clock, perHour, seed, widest).map((flash) => (
          <FlashMark key={flash.key} flash={flash} />
        ))}
      </g>
      <circle
        cx={VIEW.cx + SUN.rx * Math.sin(around)}
        cy={VIEW.cy - SUN.ry * Math.cos(around)}
        r={SUN.r}
        fill={hue(LIGHT_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
      <Corner x={8} y={6} anchor="start" text={s("hour", { hour: formatNumber(Math.floor(clock), 0, locale) })} />
      <Corner x={VIEW.width - 8} y={6} anchor="end" text={s("hits", { hits: formatNumber(caught, 0, locale) })} />
      <Corner x={8} y={VIEW.height - 26} anchor="start" text={s(day ? "day" : "night")} />
    </svg>
  );
}

/** Words in a corner, on the drawing's ground so that no streak runs through them. */
function Corner({ x, y, anchor, text }: { x: number; y: number; anchor: "start" | "end"; text: string }) {
  // As wide as the words at most are: a letter of 13 units is up to 6.8 wide, a Chinese one 13.
  const wide = 10 + [...text].reduce((sum, letter) => sum + (letter > "⺀" ? 13 : 6.8), 0);
  return (
    <g>
      <rect
        x={anchor === "start" ? x - 4 : x + 4 - wide}
        y={y}
        width={wide}
        height={20}
        rx={3}
        fill="var(--bg-surface-2)"
        fillOpacity={0.88}
      />
      <text x={x} y={y + 15} fontSize={13} fontWeight={600} textAnchor={anchor} className="fill-current">
        {text}
      </text>
    </g>
  );
}

const HOURS = { width: 360, height: 180, left: 34, right: 350, top: 42, bottom: 144, shown: 48 } as const;

/** The hits of the last 48 hours, hour by hour, and what is due in an hour. */
export function HourChart({ counts, perHour }: { counts: readonly number[]; perHour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, shown } = HOURS;
  const from = Math.max(0, counts.length - shown);
  const last = counts.slice(from);
  const most = Math.max(4, Math.ceil(2.5 * perHour), ...last);
  const slot = (right - left) / shown;
  const y = (count: number) => bottom - (count / most) * (bottom - top);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.neutrino.hours.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${HOURS.width} ${HOURS.height}`}
      role="img"
      aria-label={t("experiments.neutrino.view_hours")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("axis")}
      </text>
      <line x1={8} y1={27} x2={28} y2={27} stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <text x={34} y={31} fontSize={11} className="fill-current">
        {c("due", { due: formatSig(perHour, locale, 2) })}
      </text>
      {last.map((count, k) => (
        <rect
          key={from + k}
          x={left + k * slot + 0.8}
          y={y(count)}
          width={slot - 1.6}
          height={bottom - y(count)}
          fill={hue(LIGHT_HUE)}
        />
      ))}
      <line
        x1={left}
        y1={y(perHour)}
        x2={right}
        y2={y(perHour)}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      {[0, most].map((count) => (
        <text key={count} x={left - 5} y={y(count) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(count, 0, locale)}
        </text>
      ))}
      {[0, 24, 48].map((k) => (
        <text key={k} x={left + k * slot} y={bottom + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(from + k, 0, locale)}
        </text>
      ))}
      <text x={right} y={bottom + 29} fontSize={11} textAnchor="end" className="fill-current">
        {c("hour")}
      </text>
    </svg>
  );
}

const LEAD = { width: 360, height: 200, left: 40, right: 342, top: 34, bottom: 150, least: 5, most: 20 } as const;
const LIGHT_YEAR_M = 9.4607304725808e15;
/** What stands on the scale of the lead: the earth's diameter, the way to the sun, a light-year; in metres. */
const MARKS = [
  { key: "earth", metres: 1.2742e7 },
  { key: "sun", metres: 1.495978707e11 },
  { key: "year", metres: LIGHT_YEAR_M },
] as const;

/** How many neutrinos come through a wall of lead untouched, over its thickness: the fast ones' curve and the common. */
export function WallChart({ wall }: { wall: Wall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, least, most } = LEAD;
  const x = (metres: number) => left + ((Math.log10(metres) - least) / (most - least)) * (right - left);
  const y = (share: number) => bottom - share * (bottom - top);
  const curve = (half: number) =>
    Array.from({ length: 151 }, (_, i) => 10 ** (least + (i / 150) * (most - least)))
      .map((m) => `${x(m).toFixed(1)},${y(2 ** (-m / half)).toFixed(1)}`)
      .join(" ");
  const w = (key: string) => t(`experiments.neutrino.lead.${key}`);
  const sorts = [
    { key: "fast", half: wall.fast_half_ly * LIGHT_YEAR_M, tint: hue(LIGHT_HUE), beside: -7, anchor: "end" as const },
    {
      key: "common",
      half: wall.common_half_ly * LIGHT_YEAR_M,
      tint: hue(NEUTRINO_HUE),
      beside: 7,
      anchor: "start" as const,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${LEAD.width} ${LEAD.height}`}
      role="img"
      aria-label={t("experiments.neutrino.view_lead")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={17} fontSize={11} className="fill-current">
        {w("axis")}
      </text>
      {MARKS.map(({ key, metres }) => (
        <g key={key}>
          <line x1={x(metres)} y1={top} x2={x(metres)} y2={bottom + 4} stroke="currentColor" strokeOpacity={0.3} />
          <text x={x(metres)} y={bottom + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      {sorts.map(({ key, half, tint, beside, anchor }) => (
        <g key={key}>
          <polyline points={curve(half)} fill="none" stroke={tint} strokeWidth={2.5} />
          <circle cx={x(half)} cy={y(0.5)} r={4.5} fill={tint} />
          <text x={x(half) + beside} y={y(0.5) + 4} fontSize={11} textAnchor={anchor} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      <text x={right} y={bottom + 36} fontSize={11} textAnchor="end" className="fill-current">
        {w("thick")}
      </text>
    </svg>
  );
}
