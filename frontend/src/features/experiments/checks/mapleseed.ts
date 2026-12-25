import { exhibitChecks } from "../check-types";
import cases from "./mapleseed.json";

const V = { tex: "v", key: "mapleseed_v", unit: "m/s" };
const M = { tex: "m", key: "mapleseed_m", unit: "kg" };
const G = { tex: "g", key: "mapleseed_g", unit: "m/s²" };
const S = { tex: "S", key: "mapleseed_S", unit: "m²" };
const RHO = { tex: String.raw`\rho`, key: "mapleseed_rho", unit: "kg/m³" };
const F = { tex: "f", key: "mapleseed_f" };
const OMEGA = { tex: String.raw`\Omega`, key: "mapleseed_Omega", unit: "1/s" };
const R = { tex: "R", key: "mapleseed_R", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  sink: {
    tex: String.raw`v = \sqrt{\frac{q}{\tfrac12\,\rho\,f}}, \quad q = \frac{m g}{S}`,
    symbols: [V, { tex: "q", key: "mapleseed_q", unit: "N/m²" }, RHO, F, M, G, S],
  },
  printed: {
    tex: String.raw`n = \frac{\Omega}{2\pi}, \quad \Omega R = 2.5\,v`,
    symbols: [{ tex: "n", key: "mapleseed_n", unit: "1/s" }, OMEGA, R, V],
  },
  drift: {
    tex: String.raw`d = C_\mathrm{w}\,h\,\frac{w}{v}`,
    symbols: [
      { tex: "d", key: "mapleseed_d", unit: "m" },
      { tex: String.raw`C_\mathrm{w}`, key: "mapleseed_Cw" },
      { tex: "h", key: "mapleseed_h", unit: "m" },
      { tex: "w", key: "mapleseed_w", unit: "m/s" },
      V,
    ],
  },
  start: {
    tex: String.raw`z \approx 1\ \mathrm{m}`,
    symbols: [{ tex: "z", key: "mapleseed_z", unit: "m" }],
  },
  balance: {
    tex: String.raw`s_0 = \frac{\int_0^1 s^2 \sqrt{1 + (2.5\,s)^2}\,\mathrm d s}{\int_0^1 s \sqrt{1 + (2.5\,s)^2}\,\mathrm d s}`,
    symbols: [
      { tex: "s_0", key: "mapleseed_s0" },
      { tex: "s", key: "mapleseed_s" },
    ],
  },
  flat: {
    tex: String.raw`v = \sqrt{\frac{2\,m g}{\rho\,S\,C_\mathrm{p}}}`,
    symbols: [V, M, G, RHO, S, { tex: String.raw`C_\mathrm{p}`, key: "mapleseed_Cp" }],
  },
});
