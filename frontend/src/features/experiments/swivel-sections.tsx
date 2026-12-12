/**
 * The text below the swivel exhibit's play: `SwivelBuildCard`, `SwivelModel`, `SwivelTrick`, `SwivelComputed`.
 *
 * Apart from `swivel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `swivel-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { REPLAY, REPLAY_S, figures, makeChair, makeWheel, run, type Chair } from "./simulate/swivel";
import { type Build, TILT_HUE, TURN_HUE } from "./swivel-views";

/** The engine's wheel and chair from a build sent by the server or set by a case. */
export const built = (b: Build): Build => ({
  wheel: makeWheel(b.wheel.rim_kg, b.wheel.radius_m, b.wheel.turns_per_s),
  chair: makeChair(b.chair),
});

export function SwivelBuildCard({
  build,
  reach,
  onBuild,
}: {
  build: Build;
  reach: number;
  onBuild: (next: Build) => void;
}) {
  const { t } = useTranslation();
  const { wheel, chair } = build;
  const shown = figures({ ...chair, reach_m: reach }, wheel);
  const tiles: Tile[] = [
    {
      key: "wheel_inertia",
      label: t("experiments.swivel.figures.wheel_inertia"),
      value: shown.wheel_inertia_kg_m2,
      digits: 3,
      unit: "kg·m²",
    },
    {
      key: "wheel_momentum",
      label: t("experiments.swivel.figures.wheel_momentum"),
      value: shown.wheel_momentum,
      digits: 2,
      unit: "kg·m²/s",
    },
    {
      key: "chair_inertia",
      label: t("experiments.swivel.figures.chair_inertia"),
      value: shown.chair_inertia_kg_m2,
      digits: 2,
      unit: "kg·m²",
    },
    { key: "stops", label: t("experiments.swivel.figures.stops"), value: shown.stops_after_s, digits: 0, unit: "s" },
  ];
  return (
    <WidgetCard title={t("experiments.swivel.change.title")} hint={t("experiments.swivel.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.swivel.change.rim")}
          unit="kg"
          value={wheel.rim_kg}
          min={1}
          max={4}
          step={0.1}
          digits={1}
          hint={t("experiments.swivel.change.rim_hint")}
          onChange={(v) => onBuild(built({ ...build, wheel: { ...wheel, rim_kg: Math.min(4, Math.max(1, v)) } }))}
        />
        <SliderField
          label={t("experiments.swivel.change.seated")}
          unit="kg·m²"
          value={chair.seated_kg_m2}
          min={1}
          max={4}
          step={0.1}
          digits={1}
          hint={t("experiments.swivel.change.seated_hint")}
          onChange={(v) => onBuild(built({ ...build, chair: { ...chair, seated_kg_m2: Math.min(4, Math.max(1, v)) } }))}
        />
        <SliderField
          label={t("experiments.swivel.change.friction")}
          unit="N·m"
          value={chair.friction_n_m}
          min={0}
          max={0.5}
          step={0.01}
          digits={2}
          hint={t("experiments.swivel.change.friction_hint")}
          onChange={(v) =>
            onBuild(built({ ...build, chair: { ...chair, friction_n_m: Math.min(0.5, Math.max(0, v)) } }))
          }
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function SwivelModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.swivel.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.swivel.model.intro")}</p>
      <Equation
        tex={String.raw`L_z = I_c(\theta)\,\Omega + I_w\,\omega\cos\theta = \text{const.}`}
        reads={t("experiments.swivel.model.kept")}
        symbols={[
          { tex: "L_z", meaning: s("Lz"), unit: "kg·m²/s" },
          { tex: "I_c", meaning: s("Ic"), unit: "kg·m²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I_w", meaning: s("Iw"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`I_w = m\,r^2, \qquad \omega = 2\pi n`}
        reads={t("experiments.swivel.model.wheel")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} I_c(\theta) &= I_0 + 2\,m_a\,\frac{s^2 + d^2}{3} \\ &\quad + m\,d^2 + \tfrac12\,m\,r^2 \sin^2\theta \end{aligned}`}
        reads={t("experiments.swivel.model.chair")}
        symbols={[
          { tex: "I_0", meaning: s("I0"), unit: "kg·m²" },
          { tex: "m_a", meaning: s("ma"), unit: "kg" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega = \frac{I_w\,\omega\,(1 - \cos\theta)}{I_c(\theta)}`}
        reads={t("experiments.swivel.model.turn")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I_w", meaning: s("Iw"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "I_c", meaning: s("Ic"), unit: "kg·m²" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = I_w\,\omega\,\dot\theta, \qquad \tau_z = I_w\,\omega\,\dot\theta\,\sin\theta`}
        reads={t("experiments.swivel.model.hands")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\dot\theta`, meaning: s("theta_dot"), unit: "rad/s" },
          { tex: String.raw`\tau_z`, meaning: s("tau_z"), unit: "N·m" },
        ]}
      />
      <p>{t("experiments.swivel.model.left_out")}</p>
    </>
  );
}

export function SwivelTrick({ build, reach }: { build: Build; reach: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const chair: Chair = { ...build.chair, reach_m: reach };
  const shown = figures(chair, build.wheel);
  const rows = useMemo(() => {
    const r = run({ ...build.chair, reach_m: reach }, build.wheel, REPLAY, REPLAY_S);
    // Every sixth step: ten points a second are plenty for a line this smooth.
    return r.t.flatMap((time, j) => (j % 6 === 0 ? [{ t: time, turn: r.turns_per_s[j], tilt: r.tilt_deg[j] }] : []));
  }, [build, reach]);
  return (
    <>
      <p>
        {t("experiments.swivel.sweet.flip", {
          flip: formatNumber(shown.flip_turns_per_s, 2, locale),
          level: formatNumber(shown.level_turns_per_s, 2, locale),
          ratio: formatNumber(shown.flip_ratio, 2, locale),
        })}
      </p>
      <Equation
        tex={String.raw`\Omega_{180^\circ} = \frac{2\,I_w\,\omega}{I_c}`}
        reads={t("experiments.swivel.sweet.formula")}
        symbols={[
          { tex: String.raw`\Omega_{180^\circ}`, meaning: t("experiments.swivel.symbols.Omega_flip"), unit: "rad/s" },
        ]}
      />
      <p>
        {t("experiments.swivel.sweet.hands", {
          torque: formatNumber(shown.flip_torque_n_m, 1, locale),
          energy: formatNumber(shown.flip_energy_j, 1, locale),
        })}
      </p>
      <p>
        {shown.stops_after_s === null
          ? t("experiments.swivel.sweet.replay_free")
          : t("experiments.swivel.sweet.replay", {
              back: formatNumber(Math.abs(shown.back_turns_per_s), 3, locale),
              stops: formatNumber(shown.stops_after_s, 0, locale),
            })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          {
            key: "turn",
            label: t("experiments.swivel.chart.turn"),
            color: hue(TURN_HUE),
            axis: "turn",
            curve: "linear",
          },
          {
            key: "tilt",
            label: t("experiments.swivel.chart.tilt"),
            color: hue(TILT_HUE),
            axis: "tilt",
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "turn",
            title: `${t("experiments.swivel.chart.turn")} (${t("experiments.swivel.figures.per_s")})`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
          {
            id: "tilt",
            title: `${t("experiments.swivel.chart.tilt")} (°)`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.swivel.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        valueFormat={(v) => formatNumber(v, 3, locale)}
        animationMs={0}
      />
    </>
  );
}

/** How the page computes the chair: the kept part and the bearing's toll, a frame at a time. */
export function SwivelComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.swivel.computed.${key}`);
  const s = (key: string) => t(`experiments.swivel.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= L_z - I_w\,\omega\cos\theta, & h' &= \operatorname{sgn}(h)\,\max\bigl(0,\ |h| - \tau_f\,\Delta t\bigr), \\ L_z' &= L_z - (h - h'), & \Omega &= \frac{h'}{I_c(\theta)} \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "kg·m²/s" },
          { tex: String.raw`\tau_f`, meaning: s("tau_f"), unit: "N·m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("hands")}</p>
      <p>{c("check")}</p>
    </>
  );
}
