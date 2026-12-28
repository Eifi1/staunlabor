/**
 * The drawings of the page `galaxyspiral`: `DiscView`, `PitchChart`, `OvalsView`.
 *
 * `galaxyspiral-page.tsx` holds the state and the play, `galaxyspiral-sections.tsx` the text below it. Every place and angle is the port's
 * (`simulate/galaxyspiral.ts`), to scale; the stars' size and scatter are not a real galaxy's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  axis,
  crowded,
  gapKpc,
  INNER_KPC,
  MODES,
  ovalKpc,
  OUTER_KPC,
  pitchDeg,
  RANGES,
  star,
  type Disc,
  type Mode,
  type Star,
} from "./simulate/galaxyspiral";
import { STAGE, VIEW_FRAME } from "./stage";

const ARM_HUE = 1;
const OWN_HUE = 0;
const LEVEL_HUE = 3;
const MODE_HUES: Record<Mode, number> = { material: 4, ovals: 2, wave: 0 };

/** The disc from above: its middle, and what one kiloparsec is drawn as. */
const SCENE = { width: 400, height: 374, cx: 200, cy: 173, scale: 10 } as const;
/** Arms nearer to each other than this, kpc, get no line: it would be one blot. */
const NEAREST_KPC = 0.6;
const ARM_POINTS = 400;
const OVAL_POINTS = 90;

/** A place in the disc, on the drawing; anticlockwise from the right. */
function place(r: number, angle: number, { cx, cy, scale }: { cx: number; cy: number; scale: number }): string {
  return `${(cx + scale * r * Math.cos(angle)).toFixed(1)},${(cy - scale * r * Math.sin(angle)).toFixed(1)}`;
}

/** All stars of one colour as one path: a point with a round cap each. */
const dots = (some: readonly Star[]) => some.map((s) => `M${place(s.r_kpc, s.angle, SCENE)}h0`).join("");

/** The middle of one arm from the rim inwards, as far as the arms are apart. */
function armLine(disc: Disc, half: number): string {
  const theta = crowded(disc);
  const points: string[] = [];
  for (let i = 0; i <= ARM_POINTS; i += 1) {
    const guide = OUTER_KPC + ((INNER_KPC - OUTER_KPC) * i) / ARM_POINTS;
    if (gapKpc(disc, guide) < NEAREST_KPC) break;
    points.push(place(ovalKpc(disc, guide, theta), axis(disc, guide) + theta / 2 + half * Math.PI, SCENE));
  }
  return points.join(" ");
}

/** The reader's star: it begins in the middle of an arm. */
function ownStar(disc: Disc): Star {
  return star(disc, disc.radius_kpc, axis({ ...disc, myr: 0 }, disc.radius_kpc) + crowded(disc) / 2);
}

/** The oval of a ring whose narrowest place is at `narrow`, as a closed line. */
function oval(disc: Disc, guide: number, narrow: number, on: { cx: number; cy: number; scale: number }): string {
  return Array.from({ length: OVAL_POINTS }, (_, i) => {
    const angle = (2 * Math.PI * i) / OVAL_POINTS;
    return place(ovalKpc(disc, guide, 2 * (angle - narrow)), angle, on);
  }).join(" ");
}

/**
 * The disc from above: grey the stars that stood between the arms at the start, coloured those that stood in one; the arms' middle as a
 * line; the reader's star with its way; with a wave, dashed, the ring on which stars and arms turn alike.
 */
export function DiscView({ disc, drawn }: { disc: Disc; drawn: readonly Star[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const own = ownStar(disc);
  const [x, y] = place(own.r_kpc, own.angle, SCENE).split(",");
  const level = disc.speed_km_s / disc.pattern_km_s_kpc;
  const way = { fill: "none", stroke: hue(OWN_HUE), strokeOpacity: 0.6, strokeWidth: 1.2 };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.galaxyspiral.view_disc")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={dots(drawn.filter((s) => !s.first))}
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <path
        d={dots(drawn.filter((s) => s.first))}
        stroke={hue(ARM_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
        data-part="first"
      />
      {[0, 1].map((half) => (
        <polyline
          key={half}
          points={armLine(disc, half)}
          fill="none"
          stroke={hue(ARM_HUE)}
          strokeOpacity={0.55}
          strokeWidth={2.5}
          data-part="arm"
        />
      ))}
      {disc.mode === "material" ? (
        <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.scale * own.r_kpc} {...way} />
      ) : (
        <polygon points={oval(disc, disc.radius_kpc, axis(disc, disc.radius_kpc), SCENE)} {...way} />
      )}
      {disc.mode === "wave" && level <= OUTER_KPC && (
        <circle
          cx={SCENE.cx}
          cy={SCENE.cy}
          r={SCENE.scale * level}
          fill="none"
          stroke={hue(LEVEL_HUE)}
          strokeWidth={1.8}
          strokeDasharray="6 5"
          data-part="level"
        />
      )}
      <circle cx={x} cy={y} r={6} fill={hue(OWN_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      <text x={8} y={SCENE.height - 9} fontSize={14} className="fill-current">
        {t("experiments.galaxyspiral.scene.years", { n: formatNumber(10 * Math.round(disc.myr / 10), 0, locale) })}
      </text>
    </svg>
  );
}

/** Names of colours under a drawing, where long words may wrap. */
function Legend({ parts }: { parts: readonly { name: string; colour: string; line?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {parts.map(({ name, colour, line }) => (
        <li key={name} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={`inline-block rounded-full ${line ? "h-1.5 w-4" : "size-2.5"}`}
            style={{ backgroundColor: colour }}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

/** What the disc's colours are. */
export function DiscLegend({ disc }: { disc: Disc }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.galaxyspiral.scene.${key}`);
  const level = disc.mode === "wave" && disc.speed_km_s / disc.pattern_km_s_kpc <= OUTER_KPC;
  return (
    <Legend
      parts={[
        { name: s("first"), colour: hue(ARM_HUE) },
        { name: s("others"), colour: "currentColor" },
        { name: s("own"), colour: hue(OWN_HUE) },
        ...(level ? [{ name: s("level"), colour: hue(LEVEL_HUE), line: true }] : []),
      ]}
    />
  );
}

const CHART = { width: 380, height: 220, left: 38, right: 368, top: 26, base: 180, low: 0.05, high: 50 } as const;
/** What R. Kennicutt measured on photographs in 1981, degrees: 5 for tightly wound galaxies, 20 for open ones (ASTRO 421); some are steeper. */
const SEEN = [5, 20] as const;
const MARKS = [0.1, 1, 10] as const;
const LAST_MYR = RANGES.myr[1];
const chartX = (myr: number) => CHART.left + (myr / LAST_MYR) * (CHART.right - CHART.left);
const chartY = (deg: number) =>
  CHART.base - (Math.log(deg / CHART.low) / Math.log(CHART.high / CHART.low)) * (CHART.base - CHART.top);
/** Moments of the lines, close together at first, where they fall fast. */
const MOMENTS = Array.from({ length: 81 }, (_, i) => LAST_MYR * (i / 80) ** 3);

/** The pitch angle at the reader's star over 10 000 million years, for all three arms; the band is what Kennicutt measured on real ones. */
export function PitchChart({ disc }: { disc: Disc }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { speed_km_s, pitch_deg, radius_kpc } = disc;
  const lines = useMemo(() => {
    // The pitch angle does not ask for the ovals' shape nor for the wave's speed.
    const at = { speed_km_s, pitch_deg, radius_kpc, oval_percent: 7, pattern_km_s_kpc: 28.2 };
    return MODES.map((mode) => ({
      mode,
      points: MOMENTS.map(
        (myr) => `${chartX(myr).toFixed(1)},${chartY(pitchDeg({ ...at, mode, myr }, radius_kpc)).toFixed(1)}`,
      ).join(" "),
    }));
  }, [speed_km_s, pitch_deg, radius_kpc]);
  const c = (key: string) => t(`experiments.galaxyspiral.chart.${key}`);
  const seen = hue(LEVEL_HUE);
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.galaxyspiral.view_pitch")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <rect
          x={CHART.left}
          y={chartY(SEEN[1])}
          width={CHART.right - CHART.left}
          height={chartY(SEEN[0]) - chartY(SEEN[1])}
          fill={seen}
          fillOpacity={0.25}
        />
        {MARKS.map((deg) => (
          <g key={deg}>
            <line
              x1={CHART.left}
              y1={chartY(deg)}
              x2={CHART.right}
              y2={chartY(deg)}
              stroke="currentColor"
              strokeOpacity={0.2}
            />
            <text x={CHART.left - 5} y={chartY(deg) + 4} fontSize={11} textAnchor="end" className="fill-current">
              {formatNumber(deg, deg < 1 ? 1 : 0, locale)}°
            </text>
          </g>
        ))}
        <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
        {[0, 2500, 5000, 7500, 10000].map((myr) => (
          <text
            key={myr}
            x={chartX(myr)}
            y={CHART.base + 15}
            fontSize={11}
            textAnchor={myr === LAST_MYR ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(myr, 0, locale)}
          </text>
        ))}
        {lines.map(({ mode, points }) => (
          <polyline
            key={mode}
            points={points}
            fill="none"
            stroke={hue(MODE_HUES[mode])}
            strokeWidth={mode === disc.mode ? 3.2 : 1.6}
          />
        ))}
        <circle
          cx={chartX(disc.myr)}
          cy={chartY(pitchDeg(disc, radius_kpc))}
          r={5}
          fill={hue(MODE_HUES[disc.mode])}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
        <text x={6} y={15} fontSize={11} className="fill-current">
          {c("axis_pitch")}
        </text>
        <text x={CHART.right} y={CHART.height - 8} fontSize={11} textAnchor="end" className="fill-current">
          {c("axis_time")}
        </text>
      </svg>
      <Legend
        parts={[
          ...MODES.map((mode) => ({
            name: t(`experiments.galaxyspiral.play.modes.${mode}`),
            colour: hue(MODE_HUES[mode]),
            line: true,
          })),
          { name: c("seen"), colour: seen, line: true },
        ]}
      />
    </>
  );
}

const PANEL = { size: 220, cx: 110, cy: 110, scale: 6.4 } as const;
/** The rings drawn, kpc from the middle. */
const RINGS = Array.from({ length: 21 }, (_, i) => 3 + 0.6 * i);

/** The trick: the same ovals twice, all lying alike, and each turned a little against the next. */
export function OvalsView({ disc }: { disc: Disc }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.galaxyspiral.sweet.${key}`);
  const panels: { key: string; narrow: (guide: number) => number }[] = [
    { key: "alike", narrow: () => 0 },
    { key: "turned", narrow: (guide: number) => axis(disc, guide) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {panels.map(({ key, narrow }) => (
        <figure key={key} className="space-y-1">
          <svg
            viewBox={`0 0 ${PANEL.size} ${PANEL.size}`}
            role="img"
            aria-label={s(`view_${key}`)}
            className={`${VIEW_FRAME} ${STAGE.wide}`}
          >
            {RINGS.map((guide) => (
              <polygon
                key={guide}
                points={oval(disc, guide, narrow(guide), PANEL)}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.4}
              />
            ))}
          </svg>
          <figcaption className="text-center text-caption text-muted">{s(key)}</figcaption>
        </figure>
      ))}
    </div>
  );
}
