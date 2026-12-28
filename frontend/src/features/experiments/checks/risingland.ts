import { exhibitChecks } from "../check-types";
import cases from "./risingland.json";

const v = { tex: "v", key: "risingland_v", unit: "mm/a" };
const tau = { tex: String.raw`\tau`, key: "risingland_tau", unit: "a" };
const T = { tex: "T", key: "risingland_T", unit: "a" };

const SHORE = {
  tex: String.raw`\begin{gathered} h = v\,\tau\left(e^{T/\tau} - 1\right) \\ {} - S(T) \end{gathered}`,
  symbols: [{ tex: "h", key: "risingland_h", unit: "m" }, v, tau, T, { tex: "S", key: "risingland_S", unit: "m" }],
};

export const CHECKS = exhibitChecks(cases, {
  highest: SHORE,
  left: { tex: String.raw`w = v\,\tau`, symbols: [{ tex: "w", key: "risingland_w", unit: "m" }, v, tau] },
  harbour: SHORE,
  viscosity: {
    tex: String.raw`\eta = \frac{\tau\,\varrho\,g\,\lambda}{4\pi}`,
    symbols: [
      { tex: String.raw`\eta`, key: "risingland_eta", unit: "Pa·s" },
      { ...tau, unit: "s" },
      { tex: String.raw`\varrho`, key: "risingland_rho", unit: "kg/m³" },
      { tex: "g", key: "risingland_g", unit: "m/s²" },
      { tex: String.raw`\lambda`, key: "risingland_lambda", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`t_{\frac12} = \tau\,\ln 2`,
    symbols: [{ tex: String.raw`t_{\frac12}`, key: "risingland_half", unit: "a" }, tau],
  },
  later: {
    tex: String.raw`v(t) = v\,e^{-t/\tau}`,
    symbols: [
      { tex: "v(t)", key: "risingland_vt", unit: "mm/a" },
      v,
      { tex: "t", key: "risingland_t", unit: "a" },
      tau,
    ],
  },
});
