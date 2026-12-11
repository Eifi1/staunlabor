/**
 * The text below the rocket exhibit's play: `RocketBuild`, `RocketModel`, `RocketComputed`, `RocketTrick`.
 *
 * Apart from `rocket-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rocket-views.tsx` the drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { HUE } from "./rocket-views";
import { MOST_FILL, figures, idealDv, mostFill, tsiolkovsky, type Rocket } from "./simulate/rocket";

/** The charts against the fill: every 2.5 % of the bottle, some 80 launches
 *  for the height's two lines, 39 pushes for the trick's. */
export const CHART_FILLS = Array.from({ length: 39 }, (_, k) => Math.min(MOST_FILL, k * 0.025));

export function RocketBuild({ rocket, onRocket }: { rocket: Rocket; onRocket: (next: Rocket) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.rocket.change.${key}`);
  const shown = useMemo(() => figures(rocket), [rocket]);
  const widestMm = Math.min(22, (rocket.diameter_m * 1000) / 3);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("volume")}
          unit="l"
          value={rocket.volume_m3 * 1000}
          min={0.5}
          max={2}
          step={0.1}
          digits={1}
          hint={c("volume_hint")}
          onChange={(v) => onRocket({ ...rocket, volume_m3: Math.min(2, Math.max(0.5, v)) / 1000 })}
        />
        <SliderField
          label={c("nozzle")}
          unit="mm"
          value={rocket.nozzle_m * 1000}
          min={4}
          max={widestMm}
          step={0.5}
          digits={1}
          hint={c("nozzle_hint")}
          onChange={(v) => onRocket({ ...rocket, nozzle_m: Math.min(widestMm, Math.max(4, v)) / 1000 })}
        />
        <SliderField
          label={c("dry")}
          unit="g"
          value={rocket.dry_kg * 1000}
          min={20}
          max={300}
          step={5}
          digits={0}
          hint={c("dry_hint")}
          onChange={(v) => onRocket({ ...rocket, dry_kg: Math.min(300, Math.max(20, v)) / 1000 })}
        />
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={rocket.diameter_m * 100}
          min={6}
          max={12}
          step={0.5}
          digits={1}
          hint={c("diameter_hint")}
          onChange={(v) => {
            const diameter = Math.min(12, Math.max(6, v)) / 100;
            onRocket({ ...rocket, diameter_m: diameter, nozzle_m: Math.min(rocket.nozzle_m, diameter / 3) });
          }}
        />
        <SliderField
          label={c("drag")}
          unit=""
          value={rocket.drag}
          min={0}
          max={1.2}
          step={0.05}
          digits={2}
          hint={c("drag_hint")}
          onChange={(v) => onRocket({ ...rocket, drag: Math.min(1.2, Math.max(0, v)) })}
        />
        <SliderField
          label={c("exponent")}
          unit=""
          value={rocket.exponent}
          min={1}
          max={1.4}
          step={0.01}
          digits={2}
          hint={c("exponent_hint")}
          onChange={(v) => onRocket({ ...rocket, exponent: Math.min(1.4, Math.max(1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "jet", label: t("experiments.rocket.figures.jet"), value: shown.jet_m_s, digits: 1, unit: "m/s" },
          { key: "thrust", label: t("experiments.rocket.figures.thrust"), value: shown.thrust_n, digits: 0, unit: "N" },
          { key: "burn", label: t("experiments.rocket.figures.burn"), value: shown.burn_s, digits: 3, unit: "s" },
          {
            key: "burnout",
            label: t("experiments.rocket.figures.burnout"),
            value: shown.burnout_m_s,
            digits: 1,
            unit: "m/s",
          },
          { key: "top", label: t("experiments.rocket.figures.top"), value: shown.top_m_s, digits: 1, unit: "m/s" },
          { key: "apogee", label: t("experiments.rocket.figures.apogee"), value: shown.apogee_m, digits: 1, unit: "m" },
          { key: "flight", label: t("experiments.rocket.figures.flight"), value: shown.flight_s, digits: 1, unit: "s" },
          {
            key: "most",
            label: t("experiments.rocket.figures.most"),
            value: shown.most_fill * 100,
            digits: 0,
            unit: "%",
          },
        ]}
      />
      {!shown.drains && (
        <p className="text-sm text-secondary" role="status">
          {t("experiments.rocket.change.spent", {
            left: formatNumber(shown.water_left_kg * 1000, 0, locale),
          })}
        </p>
      )}
    </WidgetCard>
  );
}

export function RocketModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rocket.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rocket.model.intro")}</p>
      <Equation
        tex={String.raw`u = \sqrt{\frac{2\,(p - p_a)}{\rho}}`}
        reads={t("experiments.rocket.model.jet")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_a", meaning: s("pa"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`p\,V^{\,n} = p_0\,V_0^{\,n}`}
        reads={t("experiments.rocket.model.adiabatic")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "p_0, V_0", meaning: s("start"), unit: "Pa, m³" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`F = \rho\,A\,u^2 = 2\,A\,(p - p_a)`}
        reads={t("experiments.rocket.model.thrust")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{t("experiments.rocket.model.numbers")}</p>
      <Equation
        tex={String.raw`\Delta v = u\,\ln\frac{m_0}{m_1} \quad\longrightarrow\quad \Delta v = \int_{m_1}^{m_0} u\,\frac{dm}{m}`}
        reads={t("experiments.rocket.model.rocket")}
        symbols={[
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "m_0, m_1", meaning: s("masses"), unit: "kg" },
        ]}
      />
      <p>{t("experiments.rocket.model.limit")}</p>
    </>
  );
}

export function RocketComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rocket.computed.${key}`);
  const s = (key: string) => t(`experiments.rocket.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{dV}{dt} = A\,u, \qquad \frac{dy}{dt} = v, \qquad m\,\frac{dv}{dt} = \rho\,A\,u^2 - m\,g - \tfrac12\,\rho_L\,C_d\,A_R\,v\,|v|`}
        reads={c("water")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho_L`, meaning: s("rho_air"), unit: "kg/m³" },
          { tex: "C_d", meaning: s("cd") },
          { tex: "A_R", meaning: s("AR"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\dot m = A\,\rho^*\,c^*, \qquad F = \dot m\,c^* + (p^* - p_a)\,A, \qquad p^* = p\left(\frac{2}{\gamma + 1}\right)^{\gamma/(\gamma - 1)}`}
        reads={c("air")}
        symbols={[
          { tex: String.raw`\dot m`, meaning: s("mdot"), unit: "kg/s" },
          { tex: String.raw`p^*, \rho^*, c^*`, meaning: s("star"), unit: "Pa, kg/m³, m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <Equation
        tex={String.raw`h_c = \frac{1}{2\psi}\,\ln\!\left(1 + \frac{\psi\,v_b^2}{g}\right), \qquad \psi = \frac{\rho_L\,C_d\,A_R}{2\,M}`}
        reads={c("coast")}
        symbols={[
          { tex: "h_c", meaning: s("hc"), unit: "m" },
          { tex: "v_b", meaning: s("vb"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "1/m" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RocketTrick({ build }: { build: Rocket }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const flown = useDeferredValue(build);
  const rows = useMemo(
    () =>
      CHART_FILLS.map((fill) => {
        const rocket = { ...flown, fill };
        const [first, last] = tsiolkovsky(rocket);
        return { fill: fill * 100, ideal: idealDv(rocket), first, last };
      }),
    [flown],
  );
  const most = mostFill(flown);
  const series = [
    { key: "ideal", label: t("experiments.rocket.chart.ideal"), color: hue(HUE.ideal) },
    { key: "first", label: t("experiments.rocket.chart.first"), color: hue(HUE.first), dashed: true },
    { key: "last", label: t("experiments.rocket.chart.last"), color: hue(HUE.last), dashed: true },
  ];
  return (
    <>
      <p>{t("experiments.rocket.sweet.why")}</p>
      <p>{t("experiments.rocket.sweet.water")}</p>
      <Equation
        tex={String.raw`f_{\max} = 1 - \left(\frac{p_a}{p_0}\right)^{1/n}`}
        reads={t("experiments.rocket.sweet.most")}
        symbols={[{ tex: String.raw`f_{\max}`, meaning: t("experiments.rocket.symbols.fmax") }]}
      />
      <p>{t("experiments.rocket.sweet.pulse")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.rocket.chart.dv")} (m/s)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "fill",
            title: `${t("experiments.rocket.chart.fill")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[
            {
              axis: "x",
              value: most * 100,
              label: t("experiments.rocket.chart.most", { fill: formatNumber(most * 100, 0, locale) }),
            },
          ]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-caption text-muted">{t("experiments.rocket.chart.trick_caption")}</figcaption>
      </figure>
    </>
  );
}
