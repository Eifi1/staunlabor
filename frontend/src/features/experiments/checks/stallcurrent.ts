import { exhibitChecks } from "../check-types";
import cases from "./stallcurrent.json";

const U = { tex: "U", key: "stallcurrent_U", unit: "V" };
const R = { tex: "R", key: "stallcurrent_R", unit: "Ω" };
const k = { tex: "k", key: "stallcurrent_k", unit: "V·s" };
const I0 = { tex: "I_0", key: "stallcurrent_I0", unit: "A" };
const IA = { tex: "I_A", key: "stallcurrent_IA", unit: "A" };
const T = { tex: "T", key: "stallcurrent_T", unit: "°C" };
const r = { tex: "r", key: "stallcurrent_r", unit: "K/W" };
const rG = { tex: "r_G", key: "stallcurrent_rG", unit: "K/W" };

export const CHECKS = exhibitChecks(cases, {
  stall: { tex: String.raw`I_A = \frac{U}{R}`, symbols: [IA, U, R] },
  idle: {
    tex: String.raw`n_0 = \frac{60}{2\pi}\,\frac{U - R\,I_0}{k}`,
    symbols: [{ tex: "n_0", key: "stallcurrent_n0", unit: "1/min" }, U, R, I0, k],
  },
  best: {
    tex: String.raw`\eta = \Bigl(1 - \sqrt{I_0/I_A}\Bigr)^2`,
    symbols: [{ tex: String.raw`\eta`, key: "stallcurrent_eta" }, I0, IA],
  },
  lasting: {
    tex: String.raw`I = \sqrt{\frac{T_m - T_U}{(r + r_G)\,R_m}}`,
    symbols: [
      { tex: "I", key: "stallcurrent_I", unit: "A" },
      { tex: "T_m", key: "stallcurrent_Tm", unit: "°C" },
      { tex: "T_U", key: "stallcurrent_TU", unit: "°C" },
      r,
      rG,
      { tex: "R_m", key: "stallcurrent_Rm", unit: "Ω" },
    ],
  },
  joule: {
    tex: String.raw`P = \frac{U^2}{R}`,
    symbols: [{ tex: "P", key: "stallcurrent_P", unit: "W" }, U, R],
  },
  time: {
    tex: String.raw`\begin{aligned} C\,\frac{dT}{dt} &= \frac{U^2}{R(T)} - \frac{T - T_G}{r} \\[4pt] C_G\,\frac{dT_G}{dt} &= \frac{T - T_G}{r} \\[4pt] &\quad - \frac{T_G - T_U}{r_G} \end{aligned}`,
    symbols: [
      T,
      { tex: "T_G", key: "stallcurrent_TG", unit: "°C" },
      { tex: "T_U", key: "stallcurrent_TU", unit: "°C" },
      { tex: "t", key: "stallcurrent_t", unit: "s" },
      U,
      { tex: "R(T)", key: "stallcurrent_RT", unit: "Ω" },
      r,
      rG,
      { tex: "C", key: "stallcurrent_C", unit: "J/K" },
      { tex: "C_G", key: "stallcurrent_CG", unit: "J/K" },
    ],
  },
});
