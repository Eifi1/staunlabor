import { exhibitChecks } from "../check-types";
import cases from "./waterstrider.json";

const GAMMA = { tex: String.raw`\gamma`, key: "waterstrider_gamma", unit: "N/m" };
const LEGS = { tex: "L", key: "waterstrider_L", unit: "m" };
const MASS = { tex: "m", key: "waterstrider_m", unit: "kg" };
const G = { tex: "g", key: "waterstrider_g", unit: "m/s²" };
const RHO = { tex: String.raw`\varrho`, key: "waterstrider_rho", unit: "kg/m³" };
const ELL = { tex: String.raw`\ell`, key: "waterstrider_ell", unit: "m" };
const DEEP = { tex: "z", key: "waterstrider_z", unit: "m" };
const PHI = { tex: String.raw`\varphi`, key: "waterstrider_phi", unit: "rad" };

export const CHECKS = exhibitChecks(cases, {
  breaks: {
    tex: String.raw`f = 2\,\gamma`,
    symbols: [{ tex: "f", key: "waterstrider_f", unit: "N/m" }, GAMMA],
  },
  giant: {
    tex: String.raw`\frac{2\,\gamma\,L}{m\,g}`,
    symbols: [GAMMA, LEGS, MASS, G],
  },
  limit: {
    tex: String.raw`m\,s^3\,g = 2\,\gamma\,L\,s`,
    symbols: [MASS, { tex: "s", key: "waterstrider_s" }, G, GAMMA, LEGS],
  },
  deepest: {
    tex: String.raw`\frac{\mathrm{d}z}{\mathrm{d}\varphi} = \frac{\ell^2 \sin\varphi}{z}, \quad \varphi \le \frac{\pi}{2}`,
    symbols: [DEEP, PHI, ELL],
  },
  hollow: {
    tex: String.raw`\varrho\,V = m`,
    symbols: [RHO, { tex: "V", key: "waterstrider_V", unit: "m³" }, MASS],
  },
  loaded: {
    tex: String.raw`\begin{gathered} 11\,m = 2\,\varrho\,L \int_0^{h} \frac{z}{\tan\varphi}\,\mathrm{d}z \\ z^2 = 2\,\ell^2\,(1 - \cos\varphi) \end{gathered}`,
    symbols: [MASS, RHO, LEGS, { tex: "h", key: "waterstrider_h", unit: "m" }, DEEP, PHI, ELL],
  },
});
