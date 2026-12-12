/**
 * The text below the thermal exhibit's play: `ThermalModel`, `ThermalTrick`, `ThermalComputed`.
 *
 * Apart from `thermal-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `thermal-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { apparentC, type CupName } from "./simulate/thermal";
import { type Scene } from "./thermal-views";

export const WATER_HUE = 4;
export const ROOM_HUE = 0;

export function ThermalModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.thermal.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.thermal.model.intro")}</p>
      <Equation
        tex={String.raw`B_\lambda(T) = \frac{2\,h\,c^2}{\lambda^5}\,\frac{1}{e^{h c/(\lambda k T)} - 1}`}
        reads={t("experiments.thermal.model.planck")}
        symbols={[
          { tex: String.raw`B_\lambda`, meaning: s("b_lambda"), unit: "W/(m²·sr·m)" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "T", meaning: s("t"), unit: "K" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
        ]}
      />
      <Equation
        tex={String.raw`M = \varepsilon\,\sigma\,T^4, \qquad \sigma = \frac{2\pi^5 k^4}{15\,c^2 h^3}`}
        reads={t("experiments.thermal.model.stefan")}
        symbols={[
          { tex: "M", meaning: s("m"), unit: "W/m²" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
        ]}
      />
      <Equation
        tex={String.raw`\lambda_\text{max} = \frac{b}{T}, \qquad b = 2898\ \mu\text{m·K}`}
        reads={t("experiments.thermal.model.wien")}
        symbols={[
          { tex: String.raw`\lambda_\text{max}`, meaning: s("lambda_max"), unit: "µm" },
          { tex: "b", meaning: s("b"), unit: "µm·K" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} L = \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_U \\ L_B(T) = \int_{8\,\mu\text{m}}^{14\,\mu\text{m}} B_\lambda(T)\,d\lambda \end{gathered}`}
        reads={t("experiments.thermal.model.camera")}
        symbols={[
          { tex: "L", meaning: s("l"), unit: "W/(m²·sr)" },
          { tex: "L_B", meaning: s("l_b"), unit: "W/(m²·sr)" },
          { tex: "L_U", meaning: s("l_u"), unit: "W/(m²·sr)" },
        ]}
      />
      <Equation
        tex={String.raw`L_B(T_S) = L`}
        reads={t("experiments.thermal.model.apparent")}
        symbols={[{ tex: "T_S", meaning: s("t_s"), unit: "°C" }]}
      />
    </>
  );
}

/** The trick's chart: what the camera shows of a cup of the page's water against its emissivity. */
const TRICK_STEPS = 50;

export function ThermalTrick({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: TRICK_STEPS + 1 }, (_, k) => {
        const e = k / TRICK_STEPS;
        return { e, room: apparentC(scene, e, scene.water_c), hand: apparentC(scene, e, scene.water_c, "hand") };
      }),
    [scene],
  );
  const series = [
    { key: "room", label: t("experiments.thermal.trick.room"), color: hue(ROOM_HUE) },
    { key: "hand", label: t("experiments.thermal.trick.hand"), color: hue(WATER_HUE), dash: 1 },
  ];
  const mark = (name: CupName, key: string) => {
    const e = scene.cups[name].emissivity;
    return { x: e, y: apparentC(scene, e, scene.water_c), label: t(`experiments.thermal.trick.${key}`) };
  };
  return (
    <>
      <p>{t("experiments.thermal.sweet.light")}</p>
      <p>{t("experiments.thermal.sweet.room")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.thermal.sweet.chart_hint", {
          water: formatNumber(scene.water_c, 0, locale),
          room: formatNumber(scene.room_c, 0, locale),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.thermal.trick.seen")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "e",
          title: t("experiments.thermal.trick.emissivity"),
          format: (v) => formatNumber(v, 1, locale),
        }}
        markers={[mark("metal", "mark_metal"), mark("black", "mark_paint")]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function ThermalComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thermal.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
