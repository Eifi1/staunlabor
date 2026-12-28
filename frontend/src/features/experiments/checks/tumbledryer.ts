import { exhibitChecks } from "../check-types";
import cases from "./tumbledryer.json";

const PER_KG = { tex: "e", key: "tumbledryer_e", unit: "J/kg" };
const ENERGY = { tex: "E", key: "tumbledryer_E", unit: "J" };
const WATER = { tex: "m", key: "tumbledryer_m", unit: "kg" };
const DRY = { tex: "M", key: "tumbledryer_M", unit: "kg" };
const CYCLE = [
  ENERGY,
  DRY,
  { tex: "w", key: "tumbledryer_w" },
  { tex: "g_1", key: "tumbledryer_g1" },
  { tex: String.raw`g_{1/2}`, key: "tumbledryer_g2" },
];
const WEIGHTED = String.raw`\frac{E}{w\,M\left(g_1 + \tfrac12 g_{1/2}\right)}`;

export const CHECKS = exhibitChecks(cases, {
  vapour: {
    tex: String.raw`\begin{aligned} h &= \frac{1}{\mu}\bigl(50.09 \\ &\quad - 0.9298\,\tau \\ &\quad - 65.19\,\tau^2\bigr) \end{aligned}`,
    symbols: [
      { tex: "h", key: "tumbledryer_h", unit: "kJ/g" },
      { tex: String.raw`\mu`, key: "tumbledryer_mu", unit: "g/mol" },
      { tex: String.raw`\tau`, key: "tumbledryer_tau", unit: "1000 K" },
    ],
  },
  old: {
    tex: String.raw`e = \frac{E_1 - E_2}{(w_1 - w_2)\,M}`,
    symbols: [
      PER_KG,
      { tex: String.raw`E_1,\,E_2`, key: "tumbledryer_E12", unit: "J" },
      { tex: String.raw`w_1,\,w_2`, key: "tumbledryer_w12" },
      DRY,
    ],
  },
  condenser: { tex: `e = ${WEIGHTED}`, symbols: [PER_KG, ...CYCLE] },
  spin: { tex: String.raw`e = \frac{E}{m}`, symbols: [PER_KG, ENERGY, WATER] },
  half: {
    tex: String.raw`\Delta m = (w_1 - w_2)\,M`,
    symbols: [
      { tex: String.raw`\Delta m`, key: "tumbledryer_dm", unit: "kg" },
      { tex: String.raw`w_1,\,w_2`, key: "tumbledryer_w12" },
      DRY,
    ],
  },
  heatpump: {
    tex: String.raw`Q = m\,${WEIGHTED}`,
    symbols: [{ tex: "Q", key: "tumbledryer_Q", unit: "J" }, WATER, ...CYCLE],
  },
});
