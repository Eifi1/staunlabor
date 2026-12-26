import { exhibitChecks } from "../check-types";
import cases from "./welding.json";

export const CHECKS = exhibitChecks(cases, {
  heat: {
    tex: String.raw`Q = \frac{60\,U\,I}{1000\,S}\,\eta`,
    symbols: [
      { tex: "Q", key: "welding_Q", unit: "kJ/mm" },
      { tex: "U", key: "welding_U", unit: "V" },
      { tex: "I", key: "welding_I", unit: "A" },
      { tex: "S", key: "welding_S", unit: "mm/min" },
      { tex: String.raw`\eta`, key: "welding_eta" },
    ],
  },
  thick: {
    tex: String.raw`\begin{gathered} T_S - T_0 = \frac{q}{2\pi k R}\,e^{-\frac{v\,(\xi + R)}{2a}}, \\[0.4em] r = \max\sqrt{R^2 - \xi^2} \end{gathered}`,
    symbols: [
      { tex: "r", key: "welding_r", unit: "m" },
      { tex: "T_S", key: "welding_TS", unit: "°C" },
      { tex: "T_0", key: "welding_T0", unit: "°C" },
      { tex: "q", key: "welding_q", unit: "W" },
      { tex: "k", key: "welding_k", unit: "W/(m·K)" },
      { tex: "a", key: "welding_a", unit: "m²/s" },
      { tex: "v", key: "welding_v", unit: "m/s" },
      { tex: "R", key: "welding_R", unit: "m" },
      { tex: String.raw`\xi`, key: "welding_xi", unit: "m" },
    ],
  },
  measured: {
    tex: String.raw`t = 0.207\ \text{in} \cdot 25.4\ \tfrac{\text{mm}}{\text{in}}`,
    symbols: [{ tex: "t", key: "welding_t", unit: "mm" }],
  },
  thin: {
    tex: String.raw`\begin{gathered} T_S - T_0 = \frac{q}{2\pi k d}\,e^{-\frac{v\,\xi}{2a}} \\ {} \cdot K_0\!\left(\frac{v R}{2a}\right), \\[0.4em] b = 2\max\sqrt{R^2 - \xi^2} \end{gathered}`,
    symbols: [
      { tex: "b", key: "welding_b", unit: "m" },
      { tex: "K_0", key: "welding_K0" },
      { tex: "d", key: "welding_d", unit: "m" },
      { tex: "T_S", key: "welding_TS", unit: "°C" },
      { tex: "T_0", key: "welding_T0", unit: "°C" },
      { tex: "q", key: "welding_q", unit: "W" },
      { tex: "k", key: "welding_k", unit: "W/(m·K)" },
      { tex: "a", key: "welding_a", unit: "m²/s" },
      { tex: "v", key: "welding_v", unit: "m/s" },
      { tex: "R", key: "welding_R", unit: "m" },
      { tex: String.raw`\xi`, key: "welding_xi", unit: "m" },
    ],
  },
  skin: {
    tex: String.raw`2\,\gamma = \varrho\,g\,d\,w`,
    symbols: [
      { tex: "w", key: "welding_w", unit: "m" },
      { tex: String.raw`\gamma`, key: "welding_gamma", unit: "N/m" },
      { tex: String.raw`\varrho`, key: "welding_rho", unit: "kg/m³" },
      { tex: "g", key: "welding_g", unit: "m/s²" },
      { tex: "d", key: "welding_d", unit: "m" },
    ],
  },
  pace: {
    tex: String.raw`\begin{gathered} T_S - T_0 = \max_\xi \frac{q\,e^{c\,|\xi|}}{2\pi k d} \\ {} \cdot \bigl[K_0(c\,|\xi|) \\ {} + 2\textstyle\sum_n (-1)^n K_0(c_n |\xi|)\bigr], \\[0.4em] c = \frac{v}{2a}, \quad c_n^2 = c^2 + \frac{n^2\pi^2}{d^2} \end{gathered}`,
    symbols: [
      { tex: "v", key: "welding_v_most", unit: "m/s" },
      { tex: "T_S", key: "welding_TS", unit: "°C" },
      { tex: "T_0", key: "welding_T0", unit: "°C" },
      { tex: "q", key: "welding_q", unit: "W" },
      { tex: "k", key: "welding_k", unit: "W/(m·K)" },
      { tex: "a", key: "welding_a", unit: "m²/s" },
      { tex: "d", key: "welding_d", unit: "m" },
      { tex: String.raw`\xi`, key: "welding_xi", unit: "m" },
      { tex: "K_0", key: "welding_K0" },
      { tex: "c, c_n", key: "welding_c", unit: "1/m" },
      { tex: "n", key: "welding_n" },
    ],
  },
});
