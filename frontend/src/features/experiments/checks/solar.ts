import { exhibitChecks } from "../check-types";
import cases from "./solar.json";

export const CHECKS = exhibitChecks(cases, {
  open_circuit: {
    tex: String.raw`V_{OC} = \frac{nkT}{q}\,\ln\!\left(\frac{I_L}{I_0} + 1\right), \qquad \frac{kT}{q} = 25.85\ \text{mV}, \quad n = 1, \quad I_L = 35\ \text{mA/cm}^2 \cdot 10\ \text{cm}^2, \quad I_0 = 10^{-12}\ \text{A/cm}^2 \cdot 10\ \text{cm}^2`,
    symbols: [
      { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
      { tex: "kT/q", key: "solar_kTq", unit: "V" },
      { tex: "n", key: "solar_n" },
      { tex: "I_L", key: "solar_IL", unit: "A" },
      { tex: "I_0", key: "solar_I0", unit: "A" },
    ],
  },
  doubling: {
    tex: String.raw`V'_{OC} = V_{OC} + \frac{nkT}{q}\,\ln X, \qquad X = \frac{E(25\ \text{cm})}{E(35.36\ \text{cm})} = 2, \qquad E \propto \frac{1}{d^2}`,
    symbols: [
      { tex: "V'_{OC}", key: "solar_Voc2", unit: "V" },
      { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
      { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
      { tex: "X", key: "solar_X" },
      { tex: "E", key: "solar_E", unit: "W/m²" },
      { tex: "d", key: "solar_d", unit: "m" },
    ],
  },
  fill_factor: {
    tex: String.raw`FF_0 = \frac{v_{oc} - \ln(v_{oc} + 0.72)}{v_{oc} + 1}, \quad FF_s = FF_0\,(1 - 1.1\,r_s) + \frac{r_s^2}{5.4}, \quad FF = FF_s\left(1 - \frac{v_{oc} + 0.7}{v_{oc}}\,\frac{FF_s}{r_{sh}}\right), \qquad v_{oc} = \frac{V_{OC}}{nkT/q}, \quad r = \frac{R}{V_{OC}/I_{SC}}`,
    symbols: [
      { tex: "FF, FF_0, FF_s", key: "solar_FF" },
      { tex: "v_{oc}", key: "solar_voc_norm" },
      { tex: "r_s, r_{sh}", key: "solar_r" },
      { tex: "R", key: "solar_R_cell", unit: "Ω" },
      { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
      { tex: "I_{SC}", key: "solar_Isc", unit: "A" },
      { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
    ],
  },
  weakest: {
    tex: String.raw`3\,V_{lit}(I) + V_{half}(I) = 0, \qquad I = I_L - I_0\left(e^{(V + I R_s)/(nkT/q)} - 1\right) - \frac{V + I R_s}{R_{sh}}, \qquad R_s = 0.13\ \Omega, \quad R_{sh} = 100\ \Omega`,
    symbols: [
      { tex: "V_{lit}, V_{half}", key: "solar_Vcells", unit: "V" },
      { tex: "V", key: "solar_V", unit: "V" },
      { tex: "I", key: "solar_I", unit: "A" },
      { tex: "I_L", key: "solar_IL", unit: "A" },
      { tex: "I_0", key: "solar_I0", unit: "A" },
      { tex: "R_s, R_{sh}", key: "solar_R", unit: "Ω" },
      { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
    ],
  },
  motor_point: {
    tex: String.raw`I_{row}\!\left(\tfrac{V}{4}\right) = I = \frac{V - k\,\omega}{R}, \qquad k\,I - \tau_f = b\,\omega, \qquad k = 4\ \text{mV·s}, \quad R = 4\ \Omega, \quad \tau_f = 0.2\ \text{mN·m}, \quad b = 4\ \mu\text{N·m·s}`,
    symbols: [
      { tex: "I_{row}", key: "solar_Irow", unit: "A" },
      { tex: "V", key: "solar_Vmotor", unit: "V" },
      { tex: "I", key: "solar_I", unit: "A" },
      { tex: "k", key: "solar_k", unit: "V·s" },
      { tex: String.raw`\omega`, key: "solar_omega", unit: "rad/s" },
      { tex: "R", key: "solar_Rm", unit: "Ω" },
      { tex: String.raw`\tau_f`, key: "solar_tau_f", unit: "N·m" },
      { tex: "b", key: "solar_b", unit: "N·m·s" },
    ],
  },
  start: {
    tex: String.raw`I = \frac{\tau_f}{k}, \quad V = I R, \quad U = \frac{V}{4} + I R_s, \quad I_L = I + I_0\left(e^{U/(nkT/q)} - 1\right) + \frac{U}{R_{sh}}, \quad E = \frac{I_L}{I_{L,\odot}} \cdot 1000\ \text{W/m}^2, \quad d = \sqrt{\frac{\eta_L P_L}{\Omega\,E}}`,
    symbols: [
      { tex: "I", key: "solar_I", unit: "A" },
      { tex: String.raw`\tau_f`, key: "solar_tau_f", unit: "N·m" },
      { tex: "k", key: "solar_k", unit: "V·s" },
      { tex: "V", key: "solar_Vmotor", unit: "V" },
      { tex: "R", key: "solar_Rm", unit: "Ω" },
      { tex: "U", key: "solar_U", unit: "V" },
      { tex: "I_L", key: "solar_IL", unit: "A" },
      { tex: "I_0", key: "solar_I0", unit: "A" },
      { tex: "R_s, R_{sh}", key: "solar_R", unit: "Ω" },
      { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
      { tex: String.raw`I_{L,\odot}`, key: "solar_IL_sun", unit: "A" },
      { tex: "E", key: "solar_E", unit: "W/m²" },
      { tex: String.raw`\eta_L P_L`, key: "solar_lamp", unit: "W" },
      { tex: String.raw`\Omega`, key: "solar_Omega", unit: "sr" },
      { tex: "d", key: "solar_d", unit: "m" },
    ],
  },
});
