import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./circuit.json";
import { LC_I, L_COIL, TIME, T_PERIOD } from "./symbols";

const LC_C: CheckSymbol = { tex: "C", key: "lc_C", unit: "F" };
const LC_R: CheckSymbol = { tex: "R", key: "lc_R", unit: "Ω" };
const LC_Q: CheckSymbol = { tex: "q", key: "lc_q", unit: "C" };
const LC_U0: CheckSymbol = { tex: "U_0", key: "U", unit: "V" };

export const CHECKS = exhibitChecks(cases, {
  period: {
    tex: String.raw`T = \frac{2\pi}{\omega'}, \qquad \omega' = \sqrt{\frac{1}{LC} - \left(\frac{R}{2L}\right)^2}`,
    symbols: [T_PERIOD, { tex: String.raw`\omega'`, key: "lc_omega", unit: "1/s" }, L_COIL, LC_C, LC_R],
  },
  energy_kept: {
    tex: String.raw`\frac{E(T)}{E(0)} = e^{-RT/L}, \qquad E = \frac{q^2}{2C} + \frac{L\,i^2}{2}`,
    symbols: [{ tex: "E", key: "lc_E", unit: "J" }, T_PERIOD, LC_R, L_COIL, LC_Q, LC_C, LC_I],
  },
  energy_account: {
    tex: String.raw`\frac{q^2}{2C} + \frac{L\,i^2}{2} + \int_0^t R\,i^2\,dt' = \frac{C\,U_0^2}{2}`,
    symbols: [LC_Q, LC_C, L_COIL, LC_I, LC_R, TIME, LC_U0],
  },
  edge: {
    tex: String.raw`R = 2\sqrt{\frac{L}{C}}: \qquad i = q_0\,\omega_0^2\,t\,e^{-\omega_0 t}, \qquad i_{\max} = \frac{q_0\,\omega_0}{e}\ \Bigl(t = \frac{1}{\omega_0}\Bigr), \qquad q_0 = C\,U_0`,
    symbols: [
      LC_R,
      L_COIL,
      LC_C,
      LC_I,
      { tex: "q_0", key: "lc_q0", unit: "C" },
      { tex: String.raw`\omega_0`, key: "lc_omega0", unit: "1/s" },
      TIME,
      LC_U0,
    ],
  },
});
