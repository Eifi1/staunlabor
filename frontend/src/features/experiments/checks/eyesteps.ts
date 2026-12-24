import { exhibitChecks } from "../check-types";
import cases from "./eyesteps.json";

export const CHECKS = exhibitChecks(cases, {
  generations: {
    tex: String.raw`n = 1829 \cdot \frac{\ln 1.01}{\ln 1.00005}`,
    symbols: [{ tex: "n", key: "eyesteps_n" }],
  },
  response: {
    tex: String.raw`R = h^2\, i\, V = 0.5 \cdot 0.01 \cdot 0.01`,
    symbols: [
      { tex: "R", key: "eyesteps_R" },
      { tex: "h^2", key: "eyesteps_h2" },
      { tex: "i", key: "eyesteps_i" },
      { tex: "V", key: "eyesteps_V" },
    ],
  },
  cup: {
    tex: String.raw`\frac{\Omega_{180}}{\Omega_{25}} = \frac{1 - \cos 90^\circ}{1 - \cos 12.5^\circ}`,
    symbols: [{ tex: String.raw`\Omega`, key: "eyesteps_Omega", unit: "sr" }],
  },
  fish: {
    tex: String.raw`\frac{d}{a/2} = 2.55`,
    symbols: [
      { tex: "d", key: "eyesteps_d" },
      { tex: "a", key: "eyesteps_a" },
    ],
  },
  climb: {
    tex: String.raw`p = \frac{\pi\,\Delta}{2\sqrt{\ln 2 \cdot \ln\sqrt N}}`,
    symbols: [
      { tex: "p", key: "eyesteps_p", unit: "°" },
      { tex: String.raw`\Delta`, key: "eyesteps_Delta", unit: "°" },
      { tex: "N", key: "eyesteps_N" },
    ],
  },
  odds: {
    tex: String.raw`z = \log_{10} 4^{227}`,
    symbols: [{ tex: "z", key: "eyesteps_z" }],
  },
});
