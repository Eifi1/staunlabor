/**
 * The text and the charts around the lake's ice: `IceChart` (the frost's
 * ice by the model, Stefan and the rule of thumb), `IceNumbers`, `IceModel`,
 * `IceTrick`, `IceComputed`.
 *
 * Apart from `ice-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `ice-views.tsx` the
 * drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { DAY_S, OPEN_HIGH_M, OPEN_LOW_M, figures, ruleM, stefanM, thicknessM, type Lake } from "./simulate/ice";

/** The charts' rows across the frost. */
const ROWS = 120;
/** The trick's three frosts, °C, and how long it shows them, days. */
const TRICK_AIRS = [-5, -10, -20] as const;
const TRICK_DAYS = 30;

const cm = (m: number) => 100 * m;

/** The SLRG's 10 to 12 cm before a lake is opened to the public, as two
 *  lines across a chart of thickness in cm, named once at the upper. No load
 *  the ice carries: the page states none (see `lake_ice.py`). */
function useOpenLines() {
  const { t } = useTranslation();
  return [
    { key: "open_low", axis: "y", value: cm(OPEN_LOW_M), tone: "warning" as const },
    {
      key: "open_high",
      axis: "y",
      value: cm(OPEN_HIGH_M),
      label: t("experiments.ice.chart.slrg"),
      tone: "warning" as const,
    },
  ];
}

/** The frost's ice day by day: the lake's, Stefan's √t with nothing on the
 *  ice, and the rule of thumb's; the SLRG's 10 to 12 cm across. */
export function IceChart({ lake }: { lake: Lake }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useOpenLines();
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS + 1 }, (_, k) => {
        const day = (k / ROWS) * lake.days;
        const s = day * DAY_S;
        return { day, lake: cm(thicknessM(lake, s)), stefan: cm(stefanM(lake.air_c, s)), rule: cm(ruleM(lake, s)) };
      }),
    [lake],
  );
  const series = [
    { key: "lake", label: t("experiments.ice.chart.lake"), color: hue(0) },
    { key: "stefan", label: t("experiments.ice.chart.stefan"), color: hue(1), dashed: true },
    { key: "rule", label: t("experiments.ice.chart.rule"), color: hue(4), dash: 2 },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.ice.chart.thickness")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "day", title: t("experiments.ice.chart.days"), format: (v) => formatNumber(v, 0, locale) }}
        references={lines}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The frost's figures at its end: the ice by each law, and why the lake's is
 *  less than Stefan's. */
export function IceNumbers({ lake }: { lake: Lake }) {
  const { t } = useTranslation();
  const f = figures(lake);
  const n = (key: string) => t(`experiments.ice.numbers.${key}`);
  return (
    <WidgetCard title={n("title")} hint={n("hint")}>
      <Figures
        title={n("ice")}
        tiles={[
          { key: "degree_days", label: n("degree_days"), value: f.degree_days, digits: 0, unit: "°C·d" },
          { key: "lake", label: n("lake"), value: cm(f.thickness_m), digits: 1, unit: "cm" },
          { key: "stefan", label: n("stefan"), value: cm(f.stefan_m), digits: 1, unit: "cm" },
          { key: "neumann", label: n("neumann"), value: cm(f.neumann_m), digits: 1, unit: "cm" },
          { key: "rule", label: n("rule"), value: cm(f.rule_m), digits: 1, unit: "cm" },
        ]}
      />
      <Figures
        title={n("why")}
        tiles={[
          { key: "top", label: n("top"), value: f.top_c, digits: 1, unit: "°C" },
          { key: "cover", label: n("cover"), value: cm(f.cover_m), digits: 1, unit: "cm" },
          { key: "stefan_cm_day", label: n("stefan_cm_day"), value: f.stefan_cm_day, digits: 2, unit: "cm/√(°C·d)" },
          { key: "rule_cm_day", label: n("rule_cm_day"), value: f.rule_cm_day, digits: 2, unit: "cm/√(°C·d)" },
          { key: "st", label: n("stefan_number"), value: f.stefan_number, digits: 3, unit: "" },
        ]}
      />
    </WidgetCard>
  );
}

export function IceModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ice.symbols.${key}`);
  const ice = [
    { tex: "h", meaning: s("h"), unit: "m" },
    { tex: String.raw`\rho_i`, meaning: s("rho"), unit: "kg/m³" },
    { tex: "L", meaning: s("L"), unit: "J/kg" },
    { tex: "k_i", meaning: s("k"), unit: "W/(m·K)" },
  ];
  return (
    <>
      <p>{t("experiments.ice.model.intro")}</p>
      <Equation
        tex={String.raw`\rho_i L\,\frac{dh}{dt} = k_i\,\frac{T_F - T_A}{h}`}
        reads={t("experiments.ice.model.balance")}
        symbols={[
          ...ice,
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T_F", meaning: s("TF"), unit: "°C" },
          { tex: "T_A", meaning: s("TA"), unit: "°C" },
        ]}
      />
      <Equation
        tex={String.raw`h = \sqrt{\frac{2k_i\,\theta}{\rho_i L}}, \qquad \theta = (T_F - T_A)\,t`}
        reads={t("experiments.ice.model.stefan")}
        symbols={[...ice, { tex: String.raw`\theta`, meaning: s("theta"), unit: "K·s" }]}
      />
      <Equation
        tex={String.raw`h = 2\lambda\sqrt{\alpha_i t}, \qquad \lambda\,e^{\lambda^2}\operatorname{erf}\lambda = \frac{\mathrm{St}}{\sqrt{\pi}}, \qquad \mathrm{St} = \frac{c_i\,(T_F - T_A)}{L}`}
        reads={t("experiments.ice.model.neumann")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: String.raw`\alpha_i`, meaning: s("alpha"), unit: "m²/s" },
          { tex: String.raw`\mathrm{St}`, meaning: s("St") },
          { tex: "c_i", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`h = \sqrt{(k_i R)^2 + \frac{2k_i\,\theta}{\rho_i L}} - k_i R, \qquad R = \frac{1}{h_{ia}} + \frac{d_s}{k_s}`}
        reads={t("experiments.ice.model.air")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m²·K/W" },
          { tex: "h_{ia}", meaning: s("hia"), unit: "W/(m²·K)" },
          { tex: "d_s", meaning: s("ds"), unit: "m" },
          { tex: "k_s", meaning: s("ks"), unit: "W/(m·K)" },
        ]}
      />
      <Equation
        tex={String.raw`h = C\,\sqrt{\theta_d}`}
        reads={t("experiments.ice.model.rule")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "cm/√(°C·d)" },
          { tex: String.raw`\theta_d`, meaning: s("theta_d"), unit: "°C·d" },
        ]}
      />
      <p>{t("experiments.ice.model.guide")}</p>
    </>
  );
}

/** The ice of three frosts against the days, the reader's wind and snow. */
export function IceTrick({ lake }: { lake: Lake }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useOpenLines();
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS + 1 }, (_, k) => {
        const day = (k / ROWS) * TRICK_DAYS;
        return Object.fromEntries([
          ["day", day],
          ...TRICK_AIRS.map((air) => [`c${-air}`, cm(thicknessM({ ...lake, air_c: air }, day * DAY_S))]),
        ]) as Record<string, number>;
      }),
    [lake],
  );
  const series = TRICK_AIRS.map((air, k) => ({
    key: `c${-air}`,
    label: t("experiments.ice.chart.air", { air: formatNumber(air, 0, locale) }),
    color: hue([4, 1, 0][k]),
  }));
  return (
    <>
      <p>{t("experiments.ice.sweet.degree_days")}</p>
      <p>{t("experiments.ice.sweet.root")}</p>
      <p>{t("experiments.ice.sweet.snow")}</p>
      <p className="text-sm text-secondary">{t("experiments.ice.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.ice.chart.thickness")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "day", title: t("experiments.ice.chart.days"), format: (v) => formatNumber(v, 0, locale) }}
        references={lines}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function IceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ice.computed.${key}`);
  const s = (key: string) => t(`experiments.ice.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\rho_i L\,\frac{dh}{dt} = \frac{T_F - T_A}{h/k_i + R}, \quad h(0) = 0 \;\Rightarrow\; \rho_i L\left(\frac{h^2}{2k_i} + R\,h\right) = \theta`}
        reads={c("solved")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "R", meaning: s("R"), unit: "m²·K/W" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "K·s" },
        ]}
      />
      <p>{c("neumann")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
