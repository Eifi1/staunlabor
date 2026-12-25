/**
 * The drawings of the page of the singing wires: `WireView`, `ToneChart`, `TrickView`.
 *
 * Apart from `aeolian-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `aeolian-sections.tsx` the text below it. Every number drawn is the port's (`simulate/aeolian.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DIAMETERS_MM, NEAR, WINDS_MS, figures, type Wire, type WireFigures } from "./simulate/aeolian";
import { STAGE, VIEW_FRAME } from "./stage";

const ABOVE_HUE = 1;
const BELOW_HUE = 4;
const TONE_HUE = 2;

/** The wires the buttons set, without the wind. */
export const WIRES = {
  harp: { diameter_mm: 0.5, length_m: 1, wave_ms: 240 },
  fence: { diameter_mm: 2, length_m: 10, wave_ms: 200 },
  line: { diameter_mm: 29, length_m: 350, wave_ms: 170 },
} as const;
export type WireKind = keyof typeof WIRES;
export const KINDS = Object.keys(WIRES) as WireKind[];

/** A frequency in words: a decimal below 100 Hz, none above. */
export function hzText(hz: number, locale: string): string {
  return formatNumber(hz, hz < 100 ? 1 : 0, locale);
}

/** The scene in its own units: the wire's cut end, always `r` large, and the wire seen from the front below. */
const SCENE = { width: 560, height: 256, wire: { x: 150, y: 112, r: 15 }, left: 40, right: 520, base: 204 };
/** Where a vortex leaves behind the wire's middle, how fast the street passes against the wind, and Kármán's spacing. */
const STREET = { from: 34, speed: 0.81, rows: 0.281 };
/** A wire's belly while it swings along and while it does not; the most bellies drawn. */
const SWING = { met: 13, not: 0, bob: 6, bellies: 12 };

/** A vortex: a ring with an arrowhead, turning clockwise above and against it below. */
function Vortex({ x, y, above, opacity }: { x: number; y: number; above: boolean; opacity: number }) {
  const hue = useChartHue();
  const colour = hue(above ? ABOVE_HUE : BELOW_HUE);
  const way = above ? 1 : -1;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1 ${way})`} opacity={opacity}>
      <path d="M0,11 A11,11 0 1 1 11,0" fill="none" stroke={colour} strokeWidth={3} />
      <path d="M11,8 L5.5,-1 L16.5,-1 Z" fill={colour} />
      <circle r={3} fill={colour} />
    </g>
  );
}

/** The vortices at the phase `phase`, counted in beats: one leaves above at each whole, one below at each half. */
function Street({ shown, phase }: { shown: WireFigures; phase: number }) {
  const { wire, width } = SCENE;
  if (shown.strouhal === null) return null;
  const spacing = (STREET.speed / shown.strouhal) * 2 * wire.r;
  const start = wire.x + STREET.from;
  const count = Math.ceil((2 * (width - start)) / spacing) + 2;
  const newest = Math.floor(2 * phase);
  return (
    <g>
      {Array.from({ length: count }, (_, i) => newest - i).map((k) => {
        const age = phase - k / 2;
        const above = k % 2 === 0;
        const y = wire.y + ((above ? -1 : 1) * STREET.rows * spacing) / 2;
        return <Vortex key={k} x={start + age * spacing} y={y} above={above} opacity={Math.min(1, 6 * age)} />;
      })}
    </g>
  );
}

/** The wire from the front between its two posts, its bellies one and the same own note's. */
function Bellies({ shown, phase }: { shown: WireFigures; phase: number }) {
  const hue = useChartHue();
  const { left, right, base } = SCENE;
  const bellies = Math.min(shown.note ?? 1, SWING.bellies);
  const swing = shown.meets ? SWING.met : SWING.not;
  const line = (height: number) =>
    Array.from({ length: 121 }, (_, i) => {
      const x = left + ((right - left) * i) / 120;
      return `${x.toFixed(1)},${(base - height * Math.sin((bellies * Math.PI * i) / 120)).toFixed(1)}`;
    }).join(" ");
  return (
    <g fill="none">
      <line x1={left} y1={base - 24} x2={left} y2={base + 24} stroke="currentColor" strokeWidth={5} />
      <line x1={right} y1={base - 24} x2={right} y2={base + 24} stroke="currentColor" strokeWidth={5} />
      {shown.meets &&
        [1, -1].map((side) => (
          <polyline key={side} points={line(side * swing)} stroke={hue(TONE_HUE)} strokeWidth={1} opacity={0.5} />
        ))}
      <polyline points={line(swing * Math.sin(2 * Math.PI * phase))} stroke={hue(TONE_HUE)} strokeWidth={3} />
    </g>
  );
}

/** Above the wire's cut end in the wind and the vortices behind it, below the same wire from the front. */
export function WireView({ wire, shown, phase }: { wire: Wire; shown: WireFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { wire: end, width, height } = SCENE;
  const bob = shown.meets ? SWING.bob * Math.sin(2 * Math.PI * phase) : 0;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.aeolian.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {wire.wind_ms > 0 &&
        [-34, 0, 34].map((dy) => (
          <g key={dy} stroke="currentColor" strokeWidth={2} fill="none">
            <path d={`M24,${end.y + dy} H96 M88,${end.y + dy - 5} L96,${end.y + dy} L88,${end.y + dy + 5}`} />
          </g>
        ))}
      <Street shown={shown} phase={phase} />
      <circle cx={end.x} cy={end.y - bob} r={end.r} fill="currentColor" />
      <text x={24} y={36} fontSize={18} className="fill-current">
        {`${formatNumber(wire.wind_ms, 1, locale)} m/s`}
      </text>
      <text x={width - 24} y={38} fontSize={24} fontWeight={600} textAnchor="end" className="fill-current">
        {shown.hz === null ? t("experiments.aeolian.play.silent") : `${hzText(shown.hz, locale)} Hz`}
      </text>
      <Bellies shown={shown} phase={phase} />
      <text x={width / 2} y={height - 12} fontSize={16} textAnchor="middle" className="fill-current">
        {`${formatNumber(wire.length_m, wire.length_m < 10 ? 1 : 0, locale)} m`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 190, left: 42, right: 308, base: 160, top: 32 };

/** The next round number above: 1, 2, 2.5 or 5 times a power of ten. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ten * ([1, 2, 2.5, 5].find((step) => step * ten >= value) ?? 10);
}

/** The tone over the wind for the wire as set, for one half as thick and for one twice as thick. */
export function ToneChart({ wire, shown }: { wire: Wire; shown: WireFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [, strongest] = WINDS_MS;
  const top = (diameter_mm: number) => {
    const one = figures({ ...wire, diameter_mm, wind_ms: strongest });
    return { from: one.onset_ms, hz: one.hz ?? 0 };
  };
  const high = roundUp(top(wire.diameter_mm).hz);
  const x = (wind: number) => CHART.left + (wind / strongest) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - (hz / high) * (CHART.base - CHART.top);
  const lines = [
    { key: "set", factor: 1, at: CHART.left, colour: hue(TONE_HUE), dash: undefined, width: 3 },
    { key: "half", factor: 0.5, at: CHART.left + 92, colour: hue(ABOVE_HUE), dash: "5 3", width: 1.8 },
    { key: "double", factor: 2, at: CHART.left + 178, colour: hue(BELOW_HUE), dash: "1.5 3", width: 1.8 },
  ].filter(({ factor }) => {
    const thick = wire.diameter_mm * factor;
    return thick >= DIAMETERS_MM[0] && thick <= DIAMETERS_MM[1];
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.aeolian.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="aeolian-field">
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top + 2} />
        </clipPath>
      </defs>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {lines.map((entry) => {
        const diameter_mm = wire.diameter_mm * entry.factor;
        const end = top(diameter_mm);
        // The line starts where the first vortices leave: just above the onset, which rounding may put below it.
        const first = figures({ ...wire, diameter_mm, wind_ms: Math.min(strongest, end.from * (1 + 1e-9)) }).hz ?? 0;
        const look = { stroke: entry.colour, strokeWidth: entry.width, strokeDasharray: entry.dash };
        return (
          <g key={entry.key}>
            <line
              x1={x(end.from)}
              y1={y(first)}
              x2={x(strongest)}
              y2={y(end.hz)}
              clipPath="url(#aeolian-field)"
              {...look}
            />
            <line x1={entry.at} y1={12} x2={entry.at + 14} y2={12} {...look} />
            <text x={entry.at + 18} y={15} fontSize={9} className="fill-current">
              {t(`experiments.aeolian.chart.${entry.key}`)}
            </text>
          </g>
        );
      })}
      {shown.hz !== null && <circle cx={x(wire.wind_ms)} cy={y(shown.hz)} r={4.5} fill={hue(TONE_HUE)} />}
      {[0, high / 2, high].map((hz) => (
        <text key={hz} x={CHART.left - 5} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(hz, Number.isInteger(hz) ? 0 : 1, locale)}
        </text>
      ))}
      <text x={CHART.left - 5} y={CHART.top - 8} fontSize={9} textAnchor="end" className="fill-current">
        Hz
      </text>
      {[0, 5, 10, 15].map((wind) => (
        <text key={wind} x={x(wind)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {wind}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={9} textAnchor="end" className="fill-current">
        m/s
      </text>
    </svg>
  );
}

/** The trick's drawing: a row a wire, its own notes up to `span` to either side of the wind's tone. */
const TRICK = { width: 330, height: 206, middle: 165, half: 145, span: 0.12, row: 58, wind_ms: 5 };

/** Three wires in the same wind: where their own notes stand round the wind's tone. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (share: number) => TRICK.middle + (share / TRICK.span) * TRICK.half;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.aeolian.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {KINDS.map((kind, i) => {
        const shown = figures({ ...WIRES[kind], wind_ms: TRICK.wind_ms });
        const hz = shown.hz ?? 1;
        const first = Math.ceil((hz * (1 - TRICK.span)) / shown.own_hz);
        const last = Math.floor((hz * (1 + TRICK.span)) / shown.own_hz);
        const base = TRICK.row * i + 52;
        return (
          <g key={kind}>
            <text x={x(-TRICK.span)} y={base - 32} fontSize={11} className="fill-current">
              {`${t(`experiments.aeolian.play.wire_${kind}`)}: ${hzText(hz, locale)} Hz`}
            </text>
            <rect
              x={x(-NEAR)}
              y={base - 24}
              width={x(NEAR) - x(-NEAR)}
              height={24}
              fill={hue(TONE_HUE)}
              opacity={0.3}
            />
            {Array.from({ length: last - first + 1 }, (_, k) => first + k).map((n) => {
              const at = x((n * shown.own_hz) / hz - 1);
              return <line key={n} x1={at} y1={base - 20} x2={at} y2={base} stroke="currentColor" strokeWidth={1.5} />;
            })}
            <line x1={x(-TRICK.span)} y1={base} x2={x(TRICK.span)} y2={base} stroke="currentColor" />
          </g>
        );
      })}
      {[-0.1, 0, 0.1].map((share) => (
        <text key={share} x={x(share)} y={TRICK.height - 14} fontSize={10} textAnchor="middle" className="fill-current">
          {share === 0 ? t("experiments.aeolian.trick.tone") : `${share < 0 ? "−" : "+"}10 %`}
        </text>
      ))}
    </svg>
  );
}
