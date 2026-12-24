import { exhibitChecks } from "../check-types";
import cases from "./lithium.json";

export const CHECKS = exhibitChecks(cases, {
  graphite: {
    tex: String.raw`q = \frac{F}{3.6\,M_\mathrm{f}}`,
    symbols: [
      { tex: "q", key: "lithium_q", unit: "mAh/g" },
      { tex: "F", key: "lithium_F", unit: "C/mol" },
      { tex: String.raw`M_\mathrm{f}`, key: "lithium_Mf", unit: "g/mol" },
    ],
  },
  cobalt: {
    tex: String.raw`q = \frac{1}{2}\,\frac{F}{3.6\,M_\mathrm{f}}`,
    symbols: [
      { tex: "q", key: "lithium_q", unit: "mAh/g" },
      { tex: "F", key: "lithium_F", unit: "C/mol" },
      { tex: String.raw`M_\mathrm{f}`, key: "lithium_Mf", unit: "g/mol" },
    ],
  },
  gram: {
    tex: String.raw`Q = \frac{m\,F}{M}`,
    symbols: [
      { tex: "Q", key: "lithium_Q", unit: "C" },
      { tex: "m", key: "lithium_m", unit: "g" },
      { tex: "F", key: "lithium_F", unit: "C/mol" },
      { tex: "M", key: "lithium_M", unit: "g/mol" },
    ],
  },
  rest: {
    tex: String.raw`U = U_+(y) - U_-(x)`,
    symbols: [
      { tex: "U", key: "lithium_U", unit: "V" },
      { tex: "U_+(y)", key: "lithium_Up", unit: "V" },
      { tex: "U_-(x)", key: "lithium_Un", unit: "V" },
    ],
  },
  three_percent: {
    tex: String.raw`\frac{I_\mathrm{end}}{I_\mathrm{L}} = 0.03`,
    symbols: [
      { tex: String.raw`I_\mathrm{end}`, key: "lithium_Iend", unit: "A" },
      { tex: String.raw`I_\mathrm{L}`, key: "lithium_IL", unit: "A" },
    ],
  },
  whole_charge: {
    tex: String.raw`t = \frac{Q\,(z_1 - z_0)}{I_\mathrm{L}} + \int_{z_1}^{z_2} \frac{R\,Q}{V_\mathrm{max} - U(z)}\,\mathrm{d}z`,
    symbols: [
      { tex: "t", key: "lithium_t", unit: "s" },
      { tex: "Q", key: "lithium_Q", unit: "C" },
      { tex: String.raw`z_0,\ z_1,\ z_2`, key: "lithium_z012" },
      { tex: String.raw`I_\mathrm{L}`, key: "lithium_IL", unit: "A" },
      { tex: "R", key: "lithium_R", unit: "Ω" },
      { tex: String.raw`V_\mathrm{max}`, key: "lithium_Vmax", unit: "V" },
      { tex: "U(z)", key: "lithium_U", unit: "V" },
    ],
  },
});
