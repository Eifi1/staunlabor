import { exhibitChecks } from "../check-types";
import cases from "./rust.json";

export const CHECKS = exhibitChecks(cases, {
  faraday: {
    tex: String.raw`s = \frac{i\,t\,M}{2\,F\,\rho} = 0.457\,\mathrm{mil} = 11.6\,\mathrm{\mu m}`,
    symbols: [
      { tex: "s", key: "rust_s", unit: "m" },
      { tex: "i", key: "rust_i", unit: "A/m²" },
      { tex: "t", key: "rust_t", unit: "s" },
      { tex: "M", key: "rust_M", unit: "kg/mol" },
      { tex: "F", key: "rust_F", unit: "C/mol" },
      { tex: String.raw`\rho`, key: "rust_rho", unit: "kg/m³" },
    ],
  },
  bare: {
    tex: String.raw`\begin{gathered} i_O = \frac{4\,F\,D\,c}{d} = 0.196\,\mathrm{A/m^2} \\ s = \frac{i_O\,t\,M}{2\,F\,\rho} = 0.227\,\mathrm{mm} \end{gathered}`,
    symbols: [
      { tex: "i_O", key: "rust_iO", unit: "A/m²" },
      { tex: "F", key: "rust_F", unit: "C/mol" },
      { tex: "D", key: "rust_D", unit: "m²/s" },
      { tex: "c", key: "rust_c", unit: "mol/m³" },
      { tex: "d", key: "rust_d", unit: "m" },
      { tex: "s", key: "rust_s", unit: "m" },
      { tex: "t", key: "rust_t", unit: "s" },
      { tex: "M", key: "rust_M", unit: "kg/mol" },
      { tex: String.raw`\rho`, key: "rust_rho", unit: "kg/m³" },
    ],
  },
  beside_zinc: {
    tex: String.raw`\begin{gathered} i_{\mathrm{Zn}}(E) \cdot 18\,\mathrm{mm} = i_O \cdot 20\,\mathrm{mm} \\ q = \frac{i_{\mathrm{Fe}}(E)}{i_O} = 0.000028 \end{gathered}`,
    symbols: [
      { tex: String.raw`i_{\mathrm{Zn}}, i_{\mathrm{Fe}}`, key: "rust_iM", unit: "A/m²" },
      { tex: "E", key: "rust_E", unit: "V" },
      { tex: "i_O", key: "rust_iO", unit: "A/m²" },
      { tex: "q", key: "rust_q" },
    ],
  },
  tin: {
    tex: String.raw`\frac{i_{\mathrm{Fe}}}{i_O} = \frac{B}{b} = \frac{20\,\mathrm{mm}}{2\,\mathrm{mm}} = 10`,
    symbols: [
      { tex: String.raw`i_{\mathrm{Fe}}`, key: "rust_iFe", unit: "A/m²" },
      { tex: "i_O", key: "rust_iO", unit: "A/m²" },
      { tex: "B", key: "rust_B", unit: "mm" },
      { tex: "b", key: "rust_b", unit: "mm" },
    ],
  },
  width: {
    tex: String.raw`\frac{i_{\mathrm{Fe}}(b)}{i_O} = 1\,\%`,
    symbols: [
      { tex: "b", key: "rust_b", unit: "mm" },
      { tex: String.raw`i_{\mathrm{Fe}}`, key: "rust_iMid", unit: "A/m²" },
      { tex: "i_O", key: "rust_iO", unit: "A/m²" },
    ],
  },
  air: {
    tex: String.raw`t = \frac{s\,\rho}{v} = \frac{85\,\mathrm{\mu m} \cdot 7.14\,\mathrm{g/cm^3}}{7\,\mathrm{g/(m^2\,a)}} = 86.7\,\mathrm{a}`,
    symbols: [
      { tex: "t", key: "rust_ta", unit: "a" },
      { tex: "s", key: "rust_sZn", unit: "m" },
      { tex: String.raw`\rho`, key: "rust_rhoZn", unit: "kg/m³" },
      { tex: "v", key: "rust_v", unit: "g/(m²·a)" },
    ],
  },
});
