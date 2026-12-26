import { exhibitChecks } from "../check-types";
import cases from "./soapboat.json";

const F = { tex: "F", key: "soapboat_F", unit: "N" };
const D = { tex: "D", key: "soapboat_D", unit: "N/m" };
const W = { tex: "w", key: "soapboat_w", unit: "m" };
const V = { tex: "v", key: "soapboat_v", unit: "m/s" };
const L = { tex: "L", key: "soapboat_L", unit: "m" };
const DEEP = { tex: "d", key: "soapboat_d", unit: "m" };
const RHO = { tex: String.raw`\varrho`, key: "soapboat_rho", unit: "kg/m³" };
const MU = { tex: String.raw`\mu`, key: "soapboat_mu", unit: "Pa·s" };
const SHARE = { tex: "s", key: "soapboat_s" };
const SPREAD = { tex: "c", key: "soapboat_c", unit: "m²/s" };
const AREA = { tex: "A", key: "soapboat_A", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  pull: {
    tex: String.raw`F = D\,w`,
    symbols: [F, D, W],
  },
  speed: {
    tex: String.raw`v = 25\ \text{cm/s}`,
    symbols: [V],
  },
  skin: {
    tex: String.raw`F = w \int_0^L \! 0.332\,\sqrt{\frac{\varrho\,\mu\,v^3}{x}}\;\mathrm{d}x`,
    symbols: [F, W, L, V, RHO, MU, { tex: "x", key: "soapboat_x", unit: "m" }],
  },
  steady: {
    tex: String.raw`\begin{aligned} D = {} & 0.664\,\sqrt{\varrho\,\mu\,L\,v^3} \\ & + \tfrac{1}{2}\,\varrho\,d\,v^2 \end{aligned}`,
    symbols: [D, V, L, DEEP, RHO, MU],
  },
  camphor: {
    tex: String.raw`\begin{aligned} s &= \frac{c}{k\,A} \\ (1 - s)\,D = {} & 0.664\,\sqrt{\varrho\,\mu\,L\,v^3} \\ & + \tfrac{1}{2}\,\varrho\,d\,v^2 \end{aligned}`,
    symbols: [SHARE, SPREAD, { tex: "k", key: "soapboat_k", unit: "1/s" }, AREA, D, V, L, DEEP, RHO, MU],
  },
  way: {
    tex: String.raw`\begin{gathered} \varrho\,L\,d\,\dot{v} = \Bigl(1 - \frac{c\,t}{A}\Bigr) D \\ {} - 0.664\,\sqrt{\varrho\,\mu\,L\,v^3} - \tfrac{1}{2}\,\varrho\,d\,v^2 \end{gathered}`,
    symbols: [V, D, SPREAD, AREA, { tex: "t", key: "soapboat_t", unit: "s" }, L, DEEP, RHO, MU],
  },
});
