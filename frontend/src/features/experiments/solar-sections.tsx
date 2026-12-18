/**
 * The text below solar cells in a row's play: `SolarModel`, `SolarComputed`, `SolarTrick`.
 *
 * Apart from `solar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `solar-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { SolarRequest } from "@/shared/types/experiments";
import { CELLS, irradianceWM2, lightA, operatingPoint } from "./simulate/solar";
import { SweepChart } from "./solar-views";

/** The trick's steps: one cell covered by 0, 2, … 100 %. */
const SWEEP_STEPS = 50;

/** The motor's speed (rpm) with the last cell covered by each step, the others lit: the port's operating points. */
function coverSweep(irradiance: number, bypass: boolean): [number, number][] {
  const lit = lightA(irradiance, 0);
  return Array.from({ length: SWEEP_STEPS + 1 }, (_, k): [number, number] => {
    const lights = [...Array<number>(CELLS - 1).fill(lit), lightA(irradiance, k / SWEEP_STEPS)];
    return [k / SWEEP_STEPS, operatingPoint(lights, bypass).speed_rpm];
  });
}

/** The cell: its equation, its light current and open voltage, its fill factor and efficiency. */
function CellEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.solar.model.${key}`);
  const s = (key: string) => t(`experiments.solar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I = I_L - I_0\left(e^{(V + I R_s)/(n V_T)} - 1\right) - \frac{V + I R_s}{R_{sh}}`}
        reads={m("cell")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "I_L", meaning: s("IL"), unit: "A" },
          { tex: "I_0", meaning: s("I0"), unit: "A" },
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "R_s", meaning: s("Rs"), unit: "Ω" },
          { tex: "R_{sh}", meaning: s("Rsh"), unit: "Ω" },
          { tex: "n", meaning: s("n") },
          { tex: "V_T", meaning: s("VT"), unit: "V" },
        ]}
      />
      <p>{m("cell_numbers")}</p>
      <Equation
        tex={String.raw`I_L = J_{sc}\,A\,\frac{E}{1000\ \text{W/m}^2}\,(1 - c), \qquad V_{oc} \approx n V_T \ln\!\left(\frac{I_L}{I_0} + 1\right)`}
        reads={m("light")}
        symbols={[
          { tex: "J_{sc}", meaning: s("Jsc"), unit: "A/cm²" },
          { tex: "A", meaning: s("A"), unit: "cm²" },
          { tex: "E", meaning: s("E"), unit: "W/m²" },
          { tex: "c", meaning: s("c") },
          { tex: "V_{oc}", meaning: s("Voc"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`FF = \frac{P_{max}}{V_{oc}\,I_{sc}}, \qquad \eta = \frac{P_{max}}{E\,A}`}
        reads={m("quality")}
        symbols={[
          { tex: "FF", meaning: s("FF") },
          { tex: "P_{max}", meaning: s("Pmax"), unit: "W" },
          { tex: "I_{sc}", meaning: s("Isc"), unit: "A" },
          { tex: String.raw`\eta`, meaning: s("eta") },
        ]}
      />
      <p>{m("quality_numbers")}</p>
    </>
  );
}

/** The row, its diodes, the lamp and the motor. */
function RowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.solar.model.${key}`);
  const s = (key: string) => t(`experiments.solar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I_1 = I_2 = I_3 = I_4 = I, \qquad V = \sum_{i=1}^{4} V_i(I), \qquad V_i \ge -V_F`}
        reads={m("row")}
        symbols={[
          { tex: "V_i", meaning: s("Vi"), unit: "V" },
          { tex: "V_F", meaning: s("VF"), unit: "V" },
        ]}
      />
      <p>{m("row_numbers")}</p>
      <Equation
        tex={String.raw`E = \frac{\eta_L\,P_L}{\Omega\,d^2}, \qquad \Omega = 2\pi\,(1 - \cos\theta)`}
        reads={m("lamp")}
        symbols={[
          { tex: String.raw`\eta_L`, meaning: s("etaL") },
          { tex: "P_L", meaning: s("PL"), unit: "W" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "sr" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`V = k\,\omega + I R, \qquad k\,I - \tau_f = b\,\omega`}
        reads={m("motor")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "V·s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: String.raw`\tau_f`, meaning: s("tau_f"), unit: "N·m" },
          { tex: "b", meaning: s("b"), unit: "N·m·s" },
        ]}
      />
      <p>{m("motor_numbers")}</p>
    </>
  );
}

export function SolarModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.solar.model.intro")}</p>
      <CellEquations />
      <RowEquations />
    </>
  );
}

export function SolarComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.solar.computed.${key}`);
  const s = (key: string) => t(`experiments.solar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\sum_{i=1}^{4} V_i(I) = I R + \frac{k}{b}\,\max(0,\ k I - \tau_f)`}
        reads={c("equation")}
        symbols={[{ tex: String.raw`V_i(I)`, meaning: s("ViI"), unit: "V" }]}
      />
      <Equation
        tex={String.raw`V_i = (I_L + I_0) R_{sh} - I (R_s + R_{sh}) - n V_T\,W\!\left(\frac{I_0 R_{sh}}{n V_T}\,e^{(I_L + I_0 - I) R_{sh}/(n V_T)}\right), \qquad w + \ln w = L`}
        reads={c("lambert")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "w", meaning: s("w") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SolarTrick({ start }: { start: SolarRequest | null }) {
  const { t } = useTranslation();
  const sweeps = useMemo(() => {
    if (!start) return null;
    const light = irradianceWM2(start.source, start.distance_m);
    return { without: coverSweep(light, false), within: coverSweep(light, true) };
  }, [start]);
  return (
    <>
      <p>{t("experiments.solar.sweet.trick")}</p>
      <p>{t("experiments.solar.sweet.numbers")}</p>
      {sweeps && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SweepChart without={sweeps.without} within={sweeps.within} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.solar.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
