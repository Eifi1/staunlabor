import { exhibitChecks } from "../check-types";
import cases from "./chemgarden.json";

const Q = { tex: "Q", key: "chemgarden_Q", unit: "m³/s" };
const R = { tex: "R", key: "chemgarden_R", unit: "m" };
const v = { tex: "v", key: "chemgarden_v", unit: "m/s" };
const T = { tex: "T", key: "chemgarden_T", unit: "s" };
const V = { tex: "V", key: "chemgarden_V", unit: "m³" };
const g = { tex: "g", key: "chemgarden_g", unit: "m/s²" };
const dRho = { tex: String.raw`\Delta\varrho`, key: "chemgarden_dRho", unit: "kg/m³" };
const etaI = { tex: String.raw`\eta_{\mathrm{i}}`, key: "chemgarden_etaI", unit: "Pa·s" };
const etaO = { tex: String.raw`\eta_{\mathrm{a}}`, key: "chemgarden_etaO", unit: "Pa·s" };
const Rc = { tex: String.raw`R_{\mathrm{G}}`, key: "chemgarden_Rc", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  power: {
    tex: String.raw`\alpha = \frac{\ln(R_2/R_1)}{\ln(Q_2/Q_1)}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "chemgarden_alpha" },
      { tex: "R_1, R_2", key: "chemgarden_R12", unit: "m" },
      { tex: "Q_1, Q_2", key: "chemgarden_Q12", unit: "m³/s" },
    ],
  },
  width: {
    tex: String.raw`\begin{gathered} Q = \frac{\pi \Delta\varrho\, g R^4}{8 \eta_{\mathrm{i}}}\, k \\ k = 1 + \frac{4 \eta_{\mathrm{i}}}{\eta_{\mathrm{a}}} \left(\ln\frac{R_{\mathrm{G}}}{R} - 1\right) \end{gathered}`,
    symbols: [Q, dRho, g, R, etaI, etaO, { tex: "k", key: "chemgarden_k" }, Rc],
  },
  period: {
    tex: String.raw`T = \frac{F}{\Delta\varrho_{\mathrm{T}}\, g\, Q}`,
    symbols: [
      T,
      { tex: "F", key: "chemgarden_F", unit: "N" },
      { tex: String.raw`\Delta\varrho_{\mathrm{T}}`, key: "chemgarden_dRhoT", unit: "kg/m³" },
      g,
      Q,
    ],
  },
  jet: {
    tex: String.raw`\begin{gathered} u_{\mathrm{a}} = a \ln r + b + c\,r^2 \\ u_{\mathrm{i}} = d + e\,r^2 \\ Q = 2\pi \int_0^R u_{\mathrm{i}}\, r\, dr \end{gathered}`,
    symbols: [
      { tex: String.raw`u_{\mathrm{a}}, u_{\mathrm{i}}`, key: "chemgarden_u", unit: "m/s" },
      { tex: "r", key: "chemgarden_r", unit: "m" },
      { tex: "a, b, c, d, e", key: "chemgarden_abc" },
      R,
      Q,
    ],
  },
  step: {
    tex: String.raw`\begin{gathered} s = v\,\frac{V}{Q} \\ V = \frac{1}{a + b\,c} \end{gathered}`,
    symbols: [
      { tex: "s", key: "chemgarden_s", unit: "m" },
      v,
      V,
      Q,
      { tex: "a, b", key: "chemgarden_ab" },
      { tex: "c", key: "chemgarden_c", unit: "mol/L" },
    ],
  },
  rise: {
    tex: String.raw`\begin{gathered} t = \frac{H}{v} \\ v = v_0\,\frac{Q}{Q_0} \end{gathered}`,
    symbols: [
      { tex: "t", key: "chemgarden_t", unit: "s" },
      { tex: "H", key: "chemgarden_H", unit: "m" },
      v,
      Q,
      { tex: "v_0, Q_0", key: "chemgarden_v0" },
    ],
  },
});
