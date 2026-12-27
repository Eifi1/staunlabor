import { exhibitChecks } from "../check-types";
import cases from "./heavywall.json";

const R = { tex: "R", key: "heavywall_R", unit: "dB" };
const F = { tex: "f", key: "heavywall_f", unit: "Hz" };
const M = { tex: "m", key: "heavywall_m", unit: "kg/m²" };
const Z = { tex: String.raw`\rho c`, key: "heavywall_Z", unit: "Pa·s/m" };

export const CHECKS = exhibitChecks(cases, {
  mass: {
    tex: String.raw`R = 20\,\lg\left|1 + \frac{i\,\pi f m}{\rho c}\right|`,
    symbols: [R, F, M, Z, { tex: "i", key: "heavywall_i" }],
  },
  rooms: {
    tex: String.raw`R = 20\,\lg(m f) - 48`,
    symbols: [R, M, F],
  },
  double: {
    tex: String.raw`\Delta R = 20\,\lg 2`,
    symbols: [{ tex: String.raw`\Delta R`, key: "heavywall_dR", unit: "dB" }],
  },
  steel: {
    tex: String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{\rho c^2}{d}\cdot\frac{4}{m}}`,
    symbols: [
      { tex: "f_0", key: "heavywall_f0", unit: "Hz" },
      { tex: String.raw`\rho c^2`, key: "heavywall_K", unit: "Pa" },
      { tex: "d", key: "heavywall_d", unit: "m" },
      M,
    ],
  },
  hole: {
    tex: String.raw`\begin{aligned} \Delta R ={}& 10\,\lg\big(1 \\ &+ s\,(10^{R/10} - 1)\big) \\ s ={}& 0.0001 \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta R`, key: "heavywall_loss", unit: "dB" }, { tex: "s", key: "heavywall_s" }, R],
  },
  even: {
    tex: String.raw`\frac{f^2}{f_0^2} - 1 = 1 \;\Rightarrow\; f = \sqrt{2}\,f_0`,
    symbols: [F, { tex: "f_0", key: "heavywall_f0", unit: "Hz" }],
  },
});
