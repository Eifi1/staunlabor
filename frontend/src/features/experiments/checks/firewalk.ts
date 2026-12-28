import { exhibitChecks } from "../check-types";
import cases from "./firewalk.json";

const TM = { tex: "T_m", key: "firewalk_Tm", unit: "°C" };
const T2 = { tex: "T_2", key: "firewalk_T2", unit: "°C" };
const E2 = { tex: "e_2", key: "firewalk_e2", unit: "W·s½/(m²·K)" };
const TIME = { tex: "t", key: "firewalk_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  conducts: {
    tex: String.raw`\frac{k_2}{k_1} \approx 4`,
    symbols: [
      { tex: "k_1", key: "firewalk_k1", unit: "W/(m·K)" },
      { tex: "k_2", key: "firewalk_k2", unit: "W/(m·K)" },
    ],
  },
  touching: {
    tex: String.raw`T_m = \frac{e_1 T_1 + e_2 T_2}{e_1 + e_2}`,
    symbols: [
      TM,
      { tex: "T_1", key: "firewalk_T1", unit: "°C" },
      T2,
      { tex: "e_1", key: "firewalk_e1", unit: "W·s½/(m²·K)" },
      E2,
    ],
  },
  drawn: {
    tex: String.raw`\delta \approx 2\sqrt{\alpha\,t}`,
    symbols: [
      { tex: String.raw`\delta`, key: "firewalk_delta", unit: "m" },
      { tex: String.raw`\alpha`, key: "firewalk_alpha", unit: "m²/s" },
      TIME,
    ],
  },
  heat: {
    tex: String.raw`Q = 2\,e_2\,(T_m - T_2)\sqrt{\frac{t}{\pi}}`,
    symbols: [{ tex: "Q", key: "firewalk_Q", unit: "J/m²" }, E2, TM, T2, TIME],
  },
  below: {
    tex: String.raw`\begin{aligned} T &= T_2 + (T_m - T_2) \\ &\quad\cdot\operatorname{erfc}\frac{x}{2\sqrt{\alpha_2\,t}} \end{aligned}`,
    symbols: [
      { tex: "T", key: "firewalk_T", unit: "°C" },
      T2,
      TM,
      { tex: String.raw`\operatorname{erfc}`, key: "firewalk_erfc" },
      { tex: "x", key: "firewalk_x", unit: "m" },
      { tex: String.raw`\alpha_2`, key: "firewalk_alpha2", unit: "m²/s" },
      TIME,
    ],
  },
  steel: {
    tex: String.raw`\frac{Q_S}{Q_G} = \frac{e_S\,(e_G + e_2)}{e_G\,(e_S + e_2)}`,
    symbols: [
      { tex: "Q_S", key: "firewalk_QS", unit: "J/m²" },
      { tex: "Q_G", key: "firewalk_QG", unit: "J/m²" },
      { tex: "e_S", key: "firewalk_eS", unit: "W·s½/(m²·K)" },
      { tex: "e_G", key: "firewalk_eG", unit: "W·s½/(m²·K)" },
      E2,
    ],
  },
});
