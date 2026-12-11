/**
 * The text below the glass exhibit's play: `GlassBuild`, `GlassModel`, `GlassComputed`, `GlassTrick`.
 *
 * Apart from `glass-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `glass-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { figures, type Glass } from "./simulate/glass";
import { Equation } from "@eifi1/ui-kit/math";

/** The chart's points, a hundredth of the bowl's height apart. */
export const CHART_POINTS = 100;
/** Half full, the share of the full glass's added term: (1/2)⁴. */
const HALF_SHARE = 0.5 ** 4;
const SHARE_HUE = 3;

export function GlassBuild({ glass, onChange }: { glass: Glass; onChange: (next: Glass) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glass.change.${key}`);
  const shown = figures(glass, 1);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("radius")}
          unit="cm"
          value={glass.radius_m * 100}
          min={2}
          max={6}
          step={0.1}
          digits={1}
          hint={c("radius_hint")}
          onChange={(v) => onChange({ ...glass, radius_m: Math.min(0.06, Math.max(0.02, v / 100)) })}
        />
        <SliderField
          label={c("wall")}
          unit="mm"
          value={glass.wall_m * 1000}
          min={0.5}
          max={4}
          step={0.1}
          digits={1}
          hint={c("wall_hint")}
          onChange={(v) => onChange({ ...glass, wall_m: Math.min(0.004, Math.max(0.0005, v / 1000)) })}
        />
        <SliderField
          label={c("height")}
          unit="cm"
          value={glass.height_m * 100}
          min={4}
          max={16}
          step={0.5}
          digits={1}
          hint={c("height_hint")}
          onChange={(v) => onChange({ ...glass, height_m: Math.min(0.16, Math.max(0.04, v / 100)) })}
        />
        <SliderField
          label={c("liquid")}
          unit="kg/m³"
          value={glass.liquid_kg_m3}
          min={600}
          max={1600}
          step={10}
          digits={0}
          marks={[790, 1000]}
          hint={c("liquid_hint")}
          onChange={(v) => onChange({ ...glass, liquid_kg_m3: Math.min(1600, Math.max(600, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "ring", label: c("ring"), value: shown.ring_hz, digits: 1, unit: "Hz" },
          { key: "empty", label: c("empty"), value: shown.empty_hz, digits: 1, unit: "Hz" },
          { key: "full", label: c("full"), value: shown.full_hz, digits: 1, unit: "Hz" },
          { key: "full_cents", label: c("full_cents"), value: shown.full_cents, digits: 0, unit: "Cent" },
        ]}
      />
    </WidgetCard>
  );
}

export function GlassModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.glass.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.glass.model.intro")}</p>
      <Equation
        tex={String.raw`\omega_n = \frac{n\,(n^2 - 1)}{\sqrt{n^2 + 1}}\,\sqrt{\frac{E\,I}{\rho_g A\,R^4}}, \qquad \frac{I}{A} = \frac{a^2}{12}, \qquad n = 2:\ \frac{6}{\sqrt 5}`}
        reads={t("experiments.glass.model.ring")}
        symbols={[
          { tex: String.raw`\omega_n = 2\pi f`, meaning: s("omega"), unit: "1/s" },
          { tex: "n", meaning: s("n") },
          { tex: "E", meaning: s("e"), unit: "Pa" },
          { tex: "I", meaning: s("i"), unit: "m⁴" },
          { tex: "A", meaning: s("a_cross"), unit: "m²" },
          { tex: String.raw`\rho_g`, meaning: s("rho_g"), unit: "kg/m³" },
          { tex: "R", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.shell")}</p>
      <Equation
        tex={String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{3E}{5\rho_g}}\;\frac{a}{R^2}\,\sqrt{1 + \frac{4}{3}\left(\frac{R}{H}\right)^4}`}
        reads={t("experiments.glass.model.empty")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "H", meaning: s("h_bowl"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.water")}</p>
      <Equation
        tex={String.raw`\left(\frac{f_0}{f}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l}{\rho_g}\,\frac{R}{a}\left(\frac{h}{H}\right)^4, \qquad \alpha \approx 1.25`}
        reads={t("experiments.glass.model.loaded")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\rho_l`, meaning: s("rho_l"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.finger")}</p>
    </>
  );
}

export function GlassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glass.computed.${key}`);
  const s = (key: string) => t(`experiments.glass.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{U}{K + W(h)}, \qquad \frac{W(h)}{K} = \frac{\alpha}{5}\,\frac{\rho_l}{\rho_g}\,\frac{R}{a}\left(\frac{h}{H}\right)^4`}
        reads={c("oscillator")}
        symbols={[
          { tex: String.raw`\omega = 2\pi f`, meaning: s("omega_f"), unit: "1/s" },
          { tex: "U", meaning: s("u"), unit: "J" },
          { tex: "K", meaning: s("k"), unit: "J·s²" },
          { tex: "W(h)", meaning: s("w_h"), unit: "J·s²" },
        ]}
      />
      <Equation
        tex={String.raw`w(\theta, t) = A_w\,\sin\big(n\,(\theta - \varphi)\big)\cos(\omega t), \qquad \theta_{\text{still}} = \varphi + k\,\frac{\pi}{n}, \quad k = 0, \ldots, 2n - 1`}
        reads={c("swing")}
        symbols={[
          { tex: String.raw`w(\theta, t)`, meaning: s("w"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "A_w", meaning: s("amp"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlassTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, k) => k / CHART_POINTS).map((x) => ({
        fill: x * 100,
        share: x ** 4 * 100,
      })),
    [],
  );
  return (
    <>
      <p>{t("experiments.glass.sweet.trick")}</p>
      <p>{t("experiments.glass.sweet.numbers")}</p>
      <p>{t("experiments.glass.sweet.sources")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[{ key: "share", label: t("experiments.glass.trick.share"), color: hue(SHARE_HUE) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.glass.trick.share")} (%)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "fill",
            title: `${t("experiments.glass.trick.fill")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[{ axis: "x", value: 50, label: `${formatNumber(HALF_SHARE * 100, 2, locale)} %` }]}
        />
        <figcaption className="text-center text-caption text-muted">{t("experiments.glass.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
