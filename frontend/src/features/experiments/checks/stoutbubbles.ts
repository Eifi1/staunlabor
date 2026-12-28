import { exhibitChecks } from "../check-types";
import cases from "./stoutbubbles.json";

const v = { tex: "v", key: "stoutbubbles_v", unit: "m/s" };
const rho = { tex: String.raw`\Delta\rho`, key: "stoutbubbles_drho", unit: "kg/m³" };
const g = { tex: "g", key: "stoutbubbles_g", unit: "m/s²" };
const d = { tex: "d", key: "stoutbubbles_d", unit: "m" };
const mu = { tex: String.raw`\mu`, key: "stoutbubbles_mu", unit: "Pa·s" };
const delta = { tex: String.raw`\delta`, key: "stoutbubbles_delta", unit: "m" };
const beta = { tex: String.raw`\beta`, key: "stoutbubbles_beta", unit: "°" };
const phi = { tex: String.raw`\varphi`, key: "stoutbubbles_phi" };

export const CHECKS = exhibitChecks(cases, {
  own: {
    tex: String.raw`v = \frac{\Delta\rho\,g\,d^2}{18\,\mu}`,
    symbols: [v, rho, g, d, mu],
  },
  reynolds: {
    tex: String.raw`Re = \frac{\rho\,v\,d}{\mu}`,
    symbols: [
      { tex: "Re", key: "stoutbubbles_Re" },
      { tex: String.raw`\rho`, key: "stoutbubbles_rho", unit: "kg/m³" },
      v,
      d,
      mu,
    ],
  },
  slower: {
    tex: String.raw`\frac{T_{90}}{T_{122}} = \frac{v_{122}}{v_{90}}`,
    symbols: [
      { tex: "T", key: "stoutbubbles_T", unit: "s" },
      { tex: "v", key: "stoutbubbles_v", unit: "m/s" },
    ],
  },
  film: {
    tex: String.raw`\delta = \left(\frac{d^2\,s\,\tan\beta}{6\,\varphi}\right)^{1/3}`,
    symbols: [delta, d, { tex: "s", key: "stoutbubbles_s", unit: "m" }, beta, phi],
  },
  stream: {
    tex: String.raw`U = \frac{\Delta\rho\,\varphi\,g\cos\beta\;\delta^2}{2\,\mu}`,
    symbols: [{ tex: "U", key: "stoutbubbles_U", unit: "m/s" }, rho, phi, g, beta, delta, mu],
  },
  ready: {
    tex: String.raw`t = \frac{\delta}{v\,\sin\beta}`,
    symbols: [{ tex: "t", key: "stoutbubbles_t", unit: "s" }, delta, v, beta],
  },
});
