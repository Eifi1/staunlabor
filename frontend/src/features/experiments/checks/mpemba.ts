import { exhibitChecks } from "../check-types";
import cases from "./mpemba.json";

const TIME = { tex: "t_0", key: "mpemba_t0", unit: "s" };
const MASS = { tex: "m", key: "mpemba_m", unit: "kg" };
const LOSS = { tex: "G", key: "mpemba_G", unit: "W/K" };
const START = { tex: "T_1", key: "mpemba_T1", unit: "°C" };
const AIR = { tex: "T_L", key: "mpemba_TL", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  measured_cold: { tex: String.raw`t_0 = 6397\ \text{s}`, symbols: [TIME] },
  measured_hot: { tex: String.raw`t_0 = 10\,812\ \text{s}`, symbols: [TIME] },
  evaporated: {
    tex: String.raw`\frac{\Delta m}{m} = 6\,\%`,
    symbols: [{ tex: String.raw`\Delta m`, key: "mpemba_dm", unit: "kg" }, MASS],
  },
  newton: {
    tex: String.raw`\begin{aligned} t_0 &= \frac{m c}{G}\,\ln\frac{T_1 - T_L}{0 - T_L} \\ &= \frac{m c}{G}\,\ln\frac{108}{18} \end{aligned}`,
    symbols: [TIME, MASS, { tex: "c", key: "mpemba_c", unit: "J/(kg·K)" }, LOSS, START, AIR],
  },
  freezing: {
    tex: String.raw`t_e = \frac{m L}{G\,(0 - T_L)}`,
    symbols: [
      { tex: "t_e", key: "mpemba_te", unit: "s" },
      MASS,
      { tex: "L", key: "mpemba_L", unit: "J/kg" },
      LOSS,
      AIR,
    ],
  },
  luck: {
    tex: String.raw`\begin{aligned} r &= \frac{47.5}{102.5} \\ P &= \frac{(12.5\,r - 0.5)^2}{2\,r \cdot 12^2} \end{aligned}`,
    symbols: [
      { tex: "r", key: "mpemba_r" },
      { tex: "P", key: "mpemba_P" },
    ],
  },
});
