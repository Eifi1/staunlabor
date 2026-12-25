import { exhibitChecks } from "../check-types";
import cases from "./wing.json";

export const CHECKS = exhibitChecks(cases, {
  plate: {
    tex: String.raw`c_l = 2\pi\,\alpha = 0.548`,
    symbols: [
      { tex: "c_l", key: "wing_cl" },
      { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
    ],
  },
  circulation: {
    tex: String.raw`\Gamma = 4\pi V R\,\sin\!\left(\alpha + \arcsin\frac{\mu_y}{R}\right)`,
    symbols: [
      { tex: String.raw`\Gamma`, key: "wing_gamma", unit: "m²/s" },
      { tex: "V", key: "wing_V", unit: "m/s" },
      { tex: "R", key: "wing_R", unit: "m" },
      { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
      { tex: String.raw`\mu_y`, key: "wing_mu", unit: "m" },
    ],
  },
  pressure: {
    tex: String.raw`c_l = \frac{1}{c}\oint \left(1 - \frac{v^2}{V^2}\right)\mathrm{d}x`,
    symbols: [
      { tex: "c_l", key: "wing_cl" },
      { tex: "c", key: "wing_c", unit: "m" },
      { tex: "v", key: "wing_v", unit: "m/s" },
      { tex: "V", key: "wing_V", unit: "m/s" },
      { tex: "x", key: "wing_x", unit: "m" },
    ],
  },
  lead: {
    tex: String.raw`V\,\Delta t \approx \frac{\Gamma}{V} = \pi\,c\,\sin\alpha`,
    symbols: [
      { tex: "V", key: "wing_V", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "wing_dt", unit: "s" },
      { tex: String.raw`\Gamma`, key: "wing_gamma", unit: "m²/s" },
      { tex: "c", key: "wing_c", unit: "m" },
      { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
    ],
  },
  warrior: {
    tex: String.raw`\frac{m}{A} = \frac{\rho\,V^2\,c_l}{2\,g} = 69.7\ \mathrm{kg/m^2}`,
    symbols: [
      { tex: "m", key: "wing_m", unit: "kg" },
      { tex: "A", key: "wing_A", unit: "m²" },
      { tex: String.raw`\rho`, key: "wing_rho", unit: "kg/m³" },
      { tex: "V", key: "wing_V", unit: "m/s" },
      { tex: "c_l", key: "wing_cl" },
      { tex: "g", key: "wing_g", unit: "m/s²" },
    ],
  },
  tunnel: {
    tex: String.raw`c_l(10.12^\circ) = 1.0707`,
    symbols: [{ tex: "c_l", key: "wing_cl" }],
  },
});
