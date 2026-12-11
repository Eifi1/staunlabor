/**
 * The text below the convection exhibit's play: `ConvectionBuild`, `ConvectionModel`, `ConvectionComputed`, `ConvectionTrick`.
 *
 * Apart from `convection-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `convection-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, Switch, ToggleGroup } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  LEAST_DEPTH_M,
  MOST_DEPTH_M,
  figures,
  neutralRayleigh,
  onset,
  type Layer,
  type OilName,
} from "./simulate/convection";
import { Equation } from "@eifi1/ui-kit/math";

const LID_HUE = 2;
const OPEN_HUE = 3;

export type Build = Pick<Layer, "depth_m" | "oil" | "top">;
const OILS_SHOWN: readonly OilName[] = ["thin", "medium", "thick"];

/** A heating's digits: three below a kelvin, two below ten, one above. */
export const kelvinDigits = (k: number) => (k < 1 ? 3 : k < 10 ? 2 : 1);

/** The dish: the oil's depth, which oil, the lid on or off. */
export function ConvectionBuild({
  build,
  heating,
  onChange,
}: {
  build: Build;
  heating: number;
  onChange: (next: Build) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.convection.change.${key}`);
  const f = figures({ ...build, heating_k: heating });
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("depth")}
          unit="mm"
          value={build.depth_m * 1000}
          min={LEAST_DEPTH_M * 1000}
          max={MOST_DEPTH_M * 1000}
          step={0.5}
          digits={1}
          hint={c("depth_hint")}
          onChange={(mm) => onChange({ ...build, depth_m: Math.min(MOST_DEPTH_M, Math.max(LEAST_DEPTH_M, mm / 1000)) })}
        />
        <ToggleGroup
          label={c("oil")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={build.oil}
          onChange={(v: OilName) => onChange({ ...build, oil: v })}
          options={OILS_SHOWN.map((name) => ({ value: name, label: c(`oils.${name}`) }))}
        />
        <Switch
          label={c("lid")}
          description={c("lid_hint")}
          checked={build.top === "lid"}
          onCheckedChange={(on: boolean) => onChange({ ...build, top: on ? "lid" : "open" })}
        />
        {build.top === "open" && <AlertBanner tone="info">{c("open")}</AlertBanner>}
      </div>
      <Figures
        tiles={[
          { key: "onset", label: c("onset"), value: f.onset_k, digits: kelvinDigits(f.onset_k), unit: "K" },
          { key: "pair", label: c("pair"), value: f.pair_width_m * 1000, digits: 1, unit: "mm" },
          { key: "settle", label: c("settle"), value: f.settle_s, digits: 1, unit: "s" },
          { key: "prandtl", label: c("prandtl"), value: f.prandtl, digits: 0 },
        ]}
      />
    </WidgetCard>
  );
}

export function ConvectionModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.convection.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.convection.model.intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Ra} = \frac{g\,\alpha\,\Delta T\,d^3}{\nu\,\kappa}`}
        reads={t("experiments.convection.model.rayleigh")}
        symbols={[
          { tex: String.raw`\mathrm{Ra}`, meaning: s("ra") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/K" },
          { tex: String.raw`\Delta T`, meaning: s("dt"), unit: "K" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "m²/s" },
        ]}
      />
      <p>{t("experiments.convection.model.threshold")}</p>
      <Equation
        tex={String.raw`\left(D^2 - a^2\right)^3 W = -a^2\,\mathrm{Ra}\,W, \qquad W = DW = \left(D^2 - a^2\right)^2 W = 0 \ \text{at a lid or the bottom}`}
        reads={t("experiments.convection.model.neutral")}
        symbols={[
          { tex: "W", meaning: s("w") },
          { tex: "D = d/dz", meaning: s("dz") },
          { tex: "z", meaning: s("z") },
          { tex: "a = k\\,d", meaning: s("a") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{t("experiments.convection.model.growth")}</p>
      <Equation
        tex={String.raw`\tau_0\,\frac{dA}{dt} = \varepsilon A - A^3, \qquad \varepsilon = \frac{\mathrm{Ra}}{\mathrm{Ra}_c} - 1, \qquad A \to \sqrt{\varepsilon}`}
        reads={t("experiments.convection.model.amplitude")}
        symbols={[
          { tex: "A", meaning: s("amp") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau_0`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\mathrm{Ra}_c`, meaning: s("ra_c") },
        ]}
      />
      <p>{t("experiments.convection.model.time")}</p>
      <p>{t("experiments.convection.model.left_out")}</p>
    </>
  );
}

/** How the page finds the threshold and steps the rolls. */
export function ConvectionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.convection.computed.${key}`);
  const s = (key: string) => t(`experiments.convection.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`W(z) = \cos q_0 z + B\cosh q z + \bar B\cosh \bar q z, \qquad q_0 = a\sqrt{\lambda - 1}, \quad q^2 = a^2\left(1 + \tfrac{\lambda}{2} + i\,\tfrac{\sqrt 3}{2}\lambda\right), \quad \mathrm{Ra} = \lambda^3 a^4`}
        reads={c("modes")}
        symbols={[
          { tex: String.raw`q_0, q`, meaning: s("q") },
          { tex: "B", meaning: s("b") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <Equation
        tex={String.raw`\tau_0 = \frac{\langle \Theta^2 \rangle + \big(\langle W'^2 \rangle + a^2 \langle W^2 \rangle\big)/(\mathrm{Pr}\,\mathrm{Ra}_c\,a^2)}{\langle W \Theta \rangle}\;\frac{d^2}{\kappa}, \qquad \Theta = \frac{\left(D^2 - a^2\right)^2 W}{a^2\,\mathrm{Ra}_c}, \qquad \mathrm{Pr} = \frac{\nu}{\kappa}`}
        reads={c("time")}
        symbols={[
          { tex: String.raw`\Theta`, meaning: s("theta") },
          { tex: String.raw`\langle\,\cdot\,\rangle`, meaning: s("mean") },
          { tex: String.raw`\mathrm{Pr}`, meaning: s("pr") },
        ]}
      />
      <Equation
        tex={String.raw`A(t + \Delta t)^{-2} = A(t)^{-2}\,e^{-2\varepsilon \Delta t/\tau_0} + \frac{1 - e^{-2\varepsilon \Delta t/\tau_0}}{\varepsilon}`}
        reads={c("step")}
        symbols={[{ tex: String.raw`\Delta t`, meaning: s("frame"), unit: "s" }]}
      />
      <p>{c("drawing")}</p>
    </>
  );
}

/** The neutral curves, under a lid and open, over the width of a roll pair:
 *  every width has its threshold, and the lowest decides. */
export function ConvectionTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 81 }, (_, k) => {
        const width = 1 + (4 * k) / 80;
        const a = (2 * Math.PI) / width;
        return { width, lid: neutralRayleigh("lid", a), open: neutralRayleigh("open", a) };
      }),
    [],
  );
  const lid = onset("lid");
  const open = onset("open");
  return (
    <>
      <p>{t("experiments.convection.sweet.trick")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "lid", label: t("experiments.convection.trick.lid"), color: hue(LID_HUE) },
            { key: "open", label: t("experiments.convection.trick.open"), color: hue(OPEN_HUE) },
          ]}
          axes={[
            {
              id: "y",
              title: t("experiments.convection.trick.ra"),
              format: (v) => formatNumber(v, 0, locale),
              domain: [0, 6000],
            },
          ]}
          x={{
            key: "width",
            title: t("experiments.convection.trick.width"),
            format: (v) => formatNumber(v, 1, locale),
          }}
          markers={[
            { x: (2 * Math.PI) / lid.wavenumber, y: lid.rayleigh, label: formatNumber(lid.rayleigh, 0, locale) },
            { x: (2 * Math.PI) / open.wavenumber, y: open.rayleigh, label: formatNumber(open.rayleigh, 0, locale) },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.convection.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.convection.sweet.numbers")}</p>
      <p>{t("experiments.convection.sweet.sources")}</p>
    </>
  );
}
