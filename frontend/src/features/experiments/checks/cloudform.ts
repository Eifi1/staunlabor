import { exhibitChecks } from "../check-types";
import cases from "./cloudform.json";

const HEIGHT = { tex: "h", key: "cloudform_h", unit: "m" };
const GROUND = { tex: "T_0", key: "cloudform_T0", unit: "°C" };
const DEW = { tex: String.raw`T_\text{d}`, key: "cloudform_Td", unit: "°C" };
const BASE = { tex: String.raw`T_\text{b}`, key: "cloudform_Tb", unit: "°C" };
const FULL = { tex: String.raw`e_\text{s}`, key: "cloudform_es", unit: "Pa" };
const GRAVITY = { tex: "g", key: "cloudform_g", unit: "m/s²" };
const HEAT = { tex: "c_p", key: "cloudform_cp", unit: "J/(kg·K)" };
const GAS = { tex: "R", key: "cloudform_R", unit: "J/(kg·K)" };

const RULE = {
  tex: String.raw`h = 125\,\tfrac{\text{m}}{\text{K}}\,(T_0 - T_\text{d})`,
  symbols: [HEIGHT, GROUND, DEW],
};

export const CHECKS = exhibitChecks(cases, {
  ten: RULE,
  six: RULE,
  dewfall: {
    tex: String.raw`\Gamma_\tau = \frac{T_\text{d} - T_\text{b}}{h}`,
    symbols: [{ tex: String.raw`\Gamma_\tau`, key: "cloudform_Gt", unit: "K/km" }, DEW, BASE, HEIGHT],
  },
  exact: {
    tex: String.raw`\begin{aligned} T_\text{b} &= \frac{c\,T_0}{W_{-1}(\varphi^{1/a}\,c\,e^c)} \\ h &= \frac{c_p}{g}\,(T_0 - T_\text{b}) \end{aligned}`,
    symbols: [
      { ...BASE, unit: "K" },
      { ...GROUND, unit: "K" },
      { tex: "W_{-1}", key: "cloudform_W" },
      { tex: String.raw`\varphi`, key: "cloudform_phi" },
      { tex: "a,\\ c", key: "cloudform_ac" },
      HEIGHT,
      HEAT,
      GRAVITY,
    ],
  },
  warmth: {
    tex: String.raw`e_\text{s}(T_\text{b}) = e_\text{s}(T_\text{d})\left(\frac{T_\text{b}}{T_0}\right)^{c_p/R}`,
    symbols: [FULL, { ...BASE, unit: "K" }, { ...DEW, unit: "K" }, { ...GROUND, unit: "K" }, HEAT, GAS],
  },
  lake: {
    tex: String.raw`\Delta h = \frac{c_p}{g}\,(T_\text{b,S} - T_\text{b})`,
    symbols: [
      { tex: String.raw`\Delta h`, key: "cloudform_dh", unit: "m" },
      HEAT,
      GRAVITY,
      { tex: String.raw`T_\text{b,S}`, key: "cloudform_TbS", unit: "°C" },
      BASE,
    ],
  },
});
