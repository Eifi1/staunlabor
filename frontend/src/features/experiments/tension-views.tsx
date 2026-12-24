/**
 * The drawings of the ring the water holds: `SceneView` (a cut through the
 * ring's wire, the film on both sides of it), `PullChart` (the film's pull over
 * the ring's height) and `TrickView` (the pull over the thin-ring rule's, the
 * real ring against two straight edges).
 *
 * Apart from `tension-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tension-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/tension.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { edgeShare, type Profile, type Ring, type TensionFigures } from "./simulate/tension";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: 400 wide for seven capillary lengths; from one under the level to 2.6 over it. */
const SCENE = { width: 400, span: 7, below: 1, above: 2.6 };
const SCENE_H = Math.round((SCENE.width * (SCENE.below + SCENE.above)) / SCENE.span);
const FILM_HUE = 0;
const EDGE_HUE = 1;
const MARK_HUE = 2;
/** The wire's least radius drawn, px: a thin wire stays visible. */
const LEAST_WIRE_PX = 2.5;

/** Where the scene's window starts, m: at the axis for a small ring, else 3.5 capillary lengths inside the wire. */
function windowStart(ring: Ring, a: number): number {
  return Math.max(0, ring.radius_m - (SCENE.span / 2) * a);
}

/** The wetted underside of the wire, from where the inner surface leaves it round the bottom to the outer's. */
function wetArc(ring: Ring, height: number, profile: Profile): [number, number][] {
  const from = profile.inner_theta;
  const to = profile.outer_theta + 2 * Math.PI;
  return Array.from({ length: 25 }, (_, k) => {
    const t = from + ((to - from) * k) / 24;
    return [ring.radius_m + ring.wire_m * Math.cos(t), height + ring.wire_m * Math.sin(t)];
  });
}

/**
 * A cut through the ring's wire, the ring's middle to the left: the liquid
 * below its two surfaces, the inner one rising from the middle, the outer one
 * from the level far out, both meeting the wire; the wire on its hanger to the
 * balance, the level dashed and the ring's height beside it. Torn, the level is
 * flat again and the wire hangs free. The balance reads the ring's weight and the film's pull.
 */
export function SceneView({
  ring,
  figures,
  height,
  profile,
  reading,
}: {
  ring: Ring;
  figures: TensionFigures;
  height: number;
  profile: Profile | null;
  reading: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = figures.capillary_m;
  const x0 = windowStart(ring, a);
  const k = SCENE.width / (SCENE.span * a);
  const px = (x: number) => (x - x0) * k;
  const py = (z: number) => (SCENE.above * a - z) * k;
  const level = py(0);
  const bottom = SCENE_H + 2;
  const right = SCENE.width + 2;
  const flat: [number, number][] = [
    [x0 - a, 0],
    [x0 + (SCENE.span + 1) * a, 0],
  ];
  const surface = profile
    ? [...profile.inner, ...wetArc(ring, height, profile), ...profile.outer, [x0 + (SCENE.span + 1) * a, 0]]
    : flat;
  const liquid = [
    `${px(surface[0][0]).toFixed(1)},${bottom}`,
    ...surface.map(([x, z]) => `${px(x).toFixed(1)},${py(z).toFixed(1)}`),
    `${right},${bottom}`,
  ].join(" ");
  const wx = px(ring.radius_m);
  const wy = py(height);
  const wr = Math.max(ring.wire_m * k, LEAST_WIRE_PX);
  const mm = (m: number, d: number) => formatNumber(m * 1000, d, locale);
  // The height's mark beside the wire, out over the outer surface, kept inside the frame.
  const dim = Math.min(wx + 2.2 * a * k, SCENE.width - 44);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE_H}`}
      role="img"
      aria-label={t("experiments.tension.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={liquid} fill={hue(FILM_HUE)} fillOpacity={0.28} stroke={hue(FILM_HUE)} strokeWidth={1.5} />
      <line
        x1={0}
        y1={level}
        x2={SCENE.width}
        y2={level}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <line x1={wx} y1={0} x2={wx} y2={wy - wr} stroke="currentColor" strokeWidth={1} />
      <circle cx={wx} cy={wy} r={wr} fill="#9ca3af" stroke="currentColor" strokeWidth={1} />
      <line x1={dim} y1={level} x2={dim} y2={wy} stroke={hue(MARK_HUE)} strokeWidth={1.2} />
      <line x1={dim - 4} y1={wy} x2={dim + 4} y2={wy} stroke={hue(MARK_HUE)} strokeWidth={1.2} />
      <text x={dim + 5} y={(level + wy) / 2 + 3} fontSize={10} fill={hue(MARK_HUE)}>
        {`${mm(height, 2)} mm`}
      </text>
      <text x={wx + 6} y={12} fontSize={10} className="fill-current">
        {t("experiments.tension.scene.balance", { pull: formatNumber(reading * 1000, 2, locale) })}
      </text>
      <text x={4} y={SCENE_H - 6} fontSize={9} className="fill-current">
        {x0 > 0
          ? t("experiments.tension.scene.middle_away", { mm: mm(ring.radius_m, 1) })
          : t("experiments.tension.scene.middle")}
      </text>
      {!profile && height > 0 && (
        <text x={wx} y={wy - wr - 6} fontSize={10} textAnchor="middle" fill={hue(MARK_HUE)}>
          {t("experiments.tension.scene.torn")}
        </text>
      )}
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 400, height: 220, left: 46, right: 388, top: 18, base: 186 };

/** About five round ticks from `low` to `high`. */
function ticks(low: number, high: number): number[] {
  const raw = (high - low) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const out: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high + 1e-12; v += step) out.push(v);
  return out;
}

/**
 * The film's pull over the ring's height (the curve, from its start a wire's
 * radius under the level to the tear, marked ✕), two straight edges' pull
 * dashed beside it, the thin-ring rule's 4π·R·γ dotted, the greatest pull and
 * the ring now as dots.
 */
export function PullChart({
  curve,
  figures,
  height,
  pull,
}: {
  curve: [number, number, number][];
  figures: TensionFigures;
  height: number;
  pull: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const low = curve[0][0];
  const high = Math.max(figures.tear_m, 2 * figures.capillary_m) * 1.04;
  const most = Math.max(figures.greatest_n, figures.ideal_n) * 1.12;
  const least = Math.min(0, curve[0][1]);
  const x = (h: number) => CHART.left + ((h - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (f: number) => CHART.base - ((f - least) / (most - least)) * (CHART.base - CHART.top);
  const line = (i: 1 | 2) => curve.map((p) => `${x(p[0]).toFixed(1)},${y(p[i]).toFixed(1)}`).join(" ");
  const mn = (f: number) => formatNumber(f * 1000, 2, locale);
  const tear = curve[curve.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tension.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks(low * 1000, high * 1000).map((v) => (
        <text key={v} x={x(v / 1000)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {ticks(least * 1000, most * 1000).map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v / 1000) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={y(figures.ideal_n)}
        x2={CHART.right}
        y2={y(figures.ideal_n)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="1 3"
      />
      {/* At the left, over the dotted line: the curves are low there, at the right they cross it. */}
      <text x={CHART.left + 4} y={y(figures.ideal_n) - 4} fontSize={9} className="fill-current">
        {t("experiments.tension.chart.ideal", { pull: mn(figures.ideal_n) })}
      </text>
      <polyline points={line(2)} fill="none" stroke={hue(EDGE_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      <polyline points={line(1)} fill="none" stroke={hue(FILM_HUE)} strokeWidth={2.2} />
      <circle cx={x(figures.greatest_m)} cy={y(figures.greatest_n)} r={3.5} fill={hue(MARK_HUE)} />
      <text
        x={x(figures.greatest_m)}
        y={y(figures.greatest_n) - 7}
        fontSize={9}
        textAnchor="middle"
        fill={hue(MARK_HUE)}
      >
        {t("experiments.tension.chart.greatest", { pull: mn(figures.greatest_n) })}
      </text>
      <text x={x(tear[0])} y={y(tear[1]) + 4} fontSize={12} textAnchor="middle" fill={hue(MARK_HUE)}>
        ✕
      </text>
      <circle cx={x(height)} cy={y(pull)} r={4.5} fill={hue(FILM_HUE)} stroke="white" strokeWidth={1} />
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tension.chart.axis_h")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.tension.chart.axis_f")}
      </text>
    </svg>
  );
}

/** The trick's ends: the height in capillary lengths and the pull over the rule's. */
const TRICK_H = 2.3;
const TRICK_F = 1.25;

/**
 * The pull over the thin-ring rule's 4π·R·γ against the ring's height in
 * capillary lengths: two straight edges (dashed), most at √2 and gone at 2,
 * and the page's ring (solid), which pulls more and tears lower.
 */
export function TrickView({ curve, figures }: { curve: [number, number, number][]; figures: TensionFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = figures.capillary_m;
  const x = (h: number) => CHART.left + (Math.max(0, h) / TRICK_H) * (CHART.right - CHART.left);
  const y = (f: number) => CHART.base - (Math.max(0, f) / TRICK_F) * (CHART.base - CHART.top);
  const edges = Array.from({ length: 81 }, (_, k) => (2 * k) / 80)
    .map((h) => `${x(h).toFixed(1)},${y(edgeShare(h)).toFixed(1)}`)
    .join(" ");
  const real = curve
    .filter(([h]) => h >= 0)
    .map(([h, f]) => `${x(h / a).toFixed(1)},${y(f / figures.ideal_n).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tension.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 0.5, 1, Math.SQRT2, 2].map((h) => (
        <text key={h} x={x(h)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {h === Math.SQRT2 ? "√2" : formatNumber(h, 1, locale)}
        </text>
      ))}
      {[0, 0.5, 1].map((f) => (
        <text key={f} x={CHART.left - 4} y={y(f) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(f, 1, locale)}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={y(1)}
        x2={CHART.right}
        y2={y(1)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="1 3"
      />
      <polyline points={edges} fill="none" stroke={hue(EDGE_HUE)} strokeWidth={1.8} strokeDasharray="5 4" />
      <polyline points={real} fill="none" stroke={hue(FILM_HUE)} strokeWidth={2.2} />
      <text x={x(0.15)} y={y(1.12)} fontSize={9} fill={hue(FILM_HUE)}>
        {t("experiments.tension.trick.ring", { f: formatNumber(figures.greatest_n / figures.ideal_n, 3, locale) })}
      </text>
      <text x={x(0.8)} y={y(0.2)} fontSize={9} fill={hue(EDGE_HUE)}>
        {t("experiments.tension.trick.edges")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tension.trick.axis_h")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.tension.trick.axis_f")}
      </text>
    </svg>
  );
}
