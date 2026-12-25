/**
 * The drawings of the blood's page: `FlowView`, the artery with the probe over it and under it the echo's difference over one
 * heartbeat, and `OffChart`, what five degrees of error cost at every angle. The page (`bloodflow-page.tsx`) holds the state
 * and the play, `bloodflow-sections.tsx` the text. Every number drawn is the port's (`simulate/bloodflow.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEAT_S, offPercent, readHz, shiftHz, speedCmS, type Setup } from "./simulate/bloodflow";
import { STAGE, VIEW_FRAME } from "./stage";

const BLOOD_HUE = 4;
const READ_HUE = 2;

/** The scene in its own units: the artery's middle and half its height, and how far the probe stands off. */
const SCENE = { width: 560, height: 382 };
const TUBE = { cx: 280, cy: 150, half: 22 };
const PROBE = { off: 110, long: 26, half: 12, beam: 6 };
/** The curve's frame: its sides, and how much of its half height the range that is read takes. */
const TRACE = { left: 56, right: 540, top: 222, bottom: 350, share: 2 / 3 };
const POINTS = 400;
/** The cells drawn, and how far the drawing moves them for each centimetre of blood. */
const CELLS = 46;
const UNITS_PER_CM = 2;

/** The cells' places in the tube, scattered once by two irrational steps. */
const CELL_PLACES = Array.from({ length: CELLS }, (_, k) => ({
  x: ((k * 0.618034) % 1) * SCENE.width,
  y: TUBE.cy + (((k * 0.754878) % 1) - 0.5) * 2 * (TUBE.half - 6),
}));

type Point = [number, number];

/** The curve in pieces: a new one wherever `key` changes or a point is missing. */
function pieces(points: { at: Point | null; key: number }[]): string[] {
  const out: string[][] = [];
  let last: number | null = null;
  for (const { at, key } of points) {
    if (!at) {
      last = null;
      continue;
    }
    if (key !== last) out.push([]);
    out[out.length - 1].push(`${at[0].toFixed(1)},${at[1].toFixed(1)}`);
    last = key;
  }
  return out.map((piece) => piece.join(" "));
}

/** The artery with its cells, `moved` centimetres on, and the probe at its angle. */
function Artery({ setup, moved, speed }: { setup: Setup; moved: number; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.bloodflow.scene.${key}`, values);
  const { cx, cy, half } = TUBE;
  const angle = (setup.angle_deg * Math.PI) / 180;
  const middle = PROBE.off + PROBE.long / 2;
  const at = { x: cx + middle * Math.cos(angle), y: cy - middle * Math.sin(angle) };
  const arc = { x: cx + 44 * Math.cos(angle), y: cy - 44 * Math.sin(angle) };
  return (
    <g>
      <rect y={cy - half} width={SCENE.width} height={2 * half} fill={hue(BLOOD_HUE)} fillOpacity={0.15} />
      {[-half, half].map((off) => (
        <line key={off} x1={0} y1={cy + off} x2={SCENE.width} y2={cy + off} stroke="currentColor" strokeWidth={2} />
      ))}
      {CELL_PLACES.map((cell, k) => (
        <ellipse
          key={k}
          cx={(cell.x + moved * UNITS_PER_CM) % SCENE.width}
          cy={cell.y}
          rx={5}
          ry={3}
          fill={hue(BLOOD_HUE)}
        />
      ))}
      <g transform={`translate(${cx} ${cy}) rotate(${90 - setup.angle_deg})`}>
        <rect
          x={-PROBE.beam}
          y={-PROBE.off}
          width={2 * PROBE.beam}
          height={PROBE.off}
          fill={hue(READ_HUE)}
          fillOpacity={0.35}
        />
        <rect
          x={-PROBE.half}
          y={-PROBE.off - PROBE.long}
          width={2 * PROBE.half}
          height={PROBE.long}
          rx={4}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
        />
      </g>
      <path
        d={`M${cx + 44} ${cy} A44 44 0 0 0 ${arc.x} ${arc.y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={12} y={20} fontSize={13} fontWeight={600} className="fill-current">
        {s("angle", { deg: formatNumber(setup.angle_deg, 0, locale) })}
      </text>
      <text x={at.x + 24} y={Math.max(14, at.y - 26)} fontSize={12} className="fill-current">
        {s("probe")}
      </text>
      <text x={cx} y={cy + half + 18} fontSize={12} textAnchor="middle" className="fill-current">
        {s("flow", { v: formatNumber(speed, 0, locale) })}
      </text>
    </g>
  );
}

/** The echo's difference over one beat: what is read of it, and faintly what it is, as far as the frame reaches. */
function Trace({ setup, now }: { setup: Setup; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom } = TRACE;
  const zero = (top + bottom) / 2;
  const limit = 500 * setup.pulses_khz;
  const perHz = (TRACE.share * (bottom - top)) / 2 / limit;
  const x = (s: number) => left + (s / BEAT_S) * (right - left);
  const y = (hz: number) => zero - hz * perHz;
  const curves = useMemo(() => {
    const samples = Array.from({ length: POINTS }, (_, i) => {
      const s = (i / POINTS) * BEAT_S;
      const shift = shiftHz(setup, speedCmS(setup, s));
      const read = readHz(setup, shift);
      const place = (hz: number): Point | null => {
        const down = (hz * TRACE.share) / limit;
        if (Math.abs(down) > 1) return null;
        return [left + (i / POINTS) * (right - left), zero - (down * (bottom - top)) / 2];
      };
      return { shift: place(shift), read: place(read), turns: Math.round((shift - read) / (2 * limit)) };
    });
    return {
      is: pieces(samples.map((p) => ({ at: p.shift, key: 0 }))),
      read: pieces(samples.map((p) => ({ at: p.read, key: p.turns }))),
    };
  }, [setup, limit, left, right, top, bottom, zero]);
  const read = readHz(setup, shiftHz(setup, speedCmS(setup, now)));
  return (
    <g>
      <text x={left} y={top - 8} fontSize={12} className="fill-current">
        {t("experiments.bloodflow.scene.difference")}
      </text>
      <text x={right} y={top - 8} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(read / 1000, 1, locale)} kHz`}
      </text>
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="none" stroke="currentColor" />
      {[limit, 0, -limit].map((hz) => (
        <g key={hz}>
          <line
            x1={left}
            y1={y(hz)}
            x2={right}
            y2={y(hz)}
            stroke="currentColor"
            strokeOpacity={hz === 0 ? 0.4 : 0.9}
            strokeDasharray={hz === 0 ? undefined : "5 4"}
          />
          <text x={left - 5} y={y(hz) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(hz / 1000, hz === 0 ? 0 : 2, locale)}
          </text>
        </g>
      ))}
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={x(s)} y={bottom + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={(x(0.5) + right) / 2} y={bottom + 27} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.bloodflow.scene.time")}
      </text>
      {curves.is.map((points) => (
        <polyline
          key={points}
          points={points}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeWidth={1.5}
        />
      ))}
      {curves.read.map((points) => (
        <polyline key={points} points={points} fill="none" stroke={hue(READ_HUE)} strokeWidth={3} />
      ))}
      <circle cx={x(now)} cy={y(read)} r={5} className="fill-current" />
    </g>
  );
}

/** The probe over the artery `now` seconds into the beat, the blood `moved` centimetres on, and the difference it hears. */
export function FlowView({ setup, now, moved }: { setup: Setup; now: number; moved: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bloodflow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Artery setup={setup} moved={moved} speed={speedCmS(setup, now)} />
      <Trace setup={setup} now={now} />
    </svg>
  );
}

const CHART = { width: 320, height: 200, left: 38, right: 300, top: 28, base: 160 };
const MOST_DEG = 80;
/** The angles whose loss is written beside the curve. */
const TOLD = [30, 60, 80];

/** By how many per cent the speed is read too high if the angle is taken five degrees too large, over the angle. */
export function OffChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bloodflow.chart.${key}`);
  const x = (deg: number) => CHART.left + (deg / MOST_DEG) * (CHART.right - CHART.left);
  const y = (percent: number) => CHART.base - (percent / 100) * (CHART.base - CHART.top);
  const off = (deg: number) => offPercent(deg) ?? 0;
  const curve = Array.from({ length: MOST_DEG + 1 }, (_, deg) => `${x(deg).toFixed(1)},${y(off(deg)).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bloodflow.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text
          key={percent}
          x={CHART.left - 4}
          y={y(percent) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(percent, 0, locale)}
        </text>
      ))}
      {[0, 20, 40, 60, 80].map((deg) => (
        <text key={deg} x={x(deg)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <polyline points={curve.join(" ")} fill="none" stroke={hue(READ_HUE)} strokeWidth={2} />
      {TOLD.map((deg) => (
        <g key={deg}>
          <circle cx={x(deg)} cy={y(off(deg))} r={3.5} className="fill-current" />
          <text x={x(deg) - 8} y={y(off(deg)) - 6} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(off(deg), 0, locale)} %`}
          </text>
        </g>
      ))}
      <text x={4} y={14} fontSize={9} className="fill-current">
        {c("off")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {c("angle")}
      </text>
    </svg>
  );
}
