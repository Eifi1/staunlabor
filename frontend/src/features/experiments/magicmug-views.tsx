/**
 * The drawings of the mug that changes colour: `MugView` (the mug, its picture under the coating, and forty capsules under a lens),
 * `LoopChart` (the coloured share over the temperature, warming and cooling) and `MemoryChart` (the three coatings' ways there and
 * back on one scale).
 *
 * Apart from `magicmug-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `magicmug-sections.tsx` the text below it. Every share and temperature drawn is the port's (`simulate/magicmug.ts`); the mug's
 * shape, its picture and where a capsule sits are a sketch.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { branches, COATINGS, moment, type CoatingName, type Loop, type Moment, type Mug } from "./simulate/magicmug";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];

/** A figure as it is written, without a minus before naught. */
export const plain = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits + 0;

/** The scene in its own units: the mug at the left, the readings at the right, the lens under them. */
const SCENE = { width: 360, height: 244 } as const;
const BODY = { x: 46, y: 58, width: 122, height: 168 } as const;
/** The drink's surface; the coating above it is not reckoned. */
const LEVEL = 84;
const LENS = { x: 280, y: 180, r: 56 } as const;
const READINGS_X = 194;

/** The coating, the mug's glaze and its picture, the same by day and night. */
const COAT = "#26324a";
const GLAZE = "#f6f2e9";
const SKY = "#bfe0ee";
const SUN = "#f2b632";
const HILL = "#4f9a6a";
const PEAK = "#8494a8";

/** Forty capsules as in a sunflower, and each one's rank: below the coloured share it is coloured. */
const CAPSULES = Array.from({ length: 40 }, (_, k) => {
  const [far, turn] = [(LENS.r - 9) * Math.sqrt((k + 0.5) / 40), k * 2.39996];
  return { x: LENS.x + far * Math.cos(turn), y: LENS.y + far * Math.sin(turn), rank: (k * 0.618034 + 0.3) % 1 };
});

/** Seconds, minutes or hours since the drink was poured, in words. */
function useClock(): (seconds: number) => string {
  const { t } = useTranslation();
  const d = (key: string, o: Record<string, string>) => t(`experiments.magicmug.drawn.${key}`, o);
  return (seconds) => {
    if (seconds < 59.5) return d("seconds", { value: String(Math.round(seconds)) });
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return d("minutes", { value: String(minutes) });
    return d("hours", { hours: String(Math.floor(minutes / 60)), minutes: String(minutes % 60) });
  };
}

/** The picture printed on the mug: a sun over two mountains. */
function Picture() {
  const { x, y, width, height } = BODY;
  const base = y + height - 22;
  return (
    <g>
      <rect x={x + 14} y={y + 38} width={width - 28} height={height - 60} rx={6} fill={SKY} />
      <circle cx={x + width - 38} cy={y + 62} r={13} fill={SUN} />
      <path d={`M${x + 14},${base}L${x + 48},${y + 74}L${x + 86},${base}Z`} fill={PEAK} />
      <path d={`M${x + 50},${base}L${x + 80},${y + 98}L${x + width - 14},${base}Z`} fill={HILL} />
    </g>
  );
}

function Body({ share, before }: { share: number; before: number }) {
  const { x, y, width, height } = BODY;
  const outline = `M${x},${y}h${width}v${height - 14}q0,14 -14,14h${28 - width}q-14,0 -14,-14Z`;
  return (
    <g>
      <path
        d={`M${x},${y + 34}h-14q-16,0 -16,18v42q0,18 16,18h14`}
        fill="none"
        stroke="currentColor"
        strokeWidth={11}
      />
      <path d={outline} fill={GLAZE} />
      <Picture />
      <rect x={x} y={y} width={width} height={LEVEL - y} fill={COAT} fillOpacity={before} />
      <path
        d={`M${x},${LEVEL}h${width}V${y + height - 14}q0,14 -14,14h${28 - width}q-14,0 -14,-14Z`}
        fill={COAT}
        fillOpacity={share}
      />
      <path d={outline} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <path d={`M${x - 5},${LEVEL}h8M${x + width - 3},${LEVEL}h8`} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** What a lens would show: capsules still solid and coloured, and molten ones without colour. */
function Lens({ share }: { share: number }) {
  const { x, y, r } = LENS;
  return (
    <g>
      <path d={`M${BODY.x + BODY.width - 16},150L${x - r + 4},${y - 16}`} stroke="currentColor" strokeDasharray="3 4" />
      <circle cx={x} cy={y} r={r} fill={GLAZE} stroke="currentColor" strokeWidth={2.5} />
      {CAPSULES.map((c) => (
        <circle key={c.rank} cx={c.x} cy={c.y} r={5.2} fill={c.rank < share ? COAT : "none"} stroke={COAT} />
      ))}
    </g>
  );
}

/** The mug with its drink poured in: how much of its coating is coloured, and the readings of the moment. */
export function MugView({ mug, now, seconds }: { mug: Mug; now: Moment; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clock = useClock();
  const d = (key: string, v: number, digits: number) =>
    t(`experiments.magicmug.drawn.${key}`, { value: formatNumber(plain(v, digits), digits, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.magicmug.view_mug")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {now.drink_c - mug.room_c > 20 &&
        [78, 107, 136].map((x) => (
          <path
            key={x}
            d={`M${x},48q-7,-8 0,-16t0,-16`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeWidth={2.5}
          />
        ))}
      <Body share={now.share} before={moment(mug, 0).share} />
      <Lens share={now.share} />
      <g fontSize={13} className="fill-current">
        <text x={READINGS_X} y={26}>
          {clock(seconds)}
        </text>
        <text x={READINGS_X} y={54} fontSize={18} fontWeight={600}>
          {d("coloured", 100 * now.share, 0)}
        </text>
        <text x={READINGS_X} y={78}>
          {d("wall", now.wall_c, 1)}
        </text>
        <text x={READINGS_X} y={99}>
          {d("drink", now.drink_c, 1)}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** Both charts' frame in their own units, over -30 to 90 °C. */
const FRAME = { width: 340, height: 224, left: 40, right: 322, top: 26, base: 180 } as const;
const DEGREES = [-30, 0, 30, 60, 90] as const;
const SHARES = [0, 50, 100] as const;

const xOf = (celsius: number) => FRAME.left + ((celsius + 30) / 120) * (FRAME.right - FRAME.left);
const yOf = (share: number) => FRAME.base - share * (FRAME.base - FRAME.top);
const line = (points: readonly Point[]) =>
  points.map(([c, share]) => `${xOf(c).toFixed(1)},${yOf(share).toFixed(1)}`).join(" ");

/** The degrees along a chart's foot. */
function Degrees({ base }: { base: number }) {
  const locale = useLocale();
  return (
    <>
      <path d={`M${FRAME.left},${base}H${FRAME.right}`} stroke="currentColor" />
      {DEGREES.map((v) => (
        <g key={v}>
          <path d={`M${xOf(v)},${base}v4`} stroke="currentColor" />
          <text x={xOf(v)} y={base + 16} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
    </>
  );
}

/** Where the mug has been: moments up to now, close together at first, as the clock runs. */
function wayOf(mug: Mug, seconds: number): Point[] {
  const steps = 90;
  return Array.from({ length: steps + 1 }, (_, k): Point => {
    const x = moment(mug, Math.min(seconds, 3 * ((1 + seconds / 3) ** (k / steps) - 1)));
    return [x.wall_c, x.share];
  });
}

/** The coloured share over the temperature, warming and cooling, and the way the mug has gone. */
export function LoopChart({ mug, now, seconds }: { mug: Mug; now: Moment; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.magicmug.chart.${key}`);
  const loop = COATINGS[mug.coating];
  const { left, right, top, base, width, height } = FRAME;
  const warming: Point[] = [
    [-30, 1],
    [loop.fade_c, 1],
    [loop.clear_c, 0],
    [90, 0],
  ];
  const cooling: Point[] = [
    [-30, 1],
    [loop.full_c, 1],
    [loop.back_c, 0],
    [90, 0],
  ];
  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t("experiments.magicmug.view_loop")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <g fontSize={11} className="fill-current">
          <path d={`M${left},${top}V${base}`} stroke="currentColor" />
          <Degrees base={base} />
          {SHARES.map((v) => (
            <text key={v} x={left - 6} y={yOf(v / 100) + 4} textAnchor="end">
              {formatNumber(v, 0, locale)}
            </text>
          ))}
          <text x={4} y={13}>
            {c("share")}
          </text>
          <text x={right} y={height - 8} textAnchor="end">
            {c("temperature")}
          </text>
        </g>
        <path d={`M${xOf(mug.room_c)},${top}V${base}`} stroke="currentColor" strokeDasharray="2 4" />
        <polyline
          points={line(wayOf(mug, seconds))}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.28}
          strokeWidth={8}
        />
        <polyline points={line(warming)} fill="none" stroke={hue(4)} strokeWidth={2.4} />
        <polyline points={line(cooling)} fill="none" stroke={hue(0)} strokeWidth={2.4} strokeDasharray="9 3" />
        <circle cx={xOf(now.wall_c)} cy={yOf(now.share)} r={5.5} className="fill-current" />
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(4)}>{c("warming")}</Key>
        <Key stroke={hue(0)} dash="9 3">
          {c("cooling")}
        </Key>
      </p>
    </>
  );
}

const ROWS: readonly CoatingName[] = ["mixture", "capsules", "pen"];
/** A coating's row: its name, a strip for the way up and one for the way down. */
const ROW = { top: 30, high: 62, strip: 15 } as const;

/** One way over the degrees, as high as the coloured share is there. */
function Strip({ y, full, none, fill }: { y: number; full: number; none: number; fill: string }) {
  const { left, right } = FRAME;
  const foot = y + ROW.strip;
  return (
    <g>
      <rect x={left} y={y} width={right - left} height={ROW.strip} fill="var(--bg-surface-2)" />
      <path d={`M${left},${foot}V${y}H${xOf(full)}L${xOf(none)},${foot}Z`} fill={fill} />
    </g>
  );
}

/** Which coatings remember in a room: the three ways up and down on one scale, the room's temperature through them all. */
export function MemoryChart({ roomC }: { roomC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.magicmug.chart.${key}`);
  const base = ROW.top + ROWS.length * ROW.high;
  const [fromCold, fromHot] = branches(COATINGS.pen, roomC);
  const height = base + 44;
  const strips = (loop: Loop, y: number) => (
    <>
      <Strip y={y} full={loop.fade_c} none={loop.clear_c} fill={hue(4)} />
      <Strip y={y + 19} full={loop.full_c} none={loop.back_c} fill={hue(0)} />
    </>
  );
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${height}`}
        role="img"
        aria-label={t("experiments.magicmug.view_memory")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        {ROWS.map((name, k) => (
          <g key={name}>
            <text x={FRAME.left} y={ROW.top + k * ROW.high + 8} fontSize={12} className="fill-current">
              {t(`experiments.magicmug.play.${name}`)}
            </text>
            {strips(COATINGS[name], ROW.top + k * ROW.high + 14)}
            <path
              d={`M${xOf(roomC)},${ROW.top + k * ROW.high + 11}v40`}
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
          </g>
        ))}
        <g fontSize={11} className="fill-current">
          <Degrees base={base} />
          <text x={xOf(roomC)} y={14} textAnchor="middle">
            {t("experiments.magicmug.chart.room", { value: formatNumber(roomC, 0, locale) })}
          </text>
          <text x={FRAME.right} y={height - 8} textAnchor="end">
            {c("temperature")}
          </text>
        </g>
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(4)}>{c("warming")}</Key>
        <Key stroke={hue(0)}>{c("cooling")}</Key>
      </p>
      <p className="text-center text-caption text-muted">
        {t("experiments.magicmug.chart.memory_caption", {
          cold: formatNumber(100 * fromCold, 0, locale),
          hot: formatNumber(100 * fromHot, 0, locale),
        })}
      </p>
    </>
  );
}
