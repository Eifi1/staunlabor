/**
 * The text and the charts of the bicycle exhibit's page: `BicycleModel`,
 * `BicycleComputed`, `BicycleTrick`, `BicycleBuild`, and `EigenChart`, the
 * roots' real parts against the speed, which the play card shows.
 *
 * Apart from `bicycle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bicycle-views.tsx` the
 * drawing. Every number here is the port's (`simulate/bicycle.ts`), held to
 * the engine by `simulate.test.ts`.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, Switch, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { modes, run, SPEED_MAX_M_S, spinCoefficients, stable, stableBand, type Bicycle } from "./simulate/bicycle";

const WEAVE_HUE = 0;
const CAPSIZE_HUE = 4;
const CASTERING_HUE = 2;
const BAND_HUE = 1;
const LEAN_HUE = 2;
const STEER_HUE = 4;

/** The chart's speeds, m/s apart, and the real parts it shows, 1/s: the
 *  paper's Figure 3 window; the castering leaves it below at the high speeds. */
const CHART_STEP_M_S = 0.05;
const RATE_LIMIT = 10;

/** The trick's run after the push, s: long enough for the slowest motion at the page's start. */
const TRICK_S = 8;

/** The trail slider's ends, m: behind and ahead of the steer axis. */
const TRAIL = { min: -0.1, max: 0.2 };

export function BicycleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bicycle.model.${key}`);
  const s = (key: string) => t(`experiments.bicycle.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\mathbf M\,\ddot{\mathbf q} + v\,\mathbf C_1\,\dot{\mathbf q} + \left(g\,\mathbf K_0 + v^2\,\mathbf K_2\right)\mathbf q = 0, \qquad \mathbf q = \begin{pmatrix}\varphi\\ \delta\end{pmatrix}`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\mathbf M`, meaning: s("m"), unit: "kg·m²" },
          { tex: String.raw`\mathbf C_1`, meaning: s("c1"), unit: "kg·m" },
          { tex: String.raw`\mathbf K_0`, meaning: s("k0"), unit: "kg·m" },
          { tex: String.raw`\mathbf K_2`, meaning: s("k2"), unit: "kg" },
        ]}
      />
      <p>{m("eigen")}</p>
      <Equation
        tex={String.raw`\mathbf q = \mathbf q_0\,e^{\lambda t} \;\Rightarrow\; \det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0`}
        reads={m("characteristic")}
        symbols={[
          { tex: String.raw`\mathbf q_0`, meaning: s("q0"), unit: "rad" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("modes")}</p>
      <Equation
        tex={String.raw`\tau = \frac{1}{\left|\max \operatorname{Re}\lambda\right|}`}
        reads={m("time")}
        symbols={[{ tex: String.raw`\tau`, meaning: s("tau"), unit: "s" }]}
      />
      <p>{m("spin_intro")}</p>
      <Equation
        tex={String.raw`S_R = \frac{I_{Ryy}}{r_R}, \qquad S_F = \frac{I_{Fyy}}{r_F}`}
        reads={m("spin")}
        symbols={[
          { tex: "S_R, S_F", meaning: s("s"), unit: "kg·m" },
          { tex: "I_{Ryy}, I_{Fyy}", meaning: s("i_axle"), unit: "kg·m²" },
          { tex: "r_R, r_F", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("skate")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function BicycleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bicycle.computed.${key}`);
  const s = (key: string) => t(`experiments.bicycle.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot\psi = \frac{v\,\delta + c\,\dot\delta}{w}\,\cos\lambda_s, \qquad \dot x = v\cos\psi, \qquad \dot y = v\sin\psi`}
        reads={c("track")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: String.raw`\lambda_s`, meaning: s("lambda_s"), unit: "rad" },
          { tex: "x, y", meaning: s("xy"), unit: "m" },
        ]}
      />
      <p>{c("roots")}</p>
      <Equation
        tex={String.raw`a_4\lambda^4 + a_3\lambda^3 + a_2\lambda^2 + a_1\lambda + a_0 = 0: \quad a_3,\,a_1,\,a_0 > 0, \quad a_3 a_2 a_1 - a_3^2 a_0 - a_1^2 a_4 > 0`}
        reads={c("routh")}
        symbols={[{ tex: "a_0 \\dots a_4", meaning: s("a"), unit: "–" }]}
      />
    </>
  );
}

interface EigenRow {
  v: number;
  weave?: number;
  weave_low?: number;
  capsize?: number;
  castering?: number;
  band_up?: number;
  band_down?: number;
}

/** Within the chart's window, or a hole. */
const shown = (rate: number) => (Math.abs(rate) <= RATE_LIMIT ? rate : undefined);

function eigenRows(b: Bicycle): EigenRow[] {
  const edges = stableBand(b).flat();
  const speeds = Array.from({ length: Math.round(SPEED_MAX_M_S / CHART_STEP_M_S) + 1 }, (_, i) => i * CHART_STEP_M_S);
  // Each band's edges as rows of their own, shaded, so the shading starts
  // where the band does; elsewhere Routh and Hurwitz say whether to shade.
  return [...speeds, ...edges]
    .sort((p, q) => p - q)
    .map((v) => {
      const m = modes(b, v);
      const shaded = edges.includes(v) || stable(b, v);
      return {
        v,
        weave: shown(m.weave[0]),
        weave_low: shown(m.weave[1]),
        capsize: shown(m.capsize),
        castering: shown(m.castering),
        band_up: shaded ? RATE_LIMIT : undefined,
        band_down: shaded ? -RATE_LIMIT : undefined,
      };
    });
}

/** The four roots' real parts against the speed, the band where all are below
 *  naught shaded, and the page's speed marked. */
export function EigenChart({ b, speed }: { b: Bicycle; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bicycle.chart.${key}`);
  const rows = useMemo(() => eigenRows(b), [b]);
  const here = modes(b, speed);
  const band = { color: hue(BAND_HUE), type: "area" as const, fillOpacity: 0.18, strokeWidth: 0, activeDot: false };
  const series = [
    { key: "weave", label: c("weave"), color: hue(WEAVE_HUE) },
    { key: "weave_low", label: c("weave"), color: hue(WEAVE_HUE) },
    { key: "capsize", label: c("capsize"), color: hue(CAPSIZE_HUE) },
    { key: "castering", label: c("castering"), color: hue(CASTERING_HUE) },
    { key: "band_up", label: c("band"), ...band },
    { key: "band_down", label: c("band"), ...band },
  ];
  return (
    <figure className="space-y-2">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${c("rate")} (1/s)`,
            domain: [-RATE_LIMIT, RATE_LIMIT],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "v", title: `${c("speed")} (m/s)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => `${formatNumber(v, 2, locale)} 1/s`}
        references={[{ axis: "x", value: speed, label: c("here") }]}
        markers={[{ x: speed, y: Math.max(-RATE_LIMIT, Math.max(here.weave[0], here.capsize)) }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries([series[0], series[2], series[3], series[4]])} />
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
}

/** The trick: it steers into its lean. The lean and the steer after the push
 *  at the page's speed. */
export function BicycleTrick({ b, speed }: { b: Bicycle; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.bicycle.trick.${key}`);
  const rows = useMemo(() => {
    const r = run(b, speed, TRICK_S);
    return r.t.map((time, i) => ({ t: time, lean: r.lean_deg[i], steer: r.steer_deg[i] }));
  }, [b, speed]);
  const series = [
    { key: "lean", label: k("lean"), color: hue(LEAN_HUE) },
    { key: "steer", label: k("steer"), color: hue(STEER_HUE) },
  ];
  return (
    <>
      <p>{k("intro")}</p>
      <figure className="space-y-2">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[{ id: "y", title: `${k("angle")} (°)`, format: (v) => formatNumber(v, 0, locale) }]}
          x={{ key: "t", title: `${k("time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
          valueFormat={(v) => `${formatNumber(v, 1, locale)}°`}
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.bicycle.trick.caption", { speed: formatNumber(speed, 1, locale) })}
        </figcaption>
      </figure>
      <p>{k("gyro")}</p>
    </>
  );
}

/** "Change the exhibit": the wheels' spin and the trail, and what they do to the band. */
export function BicycleBuild({
  b,
  spin,
  trail,
  onSpin,
  onTrail,
}: {
  b: Bicycle;
  spin: boolean;
  trail: number;
  onSpin: (on: boolean) => void;
  onTrail: (trailM: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.bicycle.change.${key}`);
  const [sR, sF] = spinCoefficients(b);
  const band = stableBand(b);
  // The band as words: from–to, open at the slider's end, or none.
  const words =
    band.length === 0
      ? t("experiments.bicycle.band.none")
      : band
          .map(([lo, hi]) =>
            hi >= SPEED_MAX_M_S
              ? t("experiments.bicycle.band.from", { from: formatNumber(lo, 2, locale) })
              : t("experiments.bicycle.band.between", {
                  from: formatNumber(lo, 2, locale),
                  to: formatNumber(hi, 2, locale),
                }),
          )
          .join("; ");
  const tiles: Tile[] = [
    { key: "s_r", label: c("s_r"), value: sR, digits: 2, unit: "kg·m" },
    { key: "s_f", label: c("s_f"), value: sF, digits: 2, unit: "kg·m" },
  ];
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Switch label={c("spin")} description={c("spin_hint")} checked={spin} onCheckedChange={onSpin} />
        <SliderField
          label={c("trail")}
          unit="cm"
          value={trail * 100}
          min={TRAIL.min * 100}
          max={TRAIL.max * 100}
          step={0.5}
          digits={1}
          hint={c("trail_hint")}
          onChange={(v) => onTrail(Math.min(TRAIL.max, Math.max(TRAIL.min, v / 100)))}
        />
      </div>
      <p className="mt-4 text-sm font-medium text-primary" role="status">
        {t("experiments.bicycle.change.band", { band: words })}
      </p>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}
