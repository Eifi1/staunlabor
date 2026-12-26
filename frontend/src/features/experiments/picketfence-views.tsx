/**
 * The drawings of the fence that sings back: `SceneView`, `EchoChart`, `TrickView`.
 *
 * The page (`picketfence-page.tsx`) holds the state and the play, `picketfence-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/picketfence.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HEARING_HZ, pathM, pitchHz, SOUND_M_S, type Fence, type FenceFigures } from "./simulate/picketfence";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: its size, the room kept free round the fence and the clapper, and the fence's height in it. */
const SCENE = { width: 560, height: 300, pad: 26, line: 92, bottom: 26 };
/** The most pickets drawn, and the most echoes drawn as circles: of a longer fence every second, third … one. */
const MOST_DRAWN = 280;
const MOST_CIRCLES = 90;
const WAVE_HUE = 1;
const ECHO_HUE = 2;
const TONE_HUE = 4;

/** Every how many pickets one is drawn, so that at most `most` are. */
const everyOf = (f: Fence, most: number) => Math.ceil(f.pickets / most);
/** The pickets drawn: every `every`-th. */
const drawn = (f: Fence, every: number) => Array.from({ length: Math.ceil(f.pickets / every) }, (_, i) => i * every);

/** The scene's scale: the clapper at the left, the fence's line across. */
function layoutOf(f: Fence, lengthM: number) {
  const wide = SCENE.width - 2 * SCENE.pad;
  const high = SCENE.height - SCENE.line - SCENE.bottom;
  const scale = Math.min(wide / (f.beside_m + lengthM), high / Math.max(f.distance_m, 0.01));
  return { scale, x: (m: number) => SCENE.pad + m * scale, clapperY: SCENE.line + f.distance_m * scale };
}

/** The clap's front on its way out and the pickets' echoes on their way back, `t` seconds after the clap: circles seen from above. */
function Waves({ f, t, layout }: { f: Fence; t: number; layout: ReturnType<typeof layoutOf> }) {
  const hue = useChartHue();
  const run = SOUND_M_S * t;
  const { scale, x, clapperY } = layout;
  const under = drawn(f, everyOf(f, MOST_CIRCLES))
    .map((n) => ({ n, r: pathM(f, n) }))
    .filter(({ r }) => run > r && run < 2 * r);
  return (
    <g fill="none">
      <circle cx={x(0)} cy={clapperY} r={run * scale} stroke={hue(WAVE_HUE)} strokeWidth={1.8} />
      {under.map(({ n, r }) => (
        <circle
          key={n}
          cx={x(f.beside_m + n * f.spacing_m)}
          cy={SCENE.line}
          r={(run - r) * scale}
          stroke={hue(ECHO_HUE)}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/**
 * The fence from above, to scale: the pickets as dots, coloured once their echo is back, the clapper in front of their line with the
 * distance; after a clap its front going out (a circle round the clapper), the pickets' echoes coming back (a circle round each) and
 * the line of sight to the picket heard last.
 */
export function SceneView({
  fence,
  arrivals,
  shown,
  clock,
}: {
  fence: Fence;
  arrivals: readonly number[];
  shown: FenceFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const layout = layoutOf(fence, shown.length_m);
  const { x, clapperY } = layout;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const back = clock === null ? 0 : arrivals.filter((a) => a <= clock).length;
  const gap = clapperY - SCENE.line;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.picketfence.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {clock !== null && <Waves f={fence} t={clock} layout={layout} />}
      <line
        x1={x(fence.beside_m)}
        y1={SCENE.line}
        x2={x(fence.beside_m + shown.length_m)}
        y2={SCENE.line}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      {gap > 0 && (
        <line
          x1={x(0)}
          y1={clapperY}
          x2={x(0)}
          y2={SCENE.line}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="4 4"
        />
      )}
      {back > 0 && (
        <line
          x1={x(0)}
          y1={clapperY}
          x2={x(fence.beside_m + (back - 1) * fence.spacing_m)}
          y2={SCENE.line}
          stroke={hue(TONE_HUE)}
          strokeWidth={2}
        />
      )}
      {drawn(fence, everyOf(fence, MOST_DRAWN)).map((k) => (
        <circle
          key={k}
          cx={x(fence.beside_m + k * fence.spacing_m)}
          cy={SCENE.line}
          r={2.2}
          fill={k < back ? hue(ECHO_HUE) : "currentColor"}
          fillOpacity={k < back ? 1 : 0.55}
        />
      ))}
      <ellipse cx={x(0)} cy={clapperY} rx={9} ry={5} className="fill-current" fillOpacity={0.45} />
      <circle cx={x(0)} cy={clapperY} r={5} className="fill-current" />
      {gap > 40 && (
        <text x={x(0) + 12} y={clapperY + 16} fontSize={15} className="fill-current">
          {`${n(fence.distance_m, 1)}\u00a0m`}
        </text>
      )}
      <text x={12} y={24} fontSize={15} className="fill-current">
        {t("experiments.picketfence.scene.fence", {
          pickets: n(fence.pickets, 0),
          spacing: n(100 * fence.spacing_m, 1),
          length: n(shown.length_m, 1),
        })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units: the echoes' band above, the tones' below. */
const CHART = { width: 320, height: 200, left: 40, right: 310, strokeTop: 12, strokeBase: 32, top: 50, base: 172 };
/** The tones marked at the left, Hz. */
const MARKS = [1000, 2000, 5000, 10_000, 20_000];
/** The tones' scale goes down to this share of the lowest note, so that its words stand under its line. */
const BELOW = 0.6;

/** The tones' scale, from under the lowest note up to where hearing ends, in equal steps for equal ratios. */
function toneScale(floorHz: number, top: number, base: number) {
  const low = Math.log(floorHz * BELOW);
  const high = Math.log(HEARING_HZ);
  return (hz: number) => base - ((Math.log(hz) - low) / (high - low)) * (base - top);
}

/** The axes of a chart of tones, its marks at the left and the lowest note dashed with its words under it. */
function ToneAxes({ floorHz, words, axis, top }: { floorHz: number; words: string; axis: string; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = toneScale(floorHz, top, CHART.base);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <g>
      <path d={`M${CHART.left},${top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {MARKS.filter((hz) => hz > floorHz * BELOW).map((hz) => (
        <g key={hz}>
          <line x1={CHART.left - 3} y1={y(hz)} x2={CHART.left} y2={y(hz)} stroke="currentColor" />
          <text x={CHART.left - 5} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {n(hz)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={y(floorHz)}
        x2={CHART.right}
        y2={y(floorHz)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 3"
      />
      <text x={CHART.right} y={y(floorHz) + 11} fontSize={9} textAnchor="end" className="fill-current">
        {`${words} ${n(floorHz)}\u00a0Hz`}
      </text>
      <text x={4} y={top - 9} fontSize={9} className="fill-current">
        {t("experiments.picketfence.chart.axis_hz")}
      </text>
      <text x={CHART.right} y={CHART.height - 10} fontSize={9} textAnchor="end" className="fill-current">
        {axis}
      </text>
    </g>
  );
}

/**
 * The echo over the time after its first picket: above, every picket's echo as a stroke; below, the tone of every two neighbouring
 * echoes at the moment between them, as far as it can be heard, and the lowest note dashed. A line marks the moment now.
 */
export function EchoChart({
  fence,
  arrivals,
  shown,
  clock,
}: {
  fence: Fence;
  arrivals: readonly number[];
  shown: FenceFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => CHART.left + 4 + ((s - shown.first_s) / shown.span_s) * (CHART.right - CHART.left - 8);
  const y = toneScale(shown.floor_hz, CHART.top, CHART.base);
  const every = everyOf(fence, MOST_DRAWN);
  const pairs = drawn(fence, every)
    .filter((k) => k < fence.pickets - 1)
    .map((k) => ({ k, at: (arrivals[k] + arrivals[k + 1]) / 2, hz: pitchHz(fence, k) }))
    .filter(({ hz }) => hz <= HEARING_HZ);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.picketfence.chart.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.picketfence.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {drawn(fence, every).map((k) => (
        <line
          key={k}
          x1={x(arrivals[k])}
          y1={CHART.strokeBase}
          x2={x(arrivals[k])}
          y2={CHART.strokeTop}
          stroke={hue(ECHO_HUE)}
          strokeWidth={0.8}
        />
      ))}
      <line x1={CHART.left} y1={CHART.strokeBase} x2={CHART.right} y2={CHART.strokeBase} stroke="currentColor" />
      <ToneAxes
        floorHz={shown.floor_hz}
        words={c("floor")}
        axis={c("axis_time", { span: formatNumber(1000 * shown.span_s, shown.span_s < 0.01 ? 3 : 0, locale) })}
        top={CHART.top}
      />
      {pairs.map(({ k, at, hz }) => (
        <circle key={k} cx={x(at)} cy={y(hz)} r={1.8} fill={hue(TONE_HUE)} />
      ))}
      {clock !== null && clock >= shown.first_s && clock <= shown.last_s && (
        <line
          x1={x(clock)}
          y1={CHART.strokeTop - 4}
          x2={x(clock)}
          y2={CHART.base}
          stroke={hue(WAVE_HUE)}
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** The trick's chart: the places in front of the fence, m, how far along it goes, m, and the tone at which a curve wears its name. */
const FROM_M = [1, 3, 10];
const ALONG_M = 6;
const NAMED_HZ = 3000;
const TRICK_TOP = 20;

/**
 * The tone over the place along the fence it comes from, for a clapper 1, 3 and 10 m in front of the first picket: all fall towards
 * the one note the spacing gives, dashed, which is also the whole answer in the fence's own line.
 */
export function TrickView({ fence, shown }: { fence: Fence; shown: FenceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (m: number) => CHART.left + (m / ALONG_M) * (CHART.right - CHART.left);
  const y = toneScale(shown.floor_hz, TRICK_TOP, CHART.base);
  const pickets = Math.floor(ALONG_M / fence.spacing_m) + 1;
  const curves = FROM_M.map((from) => {
    const seen: Fence = { ...fence, pickets, distance_m: from, beside_m: 0 };
    const points = Array.from({ length: pickets - 1 }, (_, k) => ({
      m: (k + 0.5) * fence.spacing_m,
      hz: pitchHz(seen, k),
    })).filter(({ hz }) => hz <= HEARING_HZ);
    return { from, points, named: points.find(({ hz }) => hz < NAMED_HZ) };
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.picketfence.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ToneAxes
        floorHz={shown.floor_hz}
        words={t("experiments.picketfence.trick.line")}
        axis={t("experiments.picketfence.trick.axis_along", { along: String(ALONG_M) })}
        top={TRICK_TOP}
      />
      {curves.map(({ from, points, named }) => (
        <g key={from}>
          <polyline
            points={points.map(({ m, hz }) => `${x(m).toFixed(1)},${y(hz).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(TONE_HUE)}
            strokeWidth={1.8}
          />
          {named && (
            <text x={x(named.m) + 4} y={y(named.hz) - 2} fontSize={10} className="fill-current">
              {`${from}\u00a0m`}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
