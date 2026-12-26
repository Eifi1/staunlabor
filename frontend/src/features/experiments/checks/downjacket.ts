import { exhibitChecks } from "../check-types";
import cases from "./downjacket.json";

const D = { tex: "d", key: "downjacket_d", unit: "m" };
const K = { tex: "k", key: "downjacket_k", unit: "W/(m·K)" };
const FILM = { tex: "R_L", key: "downjacket_RL", unit: "m²·K/W" };
const AIR = { tex: "T_L", key: "downjacket_TL", unit: "°C" };
const SKIN = { tex: "T_H", key: "downjacket_TH", unit: "°C" };
const ICE = { tex: "r_1", key: "downjacket_r1", unit: "m" };
const MELT = [
  { tex: "t_s", key: "downjacket_ts", unit: "s" },
  { tex: "m", key: "downjacket_m", unit: "kg" },
  { tex: "L", key: "downjacket_L", unit: "J/kg" },
];
const POWER = { tex: "P_E", key: "downjacket_PE", unit: "W" };
const COLDEST = { tex: String.raw`T_{\min}`, key: "downjacket_Tmin", unit: "°C" };
const FLOW = { tex: "q", key: "downjacket_q", unit: "W/m²" };

export const CHECKS = exhibitChecks(cases, {
  loss: {
    tex: String.raw`P = \frac{A\,(T_H - T_L)}{d/k + R_L}`,
    symbols: [
      { tex: "P", key: "downjacket_P", unit: "W" },
      { tex: "A", key: "downjacket_A", unit: "m²" },
      SKIN,
      AIR,
      D,
      K,
      FILM,
    ],
  },
  bare: {
    tex: String.raw`t_s = \frac{m\,L\,R_L}{4\pi\,r_1^2\,T_L}`,
    symbols: [...MELT, FILM, ICE, AIR],
  },
  wrapped: {
    tex: String.raw`\begin{aligned} P_E &= \frac{4\pi\,T_L}{\frac1k\left(\frac1{r_1}-\frac1{r_2}\right)+\frac{R_L}{r_2^2}} \\ t_s &= \frac{m\,L}{P_E} \end{aligned}`,
    symbols: [POWER, AIR, K, ICE, { tex: "r_2", key: "downjacket_r2", unit: "m" }, FILM, ...MELT],
  },
  comfort: {
    tex: String.raw`T_{\min} = T_H - q\left(\frac{d}{k} + R_L\right)`,
    symbols: [COLDEST, SKIN, FLOW, D, K, FILM],
  },
  square: {
    tex: String.raw`R = \frac{d}{k}`,
    symbols: [{ tex: "R", key: "downjacket_R", unit: "m²·K/W" }, D, K],
  },
  wet: {
    tex: String.raw`T_{\min} = T_H - q\left(\frac{0.2\,d}{k_n} + R_L\right)`,
    symbols: [COLDEST, SKIN, FLOW, D, { tex: "k_n", key: "downjacket_kn", unit: "W/(m·K)" }, FILM],
  },
});
