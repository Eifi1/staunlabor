import { exhibitChecks } from "../check-types";
import cases from "./corkpop.json";

const P = { tex: "P", key: "corkpop_P", unit: "Pa" };
const T = { tex: "T", key: "corkpop_T", unit: "K" };
const Tf = { tex: "T_f", key: "corkpop_Tf", unit: "K" };
const VG = { tex: "V_G", key: "corkpop_VG", unit: "m³" };
const gamma = { tex: String.raw`\gamma`, key: "corkpop_gamma" };

export const CHECKS = exhibitChecks(cases, {
  pressure: {
    tex: String.raw`P = \frac{n\,k\,(R\,T)^2\,V_W}{(V_G + k\,R\,T\,V_W)^2}`,
    symbols: [
      P,
      { tex: "n", key: "corkpop_n", unit: "mol" },
      { tex: "k", key: "corkpop_k", unit: "mol/(m³·Pa)" },
      { tex: "R", key: "corkpop_R", unit: "J/(mol·K)" },
      T,
      { tex: "V_W", key: "corkpop_VW", unit: "m³" },
      VG,
    ],
  },
  cold: {
    tex: String.raw`T_f = T\left(\frac{P_0}{P}\right)^{(\gamma - 1)/\gamma}`,
    symbols: [Tf, T, { tex: "P_0", key: "corkpop_P0", unit: "Pa" }, P, gamma],
  },
  frost: {
    tex: String.raw`\begin{aligned} S &= \frac{1\ \text{bar}}{p_s(T_f)} \\ \lg\frac{p_s}{\text{bar}} &= 6.812 - \frac{1301.7}{T_f - 3.494} \end{aligned}`,
    symbols: [{ tex: "S", key: "corkpop_S" }, { tex: "p_s", key: "corkpop_ps", unit: "bar" }, Tf],
  },
  jet: {
    tex: String.raw`t = \frac{1}{\beta}\left[\left(\frac{P}{1.83\,P_0}\right)^{(\gamma - 1)/(2\gamma)} - 1\right]`,
    symbols: [
      { tex: "t", key: "corkpop_t", unit: "s" },
      { tex: String.raw`\beta`, key: "corkpop_beta", unit: "1/s" },
      P,
      { tex: "P_0", key: "corkpop_P0", unit: "Pa" },
      gamma,
    ],
  },
  cork: {
    tex: String.raw`u = \sqrt{\frac{2\,\eta}{m}\,\frac{P\,V_G}{\gamma - 1}\left(1 - \frac{T_f}{T}\right)}`,
    symbols: [
      { tex: "u", key: "corkpop_u", unit: "m/s" },
      { tex: String.raw`\eta`, key: "corkpop_eta" },
      { tex: "m", key: "corkpop_m", unit: "kg" },
      P,
      VG,
      gamma,
      Tf,
      T,
    ],
  },
  tone: {
    tex: String.raw`f = \frac{c_f}{4\,(L + 0.3\,d)}`,
    symbols: [
      { tex: "f", key: "corkpop_f", unit: "Hz" },
      { tex: "c_f", key: "corkpop_cf", unit: "m/s" },
      { tex: "L", key: "corkpop_L", unit: "m" },
      { tex: "d", key: "corkpop_d", unit: "m" },
    ],
  },
});
