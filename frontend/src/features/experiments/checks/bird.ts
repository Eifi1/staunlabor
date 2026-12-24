import { exhibitChecks } from "../check-types";
import cases from "./bird.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  wet_bulb: {
    tex: String.raw`\begin{gathered} T_w \approx T\,\mathrm{atan}\!\left[0.151977\,(RH\% + 8.313659)^{1/2}\right] + \mathrm{atan}(T + RH\%) \\ -\ \mathrm{atan}(RH\% - 1.676331) + 0.00391838\,(RH\%)^{3/2}\,\mathrm{atan}(0.023101\,RH\%) - 4.686035 \end{gathered}`,
    symbols: [
      { tex: "T_w", key: "bird_Tw", unit: "°C" },
      { tex: "T", key: "bird_T", unit: "°C" },
      { tex: String.raw`RH\%`, key: "bird_RH", unit: "%" },
    ],
  },
  vapour: {
    tex: String.raw`\log_{10} P = A - \frac{B}{T + C}`,
    symbols: [
      { tex: "P", key: "bird_P", unit: "bar" },
      { tex: "T", key: "bird_TK", unit: "K" },
      { tex: "A, B, C", key: "bird_ABC" },
    ],
  },
  column: {
    tex: String.raw`z = \frac{p(T) - p(T_w)}{\rho_I\,g}, \qquad r_w - \beta\,(T - T_w) = r`,
    symbols: [
      { tex: "z", key: "bird_z", unit: "m" },
      { tex: "p", key: "bird_p", unit: "Pa" },
      { tex: String.raw`\rho_I`, key: "bird_rhoI", unit: "kg/m³" },
      G,
      { tex: "r_w", key: "bird_rw", unit: "g/kg" },
      { tex: "r", key: "bird_r", unit: "g/kg" },
      { tex: String.raw`\beta`, key: "bird_beta", unit: "g/(kg·K)" },
      { tex: "T_w", key: "bird_Tw", unit: "°C" },
      { tex: "T", key: "bird_T", unit: "°C" },
    ],
  },
  carnot: {
    tex: String.raw`\eta = 1 - \frac{T_C}{T_H}, \qquad T_C = T_w, \quad T_H = T`,
    symbols: [
      { tex: String.raw`\eta`, key: "bird_eta" },
      { tex: "T_C", key: "bird_TC", unit: "K" },
      { tex: "T_H", key: "bird_TH", unit: "K" },
    ],
  },
  heat: {
    tex: String.raw`C\,\Delta T = -\Delta m_E\,\Delta h_v^E, \qquad \Delta T = T_1 - T_0`,
    symbols: [
      { tex: "C", key: "bird_C", unit: "J/K" },
      { tex: String.raw`\Delta T`, key: "bird_dT", unit: "K" },
      { tex: String.raw`\Delta m_E`, key: "bird_dm", unit: "kg" },
      { tex: String.raw`\Delta h_v^E`, key: "bird_dh", unit: "J/kg" },
      { tex: "T_0, T_1", key: "bird_T01", unit: "°C" },
    ],
  },
  interval: {
    tex: String.raw`\tau(H) = \kappa\,(100 - H)^{-\beta}, \qquad \ln\kappa = 9.44, \quad \beta = 1.82`,
    symbols: [
      { tex: String.raw`\tau`, key: "bird_tau", unit: "s" },
      { tex: "H", key: "bird_H", unit: "%" },
      { tex: String.raw`\kappa`, key: "bird_kappa", unit: "s" },
      { tex: String.raw`\beta`, key: "bird_beta_fit" },
    ],
  },
});
