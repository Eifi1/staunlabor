/**
 * The text below the leidenfrost exhibit's play: `LeidenfrostBuild`, `LeidenfrostModel`, `LeidenfrostComputed`, `LeidenfrostTrick`.
 *
 * Apart from `leidenfrost-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `leidenfrost-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatPowerOfTen } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { mm, um } from "./leidenfrost-views";
import { figures, undersideFluxWM2, type Hotplate } from "./simulate/leidenfrost";

/** The plate's knob and the chart's span, °C: just above boiling to well above the point. */
export const PLATE_MIN_C = 105;
export const PLATE_MAX_C = 400;
const FLUX_HUE = 4;

export function LeidenfrostBuild({ hotplate, onChange }: { hotplate: Hotplate; onChange: (next: Hotplate) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(hotplate, hotplate.leidenfrost_c);
  return (
    <WidgetCard title={t("experiments.leidenfrost.change.title")} hint={t("experiments.leidenfrost.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.leidenfrost.change.radius")}
          unit="mm"
          value={mm(hotplate.radius_m)}
          min={0.5}
          max={2.5}
          step={0.1}
          digits={1}
          hint={t("experiments.leidenfrost.change.radius_hint")}
          onChange={(v) => onChange({ ...hotplate, radius_m: Math.min(2.5, Math.max(0.5, v)) / 1000 })}
        />
        <SliderField
          label={t("experiments.leidenfrost.change.point")}
          unit="°C"
          value={hotplate.leidenfrost_c}
          min={150}
          max={300}
          step={1}
          digits={0}
          hint={t("experiments.leidenfrost.change.point_hint")}
          onChange={(v) => onChange({ ...hotplate, leidenfrost_c: Math.min(300, Math.max(150, v)) })}
        />
      </div>
      <Figures
        title={t("experiments.leidenfrost.change.at_point", {
          point: formatNumber(hotplate.leidenfrost_c, 0, locale),
        })}
        tiles={[
          {
            key: "peak",
            label: t("experiments.leidenfrost.change.peak"),
            value: shown.peak_s,
            digits: 0,
            unit: "s",
          },
          {
            key: "touching",
            label: t("experiments.leidenfrost.change.touching"),
            value: shown.touching_s,
            digits: 2,
            unit: "s",
          },
          {
            key: "film",
            label: t("experiments.leidenfrost.change.film"),
            value: shown.film_m === null ? null : um(shown.film_m),
            digits: 0,
            unit: "µm",
          },
        ]}
      />
      <p className="text-sm text-secondary">
        {t("experiments.leidenfrost.change.ratio", { times: formatNumber(shown.peak_s / shown.touching_s, 0, locale) })}
      </p>
    </WidgetCard>
  );
}

export function LeidenfrostModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.leidenfrost.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.leidenfrost.model.intro")}</p>
      <Equation
        tex={String.raw`J = \frac{q}{L} = \frac{k\,\Delta T}{L\,e}`}
        reads={t("experiments.leidenfrost.model.flux")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "kg/(m²·s)" },
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
          { tex: "e", meaning: s("e"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`e^4 = \frac{9\,\mu\,k\,\Delta T\,r}{8\,\rho_v\,L\,\rho_w\,g}`}
        reads={t("experiments.leidenfrost.model.film")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho_v`, meaning: s("rho_v"), unit: "kg/m³" },
          { tex: String.raw`\rho_w`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dr}{dt} = -\frac{k\,\Delta T}{\rho_w\,L}\left(\frac{1}{4e} + \frac{1}{r}\right)`}
        reads={t("experiments.leidenfrost.model.shrink")}
        symbols={[{ tex: "t", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`\frac{dr}{dt} = -\frac{s^2\,h\,\Delta T}{4\,\rho_w\,L}`}
        reads={t("experiments.leidenfrost.model.touch")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
        ]}
      />
    </>
  );
}

export function LeidenfrostComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.leidenfrost.computed.${key}`);
  const s = (key: string) => t(`experiments.leidenfrost.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\tau = \int_0^{r_0} \frac{dr}{\left|dr/dt\right|}`}
        reads={c("lifetime")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`E = \frac{k\,\mu\,\Delta T}{\gamma\,\rho_v\,\ell_c\,L}, \qquad e^4 = \tfrac{9}{8}\,E\,\ell_c^3\,r, \qquad \ell_c = \sqrt{\frac{\gamma}{\rho_w\,g}}`}
        reads={c("number")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: String.raw`\ell_c`, meaning: s("lc"), unit: "m" },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("compare")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The heat into the drop's underside over the plate's temperature: the
 *  boiling curve's fall at the point, which the lifetime mirrors. */
export function LeidenfrostTrick({ hotplate }: { hotplate: Hotplate }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: PLATE_MAX_C - PLATE_MIN_C + 1 }, (_, k) => {
        const c = PLATE_MIN_C + k;
        // In kW/m²: the decades' labels stay narrow beside the axis's title.
        return { c, flux: log10Value(undersideFluxWM2(hotplate, c, hotplate.radius_m) / 1000) };
      }),
    [hotplate],
  );
  const shown = figures(hotplate, hotplate.leidenfrost_c);
  return (
    <>
      <p>{t("experiments.leidenfrost.sweet.jump")}</p>
      <p>
        {t("experiments.leidenfrost.sweet.flux", {
          number: formatPowerOfTen(shown.evaporation_number, { locale }),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.leidenfrost.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "flux", label: t("experiments.leidenfrost.chart.flux"), color: hue(FLUX_HUE) }]}
        axes={[logAxis({ id: "y", title: `${t("experiments.leidenfrost.chart.flux")} (kW/m²)`, locale: locale })]}
        x={{
          key: "c",
          title: `${t("experiments.leidenfrost.chart.plate")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ axis: "x", value: hotplate.leidenfrost_c, label: t("experiments.leidenfrost.chart.point") }]}
        valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} kW/m²`}
        animationMs={0}
      />
    </>
  );
}
