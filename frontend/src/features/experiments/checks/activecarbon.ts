import { exhibitChecks } from "../check-types";
import cases from "./activecarbon.json";

const SURFACE = { tex: "S", key: "activecarbon_S", unit: "m²/g" };
const PORES = { tex: "V", key: "activecarbon_V", unit: "cm³/g" };
const WIDTH = { tex: "w", key: "activecarbon_w", unit: "nm" };
const LAYER = [
  { tex: "q", key: "activecarbon_q", unit: "mg/g" },
  SURFACE,
  { tex: "M", key: "activecarbon_M", unit: "g/mol" },
  { tex: "a", key: "activecarbon_a", unit: "nm²" },
  { tex: String.raw`N_\text{A}`, key: "activecarbon_NA", unit: "1/mol" },
];
const layer = (surface: string) =>
  String.raw`\begin{gathered} q = \frac{S\,M}{a\,N_\text{A}} \\[4pt] S = ${surface}\ \text{m}^2/\text{g} \end{gathered}`;
const DYE = { tex: "c", key: "activecarbon_c", unit: "mg/L" };

export const CHECKS = exhibitChecks(cases, {
  surface: {
    tex: String.raw`\begin{gathered} S = \frac{2V}{w} \\[4pt] V = 0.587\ \text{cm}^3/\text{g} \\ w = 1.03\ \text{nm} \end{gathered}`,
    symbols: [SURFACE, PORES, WIDTH],
  },
  layer_a1: { tex: layer("932"), symbols: LAYER },
  layer_a3: { tex: layer("1140"), symbols: LAYER },
  layer_a5: { tex: layer("1271"), symbols: LAYER },
  half: {
    tex: String.raw`\begin{gathered} \theta = \frac{Kc}{1 + Kc} \\[4pt] Kc = 0.125 \cdot 8 = 1 \end{gathered}`,
    symbols: [
      { tex: String.raw`\theta`, key: "activecarbon_theta" },
      { tex: "K", key: "activecarbon_K", unit: "L/mg" },
      DYE,
    ],
  },
  front: {
    tex: String.raw`\begin{gathered} W = \frac{1}{c}\left(m + \frac{Q}{k}\,\ln\frac{1 - \mathrm{e}^{-A}}{19}\right) \\[4pt] A = \frac{k\,m}{Q} \end{gathered}`,
    symbols: [
      { tex: "W", key: "activecarbon_W", unit: "L" },
      DYE,
      { tex: "m", key: "activecarbon_m", unit: "mg" },
      { tex: "Q", key: "activecarbon_Q", unit: "L/min" },
      { tex: "k", key: "activecarbon_k", unit: "L/(mg·min)" },
      { tex: "A", key: "activecarbon_A" },
    ],
  },
});
