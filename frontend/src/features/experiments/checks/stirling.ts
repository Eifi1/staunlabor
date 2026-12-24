import { exhibitChecks, type CheckFormula, type CheckSymbol } from "../check-types";
import cases from "./stirling.json";

/** The Stirling engine's: Schmidt's work (Urieli's alpha engine), Carnot's
 *  efficiency, the ideal cycle, and the flywheel's settled speed. */
const STIRLING_W: CheckSymbol = { tex: "W", key: "stirling_W", unit: "J" };
const STIRLING_TH: CheckSymbol = { tex: "T_H", key: "stirling_TH", unit: "K" };
const STIRLING_TC: CheckSymbol = { tex: "T_C", key: "stirling_TC", unit: "K" };
const STIRLING_OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "stirling_omega", unit: "rad/s" };
const STIRLING_TAU_R: CheckSymbol = { tex: String.raw`\tau_R`, key: "stirling_tau_R", unit: "N·m" };
const STIRLING_BRAKE: CheckSymbol = { tex: "b", key: "stirling_brake", unit: "N·m·s" };
const STIRLING_SETTLED: CheckFormula = {
  tex: String.raw`W = \int_{\theta_1}^{\theta_2} \tau\,d\theta, \qquad \oint (\tau_R + b\,\omega)\,d\theta = W \;\Rightarrow\; \omega = \frac{W/2\pi - \tau_R}{b}`,
  symbols: [
    STIRLING_W,
    { tex: String.raw`\tau`, key: "stirling_tau", unit: "N·m" },
    { tex: String.raw`\theta`, key: "stirling_theta", unit: "rad" },
    STIRLING_TAU_R,
    STIRLING_BRAKE,
    STIRLING_OMEGA,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  work: {
    tex: String.raw`W = W_c + W_e, \quad W_c = \pi V_{swc}\,p_\text{mean}\sin\beta\,\frac{\sqrt{1 - b^2} - 1}{b}, \quad W_e = \pi V_{swe}\,p_\text{mean}\sin(\beta - \alpha)\,\frac{\sqrt{1 - b^2} - 1}{b}`,
    symbols: [
      STIRLING_W,
      { tex: "W_c, W_e", key: "stirling_WcWe", unit: "J" },
      { tex: "V_{swc}, V_{swe}", key: "stirling_Vsw", unit: "m³" },
      { tex: String.raw`p_\text{mean}`, key: "stirling_p_mean", unit: "Pa" },
      { tex: String.raw`\alpha`, key: "stirling_alpha", unit: "rad" },
      { tex: String.raw`\beta`, key: "stirling_beta", unit: "rad" },
      { tex: "b", key: "stirling_b" },
    ],
  },
  carnot: {
    tex: String.raw`\eta = \frac{W}{Q_H} = 1 - \frac{T_C}{T_H}`,
    symbols: [
      { tex: String.raw`\eta`, key: "stirling_eta" },
      STIRLING_W,
      { tex: "Q_H", key: "stirling_QH", unit: "J" },
      STIRLING_TC,
      STIRLING_TH,
    ],
  },
  ideal: {
    tex: String.raw`W = nR\,(T_H - T_C)\,\ln\frac{V_2}{V_1}`,
    symbols: [
      STIRLING_W,
      { tex: "nR", key: "stirling_nR", unit: "J/K" },
      STIRLING_TH,
      STIRLING_TC,
      { tex: "V_1, V_2", key: "stirling_V12", unit: "m³" },
    ],
  },
  speed: STIRLING_SETTLED,
  ice: {
    tex: String.raw`\omega = -\frac{|W|/2\pi - \tau_R}{b}`,
    symbols: [STIRLING_OMEGA, STIRLING_W, STIRLING_TAU_R, STIRLING_BRAKE],
  },
});
