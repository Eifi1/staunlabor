/**
 * The text below the kites-and-darts page's play: `PenroseModel`, `PenroseComputed`, `PenroseTrick`.
 *
 * Apart from `penrose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `penrose-views.tsx` the
 * drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DART_HUE, KITE_HUE } from "./penrose-views";
import { MOST_STEPS, PHI, figures } from "./simulate/penrose";

export function PenroseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.penrose.model.${key}`);
  const s = (key: string) => t(`experiments.penrose.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\varphi = \frac{1 + \sqrt{5}}{2} \approx 1.618, \qquad \varphi^2 = \varphi + 1`}
        reads={m("golden")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi") }]}
      />
      <p>{m("tiles")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A_K = L^2 \sin 36^\circ, \qquad A_D = \frac{L^2}{\varphi^2}\,\sin 108^\circ \\ \frac{A_K}{A_D} = \varphi \end{gathered}`}
        reads={m("areas")}
        symbols={[
          { tex: "A_K", meaning: s("AK") },
          { tex: "A_D", meaning: s("AD") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <p>{m("cut")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix} k_{n+1} \\ d_{n+1} \end{pmatrix} = M \begin{pmatrix} k_n \\ d_n \end{pmatrix}, \quad M = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}`}
        reads={m("substitution")}
        symbols={[
          { tex: "k_n", meaning: s("kn") },
          { tex: "d_n", meaning: s("dn") },
          { tex: "n", meaning: s("n") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} M^n = \begin{pmatrix} F_{2n+1} & F_{2n} \\ F_{2n} & F_{2n-1} \end{pmatrix} \\ F_{j+1} = F_j + F_{j-1}, \quad F_1 = F_2 = 1 \end{gathered}`}
        reads={m("fibonacci")}
        symbols={[{ tex: "F_j", meaning: s("F") }]}
      />
      <p>{m("limit")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M \begin{pmatrix} \varphi \\ 1 \end{pmatrix} = \varphi^2 \begin{pmatrix} \varphi \\ 1 \end{pmatrix} \\ \frac{k_n}{d_n} \to \varphi \quad (n \to \infty) \end{gathered}`}
        reads={m("eigen")}
        symbols={[
          { tex: String.raw`\varphi^2`, meaning: s("phi2") },
          { tex: String.raw`k_n / d_n`, meaning: s("ratio") },
        ]}
      />
      <p>{m("vertices")}</p>
    </>
  );
}

export function PenroseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.penrose.computed.${key}`);
  const s = (key: string) => t(`experiments.penrose.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p = A + \frac{B - A}{\varphi^2}, \quad w = A + \frac{C - A}{\varphi} \\ s = Q + \frac{R - Q}{\varphi} \end{gathered}`}
        reads={c("cut")}
        symbols={[
          { tex: "A, B, C", meaning: s("ABC") },
          { tex: "P, Q, R", meaning: s("PQR") },
          { tex: "p, w, s", meaning: s("pws") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z = a + b\,\zeta + c\,\zeta^2 + d\,\zeta^3 \\ \zeta = e^{i\pi/5}, \qquad \frac{1}{\varphi} = \zeta^2 - \zeta^3 \end{gathered}`}
        reads={c("exact")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "a, b, c, d", meaning: s("abcd") },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
        ]}
      />
      <p>{c("vertices")}</p>
      <p>{c("eigen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The kites per dart after each cut, from the sun and from the star, against φ. */
function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_STEPS }, (_, i) => ({
        x: i + 1,
        sun: figures("sun", i + 1).kites_per_dart ?? 0,
        star: figures("star", i + 1).kites_per_dart ?? 0,
      })),
    [],
  );
  const k = (key: string) => t(`experiments.penrose.trick.${key}`);
  const series = [
    { key: "sun", label: k("sun"), color: hue(KITE_HUE), curve: "linear" as const },
    { key: "star", label: k("star"), color: hue(DART_HUE), curve: "linear" as const },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: k("axis_ratio"), domain: [1, 2], format: (v) => formatNumber(v, 2, locale) }]}
        x={{ key: "x", title: k("axis_cuts"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "y", value: PHI, label: "φ" }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function PenroseTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.penrose.sweet.trick")}</p>
      <p>{t("experiments.penrose.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.penrose.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.penrose.sweet.never")}</p>
    </>
  );
}
