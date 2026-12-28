/**
 * The text below the stirling exhibit's play: `StirlingBuild`, `StirlingModel`, `StirlingComputed`, `StirlingTrick`.
 *
 * Apart from `stirling-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `stirling-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { cycle, deadM3, figures, steadySpeedRadS, sweptM3, type StirlingEngine } from "./simulate/stirling";
import { Equation } from "@eifi1/ui-kit/math";
import { IDEAL_HUE, PLATE_HIGH_C, PLATE_LOW_C, SCHMIDT_HUE } from "./stirling-views";

/** The trick's chart: the plate from ice to hot water, a degree a row. */
const CHART_STEP_C = 1;
const SPEED_HUE = 1;

/** A value the engine takes: typed past a slider's end, it stops at the engine's bound. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Turns a minute from rad/s. */
export const rpm = (radS: number) => (radS * 60) / (2 * Math.PI);

/** Change the engine: the piston's lag and stroke, the air left beside the
 *  displacer, the dry friction. */
export function StirlingBuild({
  engine,
  onChange,
}: {
  engine: StirlingEngine;
  onChange: (next: StirlingEngine) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = useMemo(() => figures(engine), [engine]);
  const [displacer, piston] = sweptM3(engine);
  const none = t("experiments.stirling.change.never");
  return (
    <WidgetCard title={t("experiments.stirling.change.title")} hint={t("experiments.stirling.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.stirling.change.phase")}
          unit="°"
          value={engine.phase_deg}
          min={0}
          max={180}
          step={5}
          digits={0}
          hint={t("experiments.stirling.change.phase_hint")}
          onChange={(v) => onChange({ ...engine, phase_deg: clamp(v, 0, 180) })}
        />
        <SliderField
          label={t("experiments.stirling.change.stroke")}
          unit="mm"
          value={engine.stroke_m * 1000}
          min={4}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.stirling.change.stroke_hint")}
          onChange={(v) => onChange({ ...engine, stroke_m: clamp(v, 1, 100) / 1000 })}
        />
        <SliderField
          label={t("experiments.stirling.change.clearance")}
          unit="mm"
          value={engine.clearance_m * 1000}
          min={0}
          max={5}
          step={0.1}
          digits={1}
          hint={t("experiments.stirling.change.clearance_hint")}
          onChange={(v) => onChange({ ...engine, clearance_m: clamp(v, 0, 20) / 1000 })}
        />
        <SliderField
          label={t("experiments.stirling.change.friction")}
          unit="mN·m"
          value={engine.friction_n_m * 1000}
          min={0}
          max={3}
          step={0.1}
          digits={1}
          hint={t("experiments.stirling.change.friction_hint")}
          onChange={(v) => onChange({ ...engine, friction_n_m: clamp(v, 0, 100) / 1000 })}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.stirling.change.volumes", {
          displacer: formatNumber(displacer * 1e6, 1, locale),
          piston: formatNumber(piston * 1e6, 1, locale),
          dead: formatNumber(deadM3(engine) * 1e6, 1, locale),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "work",
            label: t("experiments.stirling.figures.work"),
            value: Math.abs(f.work_j) * 1000,
            digits: 1,
            unit: "mJ",
          },
          {
            key: "ideal",
            label: t("experiments.stirling.figures.ideal"),
            value: Math.abs(f.ideal_work_j) * 1000,
            digits: 1,
            unit: "mJ",
          },
          {
            key: "steady",
            label: t("experiments.stirling.figures.steady"),
            value: Math.abs(f.steady_rpm),
            digits: 0,
            unit: t("experiments.stirling.figures.rpm"),
          },
          {
            key: "power",
            label: t("experiments.stirling.figures.power"),
            value: f.power_w * 1000,
            digits: 1,
            unit: "mW",
          },
        ]}
      />
      <StatusLine className="text-sm text-secondary">
        {f.start_below_c === null && f.start_above_c === null
          ? none
          : t("experiments.stirling.change.starts", {
              below: f.start_below_c === null ? "–" : formatNumber(f.start_below_c, 1, locale),
              above: f.start_above_c === null ? "–" : formatNumber(f.start_above_c, 1, locale),
            })}
      </StatusLine>
    </WidgetCard>
  );
}

export function StirlingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.stirling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.stirling.model.intro")}</p>
      <Equation
        tex={String.raw`V_u = V_d + \frac{V_D}{2}\,(1 - \cos\theta), \qquad V_o = V_d + \frac{V_D}{2}\,(1 + \cos\theta) + \frac{V_P}{2}\,\bigl(1 - \cos(\theta - \varphi)\bigr)`}
        reads={t("experiments.stirling.model.volumes")}
        symbols={[
          { tex: "V_u", meaning: s("vu"), unit: "m³" },
          { tex: "V_o", meaning: s("vo"), unit: "m³" },
          { tex: "V_d", meaning: s("vd"), unit: "m³" },
          { tex: "V_D", meaning: s("v_displacer"), unit: "m³" },
          { tex: "V_P", meaning: s("v_piston"), unit: "m³" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{M R}{V_u/T_u + V_o/T_o}`}
        reads={t("experiments.stirling.model.pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "MR", meaning: s("mr"), unit: "J/K" },
          { tex: "T_u", meaning: s("tu"), unit: "K" },
          { tex: "T_o", meaning: s("to"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`W = \oint p\,dV`}
        reads={t("experiments.stirling.model.work")}
        symbols={[
          { tex: "W", meaning: s("w"), unit: "J" },
          { tex: "V", meaning: s("v"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = \frac{W}{Q_u} = 1 - \frac{T_o}{T_u}`}
        reads={t("experiments.stirling.model.carnot")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "Q_u", meaning: s("qu"), unit: "J" },
        ]}
      />
      <Equation
        tex={String.raw`W_\text{ideal} = M R\,(T_u - T_o)\,\ln\frac{V_\text{max}}{V_\text{min}}`}
        reads={t("experiments.stirling.model.ideal")}
        symbols={[
          { tex: String.raw`W_\text{ideal}`, meaning: s("w_ideal"), unit: "J" },
          { tex: String.raw`V_\text{max}, V_\text{min}`, meaning: s("v_extremes"), unit: "m³" },
        ]}
      />
      <p>{t("experiments.stirling.model.ice")}</p>
    </>
  );
}

export function StirlingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.stirling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.stirling.computed.system")}</p>
      <Equation
        tex={String.raw`\frac{d\theta}{dt} = \omega, \qquad I\,\frac{d\omega}{dt} = (p - p_0)\,\frac{dV}{d\theta} - \tau_R\,\operatorname{sgn}\omega - b\,\omega`}
        reads={t("experiments.stirling.computed.flywheel")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "I", meaning: s("i"), unit: "kg·m²" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\tau_R`, meaning: s("tau_r"), unit: "N·m" },
          { tex: "b", meaning: s("b"), unit: "N·m·s" },
        ]}
      />
      <p>{t("experiments.stirling.computed.steps")}</p>
      <Equation
        tex={String.raw`\bar\omega \approx \frac{W/2\pi - \tau_R}{b}`}
        reads={t("experiments.stirling.computed.steady")}
        symbols={[{ tex: String.raw`\bar\omega`, meaning: s("omega_bar"), unit: "rad/s" }]}
      />
      <p>{t("experiments.stirling.computed.left_out")}</p>
    </>
  );
}

export function StirlingTrick({ engine }: { engine: StirlingEngine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const out = [];
    for (let plate = PLATE_LOW_C; plate <= PLATE_HIGH_C; plate += CHART_STEP_C) {
      const e = { ...engine, plate_c: plate };
      const c = cycle(e);
      out.push({
        plate,
        work: c.work_j * 1000,
        ideal: c.ideal_work_j * 1000,
        speed: rpm(steadySpeedRadS(e)),
      });
    }
    return out;
  }, [engine]);
  return (
    <>
      <p>{t("experiments.stirling.sweet.loop")}</p>
      <p>{t("experiments.stirling.sweet.order")}</p>
      <p className="text-sm text-secondary">{t("experiments.stirling.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "work", label: t("experiments.stirling.chart.work"), color: hue(SCHMIDT_HUE), axis: "work" },
          {
            key: "ideal",
            label: t("experiments.stirling.chart.ideal"),
            color: hue(IDEAL_HUE),
            axis: "work",
            dashed: true,
          },
          { key: "speed", label: t("experiments.stirling.chart.speed"), color: hue(SPEED_HUE), axis: "speed" },
        ]}
        axes={[
          {
            id: "work",
            title: `${t("experiments.stirling.chart.work_axis")} (mJ)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
          },
          {
            id: "speed",
            title: `${t("experiments.stirling.chart.speed")} (${t("experiments.stirling.figures.rpm")})`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[{ axis: "x", value: engine.room_c, label: t("experiments.stirling.chart.room") }]}
        x={{
          key: "plate",
          title: `${t("experiments.stirling.play.plate")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.stirling.sweet.small")}</p>
    </>
  );
}
