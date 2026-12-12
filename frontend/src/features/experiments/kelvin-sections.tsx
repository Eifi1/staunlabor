/**
 * The text below the kelvin exhibit's play: `KelvinModel`, `KelvinComputed`, `KelvinTrick`.
 *
 * Apart from `kelvin-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kelvin-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { VOLTAGE_HUE } from "./kelvin-views";
import { REMAINDER_V, advance, betweenV, figures, start, type Dropper } from "./simulate/kelvin";
import { Equation } from "@eifi1/ui-kit/math";

const CHART_POINTS = 601;
/** The trick's chart: the first spark and this many after it, at most this long. */
const CHART_SPARKS = 3;
const CHART_MAX_S = 120;

export function KelvinModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.kelvin.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.kelvin.model.intro")}</p>
      <Equation
        tex={String.raw`q = -c\,V_\mathrm{Ring}`}
        reads={t("experiments.kelvin.model.drop")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "c", meaning: s("c"), unit: "F" },
          { tex: String.raw`V_\mathrm{Ring}`, meaning: s("ring"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`C\,\frac{dV_L}{dt} = -n\,c\,V_R, \qquad C\,\frac{dV_R}{dt} = -n\,c\,V_L`}
        reads={t("experiments.kelvin.model.cans")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "V_L, V_R", meaning: s("v"), unit: "V" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`U = V_L - V_R:\ \ \frac{dU}{dt} = \alpha\,U, \qquad S = V_L + V_R:\ \ \frac{dS}{dt} = -\alpha\,S, \qquad \alpha = \frac{n\,c}{C}`}
        reads={t("experiments.kelvin.model.grows")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "S", meaning: s("S"), unit: "V" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`U(t) = U_0\,e^{\alpha t}`}
        reads={t("experiments.kelvin.model.exponential")}
        symbols={[{ tex: "U_0", meaning: s("U0"), unit: "V" }]}
      />
      <Equation
        tex={String.raw`V_b = E_b\,d`}
        reads={t("experiments.kelvin.model.breakdown")}
        symbols={[
          { tex: "V_b", meaning: s("Vb"), unit: "V" },
          { tex: "E_b", meaning: s("Eb"), unit: "V/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{1}{\alpha}\,\ln\frac{V_b}{V_r}`}
        reads={t("experiments.kelvin.model.interval")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "V_r", meaning: s("Vr"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dE}{dt} = n\,(q_L V_L + q_R V_R), \qquad E = \frac{C}{2}\,\left(V_L^2 + V_R^2\right)`}
        reads={t("experiments.kelvin.model.energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "q_L, q_R", meaning: s("qLR"), unit: "C" },
        ]}
      />
    </>
  );
}

export function KelvinComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kelvin.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U(t + \Delta t) = U(t)\,e^{\alpha \Delta t}, \qquad S(t + \Delta t) = S(t)\,e^{-\alpha \Delta t}, \qquad \tau = \frac{1}{\alpha}\,\ln\frac{V_b}{|U(t)|}`}
        reads={c("exact")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: c("dt"), unit: "s" },
          { tex: String.raw`\tau`, meaning: c("tau"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("drops")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The voltage between the cans from the start, on a logarithmic scale: every
 *  rise a straight line of the same slope. */
export function KelvinTrick({ dropper }: { dropper: Dropper }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(dropper);
  const span = Math.min(CHART_MAX_S, shown.first_spark_s + CHART_SPARKS * shown.interval_s + shown.interval_s / 2);
  const rows = useMemo(() => {
    const out: { s: number; lg: number }[] = [];
    let cans = start();
    const h = span / (CHART_POINTS - 1);
    out.push({ s: 0, lg: Math.log10(Math.abs(betweenV(cans))) });
    for (let k = 0; k < CHART_POINTS - 1; k++) {
      const step = advance(dropper, cans, h);
      for (const spark of step.sparks) {
        out.push({ s: k * h + spark.at_s, lg: Math.log10(Math.abs(spark.peak_v)) });
        out.push({ s: k * h + spark.at_s, lg: Math.log10(REMAINDER_V) });
      }
      cans = step.cans;
      out.push({ s: (k + 1) * h, lg: Math.log10(Math.abs(betweenV(cans))) });
    }
    return out;
  }, [dropper, span]);
  const top = Math.log10(shown.breakdown_v);
  return (
    <>
      <p>{t("experiments.kelvin.sweet.cross")}</p>
      <p>{t("experiments.kelvin.sweet.numbers")}</p>
      <p>{t("experiments.kelvin.sweet.gap")}</p>
      <p>{t("experiments.kelvin.sweet.energy")}</p>
      <Equation
        tex={String.raw`\frac{q\,V}{m\,g\,h} = \frac{c\,(V_b/2)^2}{m\,g\,h}`}
        reads={t("experiments.kelvin.sweet.share")}
        symbols={[
          { tex: "m", meaning: t("experiments.kelvin.symbols.m"), unit: "kg" },
          { tex: "g", meaning: t("experiments.kelvin.symbols.g"), unit: "m/s²" },
          { tex: "h", meaning: t("experiments.kelvin.symbols.h"), unit: "m" },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.kelvin.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "lg", label: t("experiments.kelvin.chart.between"), color: hue(VOLTAGE_HUE) }]}
        axes={[
          {
            id: "y",
            title: t("experiments.kelvin.chart.axis"),
            unit: "V",
            domain: [0, Math.ceil(top + 0.2)],
            tickValues: ([lo, hi]) =>
              Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, k) => Math.ceil(lo) + k),
            format: (v) => formatNumber(10 ** v, 0, locale),
          },
        ]}
        references={[
          { key: "breakdown", value: top, label: t("experiments.kelvin.chart.breakdown") },
          { key: "remainder", value: Math.log10(REMAINDER_V), label: t("experiments.kelvin.chart.remainder") },
        ]}
        x={{
          key: "s",
          title: `${t("experiments.kelvin.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}
