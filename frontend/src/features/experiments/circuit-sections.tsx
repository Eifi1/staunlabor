/**
 * The text below the circuit exhibit's play: `CircuitBuild`, `CircuitModel`, `CircuitTrick`, `CircuitComputed`.
 *
 * Apart from `circuit-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `circuit-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CAPACITOR_HUE, COIL_HUE } from "./circuit-views";
import { energies, figures, rates, state, type Circuit } from "./simulate/circuit";
import { Equation } from "@eifi1/ui-kit/math";

const CHART_POINTS = 601;
/** The charts span three of the slowest decay's time constants: the needle's
 *  swings are a twentieth of the first by then. Never under two swings, never
 *  over half a minute. */
const CHART_DECAYS = 3;
const CHART_MAX_S = 30;
const LEFT_HUE = 2;

/** How long the charts run: by the slowest decay, `γ`, or `γ − β` when it creeps. */
function chartSpanS(circuit: Circuit): number {
  const [omega0, gamma] = rates(circuit);
  const slowest = gamma - Math.sqrt(Math.max(0, gamma * gamma - omega0 * omega0));
  const natural = (2 * Math.PI) / omega0;
  return Math.min(CHART_MAX_S, Math.max(CHART_DECAYS / slowest, 2 * natural));
}

export function CircuitBuild({ circuit, onChange }: { circuit: Circuit; onChange: (next: Circuit) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(circuit);
  const span = chartSpanS(circuit);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const s = (span * k) / (CHART_POINTS - 1);
        return { s, current: state(circuit, s)[1] * 1000 };
      }),
    [circuit, span],
  );
  return (
    <WidgetCard title={t("experiments.circuit.change.title")} hint={t("experiments.circuit.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.circuit.change.inductance")}
          unit="H"
          value={circuit.inductance_h}
          min={20}
          max={400}
          step={5}
          digits={0}
          hint={t("experiments.circuit.change.inductance_hint")}
          onChange={(v) => onChange({ ...circuit, inductance_h: v })}
        />
        <SliderField
          label={t("experiments.circuit.change.capacitance")}
          unit="µF"
          value={circuit.capacitance_f * 1e6}
          min={20}
          max={1000}
          step={5}
          digits={0}
          hint={t("experiments.circuit.change.capacitance_hint")}
          onChange={(v) => onChange({ ...circuit, capacitance_f: v * 1e-6 })}
        />
        <SliderField
          label={t("experiments.circuit.change.resistance")}
          unit="Ω"
          value={circuit.resistance_ohm}
          min={10}
          max={4000}
          step={10}
          digits={0}
          hint={t("experiments.circuit.change.resistance_hint")}
          onChange={(v) => onChange({ ...circuit, resistance_ohm: v })}
        />
        <SliderField
          label={t("experiments.circuit.change.voltage")}
          unit="V"
          value={circuit.voltage_v}
          min={1}
          max={20}
          step={1}
          digits={0}
          hint={t("experiments.circuit.change.voltage_hint")}
          onChange={(v) => onChange({ ...circuit, voltage_v: v })}
        />
      </div>
      <p className={`text-sm font-medium ${shown.regime === "swings" ? "text-primary" : "text-danger"}`} role="status">
        {t(`experiments.circuit.change.${shown.regime}`)}
      </p>
      <Figures
        tiles={[
          {
            key: "period",
            label: t("experiments.circuit.figures.period"),
            value: shown.period_s,
            digits: 2,
            unit: "s",
          },
          { key: "swings", label: t("experiments.circuit.figures.swings"), value: shown.swings, digits: 0 },
          {
            key: "peak",
            label: t("experiments.circuit.figures.peak"),
            value: shown.peak_current_a * 1000,
            digits: 1,
            unit: "mA",
          },
          { key: "quality", label: t("experiments.circuit.figures.quality"), value: shown.quality, digits: 1 },
          {
            key: "critical",
            label: t("experiments.circuit.figures.critical"),
            value: shown.critical_ohm,
            digits: 0,
            unit: "Ω",
          },
        ]}
      />
      <SeriesChart
        rows={rows}
        series={[{ key: "current", label: t("experiments.circuit.chart.current"), color: hue(COIL_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.circuit.chart.current")} (mA)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "s",
          title: `${t("experiments.circuit.chart.time")} (s)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </WidgetCard>
  );
}

export function CircuitModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.circuit.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.circuit.model.intro")}</p>
      <Equation
        tex={String.raw`u_C = \frac{q}{C}`}
        reads={t("experiments.circuit.model.capacitor")}
        symbols={[
          { tex: "u_C", meaning: s("uc"), unit: "V" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "C", meaning: s("c"), unit: "F" },
        ]}
      />
      <Equation
        tex={String.raw`u_L = L\,\frac{di}{dt}`}
        reads={t("experiments.circuit.model.coil")}
        symbols={[
          { tex: "u_L", meaning: s("ul"), unit: "V" },
          { tex: "L", meaning: s("l"), unit: "H" },
          { tex: "i", meaning: s("i"), unit: "A" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`L\,\frac{di}{dt} + R\,i = \frac{q}{C}, \qquad i = -\frac{dq}{dt}`}
        reads={t("experiments.circuit.model.loop")}
        symbols={[{ tex: "R", meaning: s("r"), unit: "Ω" }]}
      />
      <Equation
        tex={String.raw`L\,\ddot q + R\,\dot q + \frac{q}{C} = 0 \quad\Longleftrightarrow\quad m\,\ddot x + b\,\dot x + k\,x = 0`}
        reads={t("experiments.circuit.model.twin")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "b", meaning: s("b"), unit: "N·s/m" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T_0 = 2\pi\sqrt{L\,C}, \qquad T = \frac{2\pi}{\sqrt{\dfrac{1}{LC} - \left(\dfrac{R}{2L}\right)^2}}`}
        reads={t("experiments.circuit.model.period")}
        symbols={[
          { tex: "T_0", meaning: s("t0"), unit: "s" },
          { tex: "T", meaning: s("period"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`R_\mathrm{c} = 2\,\sqrt{\frac{L}{C}}`}
        reads={t("experiments.circuit.model.critical")}
        symbols={[{ tex: String.raw`R_\mathrm{c}`, meaning: s("rc"), unit: "Ω" }]}
      />
    </>
  );
}

export function CircuitTrick({ circuit }: { circuit: Circuit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = chartSpanS(circuit);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const s = (span * k) / (CHART_POINTS - 1);
        const [inCapacitor, inCoil] = energies(circuit, s);
        return { s, capacitor: inCapacitor * 1000, coil: inCoil * 1000, left: (inCapacitor + inCoil) * 1000 };
      }),
    [circuit, span],
  );
  return (
    <>
      <p>{t("experiments.circuit.sweet.inertia")}</p>
      <p>{t("experiments.circuit.sweet.twin")}</p>
      <p>{t("experiments.circuit.sweet.numbers")}</p>
      <p>{t("experiments.circuit.sweet.critical")}</p>
      <p className="text-sm text-secondary">{t("experiments.circuit.chart.energy_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "capacitor", label: t("experiments.circuit.chart.capacitor"), color: hue(CAPACITOR_HUE) },
          { key: "coil", label: t("experiments.circuit.chart.coil"), color: hue(COIL_HUE) },
          { key: "left", label: t("experiments.circuit.chart.left"), color: hue(LEFT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.circuit.chart.energy")} (mJ)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "s",
          title: `${t("experiments.circuit.chart.time")} (s)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </>
  );
}

export function CircuitComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.circuit.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q(t) = q_0\,e^{-\gamma t}\left(\cos\omega_d t + \frac{\gamma}{\omega_d}\,\sin\omega_d t\right), \qquad i(t) = q_0\,\frac{\omega_0^2}{\omega_d}\,e^{-\gamma t}\,\sin\omega_d t`}
        reads={c("exact")}
        symbols={[
          { tex: "q_0 = C\\,U_0", meaning: c("q0"), unit: "C" },
          { tex: String.raw`\omega_0 = 1/\sqrt{LC}`, meaning: c("omega0"), unit: "1/s" },
          { tex: String.raw`\gamma = R/2L`, meaning: c("gamma"), unit: "1/s" },
          { tex: String.raw`\omega_d = \sqrt{\omega_0^2 - \gamma^2}`, meaning: c("omega_d"), unit: "1/s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
