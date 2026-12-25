import { exhibitChecks } from "../check-types";
import cases from "./steel.json";

const tau = String.raw`\tau &= \frac{F\,S(X)}{2^{0.32\,G}} \cdot \frac{e^{Q/(T + 273.15)}}{(T_1 - T)^3}`;
const race = [
  { tex: String.raw`\tau`, key: "steel_tau", unit: "s" },
  { tex: "X", key: "steel_X" },
  { tex: "T", key: "steel_T", unit: "°C" },
  { tex: "F", key: "steel_F" },
  { tex: "S", key: "steel_S" },
  { tex: "G", key: "steel_G" },
  { tex: "T_1", key: "steel_T1", unit: "°C" },
  { tex: "Q", key: "steel_Q", unit: "K" },
];
const plate = {
  tex: String.raw`\begin{aligned} v &= (T_0 - T_\text{b})\,\frac{a}{l^2} \\ &\ \cdot \sum_n C_n\,\mu_n^2\,e^{-\mu_n^2 a t/l^2} \\ \mu_n \tan\mu_n &= \frac{h\,l}{k} \end{aligned}`,
  symbols: [
    { tex: "v", key: "steel_v", unit: "K/s" },
    { tex: "T_0", key: "steel_T0", unit: "°C" },
    { tex: String.raw`T_\text{b}`, key: "steel_Tb", unit: "°C" },
    { tex: "C_n", key: "steel_Cn" },
    { tex: String.raw`\mu_n`, key: "steel_mu" },
    { tex: "a", key: "steel_a", unit: "m²/s" },
    { tex: "l", key: "steel_l", unit: "m" },
    { tex: "t", key: "steel_t", unit: "s" },
    { tex: "h", key: "steel_h", unit: "W/(m²·K)" },
    { tex: "k", key: "steel_k", unit: "W/(m·K)" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\begin{aligned} v_\text{c} &= \int_{200}^{727} \frac{\mathrm{d}T}{\tau_\text{p}} \\ \tau_\text{p} &= \tau(1\,\%, T) \end{aligned}`,
    symbols: [
      { tex: String.raw`v_\text{c}`, key: "steel_vc", unit: "K/s" },
      { tex: String.raw`\tau_\text{p}`, key: "steel_taup", unit: "s" },
      { tex: "T", key: "steel_T", unit: "°C" },
    ],
  },
  plate,
  bar: plate,
  half: {
    tex: String.raw`H = X\,H_\text{P} + (1 - X)\,H_\text{M}`,
    symbols: [
      { tex: "H", key: "steel_H", unit: "HV" },
      { tex: "X", key: "steel_X" },
      { tex: String.raw`H_\text{P}`, key: "steel_HP", unit: "HV" },
      { tex: String.raw`H_\text{M}`, key: "steel_HM", unit: "HV" },
    ],
  },
  left: {
    tex: String.raw`\begin{aligned} A &= e^{-0.011\,(M_\text{s} - T_\text{b})} \\ M_\text{s} &= 539 - 423\,c - 30.4\,m \end{aligned}`,
    symbols: [
      { tex: "A", key: "steel_A" },
      { tex: String.raw`M_\text{s}`, key: "steel_Ms", unit: "°C" },
      { tex: String.raw`T_\text{b}`, key: "steel_Tb", unit: "°C" },
      { tex: "c", key: "steel_c", unit: "%" },
      { tex: "m", key: "steel_m", unit: "%" },
    ],
  },
  held: {
    tex: String.raw`\begin{aligned} ${tau} \\ S(X) &= \int_0^X x^{-0.4(1-x)} \\ &\ \cdot (1-x)^{-0.4x}\,\mathrm{d}x \end{aligned}`,
    symbols: [...race, { tex: "x", key: "steel_x" }],
  },
});
