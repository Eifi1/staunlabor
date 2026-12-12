/**
 * The text below the inductor exhibit's play: `InductorBuild`, `InductorModel`, `InductorComputed`, `InductorTrick`.
 *
 * Apart from `inductor-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `inductor-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { InductorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { B_HUE } from "./inductor-views";
import { declinationDeg, figures, type Axle, type Coil, type Meter } from "./simulate/inductor";

export const SPEED_STEP = 0.05;
/** The trick's chart: the axle tilted in the compass's plane, a degree apart. */
const DIPS = Array.from({ length: 181 }, (_, k) => k - 90);
/** The change card's chart: the crank's speeds, a twentieth of a turn apart. */
const SPEEDS = Array.from({ length: 81 }, (_, k) => k * SPEED_STEP);
export const VOLTAGE_HUE = 1;

/** The coil's size and turns and the needle's own swing, and what they give. */
export function InductorBuild({
  coil,
  meter,
  axle,
  speed,
  onCoil,
  onMeter,
}: {
  coil: Coil;
  meter: Meter;
  axle: Axle;
  speed: number;
  onCoil: (next: Coil) => void;
  onMeter: (next: Meter) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(coil, meter, axle, speed);
  const rows = useMemo(
    () =>
      SPEEDS.map((f) => {
        const at = figures(coil, meter, axle, f);
        return { f, swing: at.swing * 100, peak: at.peak_voltage_v * 1000 };
      }),
    [coil, meter, axle],
  );
  return (
    <WidgetCard title={t("experiments.inductor.change.title")} hint={t("experiments.inductor.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.inductor.change.turns")}
          unit=""
          value={coil.turns}
          min={50}
          max={1000}
          step={10}
          digits={0}
          hint={t("experiments.inductor.change.turns_hint")}
          onChange={(v) => onCoil({ ...coil, turns: Math.round(Math.min(1000, Math.max(50, v))) })}
        />
        <SliderField
          label={t("experiments.inductor.change.diameter")}
          unit="m"
          value={coil.diameter_m}
          min={0.3}
          max={2}
          step={0.1}
          digits={1}
          hint={t("experiments.inductor.change.diameter_hint")}
          onChange={(v) => onCoil({ ...coil, diameter_m: Math.min(2, Math.max(0.3, v)) })}
        />
        <SliderField
          label={t("experiments.inductor.change.period")}
          unit="s"
          value={meter.period_s}
          min={0.2}
          max={3}
          step={0.1}
          digits={1}
          hint={t("experiments.inductor.change.period_hint")}
          onChange={(v) => onMeter({ ...meter, period_s: Math.min(3, Math.max(0.2, v)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "area",
            label: t("experiments.inductor.figures.area"),
            value: coil.turns * shown.area_m2,
            digits: 0,
            unit: "m²",
          },
          {
            key: "resistance",
            label: t("experiments.inductor.figures.resistance"),
            value: shown.resistance_ohm,
            digits: 1,
            unit: "Ω",
          },
          {
            key: "best",
            label: t("experiments.inductor.figures.best"),
            value: shown.best_turns_per_s,
            digits: 2,
            unit: t("experiments.inductor.play.turns_unit"),
          },
          {
            key: "best_swing",
            label: t("experiments.inductor.figures.best_swing"),
            value: shown.best_swing * 100,
            digits: 0,
            unit: "%",
          },
          {
            key: "brake",
            label: t("experiments.inductor.figures.brake"),
            value: shown.brake_n_m * 1e6,
            digits: 1,
            unit: "µN·m",
          },
          {
            key: "power",
            label: t("experiments.inductor.figures.power"),
            value: shown.power_w * 1e6,
            digits: 1,
            unit: "µW",
          },
        ]}
      />
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "swing", label: t("experiments.inductor.chart.swing"), color: hue(B_HUE), axis: "swing" },
            {
              key: "peak",
              label: t("experiments.inductor.chart.peak"),
              color: hue(VOLTAGE_HUE),
              axis: "peak",
              dashed: true,
            },
          ]}
          axes={[
            {
              id: "swing",
              title: `${t("experiments.inductor.chart.swing")} (%)`,
              orientation: "left",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
            {
              id: "peak",
              title: `${t("experiments.inductor.chart.peak")} (mV)`,
              orientation: "right",
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "f",
            title: `${t("experiments.inductor.chart.speed")} (${t("experiments.inductor.play.turns_unit")})`,
            format: (v) => formatNumber(v, 1, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.inductor.chart.speed_caption")}
        </figcaption>
      </figure>
    </WidgetCard>
  );
}

export function InductorModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.inductor.model.intro")}</p>
      <Equation
        tex={String.raw`\Phi = N\,A\,B_\perp \cos\theta`}
        reads={t("experiments.inductor.model.flux")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("phi"), unit: "Wb" },
          { tex: "N", meaning: s("n"), unit: "" },
          { tex: "A", meaning: s("a"), unit: "m²" },
          { tex: String.raw`B_\perp`, meaning: s("b_perp"), unit: "T" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`U = -\frac{d\Phi}{dt} = N\,A\,B_\perp\,\omega \sin\omega t, \qquad U_0 = N\,A\,B_\perp\,\omega`}
        reads={t("experiments.inductor.model.faraday")}
        symbols={[
          { tex: "U", meaning: s("u"), unit: "V" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "U_0", meaning: s("u0"), unit: "V" },
        ]}
      />
      <p>{t("experiments.inductor.model.field")}</p>
      <Equation
        tex={String.raw`B_\perp = \sqrt{B^2 - (\vec B\cdot\hat u)^2}, \qquad \vec B = (X, Y, Z)`}
        reads={t("experiments.inductor.model.axles")}
        symbols={[
          { tex: "B", meaning: s("b"), unit: "T" },
          { tex: String.raw`\hat u`, meaning: s("u_hat"), unit: "" },
          { tex: "X, Y, Z", meaning: s("xyz"), unit: "T" },
        ]}
      />
      <p>{t("experiments.inductor.model.build")}</p>
      <Equation
        tex={String.raw`I = \frac{U}{R}, \qquad R = \rho\,\frac{N\,\pi D}{\pi d^2/4} + R_\mathrm{M}`}
        reads={t("experiments.inductor.model.current")}
        symbols={[
          { tex: "I", meaning: s("i"), unit: "A" },
          { tex: "R", meaning: s("r"), unit: "Ω" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: "D", meaning: s("d_coil"), unit: "m" },
          { tex: "d", meaning: s("d_wire"), unit: "m" },
          { tex: String.raw`R_\mathrm{M}`, meaning: s("r_meter"), unit: "Ω" },
        ]}
      />
      <p>{t("experiments.inductor.model.needle")}</p>
      <Equation
        tex={String.raw`\ddot s + 2\zeta\omega_\mathrm{n}\,\dot s + \omega_\mathrm{n}^2\, s = \omega_\mathrm{n}^2\,\frac{I}{I_\mathrm{fs}}, \qquad \hat s = \frac{I_0/I_\mathrm{fs}}{\sqrt{(1 - r^2)^2 + (2\zeta r)^2}}, \quad r = \frac{\omega}{\omega_\mathrm{n}}`}
        reads={t("experiments.inductor.model.swing")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "" },
          { tex: String.raw`\omega_\mathrm{n}`, meaning: s("omega_n"), unit: "1/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta"), unit: "" },
          { tex: String.raw`I_\mathrm{fs}`, meaning: s("i_fs"), unit: "A" },
          { tex: String.raw`\hat s`, meaning: s("s_hat"), unit: "" },
          { tex: "I_0", meaning: s("i0"), unit: "A" },
        ]}
      />
      <p>{t("experiments.inductor.model.needle_numbers")}</p>
      <Equation
        tex={String.raw`\tau = (\vec\mu \times \vec B)\cdot\hat u, \quad \vec\mu = N\,I\,A\,\hat n, \qquad \tau\,\omega = -I^2 R, \quad \bar P = \frac{U_0\, I_0}{2}`}
        reads={t("experiments.inductor.model.brake")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\vec\mu`, meaning: s("mu"), unit: "A·m²" },
          { tex: String.raw`\hat n`, meaning: s("n_hat"), unit: "" },
          { tex: String.raw`\bar P`, meaning: s("p"), unit: "W" },
        ]}
      />
    </>
  );
}

export function InductorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.inductor.computed.${key}`);
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U(t) = N\,A\,\dot\theta\,(B_a \sin\theta - B_b \cos\theta), \qquad \dot s = v, \quad \dot v = \omega_\mathrm{n}^2\left(\frac{U}{R\,I_\mathrm{fs}} - s\right) - 2\zeta\omega_\mathrm{n}\, v, \qquad h \le 1\ \mathrm{ms}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`B_a, B_b`, meaning: s("b_ab"), unit: "T" },
          { tex: String.raw`\dot\theta`, meaning: s("theta_dot"), unit: "1/s" },
          { tex: "v", meaning: s("v"), unit: "1/s" },
          { tex: "h", meaning: s("h"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The axle along the field gives nothing: the voltage as the axle is tilted
 *  in the compass's plane, at a turn a second. */
export function InductorTrick({ build }: { build: InductorRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.inductor.symbols.${key}`);
  const rows = useMemo(() => {
    const north = declinationDeg();
    return DIPS.map((dip) => ({
      dip,
      peak: figures(build.coil, build.meter, { azimuth_deg: north, dip_deg: dip }, 1).peak_voltage_v * 1000,
    }));
  }, [build]);
  return (
    <>
      <p>{t("experiments.inductor.sweet.trick")}</p>
      <Equation
        tex={String.raw`B_\perp = B\,\lvert\sin(\delta - I)\rvert`}
        reads={t("experiments.inductor.sweet.dip")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: "I", meaning: s("incl"), unit: "°" },
        ]}
      />
      <p>{t("experiments.inductor.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[{ key: "peak", label: t("experiments.inductor.chart.peak"), color: hue(VOLTAGE_HUE) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.inductor.chart.peak")} (mV)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "dip",
            title: `${t("experiments.inductor.chart.dip")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.inductor.chart.dip_caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.inductor.sweet.speed")}</p>
    </>
  );
}
