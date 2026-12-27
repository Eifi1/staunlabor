/**
 * The drawings of the page of the kettle that roars: `SceneView`, `LoudnessChart`, `SizeView`.
 *
 * Apart from `kettlesong-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `kettlesong-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/kettlesong.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOILS_C, DEPTH_M, figures, levelDb, START_C, type KettleFigures, type Setup } from "./simulate/kettlesong";
import { STAGE, VIEW_FRAME } from "./stage";

/** The water, what is hot and the noise wear these hues, in every drawing. */
const NOISE_HUE = 0;
const HOT_HUE = 1;
const WATER_HUE = 2;

const share = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** A figure of the model with the two digits it is worth. */
export const twoDigits = (v: number) => Number(v.toPrecision(2));

/** The loudness drawn, dB: from hardly anything to the strongest kettle's loudest. */
const LEVELS = { lowest: -40, highest: 10 } as const;

/** The scene in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 276, left: 20, right: 340 };
const KETTLE = { left: 60, right: 300, rim: 78, top: 100, base: 250 };
const BAR = { y: 48, tall: 10 };
/** The spots on the plate where bubbles leave it, in the order in which they wake. */
const SPOTS = [5, 1, 8, 3, 10, 0, 6, 2, 9, 4, 11, 7] as const;
/** One bubble's turn on the screen, s, and the part of it before it is gone. */
const TURN_S = 1.6;
const ALIVE = 0.75;
const RAYS = [0, 1, 2, 3, 4, 5] as const;

/** The short rays where a bubble has just collapsed: the louder, the longer. */
function Crack({ x, y, size, fade }: { x: number; y: number; size: number; fade: number }) {
  const hue = useChartHue();
  return (
    <g stroke={hue(NOISE_HUE)} strokeWidth={1.8} strokeLinecap="round" strokeOpacity={fade}>
      {RAYS.map((n) => {
        const [dx, dy] = [Math.cos((n * Math.PI) / 3), Math.sin((n * Math.PI) / 3)];
        return <line key={n} x1={x + 3 * dx} y1={y + 3 * dy} x2={x + size * dx} y2={y + size * dy} />;
      })}
    </g>
  );
}

/** The bubbles on their way: they shrink and are gone, or come up whole. */
function Bubbles({ setup, shown, seconds }: { setup: Setup; shown: KettleFigures; seconds: number }) {
  const { left, right, top, base } = KETTLE;
  const wide = 5 + 2.2 * (setup.bubble_mm - 1);
  // Heights are drawn enlarged, the low ones most, or no eye would see a rise of a third of a millimetre.
  const reach = shown.surface ? 1 : ((shown.rise_mm ?? 0) / 1000 / DEPTH_M) ** 0.35;
  const climb = (base - top - 2 * wide) * Math.min(1, reach);
  const crack = 6 + 9 * share(shown.level_db ?? LEVELS.lowest, LEVELS.lowest, LEVELS.highest);
  const awake = Math.ceil(SPOTS.length * shown.share);
  return (
    <>
      {SPOTS.slice(0, awake).map((spot, n) => {
        const x = left + 22 + (spot * (right - left - 44)) / (SPOTS.length - 1);
        const turn = (seconds / TURN_S + n * 0.618) % 1;
        const up = shown.surface ? turn : Math.min(1, turn / ALIVE);
        const y = base - wide - climb * up;
        if (!shown.surface && turn >= ALIVE) {
          return <Crack key={spot} x={x} y={y} size={crack} fade={(1 - turn) / (1 - ALIVE)} />;
        }
        return (
          <circle
            key={spot}
            data-testid="bubble"
            cx={x}
            cy={y}
            r={shown.surface ? wide : wide * (1 - up)}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={1.3}
          />
        );
      })}
    </>
  );
}

/** The kettle cut open, above it how warm the water is and how loud its bubbles are. */
export function SceneView({ setup, shown, seconds }: { setup: Setup; shown: KettleFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, rim, top, base } = KETTLE;
  const s = (key: string) => t(`experiments.kettlesong.scene.${key}`);
  const level = shown.level_db;
  const rows: [number, string, string][] = [
    // Never "100 °C" before it boils, as rounding would have it from 99.5 °C on.
    [
      20,
      s("water"),
      `${formatNumber(setup.water_c < BOILS_C ? Math.min(99, setup.water_c) : BOILS_C, 0, locale)}\u00a0°C`,
    ],
    [40, s("loudness"), level === null ? s("none") : `${formatNumber(Math.round(level) + 0, 0, locale)}\u00a0dB`],
  ];
  const water = { x: left, y: top, width: right - left, height: base - top };
  const whole = SCENE.right - SCENE.left;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.kettlesong.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([y, name, value]) => (
        <g key={y} className="fill-current" fontSize={13}>
          <text x={SCENE.left} y={y}>
            {name}
          </text>
          <text x={SCENE.right} y={y} textAnchor="end" fontWeight={600}>
            {value}
          </text>
        </g>
      ))}
      <rect
        x={SCENE.left}
        y={BAR.y}
        width={whole}
        height={BAR.tall}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <rect
        data-testid="loudness"
        x={SCENE.left}
        y={BAR.y}
        width={level === null ? 0 : whole * share(level, LEVELS.lowest, LEVELS.highest)}
        height={BAR.tall}
        fill={hue(NOISE_HUE)}
      />
      <rect {...water} fill={hue(WATER_HUE)} fillOpacity={0.25} />
      <rect {...water} fill={hue(HOT_HUE)} fillOpacity={0.3 * share(setup.water_c, START_C, BOILS_C)} />
      <Bubbles setup={setup} shown={shown} seconds={seconds} />
      <line x1={left} y1={top} x2={right} y2={top} stroke="currentColor" />
      <polyline
        points={`${left},${rim} ${left},${base + 14} ${right},${base + 14} ${right},${rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <rect x={left + 1.5} y={base} width={right - left - 3} height={9} fill={hue(HOT_HUE)} />
      <path
        d={`M ${right} ${rim + 18} h 26 q 10 0 10 10 v 92 q 0 10 -10 10 h -26`}
        fill="none"
        stroke="currentColor"
        strokeWidth={6}
      />
    </svg>
  );
}

/** Above the plot stand the marks' names, so that no curve runs through them. */
const CHART = { width: 340, height: 256, left: 58, right: 324, top: 46, base: 212 };
const DECIBELS = [-40, -30, -20, -10, 0, 10] as const;
const DEGREES = [20, 40, 60, 80, 100] as const;
/** Where a measured kettle was loudest, °C. */
const MEASURED_C = [60, 70] as const;
const STEPS = 320;

const across = (celsius: number) => CHART.left + share(celsius, START_C, BOILS_C) * (CHART.right - CHART.left);
const up = (level: number) => CHART.base - share(level, LEVELS.lowest, LEVELS.highest) * (CHART.base - CHART.top);

/** The bubbles' loudness over the water's temperature; a band where a measured kettle was loudest, a dot for now. */
export function LoudnessChart({ setup, shown }: { setup: Setup; shown: KettleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const { power_w } = setup;
  const c = (key: string) => t(`experiments.kettlesong.chart.${key}`);
  const curve = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) => START_C + (i / STEPS) * (BOILS_C - START_C))
        .map((celsius) => [celsius, levelDb(power_w, celsius) ?? LEVELS.lowest] as const)
        .filter(([, level]) => level > LEVELS.lowest)
        .map(([celsius, level]) => `${across(celsius).toFixed(1)},${up(level).toFixed(1)}`)
        .join(" "),
    [power_w],
  );
  const now = shown.level_db;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.kettlesong.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11.5} className="fill-current">
        <line x1={left} y1={12} x2={left + 20} y2={12} stroke={hue(NOISE_HUE)} strokeWidth={2.6} />
        <text x={left + 27} y={16}>
          {c("model")}
        </text>
        <rect x={left} y={23} width={20} height={11} fill={hue(HOT_HUE)} fillOpacity={0.3} />
        <text x={left + 27} y={33}>
          {c("measured")}
        </text>
        {DECIBELS.map((level) => (
          <g key={level}>
            <line x1={left} y1={up(level)} x2={right} y2={up(level)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 6} y={up(level) + 4} textAnchor="end">
              {`${formatNumber(level, 0, locale)}\u00a0dB`}
            </text>
          </g>
        ))}
        {DEGREES.map((celsius) => (
          <g key={celsius}>
            <line x1={across(celsius)} y1={base} x2={across(celsius)} y2={base + 4} stroke="currentColor" />
            <text x={across(celsius)} y={base + 17} textAnchor="middle">
              {formatNumber(celsius, 0, locale)}
            </text>
          </g>
        ))}
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {c("axis_water")}
        </text>
      </g>
      <rect
        x={across(MEASURED_C[0])}
        y={top}
        width={across(MEASURED_C[1]) - across(MEASURED_C[0])}
        height={base - top}
        fill={hue(HOT_HUE)}
        fillOpacity={0.2}
      />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <polyline points={curve} fill="none" stroke={hue(NOISE_HUE)} strokeWidth={2.8} />
      {now !== null && now > LEVELS.lowest && (
        <circle
          data-testid="now"
          cx={across(setup.water_c)}
          cy={up(now)}
          r={4.5}
          fill={hue(NOISE_HUE)}
          stroke="currentColor"
        />
      )}
    </svg>
  );
}

/** One big bubble and the eight small ones its steam would fill, and what each kind gives. */
const SIZE = { width: 360, height: 196, text: 132, rows: [14, 104], big: 26 };
/** The kettle the comparison is worked out for: near its loudest. */
const COMPARED = { power_w: 2000, water_c: 57 } as const;

export function SizeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.kettlesong.size.${key}`, o);
  const crowds = useMemo(() => [2, 1].map((bubble_mm) => twoDigits(figures({ ...COMPARED, bubble_mm }).bubbles_s)), []);
  const circles = [
    [{ x: 66, y: 40, r: SIZE.big }],
    Array.from({ length: 8 }, (_, n) => ({ x: 24 + 28 * (n % 4), y: 26 + 28 * Math.floor(n / 4), r: SIZE.big / 2 })),
  ];
  return (
    <svg
      viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
      role="img"
      aria-label={t("experiments.kettlesong.view_size")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SIZE.rows.map((top, row) => (
        <g key={top}>
          {circles[row].map(({ x, y, r }) => (
            <circle key={`${x} ${y}`} cx={x} cy={top + y} r={r} fill="none" stroke="currentColor" strokeWidth={1.6} />
          ))}
          <g className="fill-current" fontSize={12.5}>
            <text x={SIZE.text} y={top + 18} fontWeight={600}>
              {s(row === 0 ? "big" : "small")}
            </text>
            <text x={SIZE.text} y={top + 38}>
              {s(row === 0 ? "big_loud" : "small_loud")}
            </text>
            <text x={SIZE.text} y={top + 58}>
              {s("crowd", { crowd: formatNumber(crowds[row], 0, locale) })}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
