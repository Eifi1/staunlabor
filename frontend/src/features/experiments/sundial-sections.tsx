/**
 * The text below the standing sundial's play: `SundialModel`, `SundialTrick`,
 * `SundialComputed`; and `EquationChart`, the year's equation of time, which
 * the play draws under the dial.
 *
 * Apart from `sundial-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `sundial-views.tsx` the
 * drawing.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { monthStart, type DayPoint } from "./simulate/sundial";
import { SHADOW_HUE, SUN_HUE, clockText, dateText } from "./sundial-views";

/** A day of the year on a chart's axis, "21. Juni". */
const dayLabel = (year: number, locale: string) => (day: number) => dateText(year, Math.round(day), locale, false);

/** The charts' date axis: a tick on the first of January, April, July and
 *  October (recharts' own fell on day 0, the year before's last). */
const dateAxis = (title: string, year: number, locale: string) => ({
  key: "day",
  title,
  format: dayLabel(year, locale),
  tickValues: [1, 4, 7, 10].map((month) => monthStart(year, month)),
});

/** The equation of time over the year at each day's true noon, the day shown
 *  marked: minutes the Sun is ahead of the mean clock. Kept as it is while
 *  the day runs (`memo`): its year and day do not change then, and a chart of
 *  a year redrawn sixty times a second cost the run its frames. */
export const EquationChart = memo(function EquationChart({
  curve,
  year,
  day,
}: {
  curve: DayPoint[];
  year: number;
  day: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => curve.map((p) => ({ day: p.day, eot: p.equation_of_time_min })), [curve]);
  const series = [{ key: "eot", label: t("experiments.sundial.chart.eot"), color: hue(SUN_HUE) }];
  return (
    <figure className="space-y-1">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.sundial.chart.eot")} (min)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={dateAxis(t("experiments.sundial.chart.date"), year, locale)}
        references={[
          { key: "zero", axis: "y", value: 0, label: "0" },
          { key: "today", axis: "x", value: day, label: dateText(year, day, locale, false) },
        ]}
        animationMs={0}
      />
      <figcaption className="text-caption text-muted">{t("experiments.sundial.chart.eot_hint")}</figcaption>
    </figure>
  );
});

export function SundialModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sundial.model.${key}`);
  const s = (key: string) => t(`experiments.sundial.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x = M\sin H, \qquad y = M\sin\varphi\,\cos H, \qquad H = 15^\circ\,(T - 12\,\mathrm{h})`}
        reads={m("ellipse")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "H", meaning: s("H"), unit: "°" },
          { tex: "T", meaning: s("T"), unit: "h" },
        ]}
      />
      <Equation
        tex={String.raw`Y = M\,\tan\delta\,\cos\varphi`}
        reads={m("date")}
        symbols={[
          { tex: "Y", meaning: s("Y"), unit: "m" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{m("sun")}</p>
      <Equation
        tex={String.raw`\begin{gathered} g = 357.529^\circ + 0.98560028^\circ\,D, \qquad q = 280.459^\circ + 0.98564736^\circ\,D, \\ L = q + 1.915^\circ \sin g + 0.020^\circ \sin 2g, \qquad \varepsilon = 23.439^\circ - 0.00000036^\circ\,D \end{gathered}`}
        reads={m("orbit")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "d" },
          { tex: "g", meaning: s("g"), unit: "°" },
          { tex: "q", meaning: s("q"), unit: "°" },
          { tex: "L", meaning: s("L"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\delta = \sin\varepsilon\,\sin L, \qquad \tan\alpha = \frac{\cos\varepsilon\,\sin L}{\cos L}`}
        reads={m("equator")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`E = (q - \alpha)\cdot 4\,\tfrac{\mathrm{min}}{1^\circ}, \qquad T = t - Z + \frac{\lambda}{15^\circ}\,\mathrm{h} + E`}
        reads={m("times")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "min" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: "Z", meaning: s("Z"), unit: "h" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\sin a = \cos H\cos\delta\cos\varphi + \sin\delta\sin\varphi, \qquad \tan A = \frac{-\sin H}{\tan\delta\cos\varphi - \sin\varphi\cos H}`}
        reads={m("sky")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "A", meaning: s("A"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{h}{\tan a}`}
        reads={m("shadow")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("hand")}</p>
    </>
  );
}

/** When the Sun stands due south on the clock over the year, with the
 *  equation of time and without it (the mean Sun's noon), the day shown
 *  marked; kept while the day runs, as `EquationChart`. */
export const SundialTrick = memo(function SundialTrick({
  curve,
  year,
  day,
}: {
  curve: DayPoint[];
  year: number;
  day: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      curve.map((p) => ({
        day: p.day,
        noon: p.noon_clock_h,
        mean: p.noon_clock_h + p.equation_of_time_min / 60,
      })),
    [curve],
  );
  const series = [
    { key: "noon", label: t("experiments.sundial.chart.noon"), color: hue(SHADOW_HUE) },
    { key: "mean", label: t("experiments.sundial.chart.mean"), color: hue(SUN_HUE), dashed: true },
  ];
  return (
    <>
      <p>{t("experiments.sundial.sweet.circle")}</p>
      <p>{t("experiments.sundial.sweet.clock")}</p>
      <p className="text-sm text-secondary">{t("experiments.sundial.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: t("experiments.sundial.chart.clock"), format: (v) => clockText(v) }]}
        x={dateAxis(t("experiments.sundial.chart.date"), year, locale)}
        references={[{ key: "today", axis: "x", value: day, label: dateText(year, day, locale, false) }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
});

export function SundialComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sundial.computed.${key}`);
  const s = (key: string) => t(`experiments.sundial.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\left(\frac{r\,u_x}{M}\right)^2 + \left(\frac{Y + r\,u_y}{M\sin\varphi}\right)^2 = 1`}
        reads={c("crossing")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "u_x, u_y", meaning: s("u") },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: "Y", meaning: s("Y"), unit: "m" },
        ]}
      />
      <p>{c("noon")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
