/**
 * The text below the play of the triangle that cannot be: `ImpossibleModel`,
 * `ImpossibleComputed`, `ImpossibleTrick`.
 *
 * Apart from `impossible-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `impossible-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, TextLink, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry } from "./exhibits";
import { figures, gapM, type View } from "./simulate/impossible";

const GAP_HUE = 1;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.impossible.${part}.${key}`);
}

export function ImpossibleModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\alpha + \beta + \gamma = 180^\circ \neq 3 \cdot 90^\circ = 270^\circ`}
        reads={m("angles")}
        symbols={[{ tex: String.raw`\alpha, \beta, \gamma`, meaning: s("angles"), unit: "°" }]}
      />
      <p>{m("built")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \overrightarrow{PQ} = L\,(\mathbf{e}_x + \mathbf{e}_y + \mathbf{e}_z) \\[4pt] |PQ| = \sqrt{3}\,L \end{gathered}`}
        reads={m("diagonal")}
        symbols={[
          { tex: "P, Q", meaning: s("PQ") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\mathbf{e}_x, \mathbf{e}_y, \mathbf{e}_z`, meaning: s("axes") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} g \approx \sqrt{3}\,L\,\sin\theta \\[4pt] \cos\theta = \cos\nu\,\cos\psi \end{gathered}`}
        reads={m("gap")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{s_Q}{s_P} = \frac{D + h}{D - h}, \qquad h = \tfrac{\sqrt{3}}{2}\,L`}
        reads={m("thicker")}
        symbols={[
          { tex: "s_P, s_Q", meaning: s("sPQ"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("cut")}</p>
      <p>{m("others")}</p>
      <p>
        {m("kin")} <TextLink href={exhibitEntry("chair").path}>{t("experiments.exhibits.chair.title")}</TextLink>{" "}
        <TextLink href={exhibitEntry("room").path}>{t("experiments.exhibits.room.title")}</TextLink>
      </p>
    </>
  );
}

export function ImpossibleComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("place")}</p>
      <Equation
        tex={String.raw`\mathbf{p} = \mathbf{r}_\perp\,\frac{D}{D - \mathbf{r}\cdot\mathbf{u}}`}
        reads={c("project")}
        symbols={[
          { tex: String.raw`\mathbf{p}`, meaning: s("p"), unit: "m" },
          { tex: String.raw`\mathbf{r}`, meaning: s("r"), unit: "m" },
          { tex: String.raw`\mathbf{r}_\perp`, meaning: s("rperp"), unit: "m" },
          { tex: String.raw`\mathbf{u}`, meaning: s("u") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`g = \frac{2h\,\sin\theta\;D^2}{D^2 - h^2\cos^2\theta}`}
        reads={c("gap")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{c("order")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: how fast the gap opens with the angle off the line, and where the reader's eye is on it. */
export function ImpossibleTrick({ view }: { view: View }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = useWords("sweet");
  const { distance_m: distance } = view;
  const rows = useMemo(
    () => Array.from({ length: 91 }, (_, deg) => ({ deg, gap: 100 * gapM((deg * Math.PI) / 180, distance) })),
    [distance],
  );
  const shown = figures(view);
  // From behind the line the gap is the same as from in front, the angle counted from its other end.
  const off = Math.min(shown.off_deg, 180 - shown.off_deg);
  const series = [{ key: "gap", label: t("experiments.impossible.trick.gap"), color: hue(GAP_HUE) }];
  return (
    <>
      <p>{w("cube")}</p>
      <p>{w("numbers")}</p>
      <figure className="space-y-1" data-no-dock>
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.impossible.trick.gap")} (cm)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "deg",
            title: `${t("experiments.impossible.trick.off")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[{ key: "thick", axis: "y", value: view.thick_cm }]}
          markers={[{ x: off, y: 100 * shown.gap_m }]}
        />
        {/* The line and the point are named here: on the plot their words lie on each other near 0°. */}
        <StaticLegend
          entries={[
            ...seriesLegendEntries(series),
            {
              key: "thick",
              label: t("experiments.impossible.trick.thick"),
              color: "var(--text-muted)",
              marker: "stroke",
              dash: 1,
            },
            { key: "here", label: t("experiments.impossible.trick.here"), color: "var(--brand)", marker: "dot" },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.impossible.trick.caption", { distance: formatNumber(distance, 0, locale) })}
        </figcaption>
      </figure>
      <p>{w("brain")}</p>
    </>
  );
}
