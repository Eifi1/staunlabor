/**
 * The text below the coil exhibit's play: `CoilBuild`, `CoilModel`, `CoilTrick`, `CoilComputed`.
 *
 * Apart from `coil-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CoilExhibitRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { STEP_S, timingCurve, type CoilExhibit } from "./simulate/coil";
import { useCoilAnalysis } from "./use-experiments";
import { RESISTANCE_FADE_M_S } from "./simulate/constants";
import { Equation } from "@eifi1/ui-kit/math";

/** The default build's turns and resistance: the turns slider keeps the wire,
 *  so the resistance grows with them. */
const OHMS_PER_TURN = 94 / 1600;
/** The lateness the timing chart is drawn over, seconds. */
const LATES = Array.from({ length: 25 }, (_, j) => -0.05 + j * 0.005);

/** The sliders: a few of the exhibit's numbers, the rest as built. */
export function CoilBuild({
  exhibit,
  onChange,
}: {
  exhibit: CoilExhibitRequest;
  onChange: (next: CoilExhibitRequest) => void;
}) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.coil.change.title")} hint={t("experiments.coil.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.coil.change.supply")}
          unit="V"
          value={exhibit.supply_v}
          min={1.5}
          max={12}
          step={0.5}
          digits={1}
          onChange={(v) => onChange({ ...exhibit, supply_v: v })}
        />
        <SliderField
          label={t("experiments.coil.change.turns")}
          unit=""
          value={exhibit.coil.turns}
          min={200}
          max={3200}
          step={100}
          digits={0}
          hint={t("experiments.coil.change.turns_hint")}
          onChange={(v) =>
            onChange({
              ...exhibit,
              coil: { ...exhibit.coil, turns: Math.round(v), resistance_ohm: Math.round(v) * OHMS_PER_TURN },
            })
          }
        />
        <SliderField
          label={t("experiments.coil.change.mass")}
          unit="kg"
          value={exhibit.track.car_mass_kg}
          min={0.05}
          max={20}
          step={0.01}
          digits={2}
          log
          hint={t("experiments.coil.change.mass_hint")}
          onChange={(v) => onChange({ ...exhibit, track: { ...exhibit.track, car_mass_kg: v } })}
        />
        <SliderField
          label={t("experiments.coil.change.radius")}
          unit="m"
          value={exhibit.track.ramp_radius_m}
          min={0.4}
          max={2}
          step={0.05}
          digits={2}
          hint={t("experiments.coil.change.radius_hint")}
          onChange={(v) => onChange({ ...exhibit, track: { ...exhibit.track, ramp_radius_m: v } })}
        />
        <SliderField
          label={t("experiments.coil.change.rolling")}
          unit=""
          value={exhibit.track.rolling_resistance}
          min={0}
          max={0.03}
          step={0.001}
          digits={3}
          onChange={(v) => onChange({ ...exhibit, track: { ...exhibit.track, rolling_resistance: v } })}
        />
        <Switch
          label={t("experiments.coil.change.closed")}
          description={t("experiments.coil.change.closed_hint")}
          checked={exhibit.idle === "closed"}
          onCheckedChange={(on) => onChange({ ...exhibit, idle: on ? "closed" : "open" })}
        />
      </div>
    </WidgetCard>
  );
}

type Analysis = NonNullable<ReturnType<typeof useCoilAnalysis>["data"]>;

/** What happens, equation by equation, each with its words and its symbols. */
export function CoilModel({ exhibit, analysis }: { exhibit: CoilExhibitRequest | null; analysis: Analysis | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.coil.symbols.${key}`);
  const rows = useMemo(
    () =>
      analysis
        ? analysis.curve.x_m.map((x, j) => ({
            x: x * 1000,
            psi: analysis.curve.flux_wb[j] * 1000,
            k: analysis.curve.coupling_v_s_per_m[j],
          }))
        : [],
    [analysis],
  );
  return (
    <>
      <p>{t("experiments.coil.model.flux_intro")}</p>
      <Equation
        tex={String.raw`\Psi(x) = \frac{\mu_0\, m\, N}{2\,l}\left[\frac{x + l/2}{\sqrt{a^2 + (x + l/2)^2}} - \frac{x - l/2}{\sqrt{a^2 + (x - l/2)^2}}\right]`}
        reads={t("experiments.coil.model.flux")}
        symbols={[
          { tex: String.raw`\Psi`, meaning: s("psi"), unit: "Wb = V·s" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "V·s/(A·m)" },
          { tex: "m", meaning: s("moment"), unit: "A·m²" },
          { tex: "N", meaning: s("turns") },
          { tex: "l", meaning: s("length"), unit: "m" },
          { tex: "a", meaning: s("radius"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`k(x) = \frac{d\Psi}{dx}`}
        reads={t("experiments.coil.model.coupling")}
        symbols={[{ tex: "k", meaning: s("k"), unit: "V·s/m = N/A" }]}
      />
      {analysis && exhibit && (
        <SeriesChart
          rows={rows}
          series={[
            { key: "psi", label: s("psi"), color: hue(2), axis: "psi" },
            { key: "k", label: s("k"), color: hue(3), axis: "k" },
          ]}
          axes={[
            { id: "psi", title: `Ψ (mWb)`, orientation: "left", format: (v) => formatNumber(v, 0, locale) },
            { id: "k", title: `k (V·s/m)`, orientation: "right", format: (v) => formatNumber(v, 1, locale) },
          ]}
          x={{ key: "x", title: `${s("x")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
          references={[{ axis: "k", value: 0, tone: "muted" as const, dash: 1 }]}
        />
      )}
      <Equation
        tex={String.raw`e = k(x)\, v`}
        reads={t("experiments.coil.model.induced")}
        symbols={[
          { tex: "e", meaning: s("e"), unit: "V" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`F = k(x)\, i`}
        reads={t("experiments.coil.model.force")}
        symbols={[
          { tex: "F", meaning: s("force"), unit: "N" },
          { tex: "i", meaning: s("i"), unit: "A" },
        ]}
      />
      <Equation
        tex={String.raw`L\,\frac{di}{dt} = u - R\, i - k(x)\, v`}
        reads={t("experiments.coil.model.circuit")}
        symbols={[
          { tex: "L", meaning: s("inductance"), unit: "H = V·s/A" },
          { tex: "u", meaning: s("u"), unit: "V" },
          { tex: "R", meaning: s("resistance"), unit: "Ω" },
        ]}
      />
      <Equation
        tex={String.raw`m_c\,\frac{dv}{dt} = k(x)\, i - m_c\, g \sin\alpha - c_r\, m_c \left(g \cos\alpha + \frac{v^2}{R_r}\right), \qquad \alpha = \frac{s}{R_r}`}
        reads={t("experiments.coil.model.motion")}
        symbols={[
          { tex: "m_c", meaning: s("mass"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: "s", meaning: s("arc"), unit: "m" },
          { tex: "R_r", meaning: s("ramp_radius"), unit: "m" },
          { tex: "c_r", meaning: s("rolling") },
        ]}
      />
      <p>{t("experiments.coil.model.energy")}</p>
    </>
  );
}

/** The trick: the coil is fast and the hand is slow — the timing curve the
 *  port computes for this build, and the figures that bound the game. */
export function CoilTrick({ exhibit, analysis }: { exhibit: CoilExhibitRequest | null; analysis: Analysis | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.coil.symbols.${key}`);
  const fig = analysis?.figures ?? null;
  const speed = fig?.speed_for_top_m_s ?? null;
  const timing = useMemo(() => {
    if (!exhibit || speed === null) return [];
    return timingCurve(exhibit as CoilExhibit, speed, LATES).map((p) => ({
      late: p.late_s * 1000,
      gain: p.gain_j * 1000,
    }));
  }, [exhibit, speed]);
  if (!fig) return <LoadingState className="py-6" label={t("common.loading")} />;
  const ms = (seconds: number, digits: number) => formatNumber(seconds * 1000, digits, locale);
  return (
    <>
      <p>
        {t("experiments.coil.sweet.timing", { tau: ms(fig.time_constant_s, 1), between: ms(fig.between_peaks_s, 0) })}
      </p>
      <Equation
        tex={String.raw`\tau = \frac{L}{R}`}
        reads={t("experiments.coil.sweet.tau")}
        symbols={[{ tex: String.raw`\tau`, meaning: s("tau"), unit: "s" }]}
      />
      {timing.length > 0 && (
        <SeriesChart
          rows={timing}
          series={[{ key: "gain", label: t("experiments.coil.sweet.gain"), color: hue(2) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.coil.sweet.gain")} (mJ)`,
              format: (v) => formatNumber(v, 0, locale),
            },
          ]}
          x={{
            key: "late",
            title: `${t("experiments.coil.sweet.late")} (ms)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[
            { axis: "y", value: 0, tone: "muted" as const, dash: 1 },
            { axis: "x", value: 0, tone: "muted" as const, dash: 1 },
          ]}
        />
      )}
      <p>{t("experiments.coil.sweet.reading")}</p>
      <Equation
        tex={String.raw`\Delta E_{\max} = 2\, I\, \Psi(0), \qquad I = \frac{U}{R}`}
        reads={t("experiments.coil.sweet.gain_bound")}
        symbols={[
          { tex: String.raw`\Delta E_{\max}`, meaning: s("gain"), unit: "J" },
          { tex: "I", meaning: s("full_current"), unit: "A" },
          { tex: "U", meaning: s("supply"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`v_{\max} = \frac{U\, \Psi(0)}{\int_{-\infty}^{0} k^2\, dx}`}
        reads={t("experiments.coil.sweet.top_speed")}
        symbols={[
          { tex: String.raw`v_{\max}`, meaning: s("top_speed"), unit: "m/s" },
          { tex: "U", meaning: s("supply"), unit: "V" },
          { tex: String.raw`\Psi`, meaning: s("psi"), unit: "Wb = V·s" },
          { tex: "k", meaning: s("k"), unit: "V·s/m = N/A" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Figures
        tiles={[
          {
            key: "tau",
            label: t("experiments.coil.figures.tau"),
            value: fig.time_constant_s * 1000,
            digits: 1,
            unit: "ms",
          },
          {
            key: "between",
            label: t("experiments.coil.figures.between"),
            value: fig.between_peaks_s * 1000,
            digits: 0,
            unit: "ms",
          },
          {
            key: "current",
            label: t("experiments.coil.figures.current"),
            value: fig.full_current_a * 1000,
            digits: 0,
            unit: "mA",
          },
          {
            key: "coasting",
            label: t("experiments.coil.figures.coasting"),
            value: fig.coasting_current_a * 1000,
            digits: 0,
            unit: "mA",
          },
          {
            key: "gain",
            label: t("experiments.coil.figures.gain"),
            value: fig.ideal_gain_per_pass_j * 1000,
            digits: 0,
            unit: "mJ",
          },
          {
            key: "speed",
            label: t("experiments.coil.figures.speed"),
            value: fig.speed_for_top_m_s,
            digits: 2,
            unit: "m/s",
          },
          { key: "vmax", label: t("experiments.coil.figures.vmax"), value: fig.top_speed_m_s, digits: 1, unit: "m/s" },
        ]}
      />
    </>
  );
}

/** How the engine computes the car: the three equations as one system, and
 *  the steps that solve it — the same steps the page runs. */
export function CoilComputed() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.coil.computed.${key}`, values);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \dot x &= v \\ m_c\,\dot v &= k(x)\,i - m_c\,g\sin\alpha(x) - c_r\,m_c\left(g\cos\alpha(x) + \kappa(x)\,v^2\right)\frac{v}{\sqrt{v^2 + v_s^2}} \\ L\,\frac{di}{dt} &= u - R\,i - k(x)\,v \end{aligned}`}
        reads={c("system", {
          step: formatNumber(STEP_S * 1000, 1, locale),
          steps: formatNumber(1 / STEP_S, 0, locale),
        })}
        symbols={[
          { tex: String.raw`\dot x,\ \dot v`, meaning: c("dot") },
          { tex: String.raw`\alpha(x)`, meaning: c("alpha") },
          { tex: String.raw`\kappa(x)`, meaning: c("kappa"), unit: "1/m" },
          {
            tex: "v_s",
            meaning: c("fade", { fade: formatNumber(RESISTANCE_FADE_M_S * 1000, 0, locale) }),
            unit: "m/s",
          },
        ]}
      />
      <p>{c("circuit")}</p>
    </>
  );
}
