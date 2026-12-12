/**
 * The text below the plates exhibit's play: `PlatesBuild`, `PlatesModel`, `PlatesTrick`, `PlatesComputed`.
 *
 * Apart from `plates-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `plates-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { COPPER_HUE, KINDS, type Kind } from "./plates-views";
import { fallTimeS, figures, type MagnetColumn, type Material, type Plate } from "./simulate/plates";
import { G } from "./simulate/constants";
import { Equation } from "@eifi1/ui-kit/math";

const MATERIAL_CHOICES: Material[] = ["copper", "aluminium", "brass", "plastic"];
const SLOTTED_HUE = 2;
const WHOLE_HUE = 3;
const FREE_HUE = 6;

/** The eddy currents' own field over the magnets' above which the page says
 *  the computation, which leaves it out, is stretched. */
const REACTION_SMALL = 0.1;

/** Tooth heights the build's chart runs over, in mm. */
const TEETH_MM = Array.from({ length: 59 }, (_, k) => k + 2);
/** Fields the trick's chart runs over, in T. */
const FIELDS_T = Array.from({ length: 36 }, (_, k) => 0.05 + k * 0.01);

export function PlatesBuild({
  column,
  plate,
  onChange,
}: {
  column: MagnetColumn;
  plate: Plate;
  onChange: (next: { column: MagnetColumn; plate: Plate }) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(column, plate), [column, plate]);
  const free = Math.sqrt((2 * column.drop_m) / G);
  const slotted = plate.tooth_m > 0;
  const set = (next: Partial<MagnetColumn>, nextPlate: Partial<Plate> = {}) =>
    onChange({ column: { ...column, ...next }, plate: { ...plate, ...nextPlate } });
  // The time through the column rather than the terminal speed: fine teeth
  // would reach theirs only far below the column's end.
  const rows = useMemo(() => {
    if (plate.material === "plastic") return [];
    const whole = fallTimeS(column, { ...plate, tooth_m: 0 });
    return TEETH_MM.map((mm) => ({ mm, slotted: fallTimeS(column, { ...plate, tooth_m: mm / 1000 }), whole, free }));
  }, [column, plate, free]);
  return (
    <WidgetCard title={t("experiments.plates.change.title")} hint={t("experiments.plates.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.plates.change.field")}
          unit="T"
          value={column.field_t}
          min={0.05}
          max={0.4}
          step={0.01}
          digits={2}
          hint={t("experiments.plates.change.field_hint")}
          onChange={(v) => set({ field_t: v })}
        />
        <SliderField
          label={t("experiments.plates.change.magnet")}
          unit="mm"
          value={(column.pitch_m / 2) * 1000}
          min={10}
          max={50}
          step={1}
          digits={0}
          hint={t("experiments.plates.change.magnet_hint")}
          onChange={(v) => set({ pitch_m: (2 * v) / 1000 })}
        />
        <SliderField
          label={t("experiments.plates.change.thickness")}
          unit="mm"
          value={plate.thickness_m * 1000}
          min={1}
          max={10}
          step={0.5}
          digits={1}
          hint={t("experiments.plates.change.thickness_hint")}
          onChange={(v) => set({}, { thickness_m: v / 1000 })}
        />
        {slotted && (
          <SliderField
            label={t("experiments.plates.change.tooth")}
            unit="mm"
            value={plate.tooth_m * 1000}
            min={2}
            max={60}
            step={1}
            digits={0}
            hint={t("experiments.plates.change.tooth_hint")}
            onChange={(v) => set({}, { tooth_m: v / 1000 })}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-4">
        <ToggleGroup
          label={t("experiments.plates.change.material")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={plate.material}
          onChange={(v: string) => set({}, { material: v as Material })}
          options={MATERIAL_CHOICES.map((m) => ({ value: m, label: t(`experiments.plates.materials.${m}`) }))}
        />
        <ToggleGroup
          label={t("experiments.plates.change.slots")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={slotted ? "slotted" : "whole"}
          onChange={(v: string) => set({}, { tooth_m: v === "slotted" ? 0.008 : 0 })}
          options={(["whole", "slotted"] as const).map((s) => ({
            value: s,
            label: t(`experiments.plates.change.cut.${s}`),
          }))}
        />
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {shown.terminal_m_s === null
          ? t("experiments.plates.change.free", { time: formatNumber(shown.fall_time_s, 2, locale) })
          : t("experiments.plates.change.status", {
              time: formatNumber(shown.fall_time_s, 1, locale),
              times: formatNumber(shown.fall_time_s / free, shown.fall_time_s / free < 10 ? 1 : 0, locale),
            })}
      </p>
      {shown.reaction !== null && shown.reaction > REACTION_SMALL && (
        <p className="text-sm text-secondary">
          {t("experiments.plates.change.reaction", { share: formatNumber(shown.reaction * 100, 0, locale) })}
        </p>
      )}
      <Figures
        tiles={[
          { key: "fall", label: t("experiments.plates.figures.fall"), value: shown.fall_time_s, digits: 2, unit: "s" },
          {
            key: "terminal",
            label: t("experiments.plates.figures.terminal"),
            value: shown.terminal_m_s === null ? null : shown.terminal_m_s * 100,
            digits: 1,
            unit: "cm/s",
          },
          {
            key: "share",
            label: t("experiments.plates.figures.share"),
            value: shown.share === null ? null : shown.share * 100,
            digits: 0,
            unit: "%",
          },
          {
            key: "mass",
            label: t("experiments.plates.figures.mass"),
            value: shown.mass_kg * 1000,
            digits: 0,
            unit: "g",
          },
          { key: "heat", label: t("experiments.plates.figures.heat"), value: shown.heat_w, digits: 2, unit: "W" },
          {
            key: "tau",
            label: t("experiments.plates.figures.tau"),
            value: shown.time_constant_s === null ? null : shown.time_constant_s * 1000,
            digits: 0,
            unit: "ms",
          },
        ]}
      />
      {rows.length > 0 ? (
        <>
          <p className="text-sm text-secondary">{t("experiments.plates.chart.teeth_hint")}</p>
          <SeriesChart
            rows={rows}
            series={[
              { key: "slotted", label: t("experiments.plates.chart.slotted"), color: hue(SLOTTED_HUE) },
              {
                key: "whole",
                label: t("experiments.plates.chart.whole"),
                color: hue(WHOLE_HUE),
                dashed: true,
              },
              {
                key: "free",
                label: t("experiments.plates.chart.free"),
                color: hue(FREE_HUE),
                dashed: true,
              },
            ]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.plates.chart.fall")} (s)`,
                format: (v) => formatNumber(v, 0, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "mm",
              title: `${t("experiments.plates.chart.tooth")} (mm)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
        </>
      ) : (
        <p className="text-sm text-secondary">{t("experiments.plates.chart.plastic")}</p>
      )}
    </WidgetCard>
  );
}

export function PlatesModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.plates.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.plates.model.intro")}</p>
      <Equation
        tex={String.raw`\vec J = \sigma\,\left(\vec E + \vec v \times \vec B\right)`}
        reads={t("experiments.plates.model.current")}
        symbols={[
          { tex: String.raw`\vec J`, meaning: s("j"), unit: "A/m²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "S/m" },
          { tex: String.raw`\vec E`, meaning: s("e"), unit: "V/m" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\vec B`, meaning: s("b"), unit: "T" },
        ]}
      />
      <Equation
        tex={String.raw`F = \bar c\,v, \qquad \bar c = \sigma\,d\,A\,\frac{B_0^2}{2}\,\eta`}
        reads={t("experiments.plates.model.brake")}
        symbols={[
          { tex: "F", meaning: s("f"), unit: "N" },
          { tex: String.raw`\bar c`, meaning: s("c"), unit: "N·s/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "A", meaning: s("a"), unit: "m²" },
          { tex: "B_0", meaning: s("b0"), unit: "T" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`m\,\frac{dv}{dt} = m\,g - \bar c\,v`}
        reads={t("experiments.plates.model.newton")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`v_E = \frac{m\,g}{\bar c} = \frac{\rho\,g}{\sigma\,\frac{B_0^2}{2}\,\eta}, \qquad \tau = \frac{m}{\bar c}`}
        reads={t("experiments.plates.model.terminal")}
        symbols={[
          { tex: "v_E", meaning: s("ve"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\eta_\infty = 1 - \left(\frac{\sin(k h/2)}{k h/2}\right)^2, \qquad k = \frac{2\pi}{\lambda}`}
        reads={t("experiments.plates.model.slots")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
    </>
  );
}

export function PlatesTrick({ column, plates }: { column: MagnetColumn; plates: Plate[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      FIELDS_T.map((field) => {
        const at = { ...column, field_t: field };
        const row: Record<string, number> = { field };
        plates.forEach((p, i) => {
          row[KINDS[i]] = fallTimeS(at, p);
        });
        return row;
      }),
    [column, plates],
  );
  const hues: Record<Kind, number> = { copper: COPPER_HUE, aluminium: 2, slotted: 0, plastic: 6 };
  return (
    <>
      <p>{t("experiments.plates.sweet.aluminium")}</p>
      <p>{t("experiments.plates.sweet.thickness")}</p>
      <p>{t("experiments.plates.sweet.slots")}</p>
      <p>{t("experiments.plates.sweet.heat")}</p>
      <p className="text-sm text-secondary">{t("experiments.plates.chart.field_hint")}</p>
      <SeriesChart
        rows={rows}
        series={KINDS.map((k) => ({
          key: k,
          label: t(`experiments.plates.short.${k}`),
          color: hue(hues[k]),
          dashed: k === "plastic",
        }))}
        axes={[
          {
            id: "y",
            title: `${t("experiments.plates.chart.fall")} (s)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "field",
          title: `${t("experiments.plates.chart.field")} (T)`,
          format: (v) => formatNumber(v, 2, locale),
        }}
      />
    </>
  );
}

export function PlatesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.plates.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\bar c_\text{piece} = \sigma\,d\,\frac{h}{2} \sum_{m \ge 1} \overline{b_m^2}\,\left(W - \frac{2}{q_m}\tanh\frac{q_m W}{2}\right), \qquad q_m = \frac{m\pi}{h}`}
        reads={c("piece")}
        symbols={[
          { tex: "b_m", meaning: c("bm"), unit: "T" },
          { tex: "W", meaning: c("w"), unit: "m" },
          { tex: "q_m", meaning: c("q"), unit: "1/m" },
        ]}
      />
      <Equation
        tex={String.raw`v(t) = v_E\left(1 - e^{-t/\tau}\right), \qquad s(t) = v_E\left(t - \tau\left(1 - e^{-t/\tau}\right)\right)`}
        reads={c("fall")}
        symbols={[{ tex: "s", meaning: c("s"), unit: "m" }]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
