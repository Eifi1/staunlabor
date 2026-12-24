/**
 * The drawings of the page of the star that becomes a top: `SceneView`,
 * `SpinChart`, `HalvesView`.
 *
 * Apart from `pulsar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pulsar-sections.tsx` the
 * text below it, and this file the drawings. Every size and time drawn is the
 * port's (`simulate/pulsar.ts`), but for how fast the drawn ball turns: a
 * pulsar's thirty flashes a second would be dangerous to some eyes, so it never
 * turns more than once a second, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CORE_KM, CRAB_PER_S, STAR_KM, breakupPerS, figures, type PulsarFigures, type Setup } from "./simulate/pulsar";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's purple for the star, blue for its beam, red for the limit. */
const STAR_HUE = 1;
const BEAM_HUE = 2;
const LIMIT_HUE = 4;

/** The Moon's mean radius, km, for comparison (`lunar_recession`'s `MOON_KM`, rounded). */
const MOON_KM = 1737;

/** One turn as the page writes it: seconds, or milliseconds below a tenth of one. */
export function periodText(seconds: number, locale: string): string {
  if (seconds >= 0.1) return `${formatNumber(seconds, seconds >= 10 ? 1 : 2, locale)} s`;
  return `${formatNumber(1000 * seconds, seconds >= 0.001 ? 1 : 2, locale)} ms`;
}

/** The decimals of a number between a thousandth and thousands. */
export function digitsOf(value: number): number {
  if (value >= 10) return 0;
  if (value >= 1) return 1;
  return value >= 0.1 ? 2 : 3;
}

/** A radius as the page writes it, km: whole from a hundred on, and the star's twelve. */
export function kmText(km: number, locale: string): string {
  return formatNumber(km, km >= 100 || km === STAR_KM ? 0 : 1, locale);
}

/** The scene in its own units: the ball to scale at the left, enlarged at the right, the earth beside it. */
const SCENE = { width: 560, height: 298, y: 128, left: 128, moon: 104, big: 330, r: 34, beam: 92, earth: 520 };
/** The strip of a tenth of a second. */
const STRIP = { x: 40, y: 274, width: 480, height: 14, seconds: 0.1 };

/** The ball where it is, to one scale with the Moon beside it, and the lines to its enlargement. */
function ToScale({ shown, turned }: { shown: PulsarFigures; turned: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, y, moon, big, r } = SCENE;
  const size = Math.max(1.6, (shown.radius_km / MOON_KM) * moon);
  return (
    <g>
      {/* Once the ball at the left is the smaller of the two: what the right one enlarges. */}
      {(size < r ? [-1, 1] : []).map((side) => (
        <line
          key={side}
          x1={left}
          y1={y + side * size}
          x2={big}
          y2={y + side * r}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
      ))}
      <circle cx={left} cy={y} r={moon} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="3 4" />
      <circle cx={left} cy={y} r={size} fill={hue(STAR_HUE)} stroke="currentColor" />
      {size > 6 && (
        <line
          x1={left}
          y1={y}
          x2={left + size * Math.cos(turned)}
          y2={y - size * Math.sin(turned)}
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <text x={left} y={y + moon + 14} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.pulsar.scene.moon")}
      </text>
    </g>
  );
}

/** One beam as a wedge from the ball's edge outwards, along the angle `at`. */
function beamPath(at: number, length: number): string {
  const { big, y, r } = SCENE;
  const point = (radius: number, angle: number) =>
    `${(big + radius * Math.cos(angle)).toFixed(1)},${(y - radius * Math.sin(angle)).toFixed(1)}`;
  return `M${point(r - 2, at)} L${point(length, at + 0.12)} L${point(length, at - 0.12)} Z`;
}

/** The ball enlarged, from above its axis; once a neutron star, with its beams, and the earth that one meets. */
function Enlarged({ shown, turned }: { shown: PulsarFigures; turned: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { big, y, r, beam, earth } = SCENE;
  const shines = shown.state === "star" || shown.state === "braked";
  // How well the beam meets the earth: a soft rise and fall, once a turn.
  const lit = shines ? Math.max(0, Math.cos(turned)) ** 12 : 0;
  return (
    <g>
      {shines && (
        <>
          <line
            x1={big + beam + 6}
            y1={y}
            x2={earth - 14}
            y2={y}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="2 4"
          />
          <path d={beamPath(turned, beam)} fill={hue(BEAM_HUE)} fillOpacity={0.7} />
          <path d={beamPath(turned + Math.PI, beam * 0.7)} fill={hue(BEAM_HUE)} fillOpacity={0.25} />
        </>
      )}
      <circle cx={big} cy={y} r={r} fill={hue(STAR_HUE)} fillOpacity={0.75} stroke="currentColor" />
      <line
        x1={big}
        y1={y}
        x2={big + r * Math.cos(turned)}
        y2={y - r * Math.sin(turned)}
        stroke="currentColor"
        strokeWidth={2}
      />
      {shown.state === "hung" && (
        <circle cx={big} cy={y} r={r + 9} fill="none" stroke={hue(LIMIT_HUE)} strokeWidth={3} strokeDasharray="7 5" />
      )}
      <circle cx={earth} cy={y} r={5 + 4 * lit} fill={hue(BEAM_HUE)} fillOpacity={lit} stroke="currentColor" />
      <text x={earth} y={y + 28} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.pulsar.scene.earth")}
      </text>
    </g>
  );
}

/** A tenth of a second, a stroke for every turn done in it. */
function TenthOfASecond({ shown }: { shown: PulsarFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, width, height, seconds } = STRIP;
  const turns = Math.floor(seconds / shown.period_s);
  return (
    <g>
      <text x={SCENE.width / 2} y={y - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.pulsar.scene.strip")}
      </text>
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="currentColor" />
      {Array.from({ length: turns }, (_, k) => {
        const at = x + (((k + 1) * shown.period_s) / seconds) * width;
        return <line key={k} x1={at} y1={y} x2={at} y2={y + height} stroke={hue(BEAM_HUE)} strokeWidth={1.4} />;
      })}
    </g>
  );
}

/**
 * The shrinking core: at the left to one scale with the Moon, at the right
 * always equally large, from above its axis; once it is a neutron star, its two
 * beams, one of which sweeps over the earth. Under them a tenth of a second at
 * its real pace.
 */
export function SceneView({ shown, turned }: { shown: PulsarFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.pulsar.scene.${key}`, values);
  const fast = shown.per_s >= 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pulsar.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ToScale shown={shown} turned={turned} />
      <Enlarged shown={shown} turned={turned} />
      <text x={SCENE.left} y={16} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {s("radius", { km: kmText(shown.radius_km, locale) })}
      </text>
      <text x={400} y={16} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {fast
          ? s("rate", { rate: formatNumber(shown.per_s, digitsOf(shown.per_s), locale) })
          : s("turn", { period: periodText(shown.period_s, locale) })}
      </text>
      <TenthOfASecond shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units: the radius shrinks to the right, the turns a second grow upwards,
 *  both by powers of ten. */
const CHART = { width: 320, height: 200, left: 44, right: 310, top: 22, base: 168, from: 1500, to: 10 };
const radiusX = (km: number) =>
  CHART.left + (Math.log(CHART.from / km) / Math.log(CHART.from / CHART.to)) * (CHART.right - CHART.left);
/** Seven powers of ten, from a thousandth of a turn a second to ten thousand. */
const rateY = (perS: number) => CHART.base - ((Math.log10(perS) + 3) / 7) * (CHART.base - CHART.top);

/**
 * The turns a second over the radius: this core's line, and the limit at which
 * the equator lifts off, which rises less steeply; dashed, the Crab pulsar
 * today; the ring is the star now, and under the line's end how far it has
 * slowed down.
 */
export function SpinChart({ setup, shown }: { setup: Setup; shown: PulsarFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.pulsar.chart.${key}`);
  const at = (radius_km: number) => figures({ core_s: setup.core_s, radius_km, age_a: 0 });
  const end = at(STAR_KM);
  const now = [radiusX(shown.radius_km), rateY(shown.per_s)] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pulsar.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0.01, 1, 100, 10_000].map((rate) => (
        <g key={rate}>
          <line
            x1={CHART.left}
            y1={rateY(rate)}
            x2={CHART.right}
            y2={rateY(rate)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={rateY(rate) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(rate, rate < 1 ? 2 : 0, locale)}
          </text>
        </g>
      ))}
      {[1000, 100, 10].map((km) => (
        <text key={km} x={radiusX(km)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 28}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("radius")}
      </text>
      <line
        x1={CHART.left}
        y1={rateY(CRAB_PER_S)}
        x2={CHART.right}
        y2={rateY(CRAB_PER_S)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={CHART.left + 4} y={rateY(CRAB_PER_S) - 4} fontSize={10} className="fill-current">
        {c("crab")}
      </text>
      <line
        x1={radiusX(CORE_KM)}
        y1={rateY(breakupPerS(CORE_KM))}
        x2={radiusX(STAR_KM)}
        y2={rateY(breakupPerS(STAR_KM))}
        stroke={hue(LIMIT_HUE)}
        strokeWidth={2}
      />
      <text x={radiusX(STAR_KM) - 4} y={32} fontSize={10} textAnchor="end" className="fill-current">
        {c("limit")}
      </text>
      <polyline
        points={[[radiusX(CORE_KM), rateY(1 / setup.core_s)], [radiusX(end.radius_km), rateY(end.per_s)], now]
          .slice(0, shown.state === "braked" ? 3 : 2)
          .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={2.2}
      />
      <circle cx={now[0]} cy={now[1]} r={5} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2.4} />
    </svg>
  );
}

/** The trick's frame, in its own units: three balls, each half as large as the one before. */
const HALVES = { width: 330, height: 156, y: 70, balls: [60, 178, 252], r: 48, arrow: 15 };

/** The same ball at its full, half and quarter radius: its edge once, twice and four times as fast, on a way
 *  round that is half and a quarter as long, so one, four and sixteen turns in the same time. */
export function HalvesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, y, balls, r, arrow } = HALVES;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.pulsar.view_halves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <marker id="pulsar-head" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(LIMIT_HUE)} />
        </marker>
      </defs>
      {balls.map((x, k) => {
        const [size, times] = [r / 2 ** k, 4 ** k];
        return (
          <g key={x}>
            <circle cx={x} cy={y} r={size} fill={hue(STAR_HUE)} fillOpacity={0.6} stroke="currentColor" />
            <line
              x1={x}
              y1={y - size}
              x2={x + arrow * 2 ** k}
              y2={y - size}
              stroke={hue(LIMIT_HUE)}
              strokeWidth={2.4}
              markerEnd="url(#pulsar-head)"
            />
            <text x={x} y={136} fontSize={12} textAnchor="middle" className="fill-current">
              {k === 0 ? "R" : `R/${2 ** k}`}
            </text>
            <text x={x} y={151} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              {`${times}×`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
