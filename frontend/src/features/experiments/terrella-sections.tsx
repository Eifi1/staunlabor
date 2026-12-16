/**
 * The text below the terrella's play: `TerrellaModel` (the mathematical
 * background), `TerrellaComputed` (how it is computed) and `TerrellaTrick`
 * (Störmer's latitude over the magnet's strength, a chart).
 *
 * Apart from `terrella-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `terrella-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MAX_FIELD_T, MIN_FIELD_T, stormerLatitudeDeg, type Terrella } from "./simulate/terrella";

export function TerrellaModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.terrella.model.${key}`);
  const s = (key: string) => t(`experiments.terrella.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{d\hat v}{ds} = \frac{q}{p}\,\hat v \times \vec B, \qquad p = \gamma\,m\,v, \qquad p\,c = \sqrt{E_K^2 + 2E_K\,m c^2}`}
        reads={m("path")}
        symbols={[
          { tex: String.raw`\hat v`, meaning: s("v_hat") },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "p", meaning: s("p"), unit: "kg·m/s" },
          { tex: String.raw`\vec B`, meaning: s("B"), unit: "T" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "E_K", meaning: s("EK"), unit: "J" },
        ]}
      />
      <p>{m("dipole_intro")}</p>
      <Equation
        tex={String.raw`\vec B = \frac{\mu_0}{4\pi}\left[\frac{3\vec r\,(\vec M\cdot\vec r)}{r^5} - \frac{\vec M}{r^3}\right], \qquad B_0 = \frac{\mu_0 M}{4\pi a^3}`}
        reads={m("dipole")}
        symbols={[
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: String.raw`\vec M`, meaning: s("M"), unit: "A·m²" },
          { tex: "B_0", meaning: s("B0"), unit: "T" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("gyro_intro")}</p>
      <Equation
        tex={String.raw`r_g = \frac{p}{|q|\,B}`}
        reads={m("gyro")}
        symbols={[
          { tex: "r_g", meaning: s("rg"), unit: "m" },
          { tex: "B", meaning: s("B_abs"), unit: "T" },
        ]}
      />
      <p>{m("stormer_intro")}</p>
      <Equation
        tex={String.raw`C_{st} = \sqrt{\frac{\mu_0 M\,|q|}{4\pi\,p}} = a\,\sqrt{\frac{a}{r_{g0}}}, \qquad r = C_{st}\,\frac{\cos^2\lambda}{1 + \sqrt{1 + \cos^3\lambda}}`}
        reads={m("stormer")}
        symbols={[
          { tex: "C_{st}", meaning: s("Cst"), unit: "m" },
          { tex: "r_{g0}", meaning: s("rg0"), unit: "m" },
          { tex: "r", meaning: s("r_abs"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
        ]}
      />
      <p>{m("rings")}</p>
      <p>{m("tilt")}</p>
    </>
  );
}

export function TerrellaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.terrella.computed.${key}`);
  const s = (key: string) => t(`experiments.terrella.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\vec t = -\frac{\kappa\,\bar h}{2}\,\vec b, \quad \vec u\,' = \vec u + \vec u \times \vec t, \quad \vec u^{+} = \vec u + \vec u\,' \times \frac{2\vec t}{1 + t^2}, \quad \vec x^{+} = \vec x + h\,\vec u^{+}`}
        reads={c("boris")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u") },
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "a" },
          { tex: String.raw`\vec b`, meaning: s("b") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "h", meaning: s("h"), unit: "a" },
          { tex: String.raw`\bar h`, meaning: s("h_bar"), unit: "a" },
        ]}
      />
      <p>{c("step")}</p>
      <Equation
        tex={String.raw`\frac{p_\varphi}{p\,a} = \rho\,\hat v_\varphi - \kappa\,\frac{\rho^2}{r^3} = \text{const.}`}
        reads={c("integral")}
        symbols={[
          { tex: String.raw`p_\varphi`, meaning: s("p_phi"), unit: "kg·m²/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "a" },
          { tex: String.raw`\hat v_\varphi`, meaning: s("v_phi") },
        ]}
      />
      <p>{c("stream")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's chart: Störmer's latitude at this many fields, mT. */
const TRICK_POINTS = 56;
/** Its three energies, eV. */
const TRICK_ENERGIES = [250, 1000, 5000] as const;

/** Störmer's latitude over the field at the globe's equator, at three energies, and the reader's field. */
export function TerrellaTrick({ setup }: { setup: Terrella }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, values?: Record<string, string>) => t(`experiments.terrella.sweet.${key}`, values);
  const rows = useMemo(
    () =>
      Array.from({ length: TRICK_POINTS }, (_, i) => {
        const field = MIN_FIELD_T * Math.pow(MAX_FIELD_T / MIN_FIELD_T, i / (TRICK_POINTS - 1));
        const row: Record<string, number> = { mt: field * 1000 };
        for (const e of TRICK_ENERGIES)
          row[`e${e}`] = stormerLatitudeDeg({ field_t: field, energy_ev: e, tilt_deg: 0 });
        return row;
      }),
    [],
  );
  const series = TRICK_ENERGIES.map((e, i) => ({
    key: `e${e}`,
    label: k("energy", { kev: formatNumber(e / 1000, 2, locale) }),
    color: hue(i),
  }));
  return (
    <>
      <p>{k("trick")}</p>
      <p>{k("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[{ id: "y", title: `${k("latitude")} (°)`, format: (v) => formatNumber(v, 0, locale) }]}
          x={{ key: "mt", title: `${k("field")} (mT)`, format: (v) => formatNumber(v, 0, locale) }}
          references={[{ axis: "x", value: setup.field_t * 1000, label: k("yours") }]}
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">{k("caption")}</figcaption>
      </figure>
    </>
  );
}
