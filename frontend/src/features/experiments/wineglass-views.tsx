/**
 * The drawings of the climbing wine's page: `GlassView`, `StrengthChart`. The page (`wineglass-page.tsx`) holds the state
 * and the play, `wineglass-sections.tsx` the text below it. Every number drawn is the port's (`simulate/wineglass.ts`),
 * but for how fast a tear slides down, which the model does not know.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  course,
  curve,
  figures,
  HEIGHT_M,
  profile,
  STRENGTH,
  type Glass,
  type Moment,
  type WineFigures,
} from "./simulate/wineglass";
import { STAGE, VIEW_FRAME } from "./stage";

const WINE_HUE = 4;
const FILM_HUE = 2;

/** The scene in its own units: at the left the glass's wall from the front, at the right the film cut through. */
const SCENE = { width: 560, height: 300, parting: 340 };
const WALL = { left: 10, right: 328, perMm: 12, wine: 246, bottom: 270 };
const CUT = { glass: 366, thick: 14, perUm: 1.55, top: 62, bottom: 246, zero: 160, longest: 74 };
const FULL_MM = 1000 * HEIGHT_M;
/** Drawn, not reckoned: how long a tear takes from the ridge to the wine, seconds. */
const TEAR_S = 3;
/** The specks that show the film's way: how far apart, mm, and in how many columns. */
const SPECKS = { apart: 2.5, columns: 9 };

const yAt = (mm: number) => WALL.wine - mm * WALL.perMm;

/** The tears' places along the ridge, one spacing apart, the wall's middle between two. */
function tearPlaces(spacingMm: number): number[] {
  const middle = (WALL.left + WALL.right) / 2;
  const apart = spacingMm * WALL.perMm;
  return [middle - apart / 2, middle + apart / 2];
}

/** The film's upper edge, thickest where the next tears will be: a wave whose hollows deepen as the ridge fills. */
function Ridge({ y, gathered, places }: { y: number; gathered: number; places: number[] }) {
  const hue = useChartHue();
  const apart = places[1] - places[0];
  const steps = Array.from({ length: 81 }, (_, i) => WALL.left + ((WALL.right - WALL.left) * i) / 80);
  const low = steps.map((x) => {
    const wave = (1 + Math.cos((2 * Math.PI * (x - places[0])) / apart)) / 2;
    return `L${x.toFixed(1)},${(y + 3 + 5 * gathered + 9 * gathered * gathered * wave).toFixed(1)}`;
  });
  return (
    <path d={`M${WALL.left},${y} ${low.join(" ")} L${WALL.right},${y} Z`} fill={hue(FILM_HUE)} fillOpacity={0.8} />
  );
}

/** One tear on its way, its trail behind it. */
function Tear({ x, top, share }: { x: number; top: number; share: number }) {
  const hue = useChartHue();
  const y = top + 14 + (WALL.wine - top - 14) * share;
  return (
    <g fill={hue(FILM_HUE)}>
      <path d={`M${x - 2},${top} L${x + 2},${top} L${x + 5},${y} L${x - 5},${y} Z`} fillOpacity={0.45} />
      <circle cx={x} cy={y} r={7} fillOpacity={0.9} />
    </g>
  );
}

/** The wall from the front: the wine, the film at its height, its specks, the ridge and the tears. */
function Wall({ glass, shown, moment, t }: { glass: Glass; shown: WineFigures; moment: Moment; t: number }) {
  const hue = useChartHue();
  const top = yAt(moment.height_mm);
  const places = tearPlaces(shown.spacing_mm);
  // Upwards or downwards, the specks go as fast as the film does.
  const way = (((shown.mean_mm_s * t) % SPECKS.apart) + SPECKS.apart) % SPECKS.apart;
  const heights = Array.from({ length: FULL_MM / SPECKS.apart }, (_, k) => k * SPECKS.apart + way);
  const since = shown.every_s === null || moment.rows === 0 ? null : moment.gathered * shown.every_s;
  const slide = Math.min(TEAR_S, shown.every_s ?? TEAR_S);
  return (
    <>
      {moment.height_mm > 0 && (
        <rect
          x={WALL.left}
          y={top}
          width={WALL.right - WALL.left}
          height={WALL.wine - top}
          fill={hue(FILM_HUE)}
          fillOpacity={0.25}
        />
      )}
      {heights
        .filter((mm) => mm < moment.height_mm - 0.3)
        .flatMap((mm, k) =>
          Array.from({ length: SPECKS.columns }, (_, i) => (
            <circle
              key={`${k}-${i}`}
              cx={WALL.left + ((i + 0.5) * (WALL.right - WALL.left)) / SPECKS.columns}
              cy={yAt(mm)}
              r={1.6}
              fill="currentColor"
              fillOpacity={0.7}
            />
          )),
        )}
      {moment.height_mm > 0 && !glass.covered && <Ridge y={top} gathered={moment.gathered} places={places} />}
      {since !== null && since < slide && places.map((x) => <Tear key={x} x={x} top={top} share={since / slide} />)}
      <rect
        x={WALL.left}
        y={WALL.wine}
        width={WALL.right - WALL.left}
        height={WALL.bottom - WALL.wine}
        fill={hue(WINE_HUE)}
        fillOpacity={0.75}
      />
    </>
  );
}

/** The film cut through, enormously widened: its speed from the glass to the skin, up or down, and what evaporates. */
function Cut({ glass, dry }: { glass: Glass; dry: boolean }) {
  const hue = useChartHue();
  const layers = useMemo(() => profile(glass), [glass]);
  const start = CUT.glass + CUT.thick;
  const most = Math.max(...layers.map(([, speed]) => Math.abs(speed)));
  const x = (um: number) => start + um * CUT.perUm;
  const y = (speed: number) => CUT.zero - (speed / most) * CUT.longest;
  const skin = x(glass.film_um);
  // On a thin film every second or fourth arrow, or they would run together.
  const every = Math.max(1, Math.ceil(64 / (skin - start)));
  const line = layers.map(([um, speed]) => `${x(um).toFixed(1)},${y(speed).toFixed(1)}`).join(" ");
  return (
    <>
      <rect
        x={CUT.glass}
        y={CUT.top}
        width={CUT.thick}
        height={CUT.bottom - CUT.top}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      {!dry && (
        <>
          <rect
            x={start}
            y={CUT.top}
            width={skin - start}
            height={CUT.bottom - CUT.top}
            fill={hue(FILM_HUE)}
            fillOpacity={0.25}
          />
          <line x1={start} y1={CUT.zero} x2={skin} y2={CUT.zero} stroke="currentColor" strokeDasharray="2 3" />
          <polyline points={line} fill="none" stroke={hue(WINE_HUE)} strokeWidth={2} />
          {layers
            .filter(([, speed], i) => i > 0 && (layers.length - 1 - i) % every === 0 && Math.abs(speed) > most / 12)
            .map(([um, speed]) => (
              <line
                key={um}
                x1={x(um)}
                y1={CUT.zero}
                x2={x(um)}
                y2={y(speed)}
                stroke={hue(WINE_HUE)}
                strokeWidth={1.4}
                markerEnd="url(#wineglass-head)"
              />
            ))}
          {!glass.covered &&
            [82, 122, 200, 232].map((at) => (
              <path
                key={at}
                d={`M${skin + 5},${at} q5,-5 10,0 t10,0`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.4}
              />
            ))}
        </>
      )}
    </>
  );
}

/**
 * The glass at the time `t`: at the left its wall from the front, the film climbing to its height, gathering and weeping;
 * at the right the film cut through, with its speed from the glass to the skin.
 */
export function GlassView({ glass, shown, t: now }: { glass: Glass; shown: WineFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const moment = course(glass, now);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wineglass.scene.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  // Under the lid the film runs off: then there is none left, and no skin with a speed.
  const dry = glass.covered && moment.height_mm === 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wineglass.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="wineglass-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(WINE_HUE)} />
        </marker>
      </defs>
      <Wall glass={glass} shown={shown} moment={moment} t={now} />
      {glass.covered && (
        <rect
          x={WALL.left}
          y={52}
          width={WALL.right - WALL.left}
          height={8}
          rx={3}
          fill="currentColor"
          fillOpacity={0.6}
        />
      )}
      <line
        x1={SCENE.parting}
        y1={36}
        x2={SCENE.parting}
        y2={WALL.bottom}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <Cut glass={glass} dry={dry} />
      <text x={WALL.left} y={22} fontSize={13} className="fill-current">
        {s("now", { s: n(now, 0), mm: n(moment.height_mm, 1) })}
      </text>
      {glass.covered && (
        <text x={WALL.left} y={44} fontSize={13} className="fill-current">
          {s("lid")}
        </text>
      )}
      <text x={WALL.left} y={SCENE.height - 11} fontSize={13} className="fill-current">
        {s("front")}
      </text>
      {!dry && (
        <text x={SCENE.parting + 10} y={22} fontSize={13} className="fill-current">
          {s("skin", { v: n(shown.skin_mm_s, 1) })}
        </text>
      )}
      <text x={SCENE.parting + 10} y={SCENE.height - 11} fontSize={13} className="fill-current">
        {s("cut", { um: n(glass.film_um, 0) })}
      </text>
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 320, height: 190, left: 36, right: 308, top: 30, base: 152 };

/** The film's mean speed over the wine's strength, without a lid, all else as set; where it is greatest, and this wine. */
export function StrengthChart({ glass, shown }: { glass: Glass; shown: WineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { slope_deg, film_um, air_mm } = glass;
  // The strength is the axis and the lid is off: neither asks for another curve.
  const points = useMemo(
    () => curve({ strength_pct: STRENGTH[0], slope_deg, film_um, air_mm, covered: false }),
    [slope_deg, film_um, air_mm],
  );
  const best = points.reduce((most, point) => (point[1] > most[1] ? point : most));
  const top = best[1] * 1.12;
  const digits = best[1] < 0.1 ? 3 : 2;
  const x = (strength: number) => CHART.left + (strength / STRENGTH[1]) * (CHART.right - CHART.left);
  const y = (speed: number) => CHART.base - (speed / top) * (CHART.base - CHART.top);
  // Under a lid the ring stands where the same wine would be without it.
  const here = glass.covered ? figures({ ...glass, covered: false }).mean_mm_s : shown.mean_mm_s;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wineglass.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(best[0])}
        y1={y(best[1])}
        x2={x(best[0])}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline
        points={points.map(([strength, speed]) => `${x(strength).toFixed(1)},${y(speed).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(FILM_HUE)}
        strokeWidth={2}
      />
      <circle
        cx={x(glass.strength_pct)}
        cy={y(here)}
        r={4.5}
        fill={glass.covered ? "var(--bg-surface-2)" : hue(WINE_HUE)}
        stroke={hue(WINE_HUE)}
        strokeWidth={1.6}
      />
      <text x={x(best[0]) + 5} y={CHART.base - 7} fontSize={9} className="fill-current">
        {t("experiments.wineglass.chart.best", { pct: formatNumber(best[0], 1, locale) })}
      </text>
      <text x={CHART.left - 4} y={y(best[1]) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(best[1], digits, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      {[0, 20, 40, 60].map((strength) => (
        <text
          key={strength}
          x={x(strength)}
          y={CHART.base + 13}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {strength}
        </text>
      ))}
      <text x={4} y={13} fontSize={9} className="fill-current">
        {t("experiments.wineglass.chart.speed")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.wineglass.chart.strength")}
      </text>
    </svg>
  );
}
