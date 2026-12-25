import { exhibitChecks } from "../check-types";
import cases from "./phases.json";

export const CHECKS = exhibitChecks(cases, {
  synodic: {
    tex: String.raw`S = \left(\frac{1}{P} - \frac{1}{Y}\right)^{-1}, \qquad P = 27.321661554\ \text{d}, \quad Y = 365.256363004\ \text{d}`,
    symbols: [
      { tex: "S", key: "phases_S", unit: "d" },
      { tex: "P", key: "phases_P", unit: "d" },
      { tex: "Y", key: "phases_Y", unit: "d" },
    ],
  },
  crescent: {
    tex: String.raw`k = \frac{1 - \cos\theta}{2}, \qquad \theta = 360^\circ\cdot\frac{3\ \text{d}}{29.530588861\ \text{d}}`,
    symbols: [
      { tex: "k", key: "phases_k" },
      { tex: String.raw`\theta`, key: "phases_theta", unit: "°" },
    ],
  },
  moonrise: {
    tex: String.raw`\Delta t = 24\ \text{h}\cdot\frac{S}{S - 1\ \text{d}} - 24\ \text{h}, \qquad S = 29.53\ \text{d}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "phases_dt", unit: "min" },
      { tex: "S", key: "phases_S", unit: "d" },
    ],
  },
  seasons: {
    tex: String.raw`\tfrac{1}{2}\,E_Y = \frac{1}{2}\,\frac{S_M \cdot D_M}{S_M - D_M}, \qquad S_M = 29.530588853\ \text{d}, \quad D_M = 27.212220817\ \text{d}`,
    symbols: [
      { tex: "E_Y", key: "phases_EY", unit: "d" },
      { tex: "S_M", key: "phases_SM", unit: "d" },
      { tex: "D_M", key: "phases_DM", unit: "d" },
    ],
  },
  solar_limit: {
    tex: String.raw`\sin\Delta\lambda = \frac{\tan\beta_{\lim}}{\tan i}, \qquad \beta_{\lim} = \pi_m - \pi_s + r_s + r_m, \quad i = 5.145^\circ`,
    symbols: [
      { tex: String.raw`\Delta\lambda`, key: "phases_dl", unit: "°" },
      { tex: String.raw`\beta_{\lim}`, key: "phases_blim", unit: "°" },
      { tex: String.raw`\pi_m, \pi_s`, key: "phases_pi", unit: "°" },
      { tex: "r_s, r_m", key: "phases_r", unit: "°" },
      { tex: "i", key: "phases_i", unit: "°" },
    ],
  },
  seven: {
    tex: String.raw`N = N_\odot + N_{\mathrm{M}} = 4 + 3`,
    symbols: [
      { tex: "N", key: "phases_N" },
      { tex: String.raw`N_\odot, N_{\mathrm{M}}`, key: "phases_NSM" },
    ],
  },
});
