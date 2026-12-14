/**
 * The text below the breakfast egg's play: `EggBuild`, `EggModel`, `EggTrick`,
 * `EggComputed`.
 *
 * Apart from `egg-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `egg-views.tsx` the
 * drawings.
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
import { minutes } from "./egg-views";
import { PLACES, WISHES, figures, wishS, type Egg } from "./simulate/egg";

/** The slider's ranges: an egg of 40 to 90 g, 0 to 30 °C, sea level to
 *  5000 m (the engine takes 30–100 g). */
export const MASS = { min: 40, max: 90 } as const;
export const START = { min: 0, max: 30 } as const;
export const ALTITUDE = { min: 0, max: 5000 } as const;
/** The wishes' lines in the charts, by the kit's hues. */
export const WISH_HUES = { soft: 1, medium: 4, hard: 0 } as const;

const centimetres = (m: number) => m * 100;
const hectopascals = (pa: number) => pa / 100;

/** The egg exactly: its mass, how warm it goes in, the pot's height; and
 *  what that makes of it. */
export function EggBuild({ egg, onEgg }: { egg: Egg; onEgg: (next: Egg) => void }) {
  const { t } = useTranslation();
  const f = figures(egg);
  const set = (key: keyof Egg, value: number, range: { min: number; max: number }) =>
    onEgg({ ...egg, [key]: Math.min(range.max, Math.max(range.min, value)) });
  return (
    <WidgetCard title={t("experiments.egg.change.title")} hint={t("experiments.egg.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.egg.change.mass")}
          unit="g"
          value={egg.mass_g}
          min={MASS.min}
          max={MASS.max}
          step={1}
          digits={0}
          hint={t("experiments.egg.change.mass_hint")}
          onChange={(v) => set("mass_g", v, MASS)}
        />
        <SliderField
          label={t("experiments.egg.change.start")}
          unit="°C"
          value={egg.start_c}
          min={START.min}
          max={START.max}
          step={1}
          digits={0}
          hint={t("experiments.egg.change.start_hint")}
          onChange={(v) => set("start_c", v, START)}
        />
        <SliderField
          label={t("experiments.egg.change.altitude")}
          unit="m"
          value={egg.altitude_m}
          min={ALTITUDE.min}
          max={ALTITUDE.max}
          step={1}
          digits={0}
          hint={t("experiments.egg.change.altitude_hint")}
          onChange={(v) => set("altitude_m", v, ALTITUDE)}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "diameter",
            label: t("experiments.egg.change.diameter"),
            value: centimetres(f.diameter_m),
            digits: 2,
            unit: "cm",
          },
          {
            key: "pressure",
            label: t("experiments.egg.change.pressure"),
            value: hectopascals(f.pressure_pa),
            digits: 0,
            unit: "hPa",
          },
          { key: "water", label: t("experiments.egg.change.water"), value: f.water_c, digits: 1, unit: "°C" },
          {
            key: "tau",
            label: t("experiments.egg.change.tau"),
            value: minutes(f.time_constant_s),
            digits: 1,
            unit: "min",
          },
        ]}
      />
      <Figures
        title={t("experiments.egg.change.times")}
        tiles={[
          ...WISHES.map(([wish]) => ({
            key: wish,
            label: t(`experiments.egg.play.wishes.${wish}`),
            value: minutes(f[`${wish}_s`]),
            digits: 1,
            unit: "min",
          })),
          {
            key: "formula",
            label: t("experiments.egg.change.formula"),
            value: minutes(f.formula_s),
            digits: 1,
            unit: "min",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function EggModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.egg.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.egg.model.intro")}</p>
      <Equation
        tex={String.raw`R = \sqrt[3]{\frac{3M}{4\pi\rho}}`}
        reads={t("experiments.egg.model.ball")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{\partial T}{\partial t} = \frac{\alpha}{r^2}\,\frac{\partial}{\partial r}\!\left(r^2\,\frac{\partial T}{\partial r}\right), \qquad \alpha = \frac{\kappa}{\rho\,c}`}
        reads={t("experiments.egg.model.heat")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "m²/s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "W/(m·K)" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T(r,t) = T_W + (T_0 - T_W)\,\frac{2R}{\pi r} \sum_{n=1}^{\infty} \frac{(-1)^{n+1}}{n}\,\sin\frac{n\pi r}{R}\; e^{-n^2\pi^2\alpha t/R^2}`}
        reads={t("experiments.egg.model.series")}
        symbols={[
          { tex: "T_W", meaning: s("TW"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{t("experiments.egg.model.done")}</p>
      <Equation
        tex={String.raw`t \approx \frac{R^2}{\pi^2\alpha}\,\ln\!\left(0.76\,\frac{T_0 - T_W}{T_D - T_W}\right)`}
        reads={t("experiments.egg.model.formula")}
        symbols={[{ tex: "T_D", meaning: s("TD"), unit: "°C" }]}
      />
      <Equation
        tex={String.raw`p = p_0 \left(\frac{\Theta_0}{\Theta_0 + L\,h}\right)^{g M_L/(R^* L)}`}
        reads={t("experiments.egg.model.air")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\Theta_0`, meaning: s("Theta0"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "K/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "M_L", meaning: s("ML"), unit: "kg/kmol" },
          { tex: "R^*", meaning: s("Rstar"), unit: "J/(kmol·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T_W = \frac{B}{A - \log_{10} p} - C`}
        reads={t("experiments.egg.model.boil")}
        symbols={[
          { tex: "T_W", meaning: s("TW"), unit: "°C" },
          { tex: "p", meaning: s("p_mmhg"), unit: "mmHg" },
          { tex: "A, B, C", meaning: s("ABC"), unit: "–, °C, °C" },
        ]}
      />
    </>
  );
}

/** The minutes to each wish against the pot's height, for the reader's egg,
 *  the three places marked. */
export function EggTrick({ egg }: { egg: Egg }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 51 }, (_, k) => {
        const h = k * 100;
        const at = { ...egg, altitude_m: h };
        return Object.fromEntries([["h", h], ...WISHES.map(([wish]) => [wish, minutes(wishS(at, wish))])]) as Record<
          string,
          number
        >;
      }),
    [egg],
  );
  const series = WISHES.map(([wish]) => ({
    key: wish,
    label: t(`experiments.egg.play.wishes.${wish}`),
    color: hue(WISH_HUES[wish]),
  }));
  return (
    <>
      <p>{t("experiments.egg.sweet.water")}</p>
      <p>{t("experiments.egg.sweet.size")}</p>
      <p>{t("experiments.egg.sweet.start")}</p>
      <p className="text-sm text-secondary">{t("experiments.egg.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.egg.chart.minutes")} (min)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "h",
          title: `${t("experiments.egg.chart.altitude")} (m)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={PLACES.map(([place, h]) => ({
          key: place,
          axis: "x",
          value: h,
          label: t(`experiments.egg.places.${place}`),
        }))}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function EggComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.egg.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
