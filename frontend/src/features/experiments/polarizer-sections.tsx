/**
 * The text below the polarizer exhibit's play: `PolarizerBuild`, `PolarizerModel`, `PolarizerTrick`, `PolarizerComputed`.
 *
 * Apart from `polarizer-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `polarizer-views.tsx` the drawings.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { settingNumber, useCheckSetting } from "./check-setting";
import { MOST_BETWEEN, figures, stacked, three, type Sheet } from "./simulate/polarizer";
import { Equation } from "@eifi1/ui-kit/math";

const IDEAL_HUE = 0;
const REAL_HUE = 4;

export const percent = (share: number) => 100 * share;

export function PolarizerBuild({ sheet, onChange }: { sheet: Sheet; onChange: (next: Sheet) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [between, setBetween] = useState(1);
  // A check case's "Set it up" for many filters: the count between the pair.
  useCheckSetting("polarizer", (setting) => {
    if (!("between" in setting)) return false;
    setBetween(settingNumber(setting, "between", between));
    return true;
  });
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_BETWEEN + 1 }, (_, n) => ({
        n,
        ideal: percent(stacked(n)),
        real: percent(stacked(n, sheet)),
      })),
    [sheet],
  );
  const shown = figures(sheet);
  return (
    <WidgetCard title={t("experiments.polarizer.change.title")} hint={t("experiments.polarizer.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.polarizer.change.between")}
          unit=""
          value={between}
          min={0}
          max={MOST_BETWEEN}
          step={1}
          digits={0}
          hint={t("experiments.polarizer.change.between_hint")}
          onChange={(v) => setBetween(Math.round(Math.min(MOST_BETWEEN, Math.max(0, v))))}
        />
        <SliderField
          label={t("experiments.polarizer.change.transmission")}
          unit="%"
          value={100 * sheet.transmission}
          min={50}
          max={100}
          step={1}
          digits={0}
          hint={t("experiments.polarizer.change.transmission_hint")}
          onChange={(v) => onChange({ ...sheet, transmission: Math.min(1, Math.max(0.1, v / 100)) })}
        />
        <SliderField
          label={t("experiments.polarizer.change.extinction")}
          unit=""
          value={sheet.extinction > 0 ? 1 / sheet.extinction : 100000}
          min={10}
          max={100000}
          step={1}
          digits={0}
          log
          hint={t("experiments.polarizer.change.extinction_hint")}
          onChange={(v) => onChange({ ...sheet, extinction: 1 / Math.min(100000, Math.max(2, v)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "ideal",
            label: t("experiments.polarizer.figures.between_ideal", { n: between }),
            value: percent(stacked(between)),
            digits: 1,
            unit: "%",
          },
          {
            key: "real",
            label: t("experiments.polarizer.figures.between_real", { n: between }),
            value: percent(stacked(between, sheet)),
            digits: 2,
            unit: "%",
          },
          {
            key: "best",
            label: t("experiments.polarizer.figures.best_between"),
            value: shown.best_between,
            digits: 0,
          },
          {
            key: "one",
            label: t("experiments.polarizer.figures.one"),
            value: percent(shown.one),
            digits: 1,
            unit: "%",
          },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.polarizer.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "ideal", label: t("experiments.polarizer.chart.ideal"), color: hue(IDEAL_HUE) },
          { key: "real", label: t("experiments.polarizer.chart.real"), color: hue(REAL_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.polarizer.chart.light")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "n",
          title: t("experiments.polarizer.chart.between"),
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </WidgetCard>
  );
}

export function PolarizerModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.polarizer.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.polarizer.model.intro")}</p>
      <Equation
        tex={String.raw`I = I_0\,\cos^2\theta`}
        reads={t("experiments.polarizer.model.malus")}
        symbols={[
          { tex: "I", meaning: s("i"), unit: "W/m²" },
          { tex: "I_0", meaning: s("i0"), unit: "W/m²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`I_1 = \tfrac12\,I_L`}
        reads={t("experiments.polarizer.model.half")}
        symbols={[
          { tex: "I_1", meaning: s("i1"), unit: "W/m²" },
          { tex: "I_L", meaning: s("il"), unit: "W/m²" },
        ]}
      />
      <Equation
        tex={String.raw`I_3 = \tfrac12\,I_L\cos^2\varphi\,\cos^2(90^\circ - \varphi) = \tfrac18\,I_L\,\sin^2 2\varphi`}
        reads={t("experiments.polarizer.model.three")}
        symbols={[
          { tex: "I_3", meaning: s("i3"), unit: "W/m²" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`I = \tfrac12\,I_L\,\cos^{2(n+1)}\!\left(\frac{90^\circ}{n+1}\right) \;\longrightarrow\; \tfrac12\,I_L`}
        reads={t("experiments.polarizer.model.many")}
        symbols={[{ tex: "n", meaning: s("n") }]}
      />
    </>
  );
}

/** The light through the crossed pair over the middle filter's angle, ideal and real: an eighth at 45°. */
export function PolarizerTrick({ sheet, middleDeg }: { sheet: Sheet; middleDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 181 }, (_, k) => ({
        deg: k,
        ideal: percent(three(k)),
        real: percent(three(k, sheet)),
      })),
    [sheet],
  );
  return (
    <>
      <p>{t("experiments.polarizer.sweet.turns")}</p>
      <p>{t("experiments.polarizer.sweet.real")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.polarizer.sweet.chart_hint", {
          deg: formatNumber(middleDeg, 0, locale),
          share: formatNumber(percent(three(middleDeg)), 1, locale),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "ideal", label: t("experiments.polarizer.chart.ideal"), color: hue(IDEAL_HUE) },
          { key: "real", label: t("experiments.polarizer.chart.real"), color: hue(REAL_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.polarizer.chart.light")} (%)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "deg",
          title: `${t("experiments.polarizer.chart.middle")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

export function PolarizerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.polarizer.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("real")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
