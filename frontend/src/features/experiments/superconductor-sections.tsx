/**
 * The text and the charts around the floating superconductor's play:
 * `ForceChart` (the two images' push and pull and their sum against the gap,
 * the weight and the balance), `SuperconductorModel`, `SuperconductorComputed`
 * and `SuperconductorTrick` (the heaviest disc that hangs against the cooling
 * height).
 *
 * Apart from `superconductor-page.tsx`, as every page since the size limits
 * (Marcel, 2026-12-11): the page holds the state and the play,
 * `superconductor-views.tsx` the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COOLING_MAX_M,
  COOLING_MIN_M,
  HALF_HEIGHT_M,
  MOMENT_A_M2,
  forceN,
  frozenPullN,
  heaviestKg,
  mirrorPushN,
  strongestPullN,
  type Setup,
  type SuperconductorFigures,
} from "./simulate/superconductor";

/** The force chart's rows across the gap, from naught to twice the cooling gap and 10 mm more. */
const ROWS = 240;
const REACH_MM = 10;
/** The sum's axis reaches this far past the weight or the strongest pull,
 *  the images' this far past their push at the cooling height. */
const SUM_ROOM = 1.6;
const IMAGE_ROOM = 2.5;
/** The trick's cooling gaps, every this many mm. */
const TRICK_STEP_MM = 0.25;

const within = (v: number, reach: number) => (Math.abs(v) <= reach ? v : null);

/** The two images' push (positive) and pull (negative) on one axis, their sum on
 *  another, against the gap; the weight, the cooling gap and the balance marked. */
export function ForceChart({ setup, f }: { setup: Setup; f: SuperconductorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.superconductor.forces.${key}`);
  const cooled = setup.cooling_gap_m + HALF_HEIGHT_M;
  const sumReach = SUM_ROOM * Math.max(f.weight_n, strongestPullN(MOMENT_A_M2, cooled));
  const imageReach = IMAGE_ROOM * mirrorPushN(MOMENT_A_M2, cooled);
  const rows = useMemo(() => {
    const lastMm = 2 * setup.cooling_gap_m * 1000 + REACH_MM;
    return Array.from({ length: ROWS + 1 }, (_, i) => {
      const mm = (lastMm * i) / ROWS;
      const z = mm / 1000 + HALF_HEIGHT_M;
      return {
        mm,
        push: within(mirrorPushN(MOMENT_A_M2, z), imageReach),
        pull: within(-frozenPullN(MOMENT_A_M2, z, cooled), imageReach),
        sum: within(forceN(MOMENT_A_M2, z, cooled), sumReach),
      };
    });
  }, [setup.cooling_gap_m, cooled, imageReach, sumReach]);
  const weight = setup.side === "above" ? f.weight_n : -f.weight_n;
  const series = [
    { key: "sum", label: c("sum"), color: hue(0), axis: "sum" },
    { key: "push", label: c("push"), color: hue(1), axis: "images", dashed: true },
    { key: "pull", label: c("pull"), color: hue(4), axis: "images", dashed: true },
  ];
  const markers =
    f.gap_m === null || f.net_n === null
      ? []
      : [{ x: f.gap_m * 1000, y: f.net_n, axis: "sum", label: c("balance"), tone: "brand" as const }];
  const n = (v: number) => formatNumber(v, 1, locale);
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          { id: "sum", title: `${c("sum_axis")} (N)`, domain: [-sumReach, sumReach], format: n },
          {
            id: "images",
            title: `${c("images_axis")} (N)`,
            domain: [-imageReach, imageReach],
            format: n,
            orientation: "right",
          },
        ]}
        x={{ key: "mm", title: `${c("gap")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        references={[
          { axis: "sum", value: weight, label: c("weight"), tone: "danger" },
          { axis: "x", value: setup.cooling_gap_m * 1000, label: c("cooled") },
        ]}
        markers={markers}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function SuperconductorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.superconductor.model.${key}`);
  const s = (key: string) => t(`experiments.superconductor.symbols.${key}`);
  const mu = { tex: String.raw`\mu`, meaning: s("mu"), unit: "A·m²" };
  const mu0 = { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" };
  const z = { tex: "z", meaning: s("z"), unit: "m" };
  const z0 = { tex: "z_0", meaning: s("z0"), unit: "m" };
  return (
    <>
      <p>{m("cold")}</p>
      <p>{m("pinning")}</p>
      <p>{m("magnet")}</p>
      <Equation
        tex={String.raw`\mu = \frac{B_r\,V}{\mu_0} = 1.83\ \text{A·m}^2`}
        reads={m("moment")}
        symbols={[mu, { tex: "B_r", meaning: s("Br"), unit: "T" }, { tex: "V", meaning: s("V"), unit: "m³" }, mu0]}
      />
      <p>{m("dipoles")}</p>
      <Equation
        tex={String.raw`F = \frac{3\mu_0\,\mu_1\,\mu_2}{2\pi\,d^4}`}
        reads={m("coaxial")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\mu_1, \mu_2`, meaning: s("mu12"), unit: "A·m²" },
          { tex: "d", meaning: s("d"), unit: "m" },
          mu0,
        ]}
      />
      <p>{m("images")}</p>
      <Equation
        tex={String.raw`F(z) = \frac{3\mu_0\,\mu^2}{2\pi}\left[\frac{1}{(2z)^4} - \frac{1}{(z + z_0)^4}\right]`}
        reads={m("kordyuk")}
        symbols={[{ tex: "F(z)", meaning: s("Fz"), unit: "N" }, mu, z, z0, mu0]}
      />
      <p>{m("spring")}</p>
      <Equation
        tex={String.raw`F(z) = \pm\, m\,g, \qquad z^* = \frac{z_0}{2^{4/5} - 1} = 1.35\,z_0`}
        reads={m("balance")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z^*", meaning: s("zstar"), unit: "m" },
        ]}
      />
      <p>{m("rests")}</p>
      <p>{m("bounce_intro")}</p>
      <Equation
        tex={String.raw`k = -\frac{dF}{dz} = \frac{6\mu_0\,\mu^2}{\pi}\left[\frac{2}{(2z)^5} - \frac{1}{(z + z_0)^5}\right], \qquad f = \frac{1}{2\pi}\sqrt{\frac{k}{m}}`}
        reads={m("bounce")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("warm")}</p>
    </>
  );
}

export function SuperconductorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.superconductor.computed.${key}`);
  const s = (key: string) => t(`experiments.superconductor.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("push")}</p>
      <Equation
        tex={String.raw`m\,\ddot x = -k\,x - c\,\dot x \quad\Rightarrow\quad x(t) = A\,e^{-\zeta\omega t}\,\sin\!\left(\omega\sqrt{1 - \zeta^2}\;t\right), \quad \omega = \sqrt{\frac{k}{m}}, \quad \zeta = \frac{c}{2m\omega}`}
        reads={c("oscillator")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "kg/s" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta"), unit: "1" },
        ]}
      />
      <p>{c("drawn")}</p>
      <Equation
        tex={String.raw`s = \tfrac12\,g\,t^2`}
        reads={c("fall")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("slow")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The heaviest disc the magnet holds hanging against how near it was cooled, the reader's disc and cooling marked. */
export function SuperconductorTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.superconductor.sweet.${key}`);
  const rows = useMemo(() => {
    const first = COOLING_MIN_M * 1000;
    const count = Math.round((COOLING_MAX_M * 1000 - first) / TRICK_STEP_MM);
    return Array.from({ length: count + 1 }, (_, i) => {
      const mm = first + i * TRICK_STEP_MM;
      return { mm, grams: log10Value(heaviestKg(mm / 1000) * 1000) };
    });
  }, []);
  const series = [{ key: "grams", label: k("heaviest"), color: hue(0) }];
  return (
    <>
      <p>{k("trick")}</p>
      <p>{k("numbers")}</p>
      <p className="text-sm text-secondary">{k("chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: `${k("heaviest")} (g)`, locale })]}
        x={{ key: "mm", title: `${k("cooling")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => formatNumber(10 ** v, 1, locale)}
        references={[
          { axis: "y", value: log10Value(setup.mass_kg * 1000) ?? 0, label: k("yours") },
          { axis: "x", value: setup.cooling_gap_m * 1000, label: k("cooled") },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
