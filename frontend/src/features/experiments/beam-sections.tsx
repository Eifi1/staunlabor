/**
 * The text below the beam exhibit's play: `BeamModel`, `BeamComputed`, `BeamTrick`.
 *
 * Apart from `beam-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `beam-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { BeamRequest } from "@/shared/types/experiments";
import { cm } from "./beam-views";
import { coilFieldT, periodS, radiusM } from "./simulate/beam";

/** The trick's chart: the slider's voltages, five volts apart. */
const CHART_VOLTS = Array.from({ length: 41 }, (_, k) => 100 + 5 * k);

export function BeamModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.beam.model.intro")}</p>
      <Equation
        tex={String.raw`e\,U = \tfrac12\, m\, v^2 \qquad\Rightarrow\qquad v = \sqrt{2\,\frac{e}{m}\,U}`}
        reads={t("experiments.beam.model.energy")}
        symbols={[
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "U", meaning: s("u"), unit: "V" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\vec F = -e\,\vec v \times \vec B, \qquad \frac{m\,v^2}{r} = e\,v\,B \quad\Rightarrow\quad r = \frac{m\,v}{e\,B}`}
        reads={t("experiments.beam.model.force")}
        symbols={[
          { tex: String.raw`\vec F`, meaning: s("f"), unit: "N" },
          { tex: String.raw`\vec B`, meaning: s("b"), unit: "T" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`B = \left(\frac45\right)^{3/2} \frac{\mu_0\, N\, I}{R}`}
        reads={t("experiments.beam.model.coils")}
        symbols={[
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
          { tex: "N", meaning: s("n"), unit: "" },
          { tex: "I", meaning: s("i"), unit: "A" },
          { tex: "R", meaning: s("r_coil"), unit: "m" },
        ]}
      />
      <p>{t("experiments.beam.model.uneven")}</p>
      <Equation
        tex={String.raw`r = \frac{1}{B}\,\sqrt{\frac{2\,U}{e/m}}`}
        reads={t("experiments.beam.model.radius")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "e/m", meaning: s("em"), unit: "C/kg" },
        ]}
      />
      <Equation
        tex={String.raw`r_\mathrm{h} = \frac{m\,v\cos\beta}{e\,B}, \qquad p = \frac{2\pi\, m\, v \sin\beta}{e\,B}`}
        reads={t("experiments.beam.model.helix")}
        symbols={[
          { tex: String.raw`r_\mathrm{h}`, meaning: s("r_h"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\vec B_\mathrm{M} = \frac{\mu_0\, q}{4\pi}\left(\frac{\vec x - \vec x_\mathrm{N}}{|\vec x - \vec x_\mathrm{N}|^3} - \frac{\vec x - \vec x_\mathrm{S}}{|\vec x - \vec x_\mathrm{S}|^3}\right), \qquad q = \frac{m_\mathrm{M}}{\ell}`}
        reads={t("experiments.beam.model.magnet")}
        symbols={[
          { tex: String.raw`\vec B_\mathrm{M}`, meaning: s("b_m"), unit: "T" },
          { tex: "q", meaning: s("q"), unit: "A·m" },
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "m" },
          { tex: String.raw`\vec x_\mathrm{N}, \vec x_\mathrm{S}`, meaning: s("x_poles"), unit: "m" },
          { tex: String.raw`m_\mathrm{M}`, meaning: s("moment"), unit: "A·m²" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
        ]}
      />
    </>
  );
}

export function BeamComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.beam.computed.${key}`);
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{d\vec x}{dt} = \vec v, \qquad \frac{d\vec v}{dt} = -\frac{e}{m}\,\vec v \times \big(\vec B_\mathrm{coils} + \vec B_\mathrm{M}(\vec x)\big), \qquad h = \min\left(\frac{2\pi}{240\,\omega},\ \frac{2\ \mathrm{mm}}{v}\right), \quad \omega = \frac{e}{m}\,|\vec B|`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "m" },
          { tex: String.raw`\vec v`, meaning: s("v_vec"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\vec B_\mathrm{coils}`, meaning: s("b_coils"), unit: "T" },
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{c("step")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Every circle takes the same time: its radius and its time once round over the voltage, at the page's current. */
export function BeamTrick({ tube }: { tube: BeamRequest["tube"] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.beam.symbols.${key}`);
  const rows = useMemo(() => {
    const field = coilFieldT(tube);
    return CHART_VOLTS.map((u) => ({ u, r: cm(radiusM(u, field)), T: periodS(field) * 1e9 }));
  }, [tube]);
  return (
    <>
      <p>{t("experiments.beam.sweet.trick")}</p>
      <Equation
        tex={String.raw`T = \frac{2\pi\, r}{v} = \frac{2\pi\, m}{e\,B}`}
        reads={t("experiments.beam.sweet.period")}
        symbols={[{ tex: "T", meaning: s("period"), unit: "s" }]}
      />
      <p>{t("experiments.beam.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "r", label: t("experiments.beam.chart.radius"), color: hue(0), axis: "r" },
            { key: "T", label: t("experiments.beam.chart.period"), color: hue(3), axis: "T", dashed: true },
          ]}
          axes={[
            {
              id: "r",
              title: `${t("experiments.beam.chart.radius")} (cm)`,
              orientation: "left",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
            {
              id: "T",
              title: `${t("experiments.beam.chart.period")} (ns)`,
              orientation: "right",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "u",
            title: `${t("experiments.beam.chart.voltage")} (V)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">{t("experiments.beam.chart.caption")}</figcaption>
      </figure>
      <p>{t("experiments.beam.sweet.weigh")}</p>
      <Equation
        tex={String.raw`\frac{e}{m} = \frac{2\,U}{B^2\, r^2}`}
        reads={t("experiments.beam.sweet.em")}
        symbols={[{ tex: "e/m", meaning: s("em"), unit: "C/kg" }]}
      />
    </>
  );
}
