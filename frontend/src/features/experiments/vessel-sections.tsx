/**
 * The text below the vessel exhibit's play: `VesselBuild`, `VesselModel`, `VesselComputed`, `VesselTrick`.
 *
 * Apart from `vessel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `vessel-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { WIDEST_HOLE, figures, jetRange, levelExact, type DrainingVessel } from "./simulate/vessel";
import { Equation } from "@eifi1/ui-kit/math";
import { WATER_HUE } from "./vessel-views";

const CHART_POINTS = 401;
const RANGE_HUE = 2;

export function VesselBuild({
  vessel,
  onChange,
}: {
  vessel: DrainingVessel;
  onChange: (next: DrainingVessel) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(vessel);
  const widestMm = Math.min(15, vessel.diameter_m * WIDEST_HOLE * 1000);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const y = (vessel.fill_m * k) / (CHART_POINTS - 1);
        return { y: y * 100, range: jetRange(vessel, vessel.fill_m, y) };
      }),
    [vessel],
  );
  const dry = vessel.holes_m.filter((y) => y >= vessel.fill_m).length;
  return (
    <WidgetCard title={t("experiments.vessel.change.title")} hint={t("experiments.vessel.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.vessel.change.diameter")}
          unit="cm"
          value={vessel.diameter_m * 100}
          min={4}
          max={20}
          step={1}
          digits={0}
          hint={t("experiments.vessel.change.diameter_hint")}
          onChange={(v) =>
            onChange({
              ...vessel,
              diameter_m: v / 100,
              hole_diameter_m: Math.min(vessel.hole_diameter_m, (v / 100) * WIDEST_HOLE),
            })
          }
        />
        <SliderField
          label={t("experiments.vessel.change.hole")}
          unit="mm"
          value={vessel.hole_diameter_m * 1000}
          min={3}
          max={widestMm}
          step={0.5}
          digits={1}
          hint={t("experiments.vessel.change.hole_hint")}
          onChange={(v) => onChange({ ...vessel, hole_diameter_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.vessel.change.fill")}
          unit="cm"
          value={vessel.fill_m * 100}
          min={20}
          max={vessel.height_m * 100}
          step={1}
          digits={0}
          hint={t("experiments.vessel.change.fill_hint")}
          onChange={(v) => onChange({ ...vessel, fill_m: v / 100 })}
        />
        <SliderField
          label={t("experiments.vessel.change.discharge")}
          unit=""
          value={vessel.discharge}
          min={0.5}
          max={1}
          step={0.01}
          digits={2}
          hint={t("experiments.vessel.change.discharge_hint")}
          onChange={(v) => onChange({ ...vessel, discharge: v })}
        />
        <SliderField
          label={t("experiments.vessel.change.stand")}
          unit="cm"
          value={vessel.stand_m * 100}
          min={0}
          max={60}
          step={5}
          digits={0}
          hint={t("experiments.vessel.change.stand_hint")}
          onChange={(v) => onChange({ ...vessel, stand_m: v / 100 })}
        />
      </div>
      {dry > 0 && (
        <p className="text-sm text-secondary" role="status">
          {t("experiments.vessel.change.dry", { count: dry })}
        </p>
      )}
      <Figures
        tiles={[
          { key: "drain", label: t("experiments.vessel.figures.drain"), value: shown.drain_s, digits: 1, unit: "s" },
          { key: "half", label: t("experiments.vessel.figures.half"), value: shown.half_s, digits: 1, unit: "s" },
          {
            key: "speed",
            label: t("experiments.vessel.figures.speed"),
            value: shown.speed_m_s,
            digits: 2,
            unit: "m/s",
          },
          {
            key: "flow",
            label: t("experiments.vessel.figures.flow"),
            value: shown.outflow_l_min,
            digits: 2,
            unit: "l/min",
          },
          { key: "volume", label: t("experiments.vessel.figures.volume"), value: shown.volume_l, digits: 2, unit: "l" },
          {
            key: "farthest",
            label: t("experiments.vessel.figures.farthest"),
            value: shown.farthest_m,
            digits: 2,
            unit: "m",
          },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.vessel.chart.range_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "range", label: t("experiments.vessel.chart.range"), color: hue(WATER_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.vessel.chart.range")} (m)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "y",
          title: `${t("experiments.vessel.chart.hole")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </WidgetCard>
  );
}

export function VesselModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.vessel.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.vessel.model.intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,(h - y)}`}
        reads={t("experiments.vessel.model.torricelli")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`Q = \mu\,a\,v`}
        reads={t("experiments.vessel.model.flow")}
        symbols={[
          { tex: "Q", meaning: s("q"), unit: "m³/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "a", meaning: s("a"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`A\,\frac{dh}{dt} = -\mu\,a \sum_{k} \sqrt{2\,g\,(h - y_k)}`}
        reads={t("experiments.vessel.model.balance")}
        symbols={[
          { tex: "A", meaning: s("area"), unit: "m²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "y_k", meaning: s("yk"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`x = 2\,\sqrt{(h - y)\,(s + y)}`}
        reads={t("experiments.vessel.model.range")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
    </>
  );
}

export function VesselComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vessel.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\sqrt{h(t) - y} = \sqrt{h_0 - y} - \frac{\mu\,a}{A}\,\sqrt{\frac{g}{2}}\;t, \qquad T = \frac{A}{\mu\,a}\,\sqrt{\frac{2\,(h_0 - y)}{g}}`}
        reads={c("exact")}
        symbols={[
          { tex: "h_0", meaning: c("h0"), unit: "m" },
          { tex: "T", meaning: c("T"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VesselTrick({ vessel }: { vessel: DrainingVessel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lowest = vessel.holes_m[0];
  const drain = figures(vessel).drain_s;
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const time = (drain * 1.05 * k) / (CHART_POINTS - 1);
        const level = levelExact(vessel, lowest, time);
        return { s: time, depth: (level - lowest) * 100, range: jetRange(vessel, level, lowest) };
      }),
    [vessel, lowest, drain],
  );
  return (
    <>
      <p>{t("experiments.vessel.sweet.root")}</p>
      <p>{t("experiments.vessel.sweet.numbers")}</p>
      <p>{t("experiments.vessel.sweet.jet")}</p>
      <Equation
        tex={String.raw`\frac{h - y}{h_0 - y} = \left(1 - \frac{t}{T}\right)^2, \qquad t_{1/2} = \left(1 - \frac{1}{\sqrt{2}}\right) T`}
        reads={t("experiments.vessel.sweet.half")}
        symbols={[{ tex: "t_{1/2}", meaning: t("experiments.vessel.symbols.half"), unit: "s" }]}
      />
      <p className="text-sm text-secondary">{t("experiments.vessel.chart.time_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "depth", label: t("experiments.vessel.chart.depth"), color: hue(WATER_HUE), axis: "depth" },
          { key: "range", label: t("experiments.vessel.chart.range"), color: hue(RANGE_HUE), axis: "range" },
        ]}
        axes={[
          {
            id: "depth",
            title: `${t("experiments.vessel.chart.depth")} (cm)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
          {
            id: "range",
            title: `${t("experiments.vessel.chart.range")} (m)`,
            orientation: "right",
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "s",
          title: `${t("experiments.vessel.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}
