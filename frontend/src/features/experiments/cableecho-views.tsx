/**
 * The drawings of the cable's page: `CableView`, the buried cable with the pulse on it and under it the voltage at the
 * device, and `EndsChart`, the two readings over the speed set. The page (`cableecho-page.tsx`) holds the state and the
 * play, `cableecho-sections.tsx` the text. Every number drawn is the port's (`simulate/cableecho.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOUNDS, figures, voltage, type CableFigures, type FaultKind, type Line } from "./simulate/cableecho";
import { STAGE, VIEW_FRAME } from "./stage";

const PULSE_HUE = 2;
const READING_HUE = 3;

/** The scene in its own units. The trace's time runs so that an echo stands right under the place it comes from. */
const SCENE = { width: 560, height: 338, left: 60, end: 500, right: 540 };
const GROUND = { surface: 46, cable: 98, bottom: 144, tall: 22, half: 4 };
const TRACE = { top: 166, zero: 246, bottom: 300, tall: 30 };
/** Points along the cable and along the trace. */
const POINTS = { cable: 440, trace: 1000 };
/** A label's middle stays this far from the drawing's sides. */
const LABEL_HALF = 110;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const labelX = (x: number) => clamp(x, LABEL_HALF, SCENE.width - LABEL_HALF);

/** An echo below this share of the pulse is called lost, and no place is drawn or told for it. */
const LOST = 0.001;
export const isLost = (echo: number) => Math.abs(echo) < LOST;

/** How long the trace is, µs: the time to the far end and back, and the margin right of it. */
export function windowUs(line: Line, f: CableFigures): number {
  return (((SCENE.right - SCENE.left) / (SCENE.end - SCENE.left)) * 2 * line.length_m) / f.speed_m_us;
}

/** A round step that cuts `span` into four to ten parts. */
function roundStep(span: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / 4));
  return ([5, 2, 1].find((k) => k * ten <= span / 4) ?? 1) * ten;
}

/** What is wrong with the cable, as a sign on it: a gap, a bridge, a sleeve, a drop. */
function FaultSign({ kind, x }: { kind: FaultKind; x: number }) {
  const y = GROUND.cable;
  if (kind === "open") return <rect x={x - 4} y={y - 6} width={8} height={12} fill="var(--bg-surface-2)" />;
  if (kind === "short") return <circle cx={x} cy={y} r={7} className="fill-current" />;
  if (kind === "joint") {
    return <rect x={x - 8} y={y - 7} width={16} height={14} fill="none" stroke="currentColor" strokeWidth={2} />;
  }
  if (kind === "leak") return <path d={`M${x} ${y + 3} l5 11 a5 5 0 1 1 -10 0 z`} className="fill-current" />;
  return null;
}

/** The ground, the cable in it with its fault, the device, and where the device would have one dig. */
function Ground({ line, f }: { line: Line; f: CableFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, m?: number) =>
    t(`experiments.cableecho.scene.${key}`, m === undefined ? undefined : { m: formatNumber(m, 0, locale) });
  const x = (m: number) => SCENE.left + (m / line.length_m) * (SCENE.end - SCENE.left);
  const at = x(line.kind === "sound" ? line.length_m : line.place_m);
  const dig = Math.min(SCENE.right, x(f.near_m));
  const { surface, cable, bottom, half } = GROUND;
  return (
    <g>
      <rect y={surface} width={SCENE.width} height={bottom - surface} fill="currentColor" fillOpacity={0.08} />
      <line x1={0} y1={surface} x2={SCENE.width} y2={surface} stroke="currentColor" />
      <rect
        x={42}
        y={cable - half}
        width={SCENE.end - 42}
        height={2 * half}
        rx={2}
        fill="currentColor"
        fillOpacity={0.45}
      />
      <rect x={14} y={cable - 14} width={28} height={28} rx={3} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={6} y={cable - 20} fontSize={14} className="fill-current">
        {s("device")}
      </text>
      <FaultSign kind={line.kind} x={at} />
      <text x={labelX(at)} y={bottom - 8} fontSize={15} textAnchor="middle" className="fill-current">
        {s(line.kind, line.kind === "sound" ? line.length_m : line.place_m)}
      </text>
      {!isLost(f.echo) && (
        <>
          <path d={`M${dig} ${surface} l-7 -11 h14 z`} fill={hue(READING_HUE)} />
          <text
            x={labelX(dig)}
            y={surface - 17}
            fontSize={15}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {s("shows", f.near_m)}
          </text>
        </>
      )}
    </g>
  );
}

/** The voltage along the cable at the time `now`, over the cable. */
function PulseOnCable({ line, now }: { line: Line; now: number }) {
  const hue = useChartHue();
  const points = Array.from({ length: POINTS.cable + 1 }, (_, i) => {
    const x = SCENE.left + (i / POINTS.cable) * (SCENE.end - SCENE.left);
    const y = GROUND.cable - GROUND.tall * voltage(line, (i / POINTS.cable) * line.length_m, now);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return <polyline points={points.join(" ")} fill="none" stroke={hue(PULSE_HUE)} strokeWidth={2} />;
}

/** The voltage at the device over the time, drawn as far as `now`. */
function Trace({ line, f, now }: { line: Line; f: CableFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = windowUs(line, f);
  const x = (us: number) => SCENE.left + (us / span) * (SCENE.right - SCENE.left);
  const points = useMemo(
    () =>
      Array.from({ length: POINTS.trace + 1 }, (_, i) => {
        const share = i / POINTS.trace;
        const px = SCENE.left + share * (SCENE.right - SCENE.left);
        return `${px.toFixed(1)},${(TRACE.zero - TRACE.tall * voltage(line, 0, share * span)).toFixed(1)}`;
      }),
    [line, span],
  );
  const step = roundStep(span);
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  const ticks = Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, i) => i * step);
  const { top, zero, bottom } = TRACE;
  return (
    <g>
      <text x={SCENE.left} y={top - 7} fontSize={15} className="fill-current">
        {t("experiments.cableecho.scene.voltage")}
      </text>
      <text x={SCENE.right} y={top - 7} fontSize={15} textAnchor="end" className="fill-current">
        {`${formatNumber(now, 1, locale)} µs`}
      </text>
      <line x1={SCENE.left} y1={top} x2={SCENE.left} y2={bottom} stroke="currentColor" />
      <line x1={SCENE.left} y1={bottom} x2={SCENE.right} y2={bottom} stroke="currentColor" />
      <line x1={SCENE.left} y1={zero} x2={SCENE.right} y2={zero} stroke="currentColor" strokeOpacity={0.3} />
      <line
        x1={x(f.echo_us)}
        y1={top}
        x2={x(f.echo_us)}
        y2={bottom}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 4"
      />
      {ticks.map((us) => (
        <text key={us} x={x(us)} y={bottom + 15} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(us, digits, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 5} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.cableecho.scene.time")}
      </text>
      <polyline
        points={points.slice(0, Math.round((now / span) * POINTS.trace) + 1).join(" ")}
        fill="none"
        stroke={hue(PULSE_HUE)}
        strokeWidth={2}
      />
    </g>
  );
}

/** The cable in the ground at the time `now`, µs after the pulse set out, and the voltage at the device until then. */
export function CableView({ line, now }: { line: Line; now: number }) {
  const { t } = useTranslation();
  const f = figures(line);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cableecho.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground line={line} f={f} />
      <PulseOnCable line={line} now={now} />
      <Trace line={line} f={f} now={now} />
    </svg>
  );
}

const CHART = { width: 320, height: 196, left: 38, right: 226, top: 26, base: 158 };
const SPEEDS = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

/** Where the two ends' readings put the fault on the cable, over the speed set: they meet at the cable's own. */
export function EndsChart({ line }: { line: Line }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cableecho.chart.${key}`);
  const [low, high] = BOUNDS.set_factor;
  const x = (factor: number) => CHART.left + ((factor - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / line.length_m) * (CHART.base - CHART.top);
  const at = (set_factor: number) => figures({ ...line, set_factor });
  // Both are straight lines through naught in the speed: the far one leaves the cable where its reading is the length.
  const farEnd = Math.min(high, (line.set_factor * line.length_m) / figures(line).far_m);
  const lines = [
    { key: "near", hue: PULSE_HUE, from: at(low).near_m, to: at(high).near_m, until: high },
    {
      key: "far",
      hue: READING_HUE,
      from: line.length_m - at(low).far_m,
      to: Math.max(0, line.length_m - at(farEnd).far_m),
      until: farEnd,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cableecho.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 1000, 2000, 3000].map((m) => (
        <text key={m} x={CHART.left - 4} y={y(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {SPEEDS.map((factor) => (
        <text key={factor} x={x(factor)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(factor, 1, locale)}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={y(line.place_m)}
        x2={CHART.right}
        y2={y(line.place_m)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={CHART.right + 5} y={y(line.place_m) + 3} fontSize={9} className="fill-current">
        {c("both")}
      </text>
      {lines.map((of) => (
        <g key={of.key}>
          <line x1={x(low)} y1={y(of.from)} x2={x(of.until)} y2={y(of.to)} stroke={hue(of.hue)} strokeWidth={2} />
          <text x={CHART.right + 5} y={y(of.to) + 3} fontSize={9} className="fill-current">
            {c(of.key)}
          </text>
        </g>
      ))}
      <circle cx={x(line.factor)} cy={y(line.place_m)} r={4} className="fill-current" />
      <text x={4} y={13} fontSize={9} className="fill-current">
        {c("place")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {c("speed")}
      </text>
    </svg>
  );
}
