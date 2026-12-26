import { exhibitChecks } from "../check-types";
import cases from "./photochrom.json";

const LIGHT = { tex: "L", key: "photochrom_L" };
const CLEAR = { tex: "L_0", key: "photochrom_L0" };
const DENSITY = { tex: "D", key: "photochrom_D" };
const OPEN = { tex: "x", key: "photochrom_x" };
const BALANCE = { tex: String.raw`x_\infty`, key: "photochrom_xe" };
const OPENS = { tex: "k_U", key: "photochrom_kU", unit: "1/s" };
const CLOSES = { tex: "k_T", key: "photochrom_kT", unit: "1/s" };
const WARMTH = { tex: String.raw`\theta`, key: "photochrom_theta", unit: "K" };

const AT_BALANCE = {
  tex: String.raw`\begin{gathered} L = L_0 \cdot 10^{-D\,x_\infty} \\ x_\infty = \frac{k_U}{k_U + k_T} \end{gathered}`,
  symbols: [LIGHT, CLEAR, DENSITY, BALANCE, OPENS, CLOSES],
};

export const CHECKS = exhibitChecks(cases, {
  cool_sun: AT_BALANCE,
  hot_sun: AT_BALANCE,
  ten: {
    tex: String.raw`\frac{t_1}{t_2} = e^{\theta\left(\frac{1}{T_1} - \frac{1}{T_2}\right)}`,
    symbols: [
      { tex: String.raw`t_1,\,t_2`, key: "photochrom_t12", unit: "s" },
      WARMTH,
      { tex: String.raw`T_1,\,T_2`, key: "photochrom_T12", unit: "K" },
    ],
  },
  minute: {
    tex: String.raw`\begin{gathered} \dot x = k_U\,(1 - x) - k_T\,x \\ L = L_0 \cdot 10^{-D\,x} \end{gathered}`,
    symbols: [OPEN, OPENS, CLOSES, LIGHT, CLEAR, DENSITY],
  },
  windscreen: {
    tex: String.raw`\begin{gathered} x_\infty = \frac{s\,k_U}{s\,k_U + k_T} \\ L = L_0 \cdot 10^{-D\,x_\infty} \end{gathered}`,
    symbols: [BALANCE, { tex: "s", key: "photochrom_s" }, OPENS, CLOSES, LIGHT, CLEAR, DENSITY],
  },
  quarter: {
    tex: String.raw`\begin{gathered} k_T(T') = \tfrac14\,k_T(T) \\ \frac{1}{T'} = \frac{1}{T} + \frac{\ln 4}{\theta} \end{gathered}`,
    symbols: [
      CLOSES,
      { tex: "T", key: "photochrom_T", unit: "K" },
      { tex: "T'", key: "photochrom_Tq", unit: "K" },
      WARMTH,
    ],
  },
});
