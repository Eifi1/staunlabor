/**
 * The drawings of the megaphone page: `LobeView`, `GainChart`, `ShapesChart`. The page (`megaphone-page.tsx`) holds the state
 * and the play, `megaphone-sections.tsx` the text below it. Every number drawn is the port's (`simulate/megaphone.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  beam,
  figures,
  gain,
  MOUTH_M,
  PITCH_HZ,
  type Funnel,
  type FunnelFigures,
  type FunnelGain,
} from "./simulate/megaphone";
import { STAGE, VIEW_FRAME } from "./stage";

const LOAD_HUE = 0;
const AIM_HUE = 2;

type Point = readonly [number, number];

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene from above in its own units: the speaker below, the sound upwards; the funnel is drawn at 0.9 units a cm. */
const SCENE = { width: 440, height: 342, x: 220, y: 222, radius: 205, cm: 0.9, head: 9 };
/** The outermost ring, in units of how far the voice alone carries. */
const RINGS = [2, 5, 10, 20];
const LOBE_DEG = Array.from({ length: 121 }, (_, i) => -90 + 1.5 * i);
const PROFILE = Array.from({ length: 13 }, (_, i) => i / 12);

/** A place so far off at this angle; to the right is positive. */
const place = (far: number, degrees: number, ring: number): Point => {
  const [r, angle] = [(far / ring) * SCENE.radius, (degrees * Math.PI) / 180];
  return [SCENE.x + r * Math.sin(angle), SCENE.y - r * Math.cos(angle)];
};

/** The speaker's head from above and the funnel before it, its opening on the baseline. */
function Speaker({ funnel }: { funnel: Funnel }) {
  const hue = useChartHue();
  const [a, b] = [MOUTH_M * 100, funnel.opening_cm / 2];
  const back = SCENE.y + funnel.length_cm * SCENE.cm;
  const side = (sign: number) =>
    PROFILE.map((s): Point => {
      const radius = funnel.shape === "cone" ? a + (b - a) * s : a * (b / a) ** s;
      return [SCENE.x + sign * radius * SCENE.cm, back - s * funnel.length_cm * SCENE.cm];
    });
  return (
    <g>
      <polygon
        points={line([...side(-1), ...side(1).reverse()])}
        fill={hue(AIM_HUE)}
        fillOpacity={0.5}
        stroke="currentColor"
      />
      <circle cx={SCENE.x} cy={back + SCENE.head + 1} r={SCENE.head} fill="currentColor" fillOpacity={0.75} />
    </g>
  );
}

/** Two rings with their distances, right of the speaker under the baseline. */
function Rings({ ring }: { ring: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={12}>
      {[ring / 2, ring].map((far) => {
        const r = (far / ring) * SCENE.radius;
        return (
          <g key={far}>
            <path
              d={`M${SCENE.x - r},${SCENE.y} a${r},${r} 0 0 1 ${2 * r},0`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            <text x={SCENE.x + r} y={SCENE.y + 16} textAnchor="middle" className="fill-current">
              {t("experiments.megaphone.scene.times", { n: formatNumber(far, far % 1 ? 1 : 0, locale) })}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** How far a tone carries in every direction, with the funnel and without, seen from above. */
export function LobeView({ funnel, now }: { funnel: Funnel; now: FunnelFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const ring = RINGS.find((far) => far >= now.ahead) ?? RINGS[RINGS.length - 1];
  const lobe = (carries: number, radius: number) =>
    line(LOBE_DEG.map((d) => place(carries * Math.abs(beam(radius, funnel.pitch_hz, Math.abs(d))), d, ring)));
  const [x, y] = place(now.far, funnel.angle_deg, ring);
  const [endX, endY] = place(ring, funnel.angle_deg, ring);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.megaphone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.x - SCENE.radius}
        y1={SCENE.y}
        x2={SCENE.x + SCENE.radius}
        y2={SCENE.y}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      <Rings ring={ring} />
      <polygon
        points={lobe(now.ahead, funnel.opening_cm / 200)}
        fill={hue(AIM_HUE)}
        fillOpacity={0.35}
        stroke={hue(AIM_HUE)}
        strokeWidth={1.5}
      />
      <polygon points={lobe(1, MOUTH_M)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" />
      <line x1={SCENE.x} y1={SCENE.y} x2={endX} y2={endY} stroke="currentColor" strokeDasharray="1 4" />
      <Speaker funnel={funnel} />
      <circle cx={x} cy={y} r={6} fill={hue(AIM_HUE)} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={12} className="fill-current">
        <rect x={14} y={SCENE.y + 42} width={16} height={10} fill={hue(AIM_HUE)} fillOpacity={0.6} />
        <text x={36} y={SCENE.y + 51}>
          {t("experiments.megaphone.scene.with")}
        </text>
        <line
          x1={14}
          y1={SCENE.y + 67}
          x2={30}
          y2={SCENE.y + 67}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text x={36} y={SCENE.y + 71}>
          {t("experiments.megaphone.scene.without")}
        </text>
        <circle cx={22} cy={SCENE.y + 87} r={5} fill={hue(AIM_HUE)} stroke="currentColor" />
        <text x={36} y={SCENE.y + 91}>
          {t("experiments.megaphone.scene.you")}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 34, right: 308, top: 26, base: 170 };
const PITCHES = Array.from({ length: 161 }, (_, i) => PITCH_HZ[0] * (PITCH_HZ[1] / PITCH_HZ[0]) ** (i / 160));
const PITCH_MARKS = [100, 200, 500, 1000, 2000, 4000];

const chartX = (hz: number) =>
  CHART.left + (Math.log(hz / PITCH_HZ[0]) / Math.log(PITCH_HZ[1] / PITCH_HZ[0])) * (CHART.right - CHART.left);

const chartY = (value: number, [low, high]: readonly [number, number]) =>
  CHART.base - ((value - low) / (high - low)) * (CHART.base - CHART.top);

/** A chart's axes: the pitch across, on a scale where every doubling is as wide. */
function Axes({ up, heights, title }: { up: readonly [number, number]; heights: number[]; title: string }) {
  const { t } = useTranslation();
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {heights.map((value) => (
        <text key={value} x={CHART.left - 5} y={chartY(value, up) + 3} textAnchor="end">
          {value}
        </text>
      ))}
      {PITCH_MARKS.map((hz) => (
        <g key={hz}>
          <line x1={chartX(hz)} y1={CHART.base} x2={chartX(hz)} y2={CHART.base + 4} stroke="currentColor" />
          <text
            x={hz === PITCH_HZ[1] ? CHART.right + 6 : chartX(hz)}
            y={CHART.base + 15}
            textAnchor={hz === PITCH_HZ[1] ? "end" : "middle"}
          >
            {hz}
          </text>
        </g>
      ))}
      <text x={4} y={12}>
        {title}
      </text>
      <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
        {t("experiments.megaphone.chart.pitch")}
      </text>
    </g>
  );
}

const DECIBELS = [-5, 25] as const;

/** Where the gain straight ahead comes from, over the pitch: load below, aim on top of it. */
export function GainChart({ funnel, now }: { funnel: Funnel; now: FunnelFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.megaphone.chart.${key}`);
  const { shape, opening_cm: opening, length_cm: length } = funnel;
  const gains = useMemo(
    () => PITCHES.map((hz): [number, FunnelGain] => [hz, gain(shape, opening, length, hz)]),
    [shape, opening, length],
  );
  const y = (db: number) => chartY(db, DECIBELS);
  const along = (value: (g: FunnelGain) => number) => gains.map(([hz, g]): Point => [chartX(hz), y(value(g))]);
  const load = along((g) => g.load_db);
  const all = along((g) => g.axis_db);
  const whole = y(20 * Math.log10(now.ratio));
  const here = chartX(funnel.pitch_hz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.megaphone.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes up={DECIBELS} heights={[0, 10, 20]} title={c("gain")} />
      <polygon
        points={line([[CHART.left, y(0)], ...load, [CHART.right, y(0)]])}
        fill={hue(LOAD_HUE)}
        fillOpacity={0.5}
      />
      <polygon points={line([...load, ...[...all].reverse()])} fill={hue(AIM_HUE)} fillOpacity={0.5} />
      <polyline points={line(all)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={whole} x2={CHART.right} y2={whole} stroke="currentColor" strokeDasharray="4 3" />
      <line x1={here} y1={CHART.top} x2={here} y2={y(0)} stroke="currentColor" strokeDasharray="1 3" />
      <circle cx={here} cy={y(now.gain.axis_db)} r={4} fill="currentColor" />
      {/* The words stand in the strip under naught, where the curves hardly come. */}
      <g fontSize={9} className="fill-current">
        <rect x={CHART.left + 8} y={y(0) + 9} width={12} height={8} fill={hue(LOAD_HUE)} fillOpacity={0.7} />
        <text x={CHART.left + 24} y={y(0) + 16}>
          {c("load")}
        </text>
        <rect x={CHART.left + 148} y={y(0) + 9} width={12} height={8} fill={hue(AIM_HUE)} fillOpacity={0.7} />
        <text x={CHART.left + 164} y={y(0) + 16}>
          {c("aim")}
        </text>
      </g>
    </svg>
  );
}

const PER_CENT = [0, 100] as const;
/** The curves' names stand at the lower right, under the lowest of them. */
const LEGEND = { x: 224, y: 136 };

/** How much of a tone gets out: the bare mouth, a cone and a flared funnel of the page's start size. */
export function ShapesChart({ start }: { start: Funnel }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.megaphone.chart.${key}`);
  const { opening_cm: opening, length_cm: length } = start;
  const curves = useMemo(() => {
    const at = (hz: number, share: number): Point => [chartX(hz), chartY(100 * share, PER_CENT)];
    const cone = PITCHES.map((hz): [number, FunnelGain] => [hz, gain("cone", opening, length, hz)]);
    return {
      bare: line(cone.map(([hz, g]) => at(hz, g.out_bare))),
      cone: line(cone.map(([hz, g]) => at(hz, g.out))),
      flared: line(PITCHES.map((hz) => at(hz, gain("flared", opening, length, hz).out))),
    };
  }, [opening, length]);
  const cutoff = chartX(figures({ ...start, shape: "flared" }).cutoff_hz ?? PITCH_HZ[0]);
  const styles = [
    { key: "flared", stroke: hue(AIM_HUE), dash: undefined },
    { key: "cone", stroke: hue(LOAD_HUE), dash: undefined },
    { key: "bare", stroke: "currentColor", dash: "4 3" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.megaphone.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes up={PER_CENT} heights={[0, 50, 100]} title={c("out")} />
      <line x1={cutoff} y1={CHART.top} x2={cutoff} y2={CHART.base} stroke="currentColor" strokeDasharray="1 3" />
      {styles.map(({ key, stroke, dash }) => (
        <polyline key={key} points={curves[key]} fill="none" stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
      ))}
      <g fontSize={9} className="fill-current">
        {styles.map(({ key, stroke, dash }, i) => (
          <g key={key}>
            <line
              x1={LEGEND.x}
              y1={LEGEND.y + 12 * i}
              x2={LEGEND.x + 12}
              y2={LEGEND.y + 12 * i}
              stroke={stroke}
              strokeWidth={2}
              strokeDasharray={dash}
            />
            <text x={LEGEND.x + 16} y={LEGEND.y + 3 + 12 * i}>
              {c(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
