/**
 * The drawings of "The tone of two black holes": `SceneView`, `ToneChart`,
 * `TrickView`.
 *
 * `chirp-page.tsx` holds the state and the play, `chirp-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/chirp.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  chirpMassSun,
  hzBefore,
  LOWEST_HZ,
  NEUTRON_SUN,
  PAIRS,
  radiusKm,
  separationKm,
  timeToZeroS,
  wavesToZero,
  type ChirpFigures,
  type Setup,
} from "./simulate/chirp";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 4;
const WAVE_HUE = 1;
const LAST_HUE = 2;
/** A hole is black in both appearances; its ring keeps it apart from a dark ground. */
const HOLE = "#07070c";

/** The scene in its own units: the pair on the left, the wave at the right, LIGO's arms under it. */
const SCENE = { width: 560, height: 300, cx: 140, cy: 156, reach: 116 };
const WAVE = { left: 288, right: 548, mid: 86, high: 54 };
const ARMS = { x: 304, y: 284, long: 70, stretch: 0.22, words: 398 };
/** The wave's points: 15 to its last, fastest swing. */
const POINTS = 900;

/** A time as a reader says it: seconds from one on, else milliseconds. */
export function timeText(seconds: number, locale: string): string {
  return seconds >= 1 ? `${formatSig(seconds, locale, 3)}\u202fs` : `${formatSig(1000 * seconds, locale, 3)}\u202fms`;
}

/** The longest of 1, 2, 5, 10, 20 … that is at most `most`. */
function roundLength(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return (most >= 5 * ten ? 5 : most >= 2 * ten ? 2 : 1) * ten;
}

/** One body: the circle it runs on now, the last third of a turn behind it, and itself to scale. */
function Body({ way, size, angle, hole }: { way: number; size: number; angle: number; hole: boolean }) {
  const hue = useChartHue();
  const at = (a: number) => [SCENE.cx + way * Math.cos(a), SCENE.cy - way * Math.sin(a)] as const;
  const [x, y] = at(angle);
  const behind = Array.from({ length: 17 }, (_, i) => at(angle - (i / 16) * 2.1))
    .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
    .join(" ");
  return (
    <g>
      <circle cx={SCENE.cx} cy={SCENE.cy} r={way} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      <polyline points={behind} fill="none" stroke={hue(BODY_HUE)} strokeOpacity={0.6} strokeWidth={2} />
      <circle
        cx={x}
        cy={y}
        r={Math.max(2.5, size)}
        fill={hole ? HOLE : hue(BODY_HUE)}
        stroke={hue(BODY_HUE)}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** The two bodies from above, to one scale from 20 Hz to their touch, with a bar of round length. */
function PairFromAbove({ setup, shown, angle }: { setup: Setup; shown: ChirpFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { mass_1_sun: m1, mass_2_sun: m2 } = setup;
  const total = m1 + m2;
  const farthest = separationKm(total, LOWEST_HZ);
  // The lighter one runs further out: whichever body reaches furthest at 20 Hz fills the space.
  const reach = Math.max((farthest * m2) / total + radiusKm(m1), (farthest * m1) / total + radiusKm(m2));
  const scale = SCENE.reach / reach;
  const bar = roundLength(70 / scale);
  const apart = shown.separation_km * scale;
  return (
    <g>
      <Body way={(apart * m2) / total} size={radiusKm(m1) * scale} angle={angle} hole={m1 > NEUTRON_SUN} />
      <Body way={(apart * m1) / total} size={radiusKm(m2) * scale} angle={angle + Math.PI} hole={m2 > NEUTRON_SUN} />
      <text x={12} y={22} fontSize={16} fontWeight={700} className="fill-current">
        {`${formatSig(setup.hz, locale, 3)} Hz`}
      </text>
      <text x={268} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.chirp.scene.apart", { km: formatNumber(shown.separation_km, 0, locale) })}
      </text>
      <line x1={12} y1={290} x2={12 + bar * scale} y2={290} stroke="currentColor" strokeWidth={2} />
      <text x={18 + bar * scale} y={294} fontSize={13} className="fill-current">
        {`${formatNumber(bar, 0, locale)} km`}
      </text>
    </g>
  );
}

/** The wave over the run's time, drawn strongly up to now, and how it stretches LIGO's arms. */
function WaveAndArms({ setup, shown }: { setup: Setup; shown: ChirpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { mass_1_sun: m1, mass_2_sun: m2, hz } = setup;
  const chirp = chirpMassSun(m1, m2);
  const rest = timeToZeroS(chirp, shown.end_hz);
  const span = timeToZeroS(chirp, shown.run_hz) - rest;
  const swing = (tone: number) => (tone / shown.end_hz) ** (2 / 3) * Math.cos(2 * Math.PI * wavesToZero(chirp, tone));
  const x = (left: number) => WAVE.right - (left / span) * (WAVE.right - WAVE.left);
  const y = (tone: number) => WAVE.mid - WAVE.high * swing(tone);
  const points = useMemo(() => {
    const [mass, end] = [chirpMassSun(m1, m2), shown.end_hz];
    const zero = timeToZeroS(mass, end);
    const whole = timeToZeroS(mass, shown.run_hz) - zero;
    return Array.from({ length: POINTS + 1 }, (_, i) => {
      const left = whole * (1 - i / POINTS);
      const tone = hzBefore(mass, zero + left);
      const high = (tone / end) ** (2 / 3) * Math.cos(2 * Math.PI * wavesToZero(mass, tone));
      return [
        left,
        `${(WAVE.right - (left / whole) * (WAVE.right - WAVE.left)).toFixed(1)},${(WAVE.mid - WAVE.high * high).toFixed(1)}`,
      ] as const;
    });
  }, [m1, m2, shown.end_hz, shown.run_hz]);
  const path = (all: typeof points) => all.map(([, at]) => at).join(" ");
  const inside = hz >= shown.run_hz;
  const last = timeToZeroS(chirp, shown.last_stable_hz) - rest;
  const stretch = ARMS.long * ARMS.stretch * swing(hz);
  const [right, up] = [ARMS.x + ARMS.long + stretch, ARMS.y - ARMS.long + stretch];
  return (
    <g>
      <text x={WAVE.left} y={22} fontSize={14} className="fill-current">
        {t("experiments.chirp.scene.wave")}
      </text>
      <line x1={WAVE.left} y1={WAVE.mid} x2={WAVE.right} y2={WAVE.mid} stroke="currentColor" strokeOpacity={0.4} />
      {last > 0 && last < span && (
        <line
          x1={x(last)}
          y1={WAVE.mid - WAVE.high}
          x2={x(last)}
          y2={WAVE.mid + WAVE.high}
          stroke={hue(LAST_HUE)}
          strokeDasharray="4 3"
        />
      )}
      <polyline points={path(points)} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      {inside && (
        <>
          <polyline
            points={path(points.filter(([left]) => left >= shown.left_s))}
            fill="none"
            stroke={hue(WAVE_HUE)}
            strokeWidth={2}
          />
          <circle cx={x(shown.left_s)} cy={y(hz)} r={4} fill={hue(WAVE_HUE)} />
        </>
      )}
      <text x={WAVE.left} y={157} fontSize={13} className="fill-current">
        {t("experiments.chirp.scene.before", { time: timeText(span, locale) })}
      </text>
      <text x={WAVE.right} y={157} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.chirp.scene.end")}
      </text>
      <g stroke="currentColor">
        <line x1={ARMS.x} y1={ARMS.y} x2={right} y2={ARMS.y} strokeWidth={3} />
        <line x1={ARMS.x} y1={ARMS.y} x2={ARMS.x} y2={up} strokeWidth={3} />
        <line x1={right} y1={ARMS.y - 7} x2={right} y2={ARMS.y + 7} stroke={hue(WAVE_HUE)} strokeWidth={4} />
        <line x1={ARMS.x - 7} y1={up} x2={ARMS.x + 7} y2={up} stroke={hue(WAVE_HUE)} strokeWidth={4} />
      </g>
      <circle cx={ARMS.x} cy={ARMS.y} r={5} className="fill-current" />
      <text x={ARMS.words} y={204} fontSize={13} className="fill-current">
        {t("experiments.chirp.scene.arms")}
      </text>
      <text x={ARMS.words} y={222} fontSize={13} className="fill-current">
        {t("experiments.chirp.scene.differ")}
      </text>
      <text x={ARMS.words} y={243} fontSize={15} fontWeight={700} className="fill-current">
        {`${formatSig(shown.change_am, locale, 2)} · 10⁻¹⁸ m`}
      </text>
    </g>
  );
}

/**
 * The pair from above and to scale, on its circles; the wave that arrives, drawn
 * strongly up to now, dashed where the last stable orbit is; and LIGO's two arms,
 * one longer while the other is shorter, far too much so.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: ChirpFigures }) {
  const { t } = useTranslation();
  // Two waves a turn, counted back from where two points would meet.
  const angle = -Math.PI * wavesToZero(shown.chirp_mass_sun, setup.hz);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.chirp.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PairFromAbove setup={setup} shown={shown} angle={angle} />
      <WaveAndArms setup={setup} shown={shown} />
    </svg>
  );
}

/** A chart's frame, in its own units. */
const CHART = { width: 320, height: 182, left: 40, right: 308, top: 26, base: 150 };

/**
 * The wave's tone over the run's time: hardly rising for long, then almost
 * straight up. Dashed the last stable orbit; past it the curve is thin, as the
 * model is only rough there. The dot is now.
 */
export function ToneChart({ setup, shown }: { setup: Setup; shown: ChirpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { chirp_mass_sun: chirp, end_hz: end, run_hz: run, last_stable_hz: stable } = shown;
  const rest = timeToZeroS(chirp, end);
  const span = timeToZeroS(chirp, run) - rest;
  const x = (tone: number) => CHART.right - ((timeToZeroS(chirp, tone) - rest) / span) * (CHART.right - CHART.left);
  const y = (tone: number) => CHART.base - (tone / end) * (CHART.base - CHART.top);
  const curve = (from: number, to: number) =>
    Array.from({ length: 81 }, (_, i) => from * (to / from) ** (i / 80))
      .map((tone) => `${x(tone).toFixed(1)},${y(tone).toFixed(1)}`)
      .join(" ");
  const turn = Math.min(end, Math.max(run, stable));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chirp.view_tone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {stable < end && (
        <>
          <line
            x1={CHART.left}
            y1={y(stable)}
            x2={CHART.right}
            y2={y(stable)}
            stroke={hue(LAST_HUE)}
            strokeDasharray="4 3"
          />
          {/* Under its line where the run begins above it, or the dot would stand on the words. */}
          <text x={CHART.left + 5} y={y(stable) + (run > stable ? 11 : -5)} fontSize={9} className="fill-current">
            {t("experiments.chirp.chart.last", { hz: formatNumber(stable, 0, locale) })}
          </text>
        </>
      )}
      <polyline points={curve(run, turn)} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.5} />
      <polyline points={curve(turn, end)} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={1.2} />
      {setup.hz >= run && <circle cx={x(setup.hz)} cy={y(setup.hz)} r={4.5} fill={hue(WAVE_HUE)} />}
      <text x={6} y={14} fontSize={9} className="fill-current">
        {t("experiments.chirp.chart.axis_tone")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(end, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left} y={CHART.height - 14} fontSize={9} className="fill-current">
        {t("experiments.chirp.scene.before", { time: timeText(span, locale) })}
      </text>
      <text x={CHART.right} y={CHART.height - 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.chirp.scene.end")}
      </text>
    </svg>
  );
}

/** The trick's lines: GW150914's chirp mass between a lighter and a heavier one; the tones marked on it. */
const FIRST_MASS = chirpMassSun(PAIRS.gw150914[0], PAIRS.gw150914[1]);
const MARKED_HZ = [35, 45, 60] as const;
/** The chart's ends: seconds before the end, and the scale's top, in its value at 35 Hz. */
const TRICK = { span: 0.25, top: 1.6 };

/** The tone's scale on which every pair is a straight line: 1 at 35 Hz, naught for an endless tone. */
const bent = (hz: number) => (hz / 35) ** (-8 / 3);

/**
 * The trick: the tone to the power −8/3 over the time falls in a straight line to
 * naught, and the steeper, the greater the chirp mass. Drawn for 20 and 40 suns
 * and for GW150914's, with a few of its tones as dots.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (left: number) => CHART.right - (left / TRICK.span) * (CHART.right - CHART.left);
  const y = (value: number) => CHART.base - (value / TRICK.top) * (CHART.base - CHART.top);
  /** Where a mass's line leaves the chart: at its left edge or at its top. */
  const leaves = (mass: number) => {
    const left = Math.min(TRICK.span, TRICK.top * timeToZeroS(mass, 35));
    return [x(left), y(bent(hzBefore(mass, left)))] as const;
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chirp.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[20, FIRST_MASS, 40].map((mass) => {
        const [fromX, fromY] = leaves(mass);
        const own = mass === FIRST_MASS;
        return (
          <g key={mass}>
            <line
              x1={fromX}
              y1={fromY}
              x2={CHART.right}
              y2={CHART.base}
              stroke={own ? hue(WAVE_HUE) : "currentColor"}
              strokeWidth={own ? 2.5 : 1.2}
              strokeOpacity={own ? 1 : 0.6}
            />
            <text x={fromX + 8} y={fromY - 3} fontSize={9} className="fill-current">
              {`${formatSig(mass, locale, 3)} M☉`}
            </text>
          </g>
        );
      })}
      {MARKED_HZ.map((hz) => {
        const [px, py] = [x(timeToZeroS(FIRST_MASS, hz)), y(bent(hz))];
        return (
          <g key={hz}>
            <circle cx={px} cy={py} r={3.5} fill={hue(WAVE_HUE)} />
            {/* The lighter pair's line runs through the last one: the ground's colour round the words parts them. */}
            <text
              x={px - 6}
              y={py + 9}
              fontSize={9}
              textAnchor="end"
              className="fill-current"
              stroke="var(--bg-surface-2)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {`${hz} Hz`}
            </text>
          </g>
        );
      })}
      <text x={6} y={14} fontSize={9} className="fill-current">
        {t("experiments.chirp.trick.axis")}
      </text>
      <text x={CHART.left} y={CHART.height - 14} fontSize={9} className="fill-current">
        {t("experiments.chirp.scene.before", { time: timeText(TRICK.span, locale) })}
      </text>
      <text x={CHART.right} y={CHART.height - 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.chirp.scene.end")}
      </text>
    </svg>
  );
}
