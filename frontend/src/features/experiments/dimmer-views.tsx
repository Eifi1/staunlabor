/**
 * The drawings of the page of the light in slices: `SceneView`, `DialChart`, `SliceView`.
 *
 * Apart from `dimmer-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `dimmer-sections.tsx` the text below it. Every number drawn is the port's (`simulate/dimmer.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, lightAt, type Dimmer, type DimmerFigures } from "./simulate/dimmer";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene is at night in either theme: its ground, its ink, the mains and the lamp's light. */
const NIGHT = "#141a24";
const PALE = "#e8ecf2";
const FAINT = "#8b96a8";
const MAINS = "#7db7ff";
const LIGHT = "#ffe39a";

/** The scene in its own units: two half waves at the left, the voltage above, the light under it; the lamp at the right. */
const SCENE = { width: 560, height: 252, left: 16, right: 376, axis: 82, swing: 50, base: 232, tall: 66 };
const LAMP = { x: 468, y: 104, r: 32, glow: 62 };
/** The highest the light ever gets, in means of the uncut wave: a lamp without a lag at the crest. */
const BRIGHTEST = 2;
const STEP_DEG = 1;

const across = (deg: number) => SCENE.left + (deg / 360) * (SCENE.right - SCENE.left);
const voltsY = (deg: number) => SCENE.axis - SCENE.swing * Math.sin((deg * Math.PI) / 180);
const lightY = (light: number) => SCENE.base - (light / BRIGHTEST) * SCENE.tall;

/** Points along the wave from `from` to `to`, both ends among them. */
function along(from: number, to: number, y: (deg: number) => number): string {
  const count = Math.max(1, Math.ceil((to - from) / STEP_DEG));
  return Array.from({ length: count + 1 }, (_, i) => {
    const deg = from + ((to - from) * i) / count;
    return `${across(deg).toFixed(1)},${y(deg).toFixed(1)}`;
  }).join(" ");
}

/** The switch in the lamp's wire, closed or open, and the lamp, as bright as the light curve is high. */
function LampAndSwitch({ closed, light }: { closed: boolean; light: number }) {
  const { x, y, r, glow } = LAMP;
  // The eye's impression rises less steeply than the light: the root, so that a dimmed lamp still shows.
  const shine = Math.sqrt(Math.min(1, light / BRIGHTEST));
  return (
    <g>
      <circle cx={x} cy={y} r={glow} fill={LIGHT} opacity={0.35 * shine} />
      <g stroke={PALE} strokeWidth={3} strokeLinecap="round" fill="none">
        <path d={`M392,24 L418,24 M446,24 L${x},24 L${x},${y - r - 18}`} />
        <line x1={418} y1={24} x2={closed ? 446 : 441} y2={closed ? 24 : 7} />
      </g>
      <circle cx={418} cy={24} r={3.5} fill={PALE} />
      <circle cx={446} cy={24} r={3.5} fill={PALE} />
      <rect x={x - 11} y={y - r - 18} width={22} height={22} rx={3} fill={FAINT} />
      <circle cx={x} cy={y} r={r} fill={NIGHT} />
      <circle cx={x} cy={y} r={r} fill={LIGHT} opacity={shine} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={PALE} strokeWidth={2} />
    </g>
  );
}

/**
 * Two half waves of the mains: what the dimmer blocks dashed, what it lets through filled; under them the light the lamp
 * gives of it, and at the right the lamp and its switch at the moment `phase`.
 */
export function SceneView({ dimmer, shown, phase }: { dimmer: Dimmer; shown: DimmerFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.dimmer.scene.${key}`);
  const light = useMemo(() => along(0, 360, (deg) => lightY(lightAt(dimmer, deg))), [dimmer]);
  const now = lightAt(dimmer, phase);
  const passes = shown.on_deg < shown.off_deg;
  const within = phase % 180;
  const closed = passes && shown.on_deg <= within && within <= shown.off_deg;
  const word = (x: number, y: number, text: string, anchor: "start" | "middle" = "start") => (
    <text x={x} y={y} textAnchor={anchor} fontSize={16} fill={PALE}>
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dimmer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={NIGHT} />
      {word(SCENE.left, 17, s("voltage"))}
      {word(SCENE.left, 156, s("light"))}
      <line x1={SCENE.left} y1={SCENE.axis} x2={SCENE.right} y2={SCENE.axis} stroke={FAINT} />
      <polyline points={along(0, 360, voltsY)} fill="none" stroke={FAINT} strokeWidth={1.5} strokeDasharray="4 4" />
      {passes &&
        [0, 180].map((half) => {
          const [from, to] = [half + shown.on_deg, half + shown.off_deg];
          const area = `${across(from).toFixed(1)},${SCENE.axis} ${along(from, to, voltsY)} ${across(to).toFixed(1)},${SCENE.axis}`;
          return (
            <g key={half}>
              <polygon points={area} fill={MAINS} opacity={0.35} />
              <polyline points={area} fill="none" stroke={MAINS} strokeWidth={2.5} />
            </g>
          );
        })}
      <polygon
        points={`${SCENE.left},${SCENE.base} ${light} ${SCENE.right},${SCENE.base}`}
        fill={LIGHT}
        opacity={0.25}
      />
      <polyline points={light} fill="none" stroke={LIGHT} strokeWidth={2.5} />
      <line x1={SCENE.left} y1={SCENE.base} x2={SCENE.right} y2={SCENE.base} stroke={FAINT} />
      {[0, 10, 20].map((ms) => (
        <text
          key={ms}
          x={across(ms * 18)}
          y={SCENE.base + 15}
          fontSize={14}
          fill={PALE}
          textAnchor={ms === 0 ? "start" : ms === 20 ? "end" : "middle"}
        >
          {ms === 20 ? "20 ms" : ms}
        </text>
      ))}
      <line x1={across(phase)} y1={26} x2={across(phase)} y2={138} stroke={PALE} />
      <line x1={across(phase)} y1={162} x2={across(phase)} y2={SCENE.base} stroke={PALE} />
      <circle cx={across(phase)} cy={closed ? voltsY(phase) : SCENE.axis} r={5} fill={MAINS} stroke={NIGHT} />
      <circle cx={across(phase)} cy={lightY(now)} r={5} fill={LIGHT} stroke={NIGHT} />
      <LampAndSwitch closed={closed} light={now} />
      {word(LAMP.x, 198, `${formatNumber(shown.rms_v, 0, locale)} V`, "middle")}
      {word(LAMP.x, 222, `${formatNumber(shown.lamp_w, 0, locale)} W`, "middle")}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 192, left: 34, right: 308, base: 160, top: 36 };
const POINTS = 60;

/** Power, a filament's light and the time let through, over how much of each half wave is blocked. */
export function DialChart({ dimmer, shown }: { dimmer: Dimmer; shown: DimmerFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dimmer.chart.${key}`);
  const run = useMemo(
    () =>
      Array.from({ length: POINTS + 1 }, (_, i) => {
        const blocked_deg = (i * 180) / POINTS;
        // Neither the edge nor the lag matters to these; without a lag there is no ripple to search for.
        const { share, light } = figures({ blocked_deg, edge: "leading", lag_ms: 0 });
        return { blocked_deg, share, light };
      }),
    [],
  );
  const x = (deg: number) => CHART.left + (deg / 180) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.base - part * (CHART.base - CHART.top);
  const line = (key: "share" | "light") =>
    run.map((p) => `${x(p.blocked_deg).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const legend = [
    { key: "power", at: { x: CHART.left, y: 11 }, colour: hue(2), dash: undefined, width: 3 },
    { key: "light", at: { x: CHART.left, y: 23 }, colour: hue(4), dash: "5 3", width: 1.8 },
    { key: "time", at: { x: 170, y: 11 }, colour: "currentColor", dash: "1.5 3", width: 1.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dimmer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0)} y1={y(1)} x2={x(180)} y2={y(0)} stroke="currentColor" strokeWidth={1.5} strokeDasharray="1.5 3" />
      <polyline points={line("light")} fill="none" stroke={hue(4)} strokeWidth={1.8} strokeDasharray="5 3" />
      <polyline points={line("share")} fill="none" stroke={hue(2)} strokeWidth={3} />
      <circle cx={x(dimmer.blocked_deg)} cy={y(shown.light)} r={3.5} fill={hue(4)} />
      <circle cx={x(dimmer.blocked_deg)} cy={y(shown.share)} r={4.5} fill={hue(2)} />
      {legend.map((entry) => (
        <g key={entry.key}>
          <line
            x1={entry.at.x}
            y1={entry.at.y}
            x2={entry.at.x + 14}
            y2={entry.at.y}
            stroke={entry.colour}
            strokeWidth={entry.width}
            strokeDasharray={entry.dash}
          />
          <text x={entry.at.x + 18} y={entry.at.y + 3} fontSize={9} className="fill-current">
            {c(entry.key)}
          </text>
        </g>
      ))}
      {[0, 50, 100].map((pct) => (
        <text key={pct} x={CHART.left - 5} y={y(pct / 100) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {pct === 100 ? "100 %" : pct}
        </text>
      ))}
      {[0, 2, 4, 6, 8, 10].map((ms) => (
        <text key={ms} x={x(ms * 18)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {ms}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 26} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: one half wave's power, cut into four slices of 2.5 ms. */
const SLICES = { width: 330, height: 152, left: 25, right: 305, base: 118, tall: 78 };
const QUARTER = 45;

/** One half wave cut into four equal times, and how much of the power each carries. */
export function SliceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const x = (deg: number) => SLICES.left + (deg / 180) * (SLICES.right - SLICES.left);
  const power = (deg: number) => Math.sin((deg * Math.PI) / 180) ** 2;
  const y = (deg: number) => SLICES.base - power(deg) * SLICES.tall;
  const through = (blocked_deg: number) => figures({ blocked_deg, edge: "leading", lag_ms: 0 }).share;
  return (
    <svg
      viewBox={`0 0 ${SLICES.width} ${SLICES.height}`}
      role="img"
      aria-label={t("experiments.dimmer.view_slices")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3].map((k) => {
        const from = k * QUARTER;
        const outer = k === 0 || k === 3;
        const curve = Array.from({ length: 16 }, (_, i) => from + (i * QUARTER) / 15)
          .map((deg) => `${x(deg).toFixed(1)},${y(deg).toFixed(1)}`)
          .join(" ");
        return (
          <g key={k}>
            <polygon
              points={`${x(from)},${SLICES.base} ${curve} ${x(from + QUARTER)},${SLICES.base}`}
              fill={hue(outer ? 4 : 2)}
              stroke="var(--bg-surface-2)"
              strokeWidth={2}
            />
            <text
              x={x(from + QUARTER / 2) + (k === 0 ? -8 : k === 3 ? 8 : 0)}
              y={outer ? 88 : 30}
              fontSize={13}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {`${n(100 * (through(from) - through(from + QUARTER)), 0)} %`}
            </text>
          </g>
        );
      })}
      <line x1={SLICES.left} y1={SLICES.base} x2={SLICES.right} y2={SLICES.base} stroke="currentColor" />
      {[0, 1, 2, 3, 4].map((k) => (
        <text
          key={k}
          x={x(k * QUARTER)}
          y={SLICES.base + 15}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {`${n(2.5 * k, k % 2 ? 1 : 0)}${k === 4 ? " ms" : ""}`}
        </text>
      ))}
    </svg>
  );
}
