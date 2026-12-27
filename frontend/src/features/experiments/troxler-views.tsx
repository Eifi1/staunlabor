/**
 * The drawings of the vanishing ring's page: `FieldView`, `RunView`, `EdgeView`, `WaitChart`.
 *
 * Apart from `troxler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `troxler-sections.tsx` the text below it, and this file the drawings. The field is the same grey in light and dark:
 * the ring is a few per cent lighter than it, and a field in the page's own colours would change that.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import { figures, JUMP_DEG, LENGTH_S, share, type Ring, type Stare } from "./simulate/troxler";
import { STAGE, VIEW_FRAME } from "./stage";

/** The field: 17 degrees across, so that the farthest ring with the softest edge still fits. */
const FIELD = { degrees: 17, unit: 20 } as const;
const SIZE = FIELD.degrees * FIELD.unit;
/** The ring is two degrees wide, measured between the middles of its two edges. */
const HALF_DEG = 1;
/** The field's light, as a share of the screen's white, and how much more the ring gives for each unit of its strength. */
const FIELD_LIGHT = 0.32;
const LIGHT_PER_STRENGTH = 0.04;

const grey = (light: number) => css(onScreen([light, light, light]));

/** The cross to look at and the pale ring round it, its edges as wide as set. `boost` makes the overview's ring stand out. */
export function FieldView({ ring, name, boost = 1 }: { ring: Ring; name: string; boost?: number }) {
  const gradient = `troxler-${useId()}`;
  const middle = SIZE / 2;
  const ground = grey(FIELD_LIGHT);
  const pale = grey(FIELD_LIGHT * (1 + boost * LIGHT_PER_STRENGTH * ring.strength));
  const outside = ring.distance_deg + HALF_DEG + ring.edge_deg / 2;
  const at = (deg: number) => `${((100 * deg) / outside).toFixed(3)}%`;
  const inner = ring.distance_deg - HALF_DEG;
  const outer = ring.distance_deg + HALF_DEG;
  const half = ring.edge_deg / 2;
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={name}
      className={`mx-auto w-full rounded-lg border border-subtle ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id={gradient} gradientUnits="userSpaceOnUse" cx={middle} cy={middle} r={outside * FIELD.unit}>
          <stop offset={at(inner - half)} stopColor={ground} />
          <stop offset={at(inner + half)} stopColor={pale} />
          <stop offset={at(outer - half)} stopColor={pale} />
          <stop offset="100%" stopColor={ground} />
        </radialGradient>
      </defs>
      <rect width={SIZE} height={SIZE} fill={ground} />
      <circle cx={middle} cy={middle} r={outside * FIELD.unit} fill={`url(#${gradient})`} />
      <path
        d={`M${middle - 6},${middle}H${middle + 6}M${middle},${middle - 6}V${middle + 6}`}
        stroke="#111111"
        strokeWidth={2}
      />
    </svg>
  );
}

const RUN = { width: 360, height: 196, left: 40, right: 346, top: 26, base: 146 } as const;

/** From when to when the drawn ring is too weak to be seen, seconds. */
function hiddenSpans(track: Stare["track"]): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 1; k < track.length; k += 1) {
    const [t0, v0] = track[k - 1];
    const [t1, v1] = track[k];
    if (v1 >= 1 || t1 <= t0) continue;
    const from = v0 > 1 ? t0 + ((v0 - 1) / (v0 - v1)) * (t1 - t0) : t0;
    const last = out.at(-1);
    if (last && last[1] === from) last[1] = t1;
    else out.push([from, t1]);
  }
  return out;
}

/** One drawn minute: how strong the ring still is, the eye's jumps under it, and shaded, when it is out of sight. */
export function RunView({ ring, run }: { ring: Ring; run: Stare }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => RUN.left + (s / LENGTH_S) * (RUN.right - RUN.left);
  const y = (strength: number) => RUN.base - (strength / ring.strength) * (RUN.base - RUN.top);
  const spans = useMemo(() => hiddenSpans(run.track), [run]);
  const times = (v: number) => `${formatNumber(v, v % 1 === 0 ? 0 : 1, locale)}×`;
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.troxler.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {t("experiments.troxler.run.axis")}
      </text>
      {spans.map(([from, to]) => (
        <rect
          key={from}
          x={x(from)}
          y={RUN.top}
          width={x(to) - x(from)}
          height={RUN.base - RUN.top}
          fill={hue(1)}
          fillOpacity={0.25}
        />
      ))}
      <line x1={RUN.left} y1={RUN.base} x2={RUN.right} y2={RUN.base} stroke="currentColor" />
      <line x1={RUN.left} y1={y(1)} x2={RUN.right} y2={y(1)} stroke="currentColor" strokeDasharray="4 3" />
      <polyline
        points={run.track.map(([s, v]) => `${x(s).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {[1, ring.strength].map((v) => (
        <text key={v} x={RUN.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {times(v)}
        </text>
      ))}
      {run.jumps_s.map((s) => (
        <line
          key={s}
          x1={x(s)}
          y1={RUN.base + 3}
          x2={x(s)}
          y2={RUN.base + 11}
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
      <text x={RUN.left} y={RUN.base + 26} fontSize={11} className="fill-current">
        {t("experiments.troxler.run.jumps")}
      </text>
      {[0, 30, 60].map((s) => (
        <text
          key={s}
          x={x(s)}
          y={RUN.base + 44}
          fontSize={11}
          textAnchor={s === 0 ? "start" : s === LENGTH_S ? "end" : "middle"}
          className="fill-current"
        >
          {`${s} s`}
        </text>
      ))}
    </svg>
  );
}

/** Two edges side by side, 2.4 degrees of each. */
const EDGE = { width: 360, height: 176, panel: 160, gap: 24, left: 8, top: 34, base: 116, degrees: 2.4 } as const;
/** The sharp edge drawn beside the reader's, degrees. */
const SHARP_DEG = 0.1;

/** One edge before the jump (dashed) and after it (full), and the arrow of what changes at one place of the eye. */
function EdgePanel({ x0, edgeDeg, label }: { x0: number; edgeDeg: number; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const unit = EDGE.panel / EDGE.degrees;
  const y = (light: number) => EDGE.base - light * (EDGE.base - EDGE.top);
  const middle = x0 + EDGE.panel / 2;
  /** The edge's climb with its middle `at` degrees beside the panel's. */
  const climb = (at: number) => {
    const from = middle + (at - edgeDeg / 2) * unit;
    const to = middle + (at + edgeDeg / 2) * unit;
    return `M${x0},${y(0)}H${from.toFixed(1)}L${to.toFixed(1)},${y(1)}H${x0 + EDGE.panel}`;
  };
  const part = share(edgeDeg);
  return (
    <g>
      <text x={middle} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {label}
      </text>
      <path d={climb(JUMP_DEG / 2)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" />
      <path d={climb(-JUMP_DEG / 2)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <line
        x1={middle}
        y1={y(0.5 - part / 2)}
        x2={middle}
        y2={y(0.5 + part / 2)}
        stroke={hue(1)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <text x={middle} y={EDGE.base + 24} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.troxler.edge.part", { percent: formatNumber(100 * part, 0, locale) })}
      </text>
    </g>
  );
}

/** What the same small jump changes at a sharp edge and at the ring's own. */
export function EdgeView({ edgeDeg }: { edgeDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const e = (key: string, values?: Record<string, string>) => t(`experiments.troxler.edge.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${EDGE.width} ${EDGE.height}`}
      role="img"
      aria-label={t("experiments.troxler.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <EdgePanel x0={EDGE.left} edgeDeg={SHARP_DEG} label={e("sharp")} />
      <EdgePanel
        x0={EDGE.left + EDGE.panel + EDGE.gap}
        edgeDeg={edgeDeg}
        label={e("yours", { edge: formatNumber(edgeDeg, 2, locale) })}
      />
      <text x={EDGE.width / 2} y={EDGE.height - 12} fontSize={11} textAnchor="middle" className="fill-current">
        {e("comes_back")}
      </text>
    </svg>
  );
}

const WAIT = { width: 360, height: 226, left: 52, right: 346, top: 28, base: 178, least: 2, most: 1000 } as const;
const WAIT_STEPS = Array.from({ length: 100 }, (_, k) => 0.02 * (k + 1));
const WAIT_TICKS = [
  { s: 10, value: 10, unit: "s" },
  { s: 60, value: 1, unit: "min" },
  { s: 600, value: 10, unit: "min" },
] as const;

/** The average time until the ring is gone, for every width of its edge, on a logarithmic scale; the dot is the ring set. */
export function WaitChart({ ring }: { ring: Ring }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => WAIT.left + (deg / 2) * (WAIT.right - WAIT.left);
  const y = (s: number) => {
    const part = Math.log(Math.min(WAIT.most, s) / WAIT.least) / Math.log(WAIT.most / WAIT.least);
    return WAIT.base - part * (WAIT.base - WAIT.top);
  };
  const line = WAIT_STEPS.map((edge) => [edge, figures({ ...ring, edge_deg: edge }).expected_s] as const);
  const now = figures(ring);
  return (
    <svg
      viewBox={`0 0 ${WAIT.width} ${WAIT.height}`}
      role="img"
      aria-label={t("experiments.troxler.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {t("experiments.troxler.wait.axis")}
      </text>
      {WAIT_TICKS.map(({ s, value, unit }) => (
        <g key={s}>
          <line x1={WAIT.left} y1={y(s)} x2={WAIT.right} y2={y(s)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={WAIT.left - 5} y={y(s) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${value} ${unit}`}
          </text>
        </g>
      ))}
      <line x1={WAIT.left} y1={WAIT.base} x2={WAIT.right} y2={WAIT.base} stroke="currentColor" />
      {now.limit_deg < 2 && (
        <line
          x1={x(now.limit_deg)}
          y1={WAIT.top}
          x2={x(now.limit_deg)}
          y2={WAIT.base}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <polyline
        points={line.map(([edge, s]) => `${x(edge).toFixed(1)},${y(s).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <circle cx={x(ring.edge_deg)} cy={y(now.expected_s)} r={5} fill={hue(1)} />
      {[0, 1, 2].map((deg) => (
        <text
          key={deg}
          x={x(deg)}
          y={WAIT.base + 15}
          fontSize={11}
          textAnchor={deg === 2 ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text
        x={(WAIT.left + WAIT.right) / 2}
        y={WAIT.base + 35}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.troxler.wait.edge")}
      </text>
    </svg>
  );
}
