/**
 * The drawings of the page on white dwarfs: `SceneView`, `RadiusChart`, `CarryChart`.
 *
 * Apart from `whitedwarf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `whitedwarf-sections.tsx` the text below it, and this
 * file the drawings. Every size and every curve is the port's (`simulate/whitedwarf.ts`); the
 * star's colour and the stream that falls on it are the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_KM,
  family,
  figures,
  LEAST_SUNS,
  MEASURED,
  slowRadiusKm,
  SUN_KM,
  type Dwarf,
  type DwarfFigures,
  type Measured,
} from "./simulate/whitedwarf";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene is a night sky in the light appearance too. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
const WHITE = "rgb(226 234 255)";
const BLUE = "rgb(96 150 220)";
const GOLD = "rgb(255 206 92)";

/** The scene in its own units: the star's middle, the Earth's and the Moon's, and km a unit. */
const SCENE = { width: 560, height: 264, y: 142, star: 160, earth: 390, moon: 500, km: 133 } as const;
/** The Moon's mean radius, km: a measure in the picture only. */
const MOON_KM = 1737;
/** The falling matter: specks at a time, and how often a second one falls the whole way. */
const SPECKS = 14;
const FALLS_S = 0.9;

const STAR_HUE = 2;
const SLOW_HUE = 4;
const LIMIT_HUE = 1;

/** Matter falling on the star from above, thicker than any real stream. */
function Stream({ top, clock }: { top: number; clock: number }) {
  return (
    <g fill={GOLD} aria-hidden>
      {Array.from({ length: SPECKS }, (_, k) => {
        const way = (k / SPECKS + clock * FALLS_S) % 1;
        return <circle key={k} cx={SCENE.star + ((k * 5) % 7) - 3} cy={way * top} r={1.8} />;
      })}
    </g>
  );
}

/** Where no star stands: arrows that run inwards from all sides. */
function FallingIn() {
  return (
    <g stroke={GOLD} strokeWidth={2.4} aria-hidden>
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k * Math.PI) / 4;
        const at = (r: number) => `${SCENE.star + r * Math.cos(a)},${SCENE.y + r * Math.sin(a)}`;
        return <path key={k} d={`M${at(62)}L${at(20)}`} markerEnd="url(#whitedwarf-in)" />;
      })}
    </g>
  );
}

/**
 * The white dwarf beside the Earth and the Moon, all to one scale, its mass and its radius
 * written over them; matter falls on it while it is poured, and past the limit no star is drawn.
 */
export function SceneView({ dwarf, shown, clock }: { dwarf: Dwarf; shown: DwarfFigures; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.whitedwarf.scene.${key}`, o);
  const r = shown.radius_km === null ? 0 : shown.radius_km / SCENE.km;
  const earth = EARTH_KM / SCENE.km;
  const moon = MOON_KM / SCENE.km;
  const words = (SCENE.earth + SCENE.moon) / 2 - 16;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.whitedwarf.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="whitedwarf-in" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={GOLD} />
        </marker>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={6} fill={DARK} />
      {clock !== null && <Stream top={SCENE.y - r} clock={clock} />}
      {shown.stands ? <circle cx={SCENE.star} cy={SCENE.y} r={r} fill={WHITE} /> : <FallingIn />}
      <circle cx={SCENE.earth} cy={SCENE.y} r={earth} fill={BLUE} />
      <circle cx={SCENE.moon} cy={SCENE.y} r={moon} fill={PALE} />
      <g fontSize={16} fill={PALE} textAnchor="middle">
        <text x={words} y={26} fontWeight={600}>
          {s("mass", { mass: formatNumber(dwarf.mass_suns, 2, locale) })}
        </text>
        <text x={words} y={50} fontWeight={600} fill={shown.stands ? PALE : GOLD}>
          {shown.radius_km === null ? s("none") : s("radius", { km: formatNumber(shown.radius_km, 0, locale) })}
        </text>
        <text x={SCENE.earth} y={SCENE.y + earth + 22}>
          {s("earth")}
        </text>
        <text x={SCENE.moon} y={SCENE.y + earth + 22}>
          {s("moon")}
        </text>
      </g>
    </svg>
  );
}

/** The chart of the radii in its own units, and its ends: suns to the right, km upwards. */
const CHART = { width: 360, height: 232, left: 48, right: 350, top: 24, base: 196, suns: 1.6, km: 16_000 } as const;
const chartX = (suns: number) => CHART.left + (suns / CHART.suns) * (CHART.right - CHART.left);
const chartY = (km: number) => CHART.base - (km / CHART.km) * (CHART.base - CHART.top);
/** Where each measured star's name stands: the three light ones under one another, left of their dots. */
const NAMES: Record<Measured, { x: number; y: number }> = {
  eridani: { x: 142, y: 116 },
  procyon: { x: 142, y: 129 },
  stein: { x: 142, y: 142 },
  sirius: { x: 230, y: 166 },
};
const STARS = Object.keys(NAMES) as Measured[];

/** The measured stars as crosses as wide and as high as their errors, each with its name. */
function MeasuredStars() {
  const { t } = useTranslation();
  return (
    <g>
      {STARS.map((star) => {
        const [mass, massError, radius, radiusError] = MEASURED[star];
        const x = chartX(mass);
        const y = chartY(radius * SUN_KM);
        const { x: nameX, y: nameY } = NAMES[star];
        return (
          <g key={star}>
            <g stroke="currentColor" strokeWidth={1.4}>
              <line x1={chartX(mass - massError)} x2={chartX(mass + massError)} y1={y} y2={y} />
              <line
                x1={x}
                x2={x}
                y1={chartY((radius - radiusError) * SUN_KM)}
                y2={chartY((radius + radiusError) * SUN_KM)}
              />
            </g>
            <circle cx={x} cy={y} r={2.4} className="fill-current" />
            <line
              x1={nameX + 2}
              y1={nameY - 4}
              x2={x - 2}
              y2={y + 2.5}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeWidth={0.8}
            />
            <text x={nameX} y={nameY} fontSize={10} textAnchor="end" className="fill-current">
              {t(`experiments.whitedwarf.stars.${star}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The star's radius over its mass: the model's curve that runs down to the limit, dashed the one
 * for electrons that are never fast, the four measured stars, and the star as it is now.
 */
export function RadiusChart({ dwarf, shown }: { dwarf: Dwarf; shown: DwarfFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.whitedwarf.chart.${key}`);
  const curve = family(dwarf.matter)
    .filter((point) => point.radius_km <= CHART.km)
    .map((point) => `${chartX(point.mass_suns).toFixed(1)},${chartY(point.radius_km).toFixed(1)}`)
    .join(" ");
  const slow = Array.from({ length: 57 }, (_, k) => LEAST_SUNS + k * 0.025)
    .map((suns) => `${chartX(suns).toFixed(1)},${chartY(slowRadiusKm(suns, dwarf.matter)).toFixed(1)}`)
    .join(" ");
  const limit = chartX(shown.limit_suns);
  const x = chartX(dwarf.mass_suns);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.whitedwarf.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={10} className="fill-current">
        {[0, 0.4, 0.8, 1.2, 1.6].map((suns) => (
          <text key={suns} x={chartX(suns)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(suns, 1, locale)}
          </text>
        ))}
        {[0, 4000, 8000, 12_000, 16_000].map((km) => (
          <text key={km} x={CHART.left - 5} y={chartY(km) + 3.5} textAnchor="end">
            {formatNumber(km, 0, locale)}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={limit - 4} y={CHART.top + 9} textAnchor="end">
          {`${c("limit")} ${formatNumber(shown.limit_suns, 2, locale)}`}
        </text>
        <text x={limit - 4} y={chartY(slowRadiusKm(0.5, dwarf.matter)) - 6} textAnchor="end">
          {c("slow")}
        </text>
      </g>
      <line x1={limit} x2={limit} y1={CHART.top} y2={CHART.base} stroke={hue(LIMIT_HUE)} strokeDasharray="4 3" />
      <polyline points={slow} fill="none" stroke={hue(SLOW_HUE)} strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline points={curve} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2.2} />
      <MeasuredStars />
      {shown.radius_km === null ? (
        <path
          d={`M${x - 4},${CHART.base - 4}l8,8m0,-8l-8,8`}
          stroke={hue(LIMIT_HUE)}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ) : (
        <circle cx={x} cy={chartY(shown.radius_km)} r={5} fill={hue(STAR_HUE)} />
      )}
    </svg>
  );
}

/** The trick's chart in its own units, and its ends: tonnes a cubic centimetre to the right, suns upwards. */
const CARRY = { width: 360, height: 212, left: 36, right: 350, top: 24, base: 176, suns: 2 } as const;
const DENSITIES = { least: 0.01, most: 1e6 } as const;
const carryX = (density: number) =>
  CARRY.left +
  (Math.log(density / DENSITIES.least) / Math.log(DENSITIES.most / DENSITIES.least)) * (CARRY.right - CARRY.left);
const carryY = (suns: number) => CARRY.base - (suns / CARRY.suns) * (CARRY.base - CARRY.top);

/**
 * How much a star can carry whose middle is squeezed to a given density: with electrons that
 * are never fast (dashed) always more, in truth no more than the limit; the page's star of the
 * start is the line across, and stands where the curve meets it.
 */
export function CarryChart({ dwarf }: { dwarf: Dwarf }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.whitedwarf.carry.${key}`);
  const shown = figures(dwarf);
  const points = family(dwarf.matter).filter(
    (point) => point.middle_t_cm3 >= DENSITIES.least && point.middle_t_cm3 <= DENSITIES.most,
  );
  const line = (of: "mass_suns" | "slow_suns") =>
    points
      .filter((point) => point[of] <= CARRY.suns)
      .map((point) => `${carryX(point.middle_t_cm3).toFixed(1)},${carryY(point[of]).toFixed(1)}`)
      .join(" ");
  const own = carryY(dwarf.mass_suns);
  const limit = carryY(shown.limit_suns);
  return (
    <svg
      viewBox={`0 0 ${CARRY.width} ${CARRY.height}`}
      role="img"
      aria-label={t("experiments.whitedwarf.view_carry")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CARRY.left},${CARRY.top}V${CARRY.base}H${CARRY.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={10} className="fill-current">
        {[0.01, 1, 100, 10_000, 1e6].map((density) => (
          <text
            key={density}
            x={carryX(density)}
            y={CARRY.base + 13}
            textAnchor={density === DENSITIES.most ? "end" : "middle"}
          >
            {formatSig(density, locale, 1)}
          </text>
        ))}
        {[0, 0.5, 1, 1.5, 2].map((suns) => (
          <text key={suns} x={CARRY.left - 5} y={carryY(suns) + 3.5} textAnchor="end">
            {formatNumber(suns, 1, locale)}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CARRY.right} y={CARRY.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={152} y={CARRY.top + 10} textAnchor="end">
          {c("slow")}
        </text>
        <text x={CARRY.right} y={limit - 5} textAnchor="end">
          {c("limit")}
        </text>
        <text x={CARRY.left + 5} y={own - 4}>
          {`${c("own")} ${formatNumber(dwarf.mass_suns, 1, locale)}`}
        </text>
      </g>
      <line x1={CARRY.left} x2={CARRY.right} y1={limit} y2={limit} stroke={hue(LIMIT_HUE)} strokeDasharray="4 3" />
      <line x1={CARRY.left} x2={CARRY.right} y1={own} y2={own} stroke="currentColor" strokeWidth={1.4} />
      <polyline points={line("slow_suns")} fill="none" stroke={hue(SLOW_HUE)} strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline points={line("mass_suns")} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2.2} />
      {shown.middle_t_cm3 !== null && <circle cx={carryX(shown.middle_t_cm3)} cy={own} r={5} fill={hue(STAR_HUE)} />}
    </svg>
  );
}
