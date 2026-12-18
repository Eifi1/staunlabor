/**
 * The drawings of the cloud chamber's page: `TopView`, `SideView`, `TrickView`,
 * and `scientific`, a tiny share written as a power of ten.
 *
 * Apart from `cloud-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cloud-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/cloud.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { flight, saturation, temperatureC, type Chamber, type Descent, type Track } from "./simulate/cloud";
import { STAGE, VIEW_FRAME } from "./stage";

/** A track stays this long after it comes, fading: about as long as a real one stays sharp. */
export const FADE_S = 1.5;
/** The plate is black, the tracks white mist, in either appearance: the chamber as it looks. */
const PLATE = "#0b1016";
const MIST = "#eef3f8";
const LID_HUE = 3;
const COLD_HUE = 2;
const S_HUE = 1;
const WITH_HUE = 4;
const WITHOUT_HUE = 0;

const SUPERSCRIPT: Record<string, string> = {
  "-": "⁻",
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

/** `1.3 · 10⁻¹⁰`: a share too small for a decimal, its mantissa in the reader's separators. */
export function scientific(value: number, locale: string, digits = 1): string {
  if (value === 0 || !Number.isFinite(value)) return formatNumber(value, digits, locale);
  let exponent = Math.floor(Math.log10(Math.abs(value)));
  let mantissa = value / 10 ** exponent;
  if (Number(mantissa.toFixed(digits)) >= 10) {
    exponent += 1;
    mantissa /= 10;
  }
  const power = [...String(exponent)].map((c) => SUPERSCRIPT[c]).join("");
  return `${formatNumber(mantissa, digits, locale)} · 10${power}`;
}

/** How bright a track is, `age` seconds after it came: full, then fading out over `FADE_S`. */
const brightness = (age: number) => Math.max(0, 1 - age / FADE_S) ** 0.7;

/** The plate from above, in its own units: 200 of them across, whatever the plate's size. */
const TOP = { size: 240, pad: 20, plate: 200 };

/** The plate from above: black, the tracks of the last moments as white
 *  lines, the alphas' thick, the muons' thin, each fading; a 5 cm scale. */
export function TopView({ chamber, tracks, now }: { chamber: Chamber; tracks: readonly Track[]; now: number }) {
  const { t } = useTranslation();
  const k = TOP.plate / chamber.side_m;
  const x = (m: number) => TOP.pad + m * k;
  const y = (m: number) => TOP.pad + TOP.plate - m * k;
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.cloud.view_top")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <rect x={TOP.pad} y={TOP.pad} width={TOP.plate} height={TOP.plate} rx={4} fill={PLATE} />
      {tracks.map((tr) => (
        <line
          key={`${tr.kind}${tr.t_s}`}
          x1={x(tr.x0_m)}
          y1={y(tr.y0_m)}
          x2={x(tr.x1_m)}
          y2={y(tr.y1_m)}
          stroke={MIST}
          strokeOpacity={brightness(now - tr.t_s)}
          strokeWidth={tr.kind === "alpha" ? 3.4 : 1.1}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={x(0.01)}
        y1={TOP.size - 8}
        x2={x(0.01) + 0.05 * k}
        y2={TOP.size - 8}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={x(0.01) + 0.05 * k + 4} y={TOP.size - 5} fontSize={9} className="fill-current">
        5 cm
      </text>
    </svg>
  );
}

/** The side view's frame: the chamber cut through, and beside it the vapour's saturation against the height. */
const SIDE = { width: 320, height: 200, left: 16, box: 180, top: 30, tall: 140, chartLeft: 226, chartRight: 308 };

/** The chamber cut from the side: the warm lid with its felt, the cold plate,
 *  the sensitive layer shaded, the tracks seen from the front; beside it the
 *  saturation against the height, the threshold dashed, its peak marked. */
export function SideView({
  chamber,
  bounds,
  tracks,
  now,
}: {
  chamber: Chamber;
  bounds: [number, number] | null;
  tracks: readonly Track[];
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kx = SIDE.box / chamber.side_m;
  const kz = SIDE.tall / chamber.height_m;
  const z = (m: number) => SIDE.top + SIDE.tall - m * kz;
  const heights = Array.from({ length: 81 }, (_, i) => (i / 80) * chamber.height_m);
  const values = heights.map((h) => saturation(chamber, h));
  const most = Math.max(chamber.threshold * 1.25, ...values);
  const sx = (s: number) => SIDE.chartLeft + ((s - 1) / (most - 1)) * (SIDE.chartRight - SIDE.chartLeft);
  const curve = heights.map((h, i) => `${sx(values[i]).toFixed(1)},${z(h).toFixed(1)}`).join(" ");
  const s = (key: string) => t(`experiments.cloud.side.${key}`);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SIDE.width} ${SIDE.height}`}
      role="img"
      aria-label={t("experiments.cloud.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={SIDE.left} y={SIDE.top} width={SIDE.box} height={SIDE.tall} fill={PLATE} fillOpacity={0.85} />
      {bounds && (
        <rect
          x={SIDE.left}
          y={z(bounds[1])}
          width={SIDE.box}
          height={(bounds[1] - bounds[0]) * kz}
          fill={MIST}
          fillOpacity={0.12}
        />
      )}
      {tracks.map((tr) => (
        <line
          key={`${tr.kind}${tr.t_s}`}
          x1={SIDE.left + tr.x0_m * kx}
          y1={z(tr.z0_m)}
          x2={SIDE.left + tr.x1_m * kx}
          y2={z(tr.z1_m)}
          stroke={MIST}
          strokeOpacity={brightness(now - tr.t_s)}
          strokeWidth={tr.kind === "alpha" ? 3 : 1}
          strokeLinecap="round"
        />
      ))}
      <rect x={SIDE.left - 4} y={SIDE.top - 8} width={SIDE.box + 8} height={8} rx={2} fill={hue(LID_HUE)} />
      <rect x={SIDE.left - 4} y={SIDE.top + SIDE.tall} width={SIDE.box + 8} height={8} rx={2} fill={hue(COLD_HUE)} />
      <text x={SIDE.left} y={SIDE.top - 12} fontSize={9} className="fill-current">
        {`${s("lid")} ${n(chamber.top_c)} °C`}
      </text>
      <text x={SIDE.left} y={SIDE.top + SIDE.tall + 20} fontSize={9} className="fill-current">
        {`${s("plate")} ${n(temperatureC(chamber, 0))} °C`}
      </text>
      <line x1={sx(1)} y1={z(0)} x2={sx(1)} y2={z(chamber.height_m)} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={sx(chamber.threshold)}
        y1={z(0)}
        x2={sx(chamber.threshold)}
        y2={z(chamber.height_m)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <polyline points={curve} fill="none" stroke={hue(S_HUE)} strokeWidth={2} />
      <text x={sx(chamber.threshold)} y={SIDE.top - 4} fontSize={9} textAnchor="middle" className="fill-current">
        {`S = ${formatNumber(chamber.threshold, 1, locale)}`}
      </text>
      <text x={SIDE.chartRight} y={SIDE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {s("axis")}
      </text>
    </svg>
  );
}

/** The trick's frame, in its own units, and its decades: from all to a trillionth. */
const CHART = { width: 320, height: 190, left: 40, right: 306, top: 24, base: 160, decades: 12, most_km: 20 };
/** The legend, low on the left, where neither line runs while the muon is made above 7 km. */
const KEY = { x: 52, y: 128, line: 18 };

/** The trick: the share of muons that reach the ground against the height
 *  they are made at, with time dilation and without (dashed), on a scale of
 *  powers of ten; the chosen height marked. Each point is the port's `flight`
 *  for the descent's energy at the ground and its loss a metre. */
export function TrickView({ descent }: { descent: Descent }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (km: number) => CHART.left + (km / CHART.most_km) * (CHART.right - CHART.left);
  const y = (share: number) =>
    CHART.top + (-Math.log10(Math.max(share, 10 ** -CHART.decades)) / CHART.decades) * (CHART.base - CHART.top);
  const kms = Array.from({ length: 80 }, (_, i) => 0.25 * (i + 1));
  const flights = kms.map((km) =>
    flight(descent.ground_mev + descent.loss_mev_m * km * 1000, descent.ground_mev, km * 1000),
  );
  const line = (pick: (k: number) => number) =>
    kms.map((km, i) => `${x(km).toFixed(1)},${y(pick(i)).toFixed(1)}`).join(" ");
  const c = (key: string) => t(`experiments.cloud.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cloud.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 3, 6, 9, 12].map((d) => (
        <g key={d}>
          <line
            x1={CHART.left}
            y1={y(10 ** -d)}
            x2={CHART.right}
            y2={y(10 ** -d)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 4} y={y(10 ** -d) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {d === 0 ? "1" : `10${[...String(-d)].map((ch) => SUPERSCRIPT[ch]).join("")}`}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((km) => (
        <text key={km} x={x(km)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <line
        x1={x(descent.production_m / 1000)}
        y1={CHART.top}
        x2={x(descent.production_m / 1000)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      <polyline points={line((i) => flights[i].survival)} fill="none" stroke={hue(WITH_HUE)} strokeWidth={2.2} />
      <polyline
        points={line((i) => flights[i].survival_without)}
        fill="none"
        stroke={hue(WITHOUT_HUE)}
        strokeWidth={2.2}
        strokeDasharray="5 4"
      />
      {[
        { key: "with", hue: WITH_HUE, dash: undefined },
        { key: "without", hue: WITHOUT_HUE, dash: "5 4" },
      ].map((k, i) => (
        <g key={k.key}>
          <line
            x1={KEY.x}
            y1={KEY.y + i * 14}
            x2={KEY.x + KEY.line}
            y2={KEY.y + i * 14}
            stroke={hue(k.hue)}
            strokeWidth={2.2}
            strokeDasharray={k.dash}
          />
          <text x={KEY.x + KEY.line + 4} y={KEY.y + i * 14 + 3} fontSize={9} className="fill-current">
            {c(k.key)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 30} y={CHART.top - 10} fontSize={9} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={CHART.right} y={CHART.height - 2} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
    </svg>
  );
}
