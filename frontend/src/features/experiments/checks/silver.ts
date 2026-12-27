import { exhibitChecks } from "../check-types";
import cases from "./silver.json";

const F = { tex: "F", key: "silver_F", unit: "C/mol" };
const M = { tex: "M", key: "silver_M", unit: "g/mol" };
const M_AG = { tex: String.raw`M_\mathrm{Ag}`, key: "silver_MAg", unit: "g/mol" };
const RHO = { tex: String.raw`\rho`, key: "silver_rho", unit: "g/cm³" };
const D = { tex: "d", key: "silver_d", unit: "cm" };
const A = { tex: "A", key: "silver_A", unit: "cm²" };
const Q = { tex: "Q", key: "silver_Q", unit: "C" };

export const CHECKS = exhibitChecks(cases, {
  faraday: {
    tex: String.raw`m_\mathrm{Ag} = \frac{Q\,M_\mathrm{Ag}}{n\,F}, \quad n = 1`,
    symbols: [
      { tex: String.raw`m_\mathrm{Ag}`, key: "silver_mAg", unit: "g" },
      Q,
      M_AG,
      { tex: "n", key: "silver_n" },
      F,
    ],
  },
  volts: {
    tex: String.raw`\begin{gathered} U = E_\mathrm{S} - E_\mathrm{Al} \\ = -0.69\ \mathrm{V} - (-2.31\ \mathrm{V}) \end{gathered}`,
    symbols: [
      { tex: "U", key: "silver_U", unit: "V" },
      { tex: String.raw`E_\mathrm{S}`, key: "silver_ES", unit: "V" },
      { tex: String.raw`E_\mathrm{Al}`, key: "silver_EA", unit: "V" },
    ],
  },
  pores: {
    tex: String.raw`p = 1 - \frac{2\,M_\mathrm{Ag}}{M}\,\frac{\rho}{\rho_\mathrm{Ag}}`,
    symbols: [
      { tex: "p", key: "silver_p" },
      M_AG,
      M,
      RHO,
      { tex: String.raw`\rho_\mathrm{Ag}`, key: "silver_rhoAg", unit: "g/cm³" },
    ],
  },
  aluminium: {
    tex: String.raw`m_\mathrm{Al} = \frac{2}{3}\,\frac{\rho\,d\,A}{M}\,M_\mathrm{Al}`,
    symbols: [
      { tex: String.raw`m_\mathrm{Al}`, key: "silver_mAl", unit: "g" },
      RHO,
      D,
      A,
      M,
      { tex: String.raw`M_\mathrm{Al}`, key: "silver_MAl", unit: "g/mol" },
    ],
  },
  sulphur: {
    tex: String.raw`m_\mathrm{S} = \rho\,d\,A\,\frac{M - 2\,M_\mathrm{Ag}}{M}`,
    symbols: [{ tex: String.raw`m_\mathrm{S}`, key: "silver_mS", unit: "g" }, RHO, D, A, M, M_AG],
  },
  laboratory: {
    tex: String.raw`\begin{gathered} I = \frac{Q}{t}, \quad t = \frac{2\,F\,\rho\,d}{M\,j} \\[4pt] j = 125\ \mathrm{\mu A/cm^2} \end{gathered}`,
    symbols: [
      { tex: "I", key: "silver_I", unit: "A" },
      Q,
      { tex: "t", key: "silver_t", unit: "s" },
      F,
      RHO,
      D,
      M,
      { tex: "j", key: "silver_j", unit: "A/cm²" },
    ],
  },
});
