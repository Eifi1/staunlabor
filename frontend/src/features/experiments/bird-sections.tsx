/**
 * The text below the drinking bird's play: `BirdModel`, `BirdComputed`,
 * `BirdTrick`.
 *
 * Apart from `bird-page.tsx` from the first line, as every exhibit is since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `bird-views.tsx` the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { TIP_M, columnM, figures, vapourPa, type Air } from "./simulate/bird";

/** The trick's chart: the head colder than the body from naught to the wet
 *  bulb, this many points. */
const CHART_POINTS = 120;
const COLUMN_HUE = 1;

export function BirdModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bird.model.${key}`);
  const s = (key: string) => t(`experiments.bird.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("air")}</p>
      <Equation
        tex={String.raw`e_s(T) = \frac{1}{b}\,\exp\frac{c\,T}{T + \alpha}, \qquad r = \frac{\varepsilon\,e}{P - e}, \qquad e = \varphi\,e_s(T)`}
        reads={m("air_reads")}
        symbols={[
          { tex: "e_s", meaning: s("es"), unit: "kPa" },
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: String.raw`b,\ c,\ \alpha`, meaning: s("bca"), unit: "1/kPa, –, °C" },
          { tex: "r", meaning: s("r"), unit: "g/kg" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "g/kg" },
          { tex: "e", meaning: s("e"), unit: "kPa" },
          { tex: "P", meaning: s("P"), unit: "kPa" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <Equation
        tex={String.raw`r_s(T_w) - \beta\,(T - T_w) = r`}
        reads={m("wet_bulb")}
        symbols={[
          { tex: String.raw`r_s(T_w)`, meaning: s("rs"), unit: "g/kg" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "g/(kg·K)" },
          { tex: "T_w", meaning: s("Tw"), unit: "°C" },
        ]}
      />
      <p>{m("vapour")}</p>
      <Equation
        tex={String.raw`\log_{10}\frac{p}{\mathrm{bar}} = A - \frac{B}{T/\mathrm{K} + C_A}`}
        reads={m("antoine")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "bar" },
          { tex: String.raw`A,\ B,\ C_A`, meaning: s("ABC") },
        ]}
      />
      <Equation
        tex={String.raw`p(T) - p(T_h) = \rho\,g\,z, \qquad z_0 = \frac{L}{2}, \qquad z_1 = L + \frac{d}{2}`}
        reads={m("column")}
        symbols={[
          { tex: "T_h", meaning: s("Th"), unit: "°C" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "z_0,\\ z_1", meaning: s("z01"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("evaporation")}</p>
      <Equation
        tex={String.raw`\dot m = \dot m_G\,\frac{1 - \varphi}{1 - \varphi_G}\,\frac{e_s(T)\,T_G}{e_s(T_G)\,T}`}
        reads={m("fick")}
        symbols={[
          { tex: String.raw`\dot m`, meaning: s("mdot"), unit: "kg/s" },
          { tex: String.raw`\dot m_G,\ \varphi_G,\ T_G`, meaning: s("measured"), unit: "kg/s, –, K" },
        ]}
      />
      <Equation
        tex={String.raw`C\,\frac{dT_h}{dt} = -L_v\,\dot m\,\frac{T_h - T_w}{T - T_w}`}
        reads={m("cooling")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "J/K" },
          { tex: "L_v", meaning: s("Lv"), unit: "J/kg" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`t_1 = \tau\,\ln\frac{T_0 - T_w}{T_1 - T_w}, \qquad \tau = \frac{C\,(T - T_w)}{L_v\,\dot m}, \qquad \Delta t = t_1 + t_d`}
        reads={m("interval")}
        symbols={[
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "T_0,\\ T_1", meaning: s("T01"), unit: "°C" },
          { tex: String.raw`\Delta t`, meaning: s("interval"), unit: "s" },
          { tex: "t_d", meaning: s("td"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`Q = C\,(T_0 - T_1), \qquad \eta_C = \frac{T - T_w}{T_K}`}
        reads={m("heat")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: String.raw`\eta_C`, meaning: s("eta") },
          { tex: "T_K", meaning: s("TK"), unit: "K" },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function BirdComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bird.computed.${key}`);
  const s = (key: string) => t(`experiments.bird.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`T_h(t) = T_w + (T_0 - T_w)\,e^{-t/\tau}`}
        reads={c("solution")}
        symbols={[
          { tex: String.raw`T_h(t)`, meaning: s("Th"), unit: "°C" },
          { tex: "T_w", meaning: s("Tw"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("halving")}</p>
      <p>{c("drawing")}</p>
    </>
  );
}

/** The column the head holds as it gets colder than the body, from naught to the wet bulb. */
function ColumnChart({ air }: { air: Air }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = useMemo(() => figures(air), [air]);
  const span = air.air_c - f.wet_c;
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
        const colder = (span * k) / CHART_POINTS;
        return { colder, column: 100 * columnM(f.body_pa - vapourPa(air.air_c - colder)) };
      }),
    [air.air_c, f.body_pa, span],
  );
  const c = (key: string) => t(`experiments.bird.chart.${key}`);
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "column", label: c("column"), color: hue(COLUMN_HUE), curve: "linear" }]}
      axes={[{ id: "y", title: `${c("column")} (cm)`, format: (v) => formatNumber(v, 0, locale) }]}
      x={{ key: "colder", title: `${c("colder")} (K)`, format: (v) => formatNumber(v, 1, locale) }}
      valueFormat={(v) => formatNumber(v, 1, locale)}
      references={[
        { axis: "y", value: 100 * TIP_M, label: c("tips") },
        { axis: "x", value: air.air_c - f.tip_c, label: c("needs") },
      ]}
      animationMs={0}
    />
  );
}

export function BirdTrick({ air }: { air: Air }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const f = useMemo(() => figures(air), [air]);
  const h = 1e-3;
  const slope = (vapourPa(air.air_c + h) - vapourPa(air.air_c - h)) / (2 * h);
  const values = {
    air: n(air.air_c, 1),
    humidity: n(air.humidity_pct, 0),
    slope: n(slope / 1000, 2),
    wet: n(f.wet_c, 1),
    depression: n(air.air_c - f.wet_c, 1),
    most: n(100 * f.most_m, 1),
    tip: n(100 * TIP_M, 1),
    need: n(air.air_c - f.tip_c, 2),
    carnot: n(100 * f.carnot, 1),
    working: n(100 * f.working_carnot, 2),
  };
  return (
    <>
      <p>{t("experiments.bird.sweet.intro", values)}</p>
      <ColumnChart air={air} />
      <p className="text-sm text-secondary">{t("experiments.bird.chart.column_hint")}</p>
      <p>{t(f.works ? "experiments.bird.sweet.now" : "experiments.bird.sweet.now_still", values)}</p>
      <p>{t("experiments.bird.sweet.carnot", values)}</p>
    </>
  );
}
