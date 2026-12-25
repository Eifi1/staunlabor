import { exhibitChecks } from "../check-types";
import cases from "./einsteindehaas.json";

const LAMBDA = { tex: String.raw`\lambda`, key: "einsteindehaas_lambda", unit: "kg/C" };
const OMEGA = { tex: String.raw`\omega`, key: "einsteindehaas_omega", unit: "rad/s" };
const M = { tex: "M", key: "einsteindehaas_M", unit: "A/m" };
const RHO = { tex: String.raw`\varrho`, key: "einsteindehaas_rho", unit: "kg/m³" };
const R = { tex: "R", key: "einsteindehaas_R", unit: "m" };
const KAPPA = { tex: String.raw`\kappa`, key: "einsteindehaas_kappa", unit: "1/s" };
const D = { tex: "D", key: "einsteindehaas_D", unit: "m" };
const B = { tex: "b", key: "einsteindehaas_b", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  example: {
    tex: String.raw`\begin{gathered} Q\,\omega = 2\,\lambda\,m, \quad Q = \tfrac12\,\mu R^2 \\ \Rightarrow\ \omega = \frac{4\,\lambda\,M}{\varrho\,R^2} \end{gathered}`,
    symbols: [
      { tex: "Q", key: "einsteindehaas_Q", unit: "kg·m²" },
      OMEGA,
      LAMBDA,
      { tex: "m", key: "einsteindehaas_m", unit: "A·m²" },
      { tex: String.raw`\mu`, key: "einsteindehaas_mu", unit: "kg" },
      R,
      M,
      RHO,
    ],
  },
  all_spin: {
    tex: String.raw`\omega = \frac{4\,M}{\gamma_e\,\varrho\,R^2}`,
    symbols: [OMEGA, M, { tex: String.raw`\gamma_e`, key: "einsteindehaas_gamma", unit: "C/kg" }, RHO, R],
  },
  iron_spin: {
    tex: String.raw`\frac{M_s}{M} = \frac{(g' - 1)\,g}{(g - 1)\,g'}`,
    symbols: [
      { tex: "M_s", key: "einsteindehaas_Ms", unit: "A/m" },
      M,
      { tex: "g'", key: "einsteindehaas_g" },
      { tex: "g", key: "einsteindehaas_gs" },
    ],
  },
  berlin: {
    tex: String.raw`b = 4\,D \cdot \frac{2\,\lambda\,m}{\pi\,Q\,\kappa}`,
    symbols: [
      B,
      D,
      LAMBDA,
      { tex: "m", key: "einsteindehaas_m", unit: "A·m²" },
      { tex: "Q", key: "einsteindehaas_Q", unit: "kg·m²" },
      KAPPA,
    ],
  },
  beside: {
    tex: String.raw`\begin{gathered} \frac{b}{b_m} = \frac{1}{\sqrt{1 + (\nu/\nu_\kappa)^2}} \\ \nu_\kappa = \frac{\kappa}{2\pi} \end{gathered}`,
    symbols: [
      B,
      { tex: "b_m", key: "einsteindehaas_bm", unit: "cm" },
      { tex: String.raw`\nu`, key: "einsteindehaas_nu", unit: "Hz" },
      { tex: String.raw`\nu_\kappa`, key: "einsteindehaas_nuk", unit: "Hz" },
      KAPPA,
    ],
  },
  ten: {
    tex: String.raw`\begin{gathered} v = \omega \sum_{n=0}^{9} q^n, \quad q = e^{-\kappa T/2} \\ b = 4\,D\,\frac{v}{\omega_1}\,e^{-\kappa t}\sin\omega_1 t \\ \tan\omega_1 t = \omega_1/\kappa \end{gathered}`,
    symbols: [
      { tex: "v", key: "einsteindehaas_v", unit: "rad/s" },
      OMEGA,
      { tex: "q", key: "einsteindehaas_q" },
      KAPPA,
      { tex: "T", key: "einsteindehaas_T", unit: "s" },
      B,
      D,
      { tex: String.raw`\omega_1`, key: "einsteindehaas_omega1", unit: "rad/s" },
      { tex: "t", key: "einsteindehaas_t", unit: "s" },
    ],
  },
});
