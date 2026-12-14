/**
 * The text and the chart of the dancing hose's page: `HoseModel`,
 * `HoseComputed`, `HoseTrick` (how fast a swing dies away or grows against
 * the flow) and `HoseBuild`, the hose's length and gravity.
 *
 * Apart from `hose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hose-views.tsx` the
 * drawings. Every number here is the port's (`simulate/hose.ts`), held to the
 * engine by `simulate.test.ts`.
 */

import { useTranslation } from "react-i18next";
import { StaticLegend, Switch, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import {
  gravityParameter,
  growth,
  LENGTH_MAX_M,
  LENGTH_MIN_M,
  massRatio,
  timeScalePerS,
  uPerMS,
  waterKgM,
  type Hose,
  type Pair,
} from "./simulate/hose";

const RATE_HUE = 4;

export function HoseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hose.model.${key}`);
  const s = (key: string) => t(`experiments.hose.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\eta'''' + \left[u^2 - \gamma\,(1 - \xi)\right]\eta'' + 2\sqrt{\beta}\,u\,\dot\eta' + \gamma\,\eta' + \ddot\eta = 0`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "–" },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "–" },
          { tex: String.raw`{}', \dot{}`, meaning: s("primes"), unit: "–" },
          { tex: "u", meaning: s("u"), unit: "–" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "–" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "–" },
        ]}
      />
      <p>{m("numbers_intro")}</p>
      <Equation
        tex={String.raw`u = \sqrt{\frac{M}{EI}}\,U L, \qquad \beta = \frac{M}{M + m}, \qquad \gamma = \frac{(M + m)\,g\,L^3}{EI}, \qquad \tau = \sqrt{\frac{EI}{M + m}}\,\frac{t}{L^2}`}
        reads={m("numbers")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg/m" },
          { tex: "m", meaning: s("m"), unit: "kg/m" },
          { tex: "EI", meaning: s("EI"), unit: "N·m²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "–" },
        ]}
      />
      <p>{m("hose")}</p>
      <p>{m("push_intro")}</p>
      <Equation
        tex={String.raw`F = \rho\,A\,U^2 = \frac{\rho\,Q^2}{A}`}
        reads={m("push")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
        ]}
      />
      <p>{m("omega_intro")}</p>
      <Equation
        tex={String.raw`\eta = \hat\eta(\xi)\,e^{i\omega\tau}, \qquad \operatorname{Im}\omega_j(u_\mathrm{cr}) = 0`}
        reads={m("omega")}
        symbols={[
          { tex: String.raw`\hat\eta`, meaning: s("eta_hat"), unit: "–" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "–" },
          { tex: String.raw`u_\mathrm{cr}`, meaning: s("u_cr"), unit: "–" },
        ]}
      />
      <p>{m("found")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function HoseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hose.computed.${key}`);
  const s = (key: string) => t(`experiments.hose.symbols.${key}`);
  return (
    <>
      <p>{c("galerkin_intro")}</p>
      <Equation
        tex={String.raw`\varphi_j = \cosh\lambda_j\xi - \cos\lambda_j\xi - \sigma_j\left(\sinh\lambda_j\xi - \sin\lambda_j\xi\right), \qquad 1 + \cos\lambda_j\,\cosh\lambda_j = 0`}
        reads={c("modes")}
        symbols={[
          { tex: String.raw`\varphi_j`, meaning: s("phi"), unit: "–" },
          { tex: String.raw`\lambda_j`, meaning: s("lambda"), unit: "–" },
          { tex: String.raw`\sigma_j`, meaning: s("sigma"), unit: "–" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = \sum_{j=1}^{8}\varphi_j(\xi)\,q_j(\tau): \quad \ddot{\mathbf q} + 2\sqrt{\beta}\,u\,\mathbf B\,\dot{\mathbf q} + \left[\boldsymbol\Lambda + (u^2 - \gamma)\,\mathbf C + \gamma\,\mathbf D + \gamma\,\mathbf B\right]\mathbf q = 0`}
        reads={c("galerkin")}
        symbols={[
          { tex: String.raw`q_j`, meaning: s("q"), unit: "–" },
          { tex: String.raw`\mathbf B, \mathbf C, \mathbf D`, meaning: s("bcd"), unit: "–" },
          { tex: String.raw`\boldsymbol\Lambda`, meaning: s("Lambda"), unit: "–" },
        ]}
      />
      <p>{c("roots_intro")}</p>
      <Equation
        tex={String.raw`\det\!\left(s^2\,\mathbf I + 2\sqrt{\beta}\,u\,s\,\mathbf B + \mathbf K\right) = 0, \qquad \omega = -i\,s`}
        reads={c("roots")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "–" },
          { tex: String.raw`\mathbf K`, meaning: s("K"), unit: "–" },
          { tex: String.raw`\mathbf I`, meaning: s("I"), unit: "–" },
        ]}
      />
      <p>{c("loop")}</p>
    </>
  );
}

/** The trick: a little water calms the hose, more lets it whip. How fast the
 *  slowest swing dies away (below naught) or the fastest grows (above),
 *  against the flow, from the page's roots. */
export function HoseTrick({
  hose,
  flows,
  rows,
  flow,
  critical,
}: {
  hose: Hose;
  flows: readonly number[];
  rows: readonly Pair[][];
  flow: number;
  critical: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.hose.trick.${key}`);
  const scale = timeScalePerS(hose);
  const data = flows.map((q, i) => ({ q, rate: growth(rows[i]) * scale }));
  const series = [{ key: "rate", label: k("rate"), color: hue(RATE_HUE) }];
  const references = [
    { axis: "y" as const, value: 0 },
    { axis: "x" as const, value: flow, label: k("here") },
    ...(critical === null ? [] : [{ axis: "x" as const, value: critical, label: k("crossing") }]),
  ];
  return (
    <>
      <p>{k("intro")}</p>
      <figure className="space-y-2">
        <SeriesChart
          rows={data}
          series={series}
          axes={[{ id: "y", title: `${k("rate")} (1/s)`, format: (v) => formatNumber(v, 0, locale) }]}
          x={{ key: "q", title: `${k("flow")} (L/min)`, format: (v) => formatNumber(v, 0, locale) }}
          valueFormat={(v) => `${formatNumber(v, 2, locale)} 1/s`}
          references={references}
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">{k("caption")}</figcaption>
      </figure>
      <p>{k("coriolis")}</p>
      <p>{k("follower")}</p>
    </>
  );
}

/** "Change the exhibit": the hose's length and gravity, and its numbers. */
export function HoseBuild({
  hose,
  gravity,
  critical,
  onLength,
  onGravity,
}: {
  hose: Hose;
  gravity: boolean;
  critical: number | null;
  onLength: (lengthM: number) => void;
  onGravity: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.hose.change.${key}`);
  const tiles: Tile[] = [
    { key: "beta", label: "β", value: massRatio(hose), digits: 2 },
    { key: "gamma", label: "γ", value: gravityParameter(hose), digits: 1 },
    { key: "u_per", label: c("u_per"), value: uPerMS(hose), digits: 2, unit: "s/m" },
    { key: "water", label: c("water"), value: waterKgM(hose), digits: 3, unit: "kg/m" },
    { key: "wall", label: c("wall"), value: hose.mass_kg_m, digits: 3, unit: "kg/m" },
    { key: "stiffness", label: "EI", value: hose.stiffness_n_m2, digits: 4, unit: "N·m²" },
  ];
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("length")}
          unit="m"
          value={hose.length_m}
          min={LENGTH_MIN_M}
          max={LENGTH_MAX_M}
          step={0.01}
          digits={2}
          hint={c("length_hint")}
          onChange={(v) => onLength(Math.min(LENGTH_MAX_M, Math.max(LENGTH_MIN_M, v)))}
        />
        <Switch label={c("gravity")} description={c("gravity_hint")} checked={gravity} onCheckedChange={onGravity} />
      </div>
      <p className="mt-4 text-sm font-medium text-primary" role="status">
        {critical === null
          ? c("never")
          : t("experiments.hose.change.whips_from", { flow: formatNumber(critical, 0, locale) })}
      </p>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}
