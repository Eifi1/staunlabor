/**
 * The text below the rijke exhibit's play: `RijkeBuild`, `RijkeModel`, `RijkeComputed`, `RijkeTrick`.
 *
 * Apart from `rijke-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rijke-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { MOTION_HUE, PRESSURE_HUE } from "./rijke-views";
import { figures, motionShare, pressureShare, type Tube } from "./simulate/rijke";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** What the defaults carry: the engine's tube and where the page starts, the
 *  grid's place and how much it warms the air. */
export type Start = Tube & { grid_m: number; warming_k: number };
const TRICK_POINTS = 200;
const PRODUCT_HUE = 1;

export function RijkeBuild({ tube, onChange }: { tube: Tube; onChange: (next: Tube) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rijke.change.${key}`);
  const shown = figures(tube, tube.length_m / 4, 0);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("length")}
          unit="m"
          value={tube.length_m}
          min={0.5}
          max={3}
          step={0.05}
          digits={2}
          hint={c("length_hint")}
          onChange={(v) => onChange({ ...tube, length_m: Math.min(3, Math.max(0.5, v)) })}
        />
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={tube.diameter_m * 100}
          min={1}
          max={15}
          step={0.5}
          digits={1}
          hint={c("diameter_hint")}
          onChange={(v) => onChange({ ...tube, diameter_m: Math.min(0.15, Math.max(0.01, v / 100)) })}
        />
        <SliderField
          label={c("air")}
          unit="°C"
          value={tube.air_c}
          min={-30}
          max={50}
          step={1}
          digits={0}
          hint={c("air_hint")}
          onChange={(v) => onChange({ ...tube, air_c: Math.min(50, Math.max(-30, v)) })}
        />
        <SliderField
          label={c("losses")}
          unit="1/s"
          value={tube.losses_per_s}
          min={1}
          max={100}
          step={1}
          digits={0}
          log
          hint={c("losses_hint")}
          onChange={(v) => onChange({ ...tube, losses_per_s: Math.min(100, Math.max(1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "tone", label: c("tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
          { key: "end", label: c("end"), value: shown.end_m * 100, digits: 2, unit: "cm" },
          { key: "onset", label: c("onset"), value: shown.onset_k, digits: 0, unit: "K" },
          { key: "onset_w", label: c("onset_w"), value: shown.onset_w, digits: 0, unit: "W" },
        ]}
      />
    </WidgetCard>
  );
}

export function RijkeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rijke.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rijke.model.intro")}</p>
      <Equation
        tex={String.raw`f = \frac{c}{2L'}, \qquad L' = L + 2 \cdot 0.6133\,r, \qquad c = 331.3\,\sqrt{1 + \frac{\theta}{273.15}}\ \text{m/s}`}
        reads={t("experiments.rijke.model.tone")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "L'", meaning: s("l_eff"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <p>{t("experiments.rijke.model.rayleigh")}</p>
      <Equation
        tex={String.raw`D = \frac{1}{2}\,\sin(\omega\tau)\; f\;\frac{\Delta T}{T_0}\;\sin\frac{2\pi\,(x + \Delta)}{L'}`}
        reads={t("experiments.rijke.model.drive")}
        symbols={[
          { tex: "D", meaning: s("drive"), unit: "1/s" },
          { tex: String.raw`\omega = 2\pi f`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\Delta T`, meaning: s("warming"), unit: "K" },
          { tex: "T_0", meaning: s("room"), unit: "K" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\Delta = 0.6133\,r`, meaning: s("end"), unit: "m" },
        ]}
      />
      <p>{t("experiments.rijke.model.losses")}</p>
      <Equation
        tex={String.raw`g = D - \delta, \qquad g > 0:\ \text{the tube sounds}`}
        reads={t("experiments.rijke.model.growth")}
        symbols={[
          { tex: "g", meaning: s("growth"), unit: "1/s" },
          { tex: String.raw`\delta`, meaning: s("losses"), unit: "1/s" },
        ]}
      />
      <p>{t("experiments.rijke.model.numbers")}</p>
    </>
  );
}

export function RijkeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rijke.computed.${key}`);
  const s = (key: string) => t(`experiments.rijke.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\bar u = C\,\sqrt{2gh\,\frac{\Delta T}{T_0 + \Delta T}}, \qquad h = L - x, \qquad P = \rho_0\,c_p\,S\,\bar u\,\Delta T`}
        reads={c("draft")}
        symbols={[
          { tex: String.raw`\bar u`, meaning: s("draft"), unit: "m/s" },
          { tex: "C", meaning: s("discharge") },
          { tex: "g", meaning: s("gravity"), unit: "m/s²" },
          { tex: "h", meaning: s("column"), unit: "m" },
          { tex: "P", meaning: s("power"), unit: "W" },
          { tex: String.raw`\rho_0`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c_p", meaning: s("cp"), unit: "J/(kg·K)" },
          { tex: "S", meaning: s("area"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{Q'(t)}{\bar Q} = \frac{1}{2}\,\frac{u'(t - \tau)}{\bar u}, \qquad \tau = 0.2\,\frac{d}{\bar u}`}
        reads={c("lag")}
        symbols={[
          { tex: String.raw`Q', \bar Q`, meaning: s("heat"), unit: "W" },
          { tex: "u'", meaning: s("swing"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "d", meaning: s("wire"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`s^2 + \omega^2 + K\,e^{-s\tau} = 0, \qquad s \approx i\omega + D`}
        reads={c("root")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "1/s" },
          { tex: "K", meaning: s("k"), unit: "1/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\dot a = g\,a\,(1 - a^2)\ \ (g > 0), \qquad \dot a = g\,a\ \ (g \le 0)`}
        reads={c("swell")}
        symbols={[{ tex: "a", meaning: s("a") }]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RijkeTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const defaults = useExperimentsDefaults();
  const tube = (defaults.data?.rijke as Start | undefined) ?? null;
  const rows = useMemo(
    () =>
      tube
        ? Array.from({ length: TRICK_POINTS + 1 }, (_, k) => (k / TRICK_POINTS) * tube.length_m).map((m) => ({
            place: m * 100,
            pressure: pressureShare(tube, m),
            motion: motionShare(tube, m),
            product: pressureShare(tube, m) * motionShare(tube, m),
          }))
        : [],
    [tube],
  );
  return (
    <>
      <p>{t("experiments.rijke.sweet.trick")}</p>
      <p>{t("experiments.rijke.sweet.numbers")}</p>
      <p>{t("experiments.rijke.sweet.sources")}</p>
      {tube && (
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[
              { key: "pressure", label: t("experiments.rijke.trick.pressure"), color: hue(PRESSURE_HUE) },
              { key: "motion", label: t("experiments.rijke.trick.motion"), color: hue(MOTION_HUE) },
              { key: "product", label: t("experiments.rijke.trick.product"), color: hue(PRODUCT_HUE), dashed: true },
            ]}
            axes={[
              {
                id: "y",
                title: t("experiments.rijke.trick.share"),
                format: (v) => formatNumber(v, 1, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "place",
              title: `${t("experiments.rijke.trick.place")} (cm)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[
              { axis: "x", value: (tube.length_m / 4) * 100, label: "L/4" },
              { axis: "x", value: (tube.length_m / 2) * 100, label: "L/2" },
            ]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rijke.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
