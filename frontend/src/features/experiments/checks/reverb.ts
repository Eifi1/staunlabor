import { exhibitChecks } from "../check-types";
import cases from "./reverb.json";

export const CHECKS = exhibitChecks(cases, {
  gewandhaus: {
    tex: String.raw`T = 0.161\,\frac{V}{A} = 0.161 \cdot \frac{11\,408}{788}`,
    symbols: [
      { tex: "T", key: "reverb_T", unit: "s" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "A", key: "reverb_A", unit: "m²" },
    ],
  },
  boston: {
    tex: String.raw`T = 0.161\,\frac{V}{A} = 0.161 \cdot \frac{18\,282}{1264}`,
    symbols: [
      { tex: "T", key: "reverb_T", unit: "s" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "A", key: "reverb_A", unit: "m²" },
    ],
  },
  path: {
    tex: String.raw`\ell = \frac{4\,V}{S}`,
    symbols: [
      { tex: String.raw`\ell`, key: "reverb_l", unit: "m" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "S", key: "reverb_S", unit: "m²" },
    ],
  },
  cube: {
    tex: String.raw`T = 0.1611\,\frac{V}{S\,\alpha}`,
    symbols: [
      { tex: "T", key: "reverb_T", unit: "s" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "S", key: "reverb_S", unit: "m²" },
      { tex: String.raw`\alpha`, key: "reverb_a" },
    ],
  },
  felt: {
    tex: String.raw`T_E = \frac{-0.161\,V}{S\,\ln(1 - \alpha)}`,
    symbols: [
      { tex: "T_E", key: "reverb_TE", unit: "s" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "S", key: "reverb_S", unit: "m²" },
      { tex: String.raw`\alpha`, key: "reverb_a" },
    ],
  },
  twice: {
    tex: String.raw`T = 0.1611\,\frac{8\,V}{4\,S\,\alpha} = 2 \cdot 0.1611\,\frac{V}{S\,\alpha}`,
    symbols: [
      { tex: "T", key: "reverb_T", unit: "s" },
      { tex: "V", key: "reverb_V", unit: "m³" },
      { tex: "S", key: "reverb_S", unit: "m²" },
      { tex: String.raw`\alpha`, key: "reverb_a" },
    ],
  },
});
