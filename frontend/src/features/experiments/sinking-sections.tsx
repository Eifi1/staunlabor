/**
 * The text below the sinking platform's play: `SinkingModel`,
 * `SinkingComputed`, `SinkingTrick`.
 *
 * Apart from `sinking-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `sinking-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FELT_HUE, TRUE_HUE } from "./sinking-views";
import { DROP_M, figures, type Platform } from "./simulate/sinking";

/** The trick's chart: drops from the shortest to the deepest at this step, m. */
const TRICK_STEP_M = 0.02;

export function SinkingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sinking.model.${key}`);
  const s = (key: string) => t(`experiments.sinking.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex="f = g + a"
        reads={m("force")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
        ]}
      />
      <p>{m("force_numbers")}</p>
      <Equation
        tex={String.raw`\hat a = \begin{cases} a, & |a| \ge a_s \\ 0, & |a| < a_s \end{cases}`}
        reads={m("threshold")}
        symbols={[
          { tex: String.raw`\hat a`, meaning: s("a_hat"), unit: "m/s²" },
          { tex: "a_s", meaning: s("a_s"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{d\hat v}{dt} = \hat a - \frac{\hat v}{\tau}`}
        reads={m("leak")}
        symbols={[
          { tex: String.raw`\hat v`, meaning: s("v_hat"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\hat v(t) = \hat v_0\,e^{-t/\tau} + \hat a\,\tau\left(1 - e^{-t/\tau}\right)`}
        reads={m("solution")}
        symbols={[
          { tex: String.raw`\hat v_0`, meaning: s("v0"), unit: "m/s" },
          { tex: "t", meaning: s("t_phase"), unit: "s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\hat v_\text{stop} = a\,\tau\left(1 - e^{-t_a/\tau}\right)\left(1 - e^{-(t_a + t_c)/\tau}\right)`}
        reads={m("stop")}
        symbols={[
          { tex: String.raw`\hat v_\text{stop}`, meaning: s("v_stop"), unit: "m/s" },
          { tex: "t_a", meaning: s("t_a"), unit: "s" },
          { tex: "t_c", meaning: s("t_c"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\hat z(\infty) = \int_0^\infty \hat v\,dt = \tau \int_0^\infty \hat a\,dt = 0`}
        reads={m("way")}
        symbols={[{ tex: String.raw`\hat z`, meaning: s("z_hat"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`v_n = \frac{a_s\,T}{\pi}`}
        reads={m("noticed")}
        symbols={[
          { tex: "v_n", meaning: s("v_n"), unit: "m/s" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
    </>
  );
}

export function SinkingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sinking.computed.${key}`);
  const s = (key: string) => t(`experiments.sinking.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{dz}{dt} = v, \quad \frac{dv}{dt} = a(t), \quad \frac{d\hat v}{dt} = \hat a(t) - \frac{\hat v}{\tau}, \quad \frac{d\hat z}{dt} = \hat v`}
        reads={c("system")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`a(t), \hat a(t)`, meaning: s("a_t"), unit: "m/s²" },
        ]}
      />
      <p>{c("exact")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The felt speed up at the stop against the drop, for the reader's start and
 *  top speed: the longer the platform sinks steadily, the more its stop feels
 *  like rising. */
export function SinkingTrick({ p }: { p: Platform }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.sinking.trick.${key}`);
  const rows = useMemo(() => {
    const count = Math.round((DROP_M[1] - DROP_M[0]) / TRICK_STEP_M);
    return Array.from({ length: count + 1 }, (_, i) => {
      const drop = DROP_M[0] + i * TRICK_STEP_M;
      const f = figures({ ...p, drop_m: drop });
      return { drop, stop: Math.max(0, f.felt_stop_m_s) * 100, top: f.peak_m_s * 100 };
    });
  }, [p]);
  const here = figures(p);
  const series = [
    { key: "stop", label: k("stop"), color: hue(FELT_HUE) },
    { key: "top", label: k("top"), color: hue(TRUE_HUE), dash: 1 },
  ];
  return (
    <>
      <p>{t("experiments.sinking.sweet.turn")}</p>
      <p>{t("experiments.sinking.sweet.short")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.sinking.sweet.chart_hint", {
          accel: formatNumber(p.accel_m_s2, 2, locale),
          top: formatNumber(p.top_m_s, 2, locale),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: `${k("speed")} (cm/s)`, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "drop", title: `${k("drop")} (m)`, format: (v) => formatNumber(v, 1, locale) }}
        valueFormat={(v) => `${formatNumber(v, 1, locale)} cm/s`}
        markers={[{ x: p.drop_m, y: Math.max(0, here.felt_stop_m_s) * 100, label: k("here") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
