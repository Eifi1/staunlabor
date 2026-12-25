/**
 * The drawings of the lake's page: `IceView`, the crack's waves on their way to the ear and under them the pitch heard over
 * the time, and `ToneChart`, the last tone over the ice's thickness with those drilled. The page (`lakeice-page.tsx`)
 * holds the state and the play, `lakeice-sections.tsx` the text. Every number drawn is the port's (`simulate/lakeice.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_M_S, BOUNDS, figures, HOLES, whistle, type Crack } from "./simulate/lakeice";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const AIR_HUE = 3;

/** The scene in its own units: the crack at `crack`, the ear at `ear`; under them the pitch from `left` to `right`. */
const SCENE = { width: 560, height: 336, crack: 60, ear: 500, left: 60, right: 540 };
const LAKE = { surface: 70, water: 114, arc: 24, ice: 4, perCm: 0.4 };
const PITCH = { top: 150, bottom: 300, low: 50, high: 3000, ticks: [100, 200, 500, 1000, 2000] };
/** Keeps the words readable where the line of the moment runs through them. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 5, paintOrder: "stroke", strokeLinejoin: "round" } as const;
/** The time axis runs on this much past the bang. */
const PAST = 1.08;
/** The tones shown on the ice, from the first to the last, and the curve's points. */
const TONES = [0, 0.25, 0.5, 0.75, 1];
const POINTS = 48;

/** How long the time axis is, s. */
export const windowS = (crack: Crack) => (PAST * crack.distance_m) / AIR_M_S;

/** A round step that cuts `span` into four to ten parts. */
function roundStep(span: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / 4));
  return ([5, 2, 1].find((k) => k * ten <= span / 4) ?? 1) * ten;
}

const pitchY = (hz: number) =>
  PITCH.bottom - (Math.log(hz / PITCH.low) / Math.log(PITCH.high / PITCH.low)) * (PITCH.bottom - PITCH.top);

/** The lake from the side: the crack, the ear, the tones running in the ice and the bang in the air. */
function Lake({ crack, now }: { crack: Crack; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.lakeice.scene.${key}`, o);
  const { surface, water, arc } = LAKE;
  const way = SCENE.ear - SCENE.crack;
  const reach = (way * AIR_M_S * now) / crack.distance_m;
  const lift = Math.min(arc, reach);
  return (
    <g>
      <rect y={surface} width={SCENE.width} height={water - surface} fill={hue(WAVE_HUE)} fillOpacity={0.12} />
      <rect
        y={surface}
        width={SCENE.width}
        height={LAKE.ice + LAKE.perCm * crack.thickness_cm}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <line x1={0} y1={surface} x2={SCENE.width} y2={surface} stroke="currentColor" />
      <path d={`M${SCENE.crack} ${surface - 6} l-4 6 l7 5 l-5 6`} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={SCENE.ear} cy={surface - 14} r={6} className="fill-current" />
      <text x={SCENE.crack} y={34} fontSize={16} textAnchor="middle" className="fill-current">
        {s("crack")}
      </text>
      <text x={SCENE.ear} y={34} fontSize={16} textAnchor="middle" className="fill-current">
        {s("you")}
      </text>
      <text x={(SCENE.crack + SCENE.ear) / 2} y={water - 7} fontSize={16} textAnchor="middle" className="fill-current">
        {s("lake", {
          m: formatNumber(crack.distance_m, 0, locale),
          cm: formatNumber(crack.thickness_cm, 1, locale),
        })}
      </text>
      {reach > 0 && reach < way && (
        <path
          d={`M${SCENE.crack + reach} ${surface} A${reach} ${reach} 0 0 0 ${SCENE.crack + Math.sqrt(reach ** 2 - lift ** 2)} ${surface - lift}`}
          fill="none"
          stroke={hue(AIR_HUE)}
          strokeWidth={3}
        />
      )}
      {TONES.map((share, i) => {
        const gone = now / whistle(crack, share)[1];
        if (gone <= 0 || gone >= 1) return null;
        return <circle key={share} cx={SCENE.crack + gone * way} cy={surface} r={3 + 0.8 * i} fill={hue(WAVE_HUE)} />;
      })}
    </g>
  );
}

/** The pitch at the ear over the time: the whole faint, bold as far as `now`. */
function Pitch({ crack, now }: { crack: Crack; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.lakeice.scene.${key}`, o);
  const f = figures(crack);
  const span = windowS(crack);
  const x = (time: number) => SCENE.left + (time / span) * (SCENE.right - SCENE.left);
  const curve = useMemo(() => Array.from({ length: POINTS + 1 }, (_, i) => whistle(crack, i / POINTS)), [crack]);
  const line = (points: [number, number][]) =>
    points.map(([hz, time]) => `${x(time).toFixed(1)},${pitchY(hz).toFixed(1)}`).join(" ");
  const heard = curve.filter(([, time]) => time <= now);
  if (now > f.tone_s) heard.push([f.tone_hz, Math.min(now, f.air_s)]);
  const step = roundStep(span);
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  const ticks = Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, i) => i * step);
  const [markHz, markS] = curve[Math.round(0.4 * POINTS)];
  const { top, bottom } = PITCH;
  return (
    <g>
      <text x={SCENE.left} y={top - 9} fontSize={16} className="fill-current">
        {s("pitch")}
      </text>
      <text x={SCENE.right} y={top - 9} fontSize={16} textAnchor="end" className="fill-current">
        {`${formatNumber(now, crack.distance_m < 100 ? 3 : 2, locale)} s`}
      </text>
      <line x1={SCENE.left} y1={top} x2={SCENE.left} y2={bottom} stroke="currentColor" />
      <line x1={SCENE.left} y1={bottom} x2={SCENE.right} y2={bottom} stroke="currentColor" />
      {PITCH.ticks.map((hz) => (
        <text key={hz} x={SCENE.left - 6} y={pitchY(hz) + 5} fontSize={14} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {ticks.map((time) => (
        <text key={time} x={x(time)} y={bottom + 16} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(time, digits, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 5} fontSize={14} textAnchor="end" className="fill-current">
        {s("time")}
      </text>
      <polyline
        points={line([...curve, [f.tone_hz, f.air_s]])}
        fill="none"
        stroke={hue(WAVE_HUE)}
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      {heard.length > 1 && <polyline points={line(heard)} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={4} />}
      <line
        x1={x(f.air_s)}
        y1={top}
        x2={x(f.air_s)}
        y2={bottom}
        stroke={hue(AIR_HUE)}
        strokeOpacity={now >= f.air_s ? 1 : 0.4}
        strokeWidth={now >= f.air_s ? 5 : 2}
      />
      <line x1={x(now)} y1={top} x2={x(now)} y2={bottom} stroke="currentColor" strokeDasharray="3 4" />
      <text x={x(markS) + 9} y={pitchY(markHz) - 4} fontSize={16} className="fill-current" {...HALO}>
        {s("whistle")}
      </text>
      <text
        x={x((f.tone_s + f.air_s) / 2)}
        y={pitchY(f.tone_hz) - 8}
        fontSize={16}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {s("tone", { hz: formatNumber(f.tone_hz, 0, locale) })}
      </text>
      <text x={x(f.air_s) - 7} y={top + 14} fontSize={16} textAnchor="end" className="fill-current">
        {s("bang")}
      </text>
    </g>
  );
}

/** The lake `now` seconds after the crack, and what the ear hears of it. */
export function IceView({ crack, now }: { crack: Crack; now: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lakeice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lake crack={crack} now={now} />
      <Pitch crack={crack} now={now} />
    </svg>
  );
}

const CHART = { width: 320, height: 200, left: 36, right: 308, top: 26, base: 162, low: 50, high: 800, end: 50 };

/** The last tone over the ice's thickness: the model's line, and the five drilled beside a microphone. */
export function ToneChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.lakeice.chart.${key}`);
  const x = (cm: number) => CHART.left + (cm / CHART.end) * (CHART.right - CHART.left);
  const y = (hz: number) =>
    CHART.base - (Math.log(hz / CHART.low) / Math.log(CHART.high / CHART.low)) * (CHART.base - CHART.top);
  const line = useMemo(() => {
    const [low, high] = BOUNDS.thickness_cm;
    return Array.from({ length: high - low + 1 }, (_, i) => low + i).map(
      (cm) => [cm, figures({ distance_m: 100, thickness_cm: cm }).tone_hz] as const,
    );
  }, []);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lakeice.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[100, 200, 400, 800].map((hz) => (
        <text key={hz} x={CHART.left - 4} y={y(hz) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {[0, 10, 20, 30, 40, 50].map((cm) => (
        <text key={cm} x={x(cm)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <polyline
        points={line.map(([cm, hz]) => `${x(cm).toFixed(1)},${y(hz).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WAVE_HUE)}
        strokeWidth={2}
      />
      {HOLES.map(([lake, cm, hz]) => (
        <circle key={`${lake} ${cm}`} cx={x(cm)} cy={y(hz)} r={3.5} fill={hue(AIR_HUE)} stroke="currentColor" />
      ))}
      <text x={x(27)} y={y(170)} fontSize={10} className="fill-current">
        {c("holes")}
      </text>
      <text x={x(8)} y={y(520)} fontSize={10} className="fill-current">
        {c("model")}
      </text>
      <text x={4} y={13} fontSize={10} className="fill-current">
        {c("tone")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("thickness")}
      </text>
    </svg>
  );
}
