import { exhibitChecks } from "../check-types";
import cases from "./lightmill.json";

const F = { tex: "F_G", key: "lightmill_FG", unit: "N" };
const FL = { tex: "F_L", key: "lightmill_FL", unit: "N" };
const p = { tex: "p", key: "lightmill_p", unit: "Pa" };
const L = { tex: "L", key: "lightmill_L", unit: "m" };
const dT = { tex: String.raw`\Delta T`, key: "lightmill_dT", unit: "K" };
const T = { tex: "T", key: "lightmill_T", unit: "K" };
const a = { tex: "a", key: "lightmill_a", unit: "m" };
const mu = { tex: String.raw`\mu`, key: "lightmill_mu", unit: "Pa·s" };

export const CHECKS = exhibitChecks(cases, {
  light: {
    tex: String.raw`F_L = \left(\frac{2\,I}{c} - \frac{I}{c}\right)\pi L^2`,
    symbols: [FL, { tex: "I", key: "lightmill_I", unit: "W/m²" }, { tex: "c", key: "lightmill_c", unit: "m/s" }, L],
  },
  push: {
    tex: String.raw`\begin{aligned} F_G &= \tfrac12\,p\,L^2\,\frac{\Delta T}{T}\,f \\ f &= 0.95034 \end{aligned}`,
    symbols: [F, p, L, dT, T, { tex: "f", key: "lightmill_f" }],
  },
  thin: {
    tex: String.raw`F_G = \tfrac12\,p\,L^2\,\frac{\Delta T}{T}\cdot\frac{\pi}{2}`,
    symbols: [F, p, L, dT, T],
  },
  speed: {
    tex: String.raw`\begin{aligned} n &= \frac{30}{\pi\,a}\,\frac{F_G - F_L}{p\,L^2\,h}\,v \\ h &= 5.3814 \end{aligned}`,
    symbols: [
      { tex: "n", key: "lightmill_n", unit: "1/min" },
      a,
      F,
      FL,
      p,
      L,
      { tex: "h", key: "lightmill_h" },
      { tex: "v", key: "lightmill_v", unit: "m/s" },
    ],
  },
  dense: {
    tex: String.raw`\tau = \frac{\sigma\,\pi L^2\left(1 + \frac{L^2}{4a^2}\right)}{16\,\mu\,L}`,
    symbols: [
      { tex: String.raw`\tau`, key: "lightmill_tau", unit: "s" },
      { tex: String.raw`\sigma`, key: "lightmill_sigma", unit: "kg/m²" },
      L,
      a,
      mu,
    ],
  },
  best: {
    tex: String.raw`\frac{\ell}{2L} \approx 0.1`,
    symbols: [{ tex: String.raw`\ell`, key: "lightmill_l", unit: "m" }, L],
  },
});
