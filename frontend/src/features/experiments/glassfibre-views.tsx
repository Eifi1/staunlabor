/**
 * The drawings of the glass fibre's page: `SceneView`, `LevelChart` and `LossChart`.
 *
 * Apart from `glassfibre-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glassfibre-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/glassfibre.ts`); the
 * sea's depth and the pulse are drawn freely, the places along the cable to scale.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { clearestNm, lossDbKm, WAVE_NM, type FibreFigures, type Moment, type Setup } from "./simulate/glassfibre";
import { STAGE, VIEW_FRAME } from "./stage";

const PULSE_HUE = 0;
const NOISE_HUE = 1;
const WATER = "rgb(70,130,180)";
const GROUND = "rgb(150,125,90)";

/** The scene: the sea between its two shores, the cable on its floor. */
const SEA = { width: 360, height: 210, left: 34, right: 326, top: 44, floor: 172 } as const;

/** The number of photons a power of ten stands for, as a reader writes it. */
function usePhotons(): (log10: number) => string {
  const locale = useLocale();
  return (log10) => formatNumber(10 ** log10, 0, locale);
}

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 360 ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      {children}
    </svg>
  );
}

/** The cable from shore to shore with its amplifiers, those passed in colour, and the pulse: the larger, the more photons it has. */
export function SceneView({ setup, shown, now, km }: { setup: Setup; shown: FibreFigures; now: Moment; km: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const photons = usePhotons();
  const hue = useChartHue();
  const w = (key: string, values: Record<string, string>) => t(`experiments.glassfibre.scene.${key}`, values);
  const at = (way: number) => SEA.left + ((SEA.right - SEA.left) * way) / setup.length_km;
  const lost = shown.end !== "arrives" && km >= shown.reach_km;
  const size = 3 + now.photons_log10;
  return (
    <Frame label={t("experiments.glassfibre.view_scene")} height={SEA.height}>
      <rect x={0} y={SEA.top} width={SEA.width} height={SEA.height - SEA.top} fill={WATER} fillOpacity={0.18} />
      <path
        d={`M0,${SEA.top - 10} H22 L${SEA.left},${SEA.floor + 8} H${SEA.right} L338,${SEA.top - 10} H360 V${SEA.height} H0 Z`}
        fill={GROUND}
        fillOpacity={0.45}
      />
      <line x1={SEA.left} y1={SEA.floor} x2={SEA.right} y2={SEA.floor} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: setup.amplifiers }, (_, i) => (
        <line
          key={i}
          x1={at((i + 1) * shown.span_km).toFixed(1)}
          x2={at((i + 1) * shown.span_km).toFixed(1)}
          y1={SEA.floor - 6}
          y2={SEA.floor + 6}
          stroke={i < now.passed ? hue(PULSE_HUE) : "currentColor"}
          strokeWidth={setup.amplifiers > 100 ? 0.8 : 2}
        />
      ))}
      {lost ? (
        <circle
          cx={at(shown.reach_km)}
          cy={SEA.floor}
          r={9}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="3 3"
        />
      ) : (
        <g fill={hue(PULSE_HUE)}>
          <circle cx={at(km)} cy={SEA.floor} r={2 * size} fillOpacity={0.3} />
          <circle cx={at(km)} cy={SEA.floor} r={size} />
        </g>
      )}
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={180} y={76} fontSize={19} fontWeight={700}>
          {`${formatNumber(Math.min(km, shown.reach_km), 0, locale)}\u00a0km`}
        </text>
        <text x={180} y={98}>
          {w("time", { ms: formatNumber(now.ms, 1, locale) })}
        </text>
        <text x={180} y={118}>
          {w("photons", { n: photons(now.photons_log10) })}
        </text>
        {now.noise_log10 !== null && (
          <text x={180} y={138}>
            {w("noise", { n: photons(now.noise_log10) })}
          </text>
        )}
      </g>
    </Frame>
  );
}

const CHART = { left: 44, right: 340, top: 58, foot: 200, height: 250 } as const;
/** The chart of the photons ends at three million: a pulse is sent with at most 860 000. */
const TOP_LOG10 = 6.5;
const upTo = (log10: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * Math.min(TOP_LOG10, Math.max(0, log10))) / TOP_LOG10;

/** A chart's two axes with their numbers and the lines across it. */
function Axes({
  ups,
  alongs,
  name,
}: {
  ups: { at: number; text: string }[];
  alongs: { at: number; text: string }[];
  name: string;
}) {
  return (
    <g fontSize={13} className="fill-current">
      {ups.map(({ at, text }) => (
        <g key={text}>
          <line
            x1={CHART.left}
            y1={at}
            x2={CHART.right}
            y2={at}
            stroke="currentColor"
            strokeOpacity={at === CHART.foot ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={at + 4} textAnchor="end">
            {text}
          </text>
        </g>
      ))}
      {alongs.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} y1={CHART.foot} x2={at} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={at} y={CHART.foot + 19} textAnchor={at === CHART.right ? "end" : "middle"}>
            {text}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

/** The pulse's photons up to `km`: down on every stretch, up again at every amplifier. */
function signalPath(setup: Setup, shown: FibreFigures, km: number, at: (way: number) => number): string {
  const points = [`${at(0)},${upTo(shown.sent_log10)}`];
  for (let start = 0, k = 0; start < km && k <= setup.amplifiers; k += 1, start = k * shown.span_km) {
    const stop = Math.min(km, start + shown.span_km);
    const left = shown.sent_log10 - (shown.loss_db_km * (stop - start)) / 10;
    points.push(`${at(stop).toFixed(1)},${upTo(left).toFixed(1)}`);
    // Behind an amplifier the pulse is whole again.
    if (k < setup.amplifiers && start + shown.span_km <= km) {
      points.push(`${at(stop).toFixed(1)},${upTo(shown.sent_log10).toFixed(1)}`);
    }
  }
  return points.join(" ");
}

/** What the amplifiers have added by each of them up to where the pulse gets: one after the other, always the same amount more. */
function noisePath(setup: Setup, shown: FibreFigures, at: (way: number) => number): string {
  if (shown.noise_log10 === null) return "";
  const one = shown.noise_log10 - Math.log10(setup.amplifiers);
  return Array.from({ length: setup.amplifiers }, (_, i) => i + 1)
    .filter((k) => k * shown.span_km <= shown.reach_km * (1 + 1e-9))
    .map((k) => `${at(k * shown.span_km).toFixed(1)},${upTo(one + Math.log10(k)).toFixed(1)}`)
    .join(" ");
}

/** The photons along the way, a power of ten a step: the whole way faint, what the pulse has done strong; dashed the amplifiers' own light. */
export function LevelChart({ setup, shown, km }: { setup: Setup; shown: FibreFigures; km: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (way: number) => CHART.left + ((CHART.right - CHART.left) * way) / setup.length_km;
  const legend = [
    { key: "pulse", y: 20, colour: hue(PULSE_HUE), dash: undefined },
    { key: "noise", y: 39, colour: hue(NOISE_HUE), dash: "5 4" },
  ];
  return (
    <Frame label={t("experiments.glassfibre.view_level")} height={CHART.height}>
      {legend.map(({ key, y, colour, dash }) => (
        <g key={key}>
          <line x1={12} y1={y - 4} x2={36} y2={y - 4} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <text x={43} y={y} fontSize={13} className="fill-current">
            {t(`experiments.glassfibre.level.${key}`)}
          </text>
        </g>
      ))}
      <Axes
        ups={[
          { at: upTo(0), text: "1" },
          { at: upTo(2), text: "10²" },
          { at: upTo(4), text: "10⁴" },
          { at: upTo(6), text: "10⁶" },
        ]}
        alongs={[0, 0.5, 1].map((share) => ({
          at: at(share * setup.length_km),
          text: formatNumber(share * setup.length_km, 0, locale),
        }))}
        name={t("experiments.glassfibre.level.axis")}
      />
      <g fill="none" strokeWidth={setup.amplifiers > 60 ? 1 : 2} strokeLinejoin="round">
        <polyline points={signalPath(setup, shown, shown.reach_km, at)} stroke={hue(PULSE_HUE)} strokeOpacity={0.35} />
        <polyline points={signalPath(setup, shown, km, at)} stroke={hue(PULSE_HUE)} />
      </g>
      <polyline
        points={noisePath(setup, shown, at)}
        fill="none"
        stroke={hue(NOISE_HUE)}
        strokeWidth={2.5}
        strokeDasharray="5 4"
      />
    </Frame>
  );
}

const across = (nm: number) =>
  CHART.left + ((CHART.right - CHART.left) * (nm - WAVE_NM[0])) / (WAVE_NM[1] - WAVE_NM[0]);
/** The loss from 0.1 to 10 dB/km, a power of ten as high as the other. */
const lossUp = (db: number) => CHART.foot - ((CHART.foot - CHART.top) * (Math.log10(db) + 1)) / 2;

/** The fibre's loss at every wavelength, its least marked, and the light that is set. */
export function LossChart({ setup, shown }: { setup: Setup; shown: FibreFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const best = clearestNm();
  const curve = Array.from({ length: 111 }, (_, i) => WAVE_NM[0] + 10 * i)
    .map((nm) => `${across(nm).toFixed(1)},${lossUp(lossDbKm(nm)).toFixed(1)}`)
    .join(" ");
  return (
    <Frame label={t("experiments.glassfibre.view_loss")} height={CHART.height}>
      <g fontSize={13} className="fill-current">
        <text x={12} y={20}>
          {t("experiments.glassfibre.loss.up")}
        </text>
        <text x={12} y={39}>
          {t("experiments.glassfibre.loss.least", { nm: formatNumber(best, 0, locale) })}
        </text>
      </g>
      <Axes
        ups={[0.1, 1, 10].map((db) => ({ at: lossUp(db), text: formatNumber(db, db < 1 ? 1 : 0, locale) }))}
        alongs={[600, 900, 1200, 1500].map((nm) => ({ at: across(nm), text: formatNumber(nm, 0, locale) }))}
        name={t("experiments.glassfibre.loss.axis")}
      />
      <line
        x1={across(best)}
        y1={CHART.top}
        x2={across(best)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <polyline points={curve} fill="none" stroke={hue(PULSE_HUE)} strokeWidth={2.5} />
      <circle
        cx={across(setup.wave_nm)}
        cy={lossUp(shown.loss_db_km)}
        r={6}
        fill={hue(PULSE_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </Frame>
  );
}
