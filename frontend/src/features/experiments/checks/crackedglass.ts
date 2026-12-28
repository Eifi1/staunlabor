import { exhibitChecks } from "../check-types";
import cases from "./crackedglass.json";

const s = { tex: String.raw`\sigma`, key: "crackedglass_s", unit: "MPa" };
const S0 = { tex: String.raw`\sigma_0`, key: "crackedglass_S0", unit: "MPa" };
const E = { tex: "E", key: "crackedglass_E", unit: "MPa" };
const alpha = { tex: String.raw`\alpha`, key: "crackedglass_alpha", unit: "1/K" };
const nu = { tex: String.raw`\nu`, key: "crackedglass_nu" };
const dT = { tex: String.raw`\Delta T`, key: "crackedglass_dT", unit: "K" };
const Bi = { tex: String.raw`\mathrm{Bi}`, key: "crackedglass_Bi" };

export const CHECKS = exhibitChecks(cases, {
  hot: {
    tex: String.raw`\begin{gathered} \sigma = \frac{0.3085}{1 + 2/\mathrm{Bi}}\,\sigma_0 \\ \sigma_0 = \frac{E\,\alpha}{1 - \nu}\,\Delta T \end{gathered}`,
    symbols: [s, S0, Bi, E, alpha, nu, dT],
  },
  cold: {
    tex: String.raw`\begin{gathered} \sigma = \frac{\sigma_0}{1.5 + \frac{3.25}{\mathrm{Bi}} - 0.5\,e^{-16/\mathrm{Bi}}} \\ \sigma_0 = \frac{E\,\alpha}{1 - \nu}\,\Delta T \end{gathered}`,
    symbols: [s, S0, Bi, E, alpha, nu, dT],
  },
  when: {
    tex: String.raw`\begin{gathered} t = \frac{H^2}{\kappa} \; \cdot \\ \left(0.115 + \frac{0.45}{1 + 2.25\,\mathrm{Bi}}\right) \end{gathered}`,
    symbols: [
      { tex: "t", key: "crackedglass_t", unit: "s" },
      Bi,
      { tex: "H", key: "crackedglass_H", unit: "m" },
      { tex: String.raw`\kappa`, key: "crackedglass_kappa", unit: "m²/s" },
    ],
  },
  ratio: {
    tex: String.raw`r = \frac{\Delta T_B}{\Delta T_K} = \frac{330}{100}`,
    symbols: [
      { tex: "r", key: "crackedglass_r" },
      { tex: String.raw`\Delta T_B`, key: "crackedglass_dTB", unit: "°F" },
      { tex: String.raw`\Delta T_K`, key: "crackedglass_dTK", unit: "°F" },
    ],
  },
  spoon: {
    tex: String.raw`\delta = \Delta T\,\frac{m\,c}{M\,c_W + m\,c}`,
    symbols: [
      { tex: String.raw`\delta`, key: "crackedglass_delta", unit: "K" },
      { tex: String.raw`\Delta T`, key: "crackedglass_dTS", unit: "K" },
      { tex: "m", key: "crackedglass_m", unit: "g" },
      { tex: "c", key: "crackedglass_c", unit: "J/(g·K)" },
      { tex: "M", key: "crackedglass_M", unit: "g" },
      { tex: "c_W", key: "crackedglass_cW", unit: "J/(g·K)" },
    ],
  },
});
