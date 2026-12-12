/**
 * The text below the contact exhibit's play: `ContactBuild`, `ContactModel`, `ContactTrick`, `ContactComputed`.
 *
 * Apart from `contact-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `contact-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { type ContactTable } from "./contact-views";
import { MATERIAL_NAMES, fingerC, fingerHeatJM2, meltTimeS, type MaterialName } from "./simulate/contact";
import { Equation } from "@eifi1/ui-kit/math";

/** The trick's chart: the fingertip's first five seconds, every tenth. */
const TOUCH_SPAN_S = 5;

export const cm = (m: number) => m * 100;
/** J/m² as J/cm²: a fingertip touches about a square centimetre. */
export const perCm2 = (jM2: number) => jM2 / 1e4;

export function ContactBuild({ table, onTable }: { table: ContactTable; onTable: (next: ContactTable) => void }) {
  const { t } = useTranslation();
  const name = (n: MaterialName) => t(`experiments.contact.blocks.${n}`);
  return (
    <WidgetCard title={t("experiments.contact.change.title")} hint={t("experiments.contact.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.contact.change.room")}
          unit="°C"
          value={table.room_c}
          min={5}
          max={40}
          step={1}
          digits={0}
          hint={t("experiments.contact.change.room_hint")}
          onChange={(v) => onTable({ ...table, room_c: Math.min(40, Math.max(5, v)) })}
        />
        <SliderField
          label={t("experiments.contact.change.cube")}
          unit="cm"
          value={cm(table.cube_m)}
          min={1}
          max={6}
          step={0.5}
          digits={1}
          hint={t("experiments.contact.change.cube_hint")}
          onChange={(v) => onTable({ ...table, cube_m: Math.min(0.06, Math.max(0.01, v / 100)) })}
        />
      </div>
      <Figures
        title={t("experiments.contact.change.fingers")}
        tiles={MATERIAL_NAMES.map((n) => ({
          key: `finger-${n}`,
          label: name(n),
          value: fingerC(table.materials[n], table),
          digits: 1,
          unit: "°C",
        }))}
      />
      <Figures
        title={t("experiments.contact.change.melts")}
        tiles={(["aluminium", "steel"] as const).map((n) => ({
          key: `melt-${n}`,
          label: name(n),
          value: meltTimeS(table.materials[n], table) / 60,
          digits: 1,
          unit: "min",
        }))}
      />
    </WidgetCard>
  );
}

export function ContactModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.contact.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.contact.model.intro")}</p>
      <Equation
        tex={String.raw`e = \sqrt{k\,\rho\,c}`}
        reads={t("experiments.contact.model.effusivity")}
        symbols={[
          { tex: "e", meaning: s("e"), unit: "W·s½/(m²·K)" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T_c = \frac{e_H\,T_H + e_B\,T_B}{e_H + e_B}`}
        reads={t("experiments.contact.model.contact")}
        symbols={[
          { tex: "T_c", meaning: s("tc"), unit: "°C" },
          { tex: "T_H", meaning: s("th"), unit: "°C" },
          { tex: "T_B", meaning: s("tb"), unit: "°C" },
          { tex: "e_H, e_B", meaning: s("eh_eb"), unit: "W·s½/(m²·K)" },
        ]}
      />
      <Equation
        tex={String.raw`q(t) = \frac{e\,(T_B - T_0)}{\sqrt{\pi\,t}}, \qquad Q(t) = 2\,e\,(T_B - T_0)\sqrt{\frac{t}{\pi}}`}
        reads={t("experiments.contact.model.flux")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: "Q", meaning: s("Q"), unit: "J/m²" },
          { tex: "T_0", meaning: s("t0"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`s(t) = \frac{Q(t)}{\rho_E\,L} = \frac{2\,e\,(T_B - 0\,^\circ\mathrm{C})}{\rho_E\,L}\sqrt{\frac{t}{\pi}}`}
        reads={t("experiments.contact.model.ice")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\rho_E`, meaning: s("rho_ice"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{t_2}{t_1} = \left(\frac{e_1}{e_2}\right)^2`}
        reads={t("experiments.contact.model.ratio")}
        symbols={[
          { tex: "t_1, t_2", meaning: s("t12"), unit: "s" },
          { tex: "e_1, e_2", meaning: s("e12"), unit: "W·s½/(m²·K)" },
        ]}
      />
      <Equation
        tex={String.raw`\delta \approx 2\sqrt{\alpha\,t}, \qquad \alpha = \frac{k}{\rho\,c}`}
        reads={t("experiments.contact.model.depth")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "m²/s" },
        ]}
      />
    </>
  );
}

/** The heat the fingertip has lost into each block over its first seconds: the same √t, scaled by the blocks' e. */
export function ContactTrick({ table }: { table: ContactTable }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: TOUCH_SPAN_S * 10 + 1 }, (_, k) => {
        const s = k / 10;
        return {
          t: s,
          ...Object.fromEntries(MATERIAL_NAMES.map((n) => [n, perCm2(fingerHeatJM2(table.materials[n], table, s))])),
        };
      }),
    [table],
  );
  const series = MATERIAL_NAMES.map((n, i) => ({
    key: n,
    label: t(`experiments.contact.blocks.${n}`),
    color: hue(i),
  }));
  return (
    <>
      <p>{t("experiments.contact.sweet.finger")}</p>
      <p>{t("experiments.contact.sweet.ice")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.contact.sweet.chart_hint", { hand: formatNumber(table.hand_c, 1, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.contact.chart.heat")} (J/cm²)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "t", title: `${t("experiments.contact.chart.time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function ContactComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.contact.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
