/**
 * The text below the pulfrich exhibit's play: `PulfrichBuild`, `PulfrichModel`, `PulfrichTrick`, `PulfrichComputed`.
 *
 * Apart from `pulfrich-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pulfrich-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { LATE_HUE, SEEN_HUE } from "./pulfrich-views";
import { figures, periodS, type Pulfrich } from "./simulate/pulfrich";

/** The page's sliders, as the exhibit allows: a bob at most half the length out. */
const LENGTH_M = { min: 0.6, max: 2.0 };
const AMPLITUDE_CM = { min: 5, max: 30 };
const DISTANCE_M = { min: 1, max: 4 };
export const DENSITY = { min: 0, max: 2 };
/** The trick's chart: the oval's reach at densities this far apart. */
const DENSITY_STEP = 0.02;

export const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

export function PulfrichBuild({ p, onBuild }: { p: Pulfrich; onBuild: (next: Pulfrich) => void }) {
  const { t } = useTranslation();
  const tiles: Tile[] = [
    {
      key: "period",
      label: t("experiments.pulfrich.figures.period"),
      value: periodS(p.length_m),
      digits: 2,
      unit: "s",
    },
  ];
  return (
    <WidgetCard title={t("experiments.pulfrich.change.title")} hint={t("experiments.pulfrich.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.pulfrich.change.length")}
          unit="m"
          value={p.length_m}
          min={LENGTH_M.min}
          max={LENGTH_M.max}
          step={0.05}
          digits={2}
          hint={t("experiments.pulfrich.change.length_hint")}
          onChange={(v) => onBuild({ ...p, length_m: clamp(v, LENGTH_M) })}
        />
        <SliderField
          label={t("experiments.pulfrich.change.amplitude")}
          unit="cm"
          value={p.amplitude_m * 100}
          min={AMPLITUDE_CM.min}
          max={AMPLITUDE_CM.max}
          step={1}
          digits={0}
          hint={t("experiments.pulfrich.change.amplitude_hint")}
          onChange={(v) => onBuild({ ...p, amplitude_m: clamp(v, AMPLITUDE_CM) / 100 })}
        />
        <SliderField
          label={t("experiments.pulfrich.change.distance")}
          unit="m"
          value={p.distance_m}
          min={DISTANCE_M.min}
          max={DISTANCE_M.max}
          step={0.1}
          digits={1}
          hint={t("experiments.pulfrich.change.distance_hint")}
          onChange={(v) => onBuild({ ...p, distance_m: clamp(v, DISTANCE_M) })}
        />
      </div>
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

export function PulfrichModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pulfrich.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pulfrich.model.intro")}</p>
      <Equation
        tex={String.raw`\Delta t = k\,d, \qquad \frac{I}{I_0} = 10^{-d}`}
        reads={t("experiments.pulfrich.model.delay")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "k", meaning: s("k"), unit: "ms" },
          { tex: "d", meaning: s("d") },
          { tex: String.raw`I/I_0`, meaning: s("light") },
        ]}
      />
      <Equation
        tex={String.raw`x(t) = A \sin \omega t, \qquad \omega = \sqrt{\frac{g}{L}}, \qquad v = A\,\omega`}
        reads={t("experiments.pulfrich.model.swing")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta x = x(t) - x(t - \Delta t) \approx v\,\Delta t`}
        reads={t("experiments.pulfrich.model.shift")}
        symbols={[
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`z = \frac{D\,b}{b \mp \Delta x}`}
        reads={t("experiments.pulfrich.model.crossing")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`z - D \approx \pm\,\frac{D}{b}\,v\,\Delta t`}
        reads={t("experiments.pulfrich.model.small")}
        symbols={[
          { tex: "z - D", meaning: s("depth"), unit: "m" },
          { tex: "D/b", meaning: s("ratio") },
        ]}
      />
    </>
  );
}

/** How far the oval reaches behind the plane and in front of it, against the glass's density. */
function reachRows(p: Pulfrich): Record<string, number>[] {
  const count = Math.round((DENSITY.max - DENSITY.min) / DENSITY_STEP);
  return Array.from({ length: count + 1 }, (_, i) => {
    const density = DENSITY.min + i * DENSITY_STEP;
    const shown = figures({ ...p, density });
    return { density, far: 100 * shown.farthest_m, near: 100 * shown.nearest_m };
  });
}

export function PulfrichTrick({ p }: { p: Pulfrich }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => reachRows(p), [p]);
  return (
    <>
      <p>{t("experiments.pulfrich.sweet.behind")}</p>
      <p>{t("experiments.pulfrich.sweet.back")}</p>
      <p>{t("experiments.pulfrich.sweet.dark")}</p>
      <p className="text-sm text-secondary">{t("experiments.pulfrich.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "far", label: t("experiments.pulfrich.sweet.far"), color: hue(SEEN_HUE) },
          { key: "near", label: t("experiments.pulfrich.sweet.near"), color: hue(LATE_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.pulfrich.sweet.reach")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "density",
          title: t("experiments.pulfrich.sweet.density"),
          format: (v) => formatNumber(v, 1, locale),
        }}
        references={[{ axis: "x", value: p.density, label: t("experiments.pulfrich.sweet.now") }]}
      />
    </>
  );
}

export function PulfrichComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pulfrich.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
