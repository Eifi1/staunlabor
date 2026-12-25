import { exhibitChecks } from "../check-types";
import cases from "./photoeffect.json";

export const CHECKS = exhibitChecks(cases, {
  zinc_edge: {
    tex: String.raw`\lambda_0 = \frac{h\,c}{W} = \frac{4.1357 \cdot 10^{-15} \cdot 2.9979 \cdot 10^{8}}{4.3}\ \mathrm{m}`,
    symbols: [
      { tex: String.raw`\lambda_0`, key: "photoeffect_lambda0", unit: "m" },
      { tex: "h", key: "photoeffect_h", unit: "eV·s" },
      { tex: "c", key: "photoeffect_c", unit: "m/s" },
      { tex: "W", key: "photoeffect_W", unit: "eV" },
    ],
  },
  green: {
    tex: String.raw`E = h\,f = \frac{h\,c}{\lambda}`,
    symbols: [
      { tex: "E", key: "photoeffect_E", unit: "J" },
      { tex: "h", key: "photoeffect_h", unit: "J·s" },
      { tex: "f", key: "photoeffect_f", unit: "Hz" },
      { tex: "c", key: "photoeffect_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "photoeffect_lambda", unit: "m" },
    ],
  },
  slope: {
    tex: String.raw`\frac{\Delta U_0}{\Delta f} = \frac{h}{e}`,
    symbols: [
      { tex: "U_0", key: "photoeffect_U0", unit: "V" },
      { tex: "f", key: "photoeffect_f", unit: "Hz" },
      { tex: "h", key: "photoeffect_h", unit: "J·s" },
      { tex: "e", key: "photoeffect_e", unit: "C" },
    ],
  },
  line_2535: {
    tex: String.raw`U_0 = V_0 + U_K = 0.52\ \mathrm{V} + 2.51\ \mathrm{V}`,
    symbols: [
      { tex: "U_0", key: "photoeffect_U0", unit: "V" },
      { tex: "V_0", key: "photoeffect_V0", unit: "V" },
      { tex: "U_K", key: "photoeffect_UK", unit: "V" },
    ],
  },
  current: {
    tex: String.raw`I = \frac{e\,P}{E}\,y\,(E - W)^2`,
    symbols: [
      { tex: "I", key: "photoeffect_I", unit: "A" },
      { tex: "e", key: "photoeffect_e", unit: "C" },
      { tex: "P", key: "photoeffect_P", unit: "W" },
      { tex: "E", key: "photoeffect_E", unit: "eV" },
      { tex: "y", key: "photoeffect_y", unit: "1/eV²" },
      { tex: "W", key: "photoeffect_W", unit: "eV" },
    ],
  },
  wave_wait: {
    tex: String.raw`t = \frac{W}{S\,a^2}`,
    symbols: [
      { tex: "t", key: "photoeffect_t", unit: "s" },
      { tex: "W", key: "photoeffect_W", unit: "J" },
      { tex: "S", key: "photoeffect_S", unit: "W/m²" },
      { tex: "a", key: "photoeffect_a", unit: "m" },
    ],
  },
});
