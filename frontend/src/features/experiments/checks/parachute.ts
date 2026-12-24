import { exhibitChecks } from "../check-types";
import cases from "./parachute.json";

export const CHECKS = exhibitChecks(cases, {
  stratos: {
    tex: String.raw`\frac{\mathrm d v}{\mathrm d t} = g - \frac{\rho\,C_1 A_1\,v^2}{2\,m} = 0`,
    symbols: [
      { tex: "v", key: "parachute_v", unit: "m/s" },
      { tex: "t", key: "parachute_t", unit: "s" },
      { tex: "g", key: "parachute_g", unit: "m/s²" },
      { tex: String.raw`\rho`, key: "parachute_rho", unit: "kg/m³" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
      { tex: "m", key: "parachute_m", unit: "kg" },
    ],
  },
  boynton: {
    tex: String.raw`\frac{\mathrm d v}{\mathrm d t} = g - \frac{\rho\,C_1 A_1\,v^2}{2\,m} = 0`,
    symbols: [
      { tex: "v", key: "parachute_v", unit: "m/s" },
      { tex: "t", key: "parachute_t", unit: "s" },
      { tex: "g", key: "parachute_g", unit: "m/s²" },
      { tex: String.raw`\rho`, key: "parachute_rho", unit: "kg/m³" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
      { tex: "m", key: "parachute_m", unit: "kg" },
    ],
  },
  starnes: {
    tex: String.raw`\begin{gathered} \tau = \int \frac{\mathrm d z}{v} \\ \frac{\mathrm d v}{\mathrm d t} = g - \frac{\rho\,C_1 A_1\,v^2}{2\,m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\tau`, key: "parachute_tau", unit: "s" },
      { tex: "z", key: "parachute_z", unit: "m" },
      { tex: "v", key: "parachute_v", unit: "m/s" },
      { tex: "t", key: "parachute_t", unit: "s" },
      { tex: "g", key: "parachute_g", unit: "m/s²" },
      { tex: String.raw`\rho`, key: "parachute_rho", unit: "kg/m³" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
      { tex: "m", key: "parachute_m", unit: "kg" },
    ],
  },
  closed: {
    tex: String.raw`\begin{gathered} v = v_\mathrm{e}\,\sqrt{1 - e^{-2 g h/v_\mathrm{e}^2}} \\ v_\mathrm{e} = \sqrt{\frac{2\,m g}{\rho\,C_1 A_1}} \end{gathered}`,
    symbols: [
      { tex: "v", key: "parachute_v", unit: "m/s" },
      { tex: String.raw`v_\mathrm{e}`, key: "parachute_ve", unit: "m/s" },
      { tex: "g", key: "parachute_g", unit: "m/s²" },
      { tex: "h", key: "parachute_h", unit: "m" },
      { tex: "m", key: "parachute_m", unit: "kg" },
      { tex: String.raw`\rho`, key: "parachute_rho", unit: "kg/m³" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
    ],
  },
  landing: {
    tex: String.raw`v = \sqrt{\frac{2\,m g}{\rho\left(C_1 A_1 + C_2\,\pi d^2/4\right)}}`,
    symbols: [
      { tex: "v", key: "parachute_v", unit: "m/s" },
      { tex: "m", key: "parachute_m", unit: "kg" },
      { tex: "g", key: "parachute_g", unit: "m/s²" },
      { tex: String.raw`\rho`, key: "parachute_rho", unit: "kg/m³" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
      { tex: "C_2", key: "parachute_C2" },
      { tex: "d", key: "parachute_d", unit: "m" },
    ],
  },
  at_once: {
    tex: String.raw`n = \frac{C_1 A_1 + C_2\,\pi d^2/4}{C_1 A_1}`,
    symbols: [
      { tex: "n", key: "parachute_n" },
      { tex: "C_1", key: "parachute_C1" },
      { tex: "A_1", key: "parachute_A1", unit: "m²" },
      { tex: "C_2", key: "parachute_C2" },
      { tex: "d", key: "parachute_d", unit: "m" },
    ],
  },
});
