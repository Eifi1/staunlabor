/**
 * The text below the coffee exhibit's play: `CoffeeBuild`, `CoffeeModel`, `CoffeeTrick`, `CoffeeComputed`.
 *
 * Apart from `coffee-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `coffee-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { minutes } from "./coffee-views";
import { figures, lostJ, type Cups } from "./simulate/coffee";

/** The charts' rows across the wait. */
export const ROWS = 240;
export const grams = (kg: number) => kg * 1000;
const kilojoules = (j: number) => j / 1000;

export function CoffeeBuild({ cups, onCups }: { cups: Cups; onCups: (next: Cups) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(cups);
  const set = (key: keyof Cups, value: number, low: number, high: number) =>
    onCups({ ...cups, [key]: Math.min(high, Math.max(low, value)) });
  return (
    <WidgetCard title={t("experiments.coffee.change.title")} hint={t("experiments.coffee.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.coffee.change.coffee")}
          unit="g"
          value={grams(cups.coffee_kg)}
          min={100}
          max={400}
          step={10}
          digits={0}
          hint={t("experiments.coffee.change.coffee_hint")}
          onChange={(v) => set("coffee_kg", v / 1000, 0.1, 0.4)}
        />
        <SliderField
          label={t("experiments.coffee.change.milk")}
          unit="g"
          value={grams(cups.milk_kg)}
          min={10}
          max={150}
          step={5}
          digits={0}
          hint={t("experiments.coffee.change.milk_hint")}
          onChange={(v) => set("milk_kg", v / 1000, 0.01, 0.15)}
        />
        <SliderField
          label={t("experiments.coffee.change.room")}
          unit="°C"
          value={cups.room_c}
          min={10}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.coffee.change.room_hint")}
          onChange={(v) => set("room_c", v, 10, 30)}
        />
        <SliderField
          label={t("experiments.coffee.change.wait")}
          unit="min"
          value={minutes(cups.wait_s)}
          min={2}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.coffee.change.wait_hint")}
          onChange={(v) => set("wait_s", v * 60, 120, 1800)}
        />
        <SliderField
          label={t("experiments.coffee.change.half")}
          unit="min"
          value={minutes(cups.milk_half_s)}
          min={1}
          max={60}
          step={0.5}
          digits={1}
          hint={t("experiments.coffee.change.half_hint")}
          onChange={(v) => set("milk_half_s", v * 60, 60, 3600)}
        />
      </div>
      <Figures
        title={t("experiments.coffee.change.after", {
          wait: formatNumber(minutes(cups.wait_s), 0, locale),
          milk: t(`experiments.coffee.play.milks.${cups.milk}`),
        })}
        tiles={[
          { key: "now", label: t("experiments.coffee.change.now"), value: f.now_c, digits: 1, unit: "°C" },
          { key: "later", label: t("experiments.coffee.change.later"), value: f.later_c, digits: 1, unit: "°C" },
          { key: "warmer", label: t("experiments.coffee.change.warmer"), value: f.warmer_k, digits: 1, unit: "K" },
          { key: "mass", label: t("experiments.coffee.change.mass"), value: f.mass_k, digits: 1, unit: "K" },
        ]}
      />
      <p className="text-sm text-secondary">
        {f.turning_half_s === null
          ? t("experiments.coffee.change.no_turning", { mass: formatNumber(f.mass_k, 1, locale) })
          : t("experiments.coffee.change.turning", {
              half: formatNumber(minutes(f.turning_half_s), 1, locale),
              black: formatNumber(minutes(f.black_half_s), 1, locale),
            })}
      </p>
    </WidgetCard>
  );
}

export function CoffeeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.coffee.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.coffee.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{dT}{dt} = -k\,(T - T_R), \qquad k = \frac{hA}{m\,c}`}
        reads={t("experiments.coffee.model.newton")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T_R", meaning: s("TR"), unit: "°C" },
          { tex: "k", meaning: s("k"), unit: "1/s" },
          { tex: "hA", meaning: s("hA"), unit: "W/K" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T(t) = T_R + (T_0 - T_R)\,e^{-k t}`}
        reads={t("experiments.coffee.model.solution")}
        symbols={[{ tex: "T_0", meaning: s("T0"), unit: "°C" }]}
      />
      <Equation
        tex={String.raw`T_{mix} = \frac{m_K c_K\,T_K + m_M c_M\,T_M}{m_K c_K + m_M c_M}`}
        reads={t("experiments.coffee.model.mix")}
        symbols={[
          { tex: "T_{mix}", meaning: s("Tmix"), unit: "°C" },
          { tex: "m_K, c_K, T_K", meaning: s("coffee"), unit: "kg, J/(kg·K), °C" },
          { tex: "m_M, c_M, T_M", meaning: s("milk"), unit: "kg, J/(kg·K), °C" },
        ]}
      />
      <Equation
        tex={String.raw`(C_K + C_M)\,(T_E - T_R) = C_K\,(T_K - T_R) + C_M\,(T_M - T_R) - Q, \qquad Q = hA \int_0^{t_E} (T - T_R)\,dt`}
        reads={t("experiments.coffee.model.budget")}
        symbols={[
          { tex: "C_K, C_M", meaning: s("C"), unit: "J/K" },
          { tex: "T_E", meaning: s("TE"), unit: "°C" },
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: "t_E", meaning: s("tE"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`T_M(t) = T_R + (T_F - T_R)\cdot 2^{-t/t_{1/2}}`}
        reads={t("experiments.coffee.model.table")}
        symbols={[
          { tex: "T_F", meaning: s("TF"), unit: "°C" },
          { tex: "t_{1/2}", meaning: s("half"), unit: "s" },
        ]}
      />
    </>
  );
}

/** The heat each mug has given off since the coffee was poured: the black
 *  one's line steeper until its milk goes in. */
export function CoffeeTrick({ cups }: { cups: Cups }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wait = cups.wait_s;
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS + 1 }, (_, k) => {
        const s = (k / ROWS) * wait;
        return { t: minutes(s), now: kilojoules(lostJ(cups, 0, s)), later: kilojoules(lostJ(cups, wait, s)) };
      }),
    [cups, wait],
  );
  const series = [
    { key: "now", label: t("experiments.coffee.chart.left"), color: hue(0) },
    { key: "later", label: t("experiments.coffee.chart.later"), color: hue(4) },
  ];
  return (
    <>
      <p>{t("experiments.coffee.sweet.heat")}</p>
      <p>{t("experiments.coffee.sweet.mass")}</p>
      <p>{t("experiments.coffee.sweet.table")}</p>
      <p className="text-sm text-secondary">{t("experiments.coffee.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.coffee.chart.heat")} (kJ)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.coffee.chart.time")} (min)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function CoffeeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.coffee.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
