/**
 * The text below the warm front's play: `FrontBuild`, `FrontModel`,
 * `FrontTrick`, `FrontComputed`.
 *
 * Apart from `front-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `front-views.tsx` the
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
import { COOL_HUE, WARM_HUE } from "./front-views";
import {
  DEPTH_MAX_M,
  DEPTH_MIN_M,
  LENGTH_DEPTHS,
  WARM_MAX_C,
  WARM_MIN_C,
  figures,
  parcelC,
  type Front,
} from "./simulate/front";

/** The trick's chart: rows up the air, and how far past the higher of the
 *  cloud base and the cold air's top it reaches. */
const ROWS = 120;
const HEADROOM = 1.25;

const kmh = (mS: number) => mS * 3.6;

/** The tank exactly: its depth and the warm air's temperature (the dew point
 *  keeps its distance), and what that makes of the fronts and the cloud. */
export function FrontBuild({ front, onFront }: { front: Front; onFront: (next: Front) => void }) {
  const { t } = useTranslation();
  const f = figures(front);
  const spread = front.warm_c - front.dew_c;
  const small = front.depth_m < 10;
  return (
    <WidgetCard title={t("experiments.front.change.title")} hint={t("experiments.front.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.front.change.depth")}
          unit="m"
          value={front.depth_m}
          min={DEPTH_MIN_M}
          max={DEPTH_MAX_M}
          step={0.1}
          digits={small ? 2 : 0}
          log
          hint={t("experiments.front.change.depth_hint")}
          onChange={(v) => onFront({ ...front, depth_m: Math.min(DEPTH_MAX_M, Math.max(DEPTH_MIN_M, v)) })}
        />
        <SliderField
          label={t("experiments.front.change.warm")}
          unit="°C"
          value={front.warm_c}
          min={WARM_MIN_C}
          max={WARM_MAX_C}
          step={0.5}
          digits={1}
          hint={t("experiments.front.change.warm_hint")}
          onChange={(v) => {
            const warm = Math.min(WARM_MAX_C, Math.max(WARM_MIN_C, v));
            onFront({ ...front, warm_c: warm, dew_c: warm - spread });
          }}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "gprime",
            label: t("experiments.front.change.gprime"),
            value: f.reduced_gravity_m_s2,
            digits: 3,
            unit: "m/s²",
          },
          { key: "kmh", label: t("experiments.front.change.kmh"), value: kmh(f.speed_m_s), digits: 1, unit: "km/h" },
          {
            key: "length",
            label: t("experiments.front.change.length"),
            value: LENGTH_DEPTHS * front.depth_m,
            digits: small ? 2 : 0,
            unit: "m",
          },
          { key: "wall", label: t("experiments.front.change.wall"), value: f.wall_s, digits: 1, unit: "s" },
        ]}
      />
    </WidgetCard>
  );
}

export function FrontModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.front.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.front.model.intro")}</p>
      <Equation
        tex={String.raw`g' = g\,\frac{\rho_k - \rho_w}{\bar\rho} = g\,\frac{\Delta T}{\bar T}`}
        reads={t("experiments.front.model.buoyancy")}
        symbols={[
          { tex: "g'", meaning: s("gprime"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho_k, \rho_w`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\bar\rho`, meaning: s("rho_mean"), unit: "kg/m³" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: String.raw`\bar T`, meaning: s("T_mean"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`U = \tfrac{1}{2}\sqrt{g' H}`}
        reads={t("experiments.front.model.speed")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`x = U\,t, \qquad t \le \frac{2H}{U}`}
        reads={t("experiments.front.model.place")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{t("experiments.front.model.lift")}</p>
      <Equation
        tex={String.raw`T(z) = T - \Gamma_d\,z, \qquad \Gamma_d = \frac{g}{c_p}`}
        reads={t("experiments.front.model.dry")}
        symbols={[
          { tex: "T(z)", meaning: s("T_z"), unit: "°C" },
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\Gamma_d`, meaning: s("Gamma_d"), unit: "K/m" },
          { tex: "c_p", meaning: s("c_p"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T_d(z) = T_d - \Gamma_\tau\,z`}
        reads={t("experiments.front.model.dew")}
        symbols={[
          { tex: "T_d(z)", meaning: s("Td_z"), unit: "°C" },
          { tex: "T_d", meaning: s("T_d"), unit: "°C" },
          { tex: String.raw`\Gamma_\tau`, meaning: s("Gamma_tau"), unit: "K/m" },
        ]}
      />
      <Equation
        tex={String.raw`z_B = \frac{T - T_d}{\Gamma_d - \Gamma_\tau} \approx 125\ \tfrac{\text{m}}{\text{K}} \cdot (T - T_d)`}
        reads={t("experiments.front.model.base")}
        symbols={[{ tex: "z_B", meaning: s("z_B"), unit: "m" }]}
      />
    </>
  );
}

/** The air from the ground lifted: its temperature and its dew point against
 *  the height, the cloud base and the cold air's top marked. */
export function FrontTrick({ front }: { front: Front }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(front);
  const rows = useMemo(() => {
    const top = HEADROOM * Math.max(f.cloud_base_m, f.lift_m);
    return Array.from({ length: ROWS + 1 }, (_, k) => {
      const z = (k / ROWS) * top;
      const [temperature, dew] = parcelC(front, z);
      return { z, temperature, dew };
    });
  }, [front, f.cloud_base_m, f.lift_m]);
  const series = [
    { key: "temperature", label: t("experiments.front.chart.temperature"), color: hue(WARM_HUE) },
    { key: "dew", label: t("experiments.front.chart.dew"), color: hue(COOL_HUE) },
  ];
  return (
    <>
      <p>{t("experiments.front.sweet.speed")}</p>
      <p>{t("experiments.front.sweet.cloud")}</p>
      <p>{t("experiments.front.sweet.tank")}</p>
      <p className="text-sm text-secondary">{t("experiments.front.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.front.chart.degrees")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "z",
          title: `${t("experiments.front.chart.height")} (m)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[
          { key: "base", axis: "x", value: f.cloud_base_m, label: t("experiments.front.chart.base") },
          { key: "lift", axis: "x", value: f.lift_m, label: t("experiments.front.chart.lift") },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function FrontComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.front.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
