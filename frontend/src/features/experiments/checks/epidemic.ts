import { exhibitChecks } from "../check-types";
import cases from "./epidemic.json";

export const CHECKS = exhibitChecks(cases, {
  peak: {
    tex: String.raw`I_{\max} = N - \rho + \rho\,\ln\frac{\rho}{S_0}, \qquad \rho = \frac{N}{R_0}`,
    symbols: [
      { tex: String.raw`I_{\max}`, key: "epidemic_Imax" },
      { tex: "N", key: "epidemic_N" },
      { tex: String.raw`\rho`, key: "epidemic_rho" },
      { tex: "S_0", key: "epidemic_S0" },
      { tex: "R_0", key: "epidemic_R0" },
    ],
  },
  threshold: {
    tex: String.raw`S_{\text{top}} = \rho = \frac{N}{R_0} \ \Rightarrow\ 1 - \frac{S_{\text{top}}}{N} = p_c = 1 - \frac{1}{R_0}`,
    symbols: [
      { tex: String.raw`S_{\text{top}}`, key: "epidemic_Stop" },
      { tex: "N", key: "epidemic_N" },
      { tex: String.raw`\rho`, key: "epidemic_rho" },
      { tex: "R_0", key: "epidemic_R0" },
      { tex: "p_c", key: "epidemic_pc" },
    ],
  },
  final: {
    tex: String.raw`s_\infty = s_0\,e^{-R_0\,(r_\infty - r_0)} = -\frac{1}{R_0}\,W\!\bigl(-s_0\,R_0\,e^{-R_0\,(1 - r_0)}\bigr), \qquad r_\infty = 1 - s_\infty`,
    symbols: [
      { tex: String.raw`s_\infty, r_\infty`, key: "epidemic_sinf" },
      { tex: "s_0, r_0", key: "epidemic_s0r0" },
      { tex: "R_0", key: "epidemic_R0" },
      { tex: "W", key: "epidemic_W" },
    ],
  },
  doubling: {
    tex: String.raw`t_d = \frac{\ln 2}{A}, \qquad A = \alpha\,\gamma, \qquad \alpha = \frac{S_0}{\rho} - 1, \qquad \gamma = \frac{1}{D}`,
    symbols: [
      { tex: "t_d", key: "epidemic_td", unit: "d" },
      { tex: "A", key: "epidemic_A", unit: "1/d" },
      { tex: String.raw`\alpha`, key: "epidemic_alpha" },
      { tex: String.raw`\gamma`, key: "epidemic_gamma", unit: "1/d" },
      { tex: "D", key: "epidemic_D", unit: "d" },
      { tex: "S_0", key: "epidemic_S0" },
      { tex: String.raw`\rho`, key: "epidemic_rho" },
    ],
  },
  school: {
    tex: String.raw`I(6\ \mathrm{d}) \approx B_6 = 298`,
    symbols: [
      { tex: "I(6\\ \\mathrm{d})", key: "epidemic_I6" },
      { tex: "B_6", key: "epidemic_B6" },
    ],
  },
  textbook: {
    tex: String.raw`N - S_\infty \approx 730`,
    symbols: [
      { tex: "N", key: "epidemic_N" },
      { tex: String.raw`S_\infty`, key: "epidemic_Sinf" },
    ],
  },
});
