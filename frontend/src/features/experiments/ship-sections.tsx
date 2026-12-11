/**
 * The text below the ship exhibit's play: `ShipBuild`, `ShipModel`, `ShipComputed`, `ShipTrick`.
 *
 * Apart from `ship-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `ship-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { G_HUE, HULL_HUE, rad } from "./ship-views";
import { KEEL_M, curveM, figures, floats, type Hull, type Weight } from "./simulate/ship";
import { Equation } from "@eifi1/ui-kit/math";

const CHART_POINTS = 181;
/** The trick's three heights of the weight: the keel's foot, the deck, up the mast, m. */
const TRICK_HEIGHTS = [KEEL_M, 0.12, 0.35] as const;
const TRICK_HUES = [2, 0, 4];

export interface Build {
  hull: Hull;
  weightKg: number;
  damping: number;
}

export function ShipBuild({
  build,
  weight,
  onChange,
}: {
  build: Build;
  weight: Weight;
  onChange: (next: Build) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(build.hull, weight);
  const rows = useMemo(() => {
    const angles = Array.from({ length: CHART_POINTS }, (_, k) => (180 * k) / (CHART_POINTS - 1));
    const arms = curveM(build.hull, weight, angles);
    return angles.map((a, k) => ({ deg: a, arm: arms[k] * 100, small: f.gm_m * Math.sin(rad(a)) * 100 }));
  }, [build.hull, weight, f.gm_m]);
  // A build that would sink is not offered: the sliders stop where it floats.
  const change = (next: Build) => {
    if (floats(next.hull, { mass_kg: next.weightKg, height_m: weight.height_m })) onChange(next);
  };
  return (
    <WidgetCard title={t("experiments.ship.change.title")} hint={t("experiments.ship.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.ship.change.beam")}
          unit="cm"
          value={build.hull.beam_m * 100}
          min={12}
          max={40}
          step={1}
          digits={0}
          hint={t("experiments.ship.change.beam_hint")}
          onChange={(cm) => change({ ...build, hull: { ...build.hull, beam_m: cm / 100 } })}
        />
        <SliderField
          label={t("experiments.ship.change.weight")}
          unit="kg"
          value={build.weightKg}
          min={0.2}
          max={3}
          step={0.1}
          digits={1}
          hint={t("experiments.ship.change.weight_hint")}
          onChange={(kg) => change({ ...build, weightKg: Math.round(kg * 10) / 10 })}
        />
        <SliderField
          label={t("experiments.ship.change.damping")}
          unit="1/s"
          value={build.damping}
          min={0}
          max={2}
          step={0.05}
          digits={2}
          hint={t("experiments.ship.change.damping_hint")}
          onChange={(d) => change({ ...build, damping: Math.round(d * 100) / 100 })}
        />
      </div>
      <Figures
        tiles={[
          { key: "draft", label: t("experiments.ship.figures.draft"), value: f.draft_m * 100, digits: 1, unit: "cm" },
          { key: "kb", label: t("experiments.ship.figures.kb"), value: f.kb_m * 100, digits: 1, unit: "cm" },
          { key: "bm", label: t("experiments.ship.figures.bm"), value: f.bm_m * 100, digits: 1, unit: "cm" },
          { key: "kg", label: t("experiments.ship.figures.kg"), value: f.kg_m * 100, digits: 1, unit: "cm" },
          {
            key: "limit",
            label: t("experiments.ship.figures.limit"),
            value: f.weight_limit_m === null ? null : f.weight_limit_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "vanishing",
            label: t("experiments.ship.figures.vanishing"),
            value: f.gm_m > 0 ? (f.vanishing_deg ?? 180) : null,
            digits: 0,
            unit: "°",
          },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.ship.chart.curve_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "arm", label: t("experiments.ship.chart.arm"), color: hue(HULL_HUE) },
          { key: "small", label: t("experiments.ship.chart.small"), color: hue(G_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.ship.chart.arm")} (cm)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "deg", title: `${t("experiments.ship.chart.heel")} (°)`, format: (v) => formatNumber(v, 0, locale) }}
      />
    </WidgetCard>
  );
}

export function ShipModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ship.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ship.model.intro")}</p>
      <Equation
        tex={String.raw`\rho\,L\,b\,d = m_h + m_w`}
        reads={t("experiments.ship.model.draft")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "m_h", meaning: s("mh"), unit: "kg" },
          { tex: "m_w", meaning: s("mw"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`KG = \frac{m_h\,z_h + m_w\,z_w}{m_h + m_w}`}
        reads={t("experiments.ship.model.gravity")}
        symbols={[
          { tex: "KG", meaning: s("kg"), unit: "m" },
          { tex: "z_h", meaning: s("zh"), unit: "m" },
          { tex: "z_w", meaning: s("zw"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`GZ(\varphi) = y_B\cos\varphi + (z_B - KG)\sin\varphi`}
        reads={t("experiments.ship.model.arm")}
        symbols={[
          { tex: "GZ", meaning: s("gz"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "y_B, z_B", meaning: s("yzb"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`GM = KB + BM - KG, \qquad KB = \frac{d}{2}, \qquad BM = \frac{I}{V} = \frac{b^2}{12\,d}`}
        reads={t("experiments.ship.model.metacentre")}
        symbols={[
          { tex: "GM", meaning: s("gm"), unit: "m" },
          { tex: "KB", meaning: s("kb"), unit: "m" },
          { tex: "BM", meaning: s("bm"), unit: "m" },
          { tex: "I", meaning: s("i"), unit: "m⁴" },
          { tex: "V", meaning: s("v"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`GZ = \sin\varphi\left(GM + \tfrac12\,BM\,\tan^2\varphi\right) \approx GM\,\sin\varphi`}
        reads={t("experiments.ship.model.wall")}
        symbols={[
          { tex: "GZ", meaning: s("gz"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "GM", meaning: s("gm"), unit: "m" },
          { tex: "BM", meaning: s("bm"), unit: "m" },
        ]}
      />
    </>
  );
}

export function ShipComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ship.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ship.computed.system")}</p>
      <Equation
        tex={String.raw`I\,\ddot\varphi = -m\,g\,GZ(\varphi) - 2\beta\,I\,\dot\varphi, \qquad I = m_h k_h^2 + m_h (z_h - KG)^2 + m_w (z_w - KG)^2`}
        reads={t("experiments.ship.computed.roll")}
        symbols={[
          { tex: "I", meaning: s("inertia"), unit: "kg·m²" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "GZ", meaning: s("gz"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/s" },
          { tex: "k_h", meaning: s("kh"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{I}{m\,g\,GM}}`}
        reads={t("experiments.ship.computed.period")}
        symbols={[
          { tex: "T", meaning: s("t"), unit: "s" },
          { tex: "GM", meaning: s("gm"), unit: "m" },
        ]}
      />
      <p>{t("experiments.ship.computed.check")}</p>
      <p>{t("experiments.ship.computed.left_out")}</p>
    </>
  );
}

export function ShipTrick({ hull, weightKg }: { hull: Hull; weightKg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const angles = Array.from({ length: CHART_POINTS }, (_, k) => (180 * k) / (CHART_POINTS - 1));
    const curves = TRICK_HEIGHTS.map((h) => curveM(hull, { mass_kg: weightKg, height_m: h }, angles));
    return angles.map((a, k) => {
      const row: Record<string, number> = { deg: a };
      TRICK_HEIGHTS.forEach((_, i) => {
        row[`h${i}`] = curves[i][k] * 100;
      });
      return row;
    });
  }, [hull, weightKg]);
  return (
    <>
      <p>{t("experiments.ship.sweet.moves")}</p>
      <p>{t("experiments.ship.sweet.numbers")}</p>
      <p>{t("experiments.ship.sweet.high")}</p>
      <p className="text-sm text-secondary">{t("experiments.ship.chart.trick_hint")}</p>
      <SeriesChart
        rows={rows}
        series={TRICK_HEIGHTS.map((h, i) => ({
          key: `h${i}`,
          label: t("experiments.ship.chart.weight_at", { cm: formatNumber(h * 100, 0, locale) }),
          color: hue(TRICK_HUES[i]),
        }))}
        axes={[
          {
            id: "y",
            title: `${t("experiments.ship.chart.arm")} (cm)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "deg", title: `${t("experiments.ship.chart.heel")} (°)`, format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}
