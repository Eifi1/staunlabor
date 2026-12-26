/**
 * The drawings of the page on leaning out of the bend: `BendView`, `LeanChart`, `TrickView`. The page holds the state and
 * the play, `leanoff-sections.tsx` the text below it. Every number is the port's (`simulate/leanoff.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GRIP, RIDER_SHARE, type LeanFigures, type Setup } from "./simulate/leanoff";
import { STAGE, VIEW_FRAME } from "./stage";

/** The bike where it is, the bike with a rider in line, and the line from the tyre's foot to the centre of mass. */
const BIKE_HUE = 0;
const INLINE_HUE = 1;
const LINE_HUE = 2;
/** The thinnest tyre drawn, half its width in metres: one of no width would not be seen. */
const THINNEST = 0.012;
/** How far the lines through bike and centre of mass are drawn, m. */
const REACH = 1.32;

/** Where the knee is drawn, metres inwards from the bike's plane: as far as the thigh reaches, never below the road. */
function kneeOut(shift: number, half: number, lean: number): number {
  const height = 0.5;
  const thigh = 0.42;
  const wanted = Math.min(0.17 + 2.4 * Math.max(0, shift), 0.8 * shift + thigh);
  if (lean <= 0.1) return wanted;
  return Math.min(wanted, (half - 0.045 + (height - half) * Math.cos(lean)) / Math.sin(lean));
}

/** A bike and its rider from behind in a right-hand bend, on the road at `at`, `scale` units a metre. */
function Machine({
  setup,
  leanDeg,
  at,
  scale,
}: {
  setup: Setup;
  leanDeg: number;
  at: [number, number];
  scale: number;
}) {
  const hue = useChartHue()(BIKE_HUE);
  const half = Math.max(THINNEST, setup.tyre_cm / 200);
  const shift = setup.shift_cm / 100;
  const knee = kneeOut(shift, half, (leanDeg * Math.PI) / 180);
  // In the bike's own upright frame: metres inwards from its plane, metres above the road.
  const p = (inwards: number, up: number) => `${(scale * inwards).toFixed(1)},${(-scale * (up - half)).toFixed(1)}`;
  const box = (inwards: number, low: number, high: number) => ({
    x: -scale * inwards,
    y: -scale * (high - half),
    width: 2 * scale * inwards,
    height: scale * (high - low),
  });
  const limb = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const [headX, headY] = p(1.5 * shift, 1.2).split(",");
  const seat = p(0.8 * shift, 0.78);
  const shoulders = p(1.25 * shift, 1.06);
  return (
    <g transform={`translate(${at[0]} ${at[1] - scale * half}) rotate(${leanDeg})`}>
      <polyline points={`${shoulders} ${p(-0.2, 0.84)}`} {...limb} strokeWidth={0.06 * scale} />
      <polyline points={`${seat} ${p(-0.17, 0.6)} ${p(-0.16, 0.36)}`} {...limb} strokeWidth={0.09 * scale} />
      <rect {...box(half, 0, 0.62)} rx={scale * half} fill="currentColor" />
      <rect {...box(0.12, 0.36, 0.78)} rx={0.05 * scale} fill={hue} />
      <polyline points={`${shoulders} ${p(0.2, 0.84)}`} {...limb} strokeWidth={0.06 * scale} />
      <polyline points={`${seat} ${p(knee, 0.5)} ${p(0.16, 0.36)}`} {...limb} strokeWidth={0.09 * scale} />
      <polyline points={`${seat} ${shoulders}`} {...limb} strokeWidth={0.24 * scale} />
      <circle
        cx={headX}
        cy={headY}
        r={0.12 * scale}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** A line from the road at `at`, slanting by `deg` to the right, from `from` to `to` metres along it. */
function slanted(at: readonly [number, number], deg: number, scale: number, from: number, to: number) {
  const [sin, cos] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  return {
    x1: at[0] + scale * from * sin,
    y1: at[1] - scale * from * cos,
    x2: at[0] + scale * to * sin,
    y2: at[1] - scale * to * cos,
  };
}

/** How far the common centre of mass is from the tyre's foot, m. */
function centreAway(setup: Setup): number {
  const half = setup.tyre_cm / 200;
  const along = setup.height_m - half;
  const lean = (figures(setup).lean_deg * Math.PI) / 180;
  const aside = (RIDER_SHARE * setup.shift_cm) / 100;
  return Math.hypot(
    along * Math.sin(lean) + aside * Math.cos(lean),
    half + along * Math.cos(lean) - aside * Math.sin(lean),
  );
}

const BEND = { width: 360, height: 362, at: [100, 288], scale: 200 } as const;

/** The bike from behind at its true lean, its own plane, the one with the rider in line, and the line all hangs on. */
export function BendView({ setup, shown }: { setup: Setup; shown: LeanFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, at, scale } = BEND;
  const half = setup.tyre_cm / 200;
  const middle = [at[0], at[1] - scale * half] as const;
  const centre = slanted(at, shown.ideal_deg, scale, 0, centreAway(setup));
  const rows = [
    { key: "bike", hue: BIKE_HUE, deg: shown.lean_deg, dash: undefined },
    { key: "inline", hue: INLINE_HUE, deg: shown.inline_deg, dash: "7 5" },
    { key: "line", hue: LINE_HUE, deg: shown.ideal_deg, dash: undefined },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.leanoff.view_bend")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        {...slanted(middle, shown.inline_deg, scale, 0, REACH - half)}
        stroke={hue(INLINE_HUE)}
        strokeWidth={2.5}
        strokeDasharray="7 5"
      />
      <line {...slanted(middle, shown.lean_deg, scale, 0, REACH - half)} stroke={hue(BIKE_HUE)} strokeWidth={2.5} />
      <Machine setup={setup} leanDeg={shown.lean_deg} at={[at[0], at[1]]} scale={scale} />
      <line x1={0} y1={at[1] + 1} x2={width} y2={at[1] + 1} stroke="currentColor" strokeWidth={2} />
      <line {...slanted(at, shown.ideal_deg, scale, 0, REACH)} stroke={hue(LINE_HUE)} strokeWidth={2.5} />
      <circle cx={centre.x2} cy={centre.y2} r={7} fill={hue(LINE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      {rows.map((row, i) => (
        <g key={row.key}>
          <line
            x1={12}
            y1={at[1] + 21 + 19 * i}
            x2={36}
            y2={at[1] + 21 + 19 * i}
            stroke={hue(row.hue)}
            strokeWidth={3}
            strokeDasharray={row.dash}
          />
          <text x={44} y={at[1] + 25 + 19 * i} fontSize={13} className="fill-current">
            {t(`experiments.leanoff.legend.${row.key}`, { deg: formatNumber(row.deg, 1, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 36, right: 348, top: 30, base: 182, least: -20, most: 80 } as const;
const SAMPLES = 60;

/** The lean over the speed up to the grip's limit: the bike, the bike with a rider in line, and the line's slant. */
export function LeanChart({ setup, shown }: { setup: Setup; shown: LeanFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, least, most } = CHART;
  const highest = 1.12 * shown.hold_kmh;
  const step = [10, 20, 50].find((s) => highest / s <= 6) ?? 50;
  const x = (kmh: number) => left + ((right - left) * kmh) / highest;
  const y = (deg: number) => base - ((base - top) * (deg - least)) / (most - least);
  const rides = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    figures({ ...setup, speed_kmh: Math.min(200, (shown.hold_kmh * i) / SAMPLES) }),
  );
  const curve = (key: "lean_deg" | "inline_deg" | "ideal_deg") =>
    rides.map((ride) => `${x(ride.ridden_kmh).toFixed(1)},${y(ride[key]).toFixed(1)}`).join(" ");
  const atLimit = x(shown.hold_kmh);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.leanoff.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[-20, 0, 20, 40, 60, 80].map((deg) => (
          <g key={deg}>
            <line
              x1={left}
              y1={y(deg)}
              x2={right}
              y2={y(deg)}
              stroke="currentColor"
              strokeOpacity={deg === 0 ? 0.8 : 0.2}
            />
            <text x={left - 5} y={y(deg) + 4} textAnchor="end">
              {`${formatNumber(deg, 0, locale)}°`}
            </text>
          </g>
        ))}
        {Array.from({ length: Math.floor(highest / step) + 1 }, (_, i) => i * step).map((kmh) => (
          <text key={kmh} x={x(kmh)} y={base + 17} textAnchor="middle">
            {kmh}
          </text>
        ))}
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.leanoff.chart.axis")}
        </text>
        <text x={right} y={17} textAnchor="end" fontWeight={600}>
          {t("experiments.leanoff.chart.limit", { grip: formatNumber(GRIP, 1, locale) })}
        </text>
      </g>
      <line x1={atLimit} y1={22} x2={atLimit} y2={base} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 4" />
      <g fill="none" strokeWidth={2.5}>
        <polyline points={curve("ideal_deg")} stroke={hue(LINE_HUE)} />
        <polyline points={curve("inline_deg")} stroke={hue(INLINE_HUE)} strokeDasharray="7 5" />
        <polyline points={curve("lean_deg")} stroke={hue(BIKE_HUE)} />
      </g>
      <line
        x1={x(shown.ridden_kmh)}
        y1={y(shown.inline_deg)}
        x2={x(shown.faster_kmh)}
        y2={y(shown.inline_deg)}
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle
        cx={x(shown.ridden_kmh)}
        cy={y(shown.lean_deg)}
        r={6}
        fill={hue(BIKE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

const TRICK = { width: 360, height: 168, cell: 120, foot: 20, road: 122, scale: 76 } as const;

/** Three riders in the same bend: the line is the same for all, the bike leans differently under each. */
export function TrickView({ start, shifts }: { start: Setup; shifts: Readonly<Record<string, number>> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(LINE_HUE);
  const { width, height, cell, foot, road, scale } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.leanoff.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={road + 1} x2={width} y2={road + 1} stroke="currentColor" strokeWidth={2} />
      {Object.entries(shifts).map(([key, shift_cm], i) => {
        const setup = { ...start, shift_cm };
        const shown = figures(setup);
        const at: [number, number] = [cell * i + foot, road];
        const centre = slanted(at, shown.ideal_deg, scale, 0, centreAway(setup));
        return (
          <g key={key}>
            <Machine setup={setup} leanDeg={shown.lean_deg} at={at} scale={scale} />
            <line {...slanted(at, shown.ideal_deg, scale, 0, REACH)} stroke={hue} strokeWidth={2} />
            <circle cx={centre.x2} cy={centre.y2} r={4.5} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
            <g fontSize={12} textAnchor="middle" className="fill-current">
              <text x={cell * (i + 0.5)} y={road + 19} fontSize={14} fontWeight={700}>
                {`${formatNumber(shown.lean_deg, 1, locale)}°`}
              </text>
              <text x={cell * (i + 0.5)} y={road + 36}>
                {t(`experiments.leanoff.sweet.${key}`)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
