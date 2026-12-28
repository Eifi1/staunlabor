import { exhibitChecks } from "../check-types";
import cases from "./liquefaction.json";

const SHEAR = String.raw`S = 0.65\,a\,\frac{\sigma}{\sigma'_0}\,r_d`;
const SHEAR_SYMBOLS = [
  { tex: "S", key: "liquefaction_S" },
  { tex: "a", key: "liquefaction_a" },
  { tex: String.raw`\sigma`, key: "liquefaction_load", unit: "kPa" },
  { tex: String.raw`\sigma'_0`, key: "liquefaction_grains0", unit: "kPa" },
  { tex: "r_d", key: "liquefaction_rd" },
];

export const CHECKS = exhibitChecks(cases, {
  grains: {
    tex: String.raw`\begin{aligned} \sigma'_0 &= \sigma - u \\ \sigma &= \gamma_1\,d + \gamma_2\,(z - d) \end{aligned}`,
    symbols: [
      { tex: String.raw`\sigma'_0`, key: "liquefaction_grains0", unit: "kPa" },
      { tex: String.raw`\sigma`, key: "liquefaction_load", unit: "kPa" },
      { tex: "u", key: "liquefaction_u", unit: "kPa" },
      { tex: String.raw`\gamma_1`, key: "liquefaction_g1", unit: "kN/m³" },
      { tex: String.raw`\gamma_2`, key: "liquefaction_g2", unit: "kN/m³" },
      { tex: "d", key: "liquefaction_d", unit: "m" },
      { tex: "z", key: "liquefaction_z", unit: "m" },
    ],
  },
  shear: { tex: SHEAR, symbols: SHEAR_SYMBOLS },
  old_town: { tex: SHEAR, symbols: SHEAR_SYMBOLS },
  safety: {
    tex: String.raw`F = \frac{k\,K\,R}{S}`,
    symbols: [
      { tex: "F", key: "liquefaction_F" },
      { tex: "k", key: "liquefaction_k" },
      { tex: "K", key: "liquefaction_K" },
      { tex: "R", key: "liquefaction_R" },
      { tex: "S", key: "liquefaction_S" },
    ],
  },
  half: {
    tex: String.raw`\begin{aligned} r &= \tfrac12 + \tfrac1\pi \arcsin(2\,q - 1) \\ q &= (N/N_L)^{1/0.7} \end{aligned}`,
    symbols: [
      { tex: "r", key: "liquefaction_r" },
      { tex: "q", key: "liquefaction_q" },
      { tex: "N", key: "liquefaction_N" },
      { tex: "N_L", key: "liquefaction_NL" },
    ],
  },
  shaft: {
    tex: String.raw`\begin{gathered} \gamma_1\,d + \gamma_2\,(z_s - d) = \gamma_s\,h \\ e = h - z_s \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma_1`, key: "liquefaction_g1", unit: "kN/m³" },
      { tex: String.raw`\gamma_2`, key: "liquefaction_g2", unit: "kN/m³" },
      { tex: "d", key: "liquefaction_d", unit: "m" },
      { tex: "z_s", key: "liquefaction_zs", unit: "m" },
      { tex: String.raw`\gamma_s`, key: "liquefaction_gs", unit: "kN/m³" },
      { tex: "h", key: "liquefaction_h", unit: "m" },
      { tex: "e", key: "liquefaction_e", unit: "m" },
    ],
  },
});
