import { exhibitChecks } from "../check-types";
import cases from "./surface.json";

export const CHECKS = exhibitChecks(cases, {
  grains: {
    tex: String.raw`A = \frac{6\,V}{d}`,
    symbols: [
      { tex: "A", key: "surface_A", unit: "m²" },
      { tex: "V", key: "surface_V", unit: "m³" },
      { tex: "d", key: "surface_d", unit: "m" },
    ],
  },
  ball: {
    tex: String.raw`A = \pi \left(\frac{6\,V}{\pi}\right)^{2/3}`,
    symbols: [
      { tex: "A", key: "surface_A_ball", unit: "m²" },
      { tex: "V", key: "surface_V", unit: "m³" },
    ],
  },
  square: {
    tex: String.raw`\frac{t_\text{ball}}{t_\text{b}} = \left(\frac{d_\text{ball}}{d}\right)^2`,
    symbols: [
      { tex: String.raw`t_\text{ball}`, key: "surface_tball", unit: "s" },
      { tex: String.raw`t_\text{b}`, key: "surface_tb", unit: "s" },
      { tex: String.raw`d_\text{ball}`, key: "surface_dk", unit: "mm" },
      { tex: "d", key: "surface_d", unit: "mm" },
    ],
  },
  cellulose: {
    tex: String.raw`t_\text{b} = k\,d^2`,
    symbols: [
      { tex: String.raw`t_\text{b}`, key: "surface_tb", unit: "s" },
      { tex: "k", key: "surface_k", unit: "s/mm²" },
      { tex: "d", key: "surface_d", unit: "mm" },
    ],
  },
  straw: {
    tex: String.raw`t_\text{b} = k\,d^2`,
    symbols: [
      { tex: String.raw`t_\text{b}`, key: "surface_tb", unit: "s" },
      { tex: "k", key: "surface_k", unit: "s/mm²" },
      { tex: "d", key: "surface_d", unit: "mm" },
    ],
  },
  charcoal: {
    tex: String.raw`t_\text{b} = \frac{\rho\,d^2}{8\,\rho_\text{g}\,D\,\ln\!\left(1 + \tfrac{3}{4}Y\right)}`,
    symbols: [
      { tex: String.raw`t_\text{b}`, key: "surface_tb", unit: "s" },
      { tex: String.raw`\rho`, key: "surface_rho_coal", unit: "kg/m³" },
      { tex: "d", key: "surface_d", unit: "m" },
      { tex: String.raw`\rho_\text{g}`, key: "surface_rho_gas", unit: "kg/m³" },
      { tex: "D", key: "surface_D", unit: "m²/s" },
      { tex: "Y", key: "surface_Y" },
    ],
  },
});
