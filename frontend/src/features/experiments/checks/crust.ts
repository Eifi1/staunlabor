import { exhibitChecks } from "../check-types";
import cases from "./crust.json";

const TO = { tex: "T_O", key: "crust_TO", unit: "K" };
const TS = { tex: "T_S", key: "crust_TS", unit: "K" };
const k = { tex: "k", key: "crust_k", unit: "1/s" };
const k0 = { tex: "k_0", key: "crust_k0", unit: "1/s" };
const E = { tex: "E", key: "crust_E", unit: "J/mol" };
const R = { tex: "R", key: "crust_R", unit: "J/(mol·K)" };
const T = { tex: "T", key: "crust_T", unit: "K" };
const t = { tex: "t", key: "crust_t", unit: "s" };

const HEAT = {
  tex: String.raw`\begin{aligned} q &= h\,(T_O - T_S) \\ &\quad + \varepsilon\,\sigma\,(T_O^4 - T_S^4) \end{aligned}`,
  symbols: [
    { tex: "q", key: "crust_q", unit: "W/m²" },
    { tex: "h", key: "crust_h", unit: "W/(m²·K)" },
    TO,
    TS,
    { tex: String.raw`\varepsilon`, key: "crust_eps" },
    { tex: String.raw`\sigma`, key: "crust_sigma", unit: "W/(m²·K⁴)" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  coolest: HEAT,
  hottest: HEAT,
  pace: {
    tex: String.raw`\frac{k(T_2)}{k(T_1)} = e^{\frac{E}{R}\left(\frac{1}{T_1} - \frac{1}{T_2}\right)}`,
    symbols: [k, { tex: "T_1", key: "crust_T1", unit: "K" }, { tex: "T_2", key: "crust_T2", unit: "K" }, E, R],
  },
  half: {
    tex: String.raw`t_{1/2} = \frac{\ln 2}{k_0\,e^{-E/(R\,T)}}`,
    symbols: [{ tex: "t_{1/2}", key: "crust_thalf", unit: "s" }, k0, E, R, T],
  },
  pot: {
    tex: String.raw`B = 1 - e^{-k\,t}`,
    symbols: [{ tex: "B", key: "crust_B" }, k, t],
  },
  middle: {
    tex: String.raw`\begin{gathered} \frac{100 - T_M}{100 - T_0} = A\,e^{-\mu^2 \alpha\,t/d^2} \\ A = \frac{4 \sin\mu}{2\mu + \sin 2\mu} \end{gathered}`,
    symbols: [
      { tex: "T_M", key: "crust_TM", unit: "°C" },
      { tex: "T_0", key: "crust_T0", unit: "°C" },
      { tex: "A", key: "crust_A" },
      { tex: String.raw`\mu`, key: "crust_mu" },
      { tex: String.raw`\alpha`, key: "crust_alpha", unit: "m²/s" },
      t,
      { tex: "d", key: "crust_d", unit: "m" },
    ],
  },
});
