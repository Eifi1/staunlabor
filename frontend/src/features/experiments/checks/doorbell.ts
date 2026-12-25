import { exhibitChecks } from "../check-types";
import cases from "./doorbell.json";

export const CHECKS = exhibitChecks(cases, {
  undone: {
    tex: String.raw`-\frac{W_{-}}{W_{+}} = 1`,
    symbols: [
      { tex: String.raw`W_{-}`, key: "doorbell_Wminus", unit: "J" },
      { tex: String.raw`W_{+}`, key: "doorbell_Wplus", unit: "J" },
    ],
  },
  stands: {
    tex: String.raw`x = x_K = 1\ \text{mm}`,
    symbols: [
      { tex: "x", key: "doorbell_x", unit: "mm" },
      { tex: "x_K", key: "doorbell_xK", unit: "mm" },
    ],
  },
  lag: {
    tex: String.raw`\begin{gathered} \frac{i(\tau)}{U/R} = 1 - \frac{1}{e}, \\[0.4em] \tau = \frac{L}{R} = \frac{40\ \text{mH}}{8\ \Omega} \end{gathered}`,
    symbols: [
      { tex: "i", key: "doorbell_i", unit: "A" },
      { tex: String.raw`\tau`, key: "doorbell_tau", unit: "s" },
      { tex: "U", key: "doorbell_U", unit: "V" },
      { tex: "R", key: "doorbell_R", unit: "Ω" },
      { tex: "L", key: "doorbell_L", unit: "H" },
    ],
  },
  fourfold: {
    tex: String.raw`\frac{x(2U)}{x(U)} = \frac{(2B)^2}{B^2} = 4`,
    symbols: [
      { tex: "x", key: "doorbell_x", unit: "mm" },
      { tex: "U", key: "doorbell_U", unit: "V" },
      { tex: "B", key: "doorbell_B", unit: "T" },
    ],
  },
  spark: {
    tex: String.raw`\begin{gathered} E = \tfrac{1}{2}\,L\,i^2, \\[0.4em] i = \frac{U}{R}\left(1 - e^{-T/\tau}\right) \end{gathered}`,
    symbols: [
      { tex: "E", key: "doorbell_E", unit: "J" },
      { tex: "L", key: "doorbell_L", unit: "H" },
      { tex: "i", key: "doorbell_i", unit: "A" },
      { tex: "U", key: "doorbell_U", unit: "V" },
      { tex: "R", key: "doorbell_R", unit: "Ω" },
      { tex: "T", key: "doorbell_T", unit: "s" },
      { tex: String.raw`\tau`, key: "doorbell_tau", unit: "s" },
    ],
  },
  balance: {
    tex: String.raw`W = \int b\,\dot x^2\,\mathrm{d}t + \tfrac{3}{4}\cdot\tfrac{1}{2}\,m\,v_G^2`,
    symbols: [
      { tex: "W", key: "doorbell_W", unit: "J" },
      { tex: "b", key: "doorbell_b", unit: "N·s/m" },
      { tex: "x", key: "doorbell_x", unit: "m" },
      { tex: "t", key: "doorbell_t", unit: "s" },
      { tex: "m", key: "doorbell_m", unit: "kg" },
      { tex: "v_G", key: "doorbell_vG", unit: "m/s" },
    ],
  },
});
