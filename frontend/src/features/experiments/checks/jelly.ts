import { exhibitChecks } from "../check-types";
import cases from "./jelly.json";

const h0 = { tex: "h_0", key: "jelly_h0", unit: "g" };
const chiS = { tex: String.raw`\chi_\text{s}`, key: "jelly_chiS" };
const Ts = { tex: String.raw`T_\text{s}`, key: "jelly_Ts", unit: "°C" };
const Tm = { tex: String.raw`T_\text{m}`, key: "jelly_Tm", unit: "°C" };
const T = { tex: "T", key: "jelly_T", unit: "°C" };
const w = { tex: "w", key: "jelly_w", unit: "°C" };
const G = { tex: "G", key: "jelly_G", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  least: {
    tex: String.raw`c_\text{min} = \frac{h_0}{\chi_\text{s}}`,
    symbols: [{ tex: String.raw`c_\text{min}`, key: "jelly_least", unit: "g" }, h0, chiS],
  },
  peak: { tex: String.raw`T_\text{m} = 36 - 0.404\,(36 - T_\text{s})`, symbols: [Tm, Ts] },
  warmed: {
    tex: String.raw`\chi = \chi_\text{s}\,\frac{1 + e^{(T_\text{s} - T_\text{m})/w}}{1 + e^{(T - T_\text{m})/w}}`,
    symbols: [{ tex: String.raw`\chi`, key: "jelly_chi" }, chiS, Ts, Tm, T, w],
  },
  firm: {
    tex: String.raw`G = G_2 \left(\frac{h}{h_0} - 1\right)^{1.82}`,
    symbols: [G, { tex: "G_2", key: "jelly_G2", unit: "Pa" }, { tex: "h", key: "jelly_h", unit: "g" }, h0],
  },
  bloom: {
    tex: String.raw`m = \frac{8\,G\,a\,d}{g}`,
    symbols: [
      { tex: "m", key: "jelly_m", unit: "kg" },
      G,
      { tex: "a", key: "jelly_a", unit: "m" },
      { tex: "d", key: "jelly_d", unit: "m" },
      { tex: "g", key: "jelly_g", unit: "m/s²" },
    ],
  },
  falls: {
    tex: String.raw`\frac{\chi\, c}{h_0} = 1`,
    symbols: [{ tex: String.raw`\chi`, key: "jelly_chi" }, { tex: "c", key: "jelly_c", unit: "g" }, h0],
  },
});
