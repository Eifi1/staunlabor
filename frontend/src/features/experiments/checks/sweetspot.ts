import { exhibitChecks } from "../check-types";
import cases from "./sweetspot.json";

export const CHECKS = exhibitChecks(cases, {
  two_thirds: {
    tex: String.raw`\ell = p + \frac{I}{p\,M} = \tfrac{2}{3}\,L`,
    symbols: [
      { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
      { tex: "p", key: "sweetspot_p", unit: "m" },
      { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
      { tex: "M", key: "sweetspot_M", unit: "kg" },
      { tex: "L", key: "sweetspot_L", unit: "m" },
    ],
  },
  two_cm: {
    tex: String.raw`\ell = g + p + \frac{I}{p\,M}`,
    symbols: [
      { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
      { tex: "g", key: "sweetspot_g", unit: "m" },
      { tex: "p", key: "sweetspot_p", unit: "m" },
      { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
      { tex: "M", key: "sweetspot_M", unit: "kg" },
    ],
  },
  thrown: {
    tex: String.raw`v = J \left( \frac{1}{M} - \frac{p\,b}{I} \right)`,
    symbols: [
      { tex: "v", key: "sweetspot_v", unit: "m/s" },
      { tex: "J", key: "sweetspot_J", unit: "N·s" },
      { tex: "M", key: "sweetspot_M", unit: "kg" },
      { tex: "p", key: "sweetspot_p", unit: "m" },
      { tex: "b", key: "sweetspot_b", unit: "m" },
      { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
    ],
  },
  node: {
    tex: String.raw`d = 0.2242\,L`,
    symbols: [
      { tex: "d", key: "sweetspot_d", unit: "m" },
      { tex: "L", key: "sweetspot_L", unit: "m" },
    ],
  },
  hand: {
    tex: String.raw`L - \ell = L - g - p - \frac{I}{p\,M}`,
    symbols: [
      { tex: "L", key: "sweetspot_L", unit: "m" },
      { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
      { tex: "g", key: "sweetspot_g", unit: "m" },
      { tex: "p", key: "sweetspot_p", unit: "m" },
      { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
      { tex: "M", key: "sweetspot_M", unit: "kg" },
    ],
  },
  held_pitch: {
    tex: String.raw`f = f_0 \left( \frac{\lambda}{\lambda_0} \right)^2`,
    symbols: [
      { tex: "f", key: "sweetspot_f", unit: "Hz" },
      { tex: "f_0", key: "sweetspot_f0", unit: "Hz" },
      { tex: String.raw`\lambda`, key: "sweetspot_lambda" },
      { tex: String.raw`\lambda_0`, key: "sweetspot_lambda0" },
    ],
  },
});
