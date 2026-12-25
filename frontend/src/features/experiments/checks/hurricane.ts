import { exhibitChecks } from "../check-types";
import cases from "./hurricane.json";

const V = { tex: "v", key: "hurricane_v", unit: "m/s" };
const M = { tex: "M", key: "hurricane_M", unit: "m²/s" };
const F = { tex: "f", key: "hurricane_f", unit: "1/s" };
const R = { tex: "R", key: "hurricane_R", unit: "m" };
const NEAR = { tex: "r", key: "hurricane_r", unit: "m" };
const P = { tex: "p", key: "hurricane_p", unit: "Pa" };
const RHO = { tex: String.raw`\rho`, key: "hurricane_rho", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  spin: {
    tex: String.raw`\begin{aligned} M &= \tfrac12 f R^2 \\ v &= \frac{M}{r} - \frac{f\,r}{2} \end{aligned}`,
    symbols: [M, F, R, V, NEAR],
  },
  nearest: {
    tex: String.raw`\begin{aligned} v &= \frac{f}{2}\left(\frac{R^2}{r} - r\right) \\ \tfrac12 v^2 &= \frac{p(R) - p(r)}{\rho} \end{aligned}`,
    symbols: [NEAR, V, F, R, P, RHO],
  },
  friction: {
    tex: String.raw`\begin{aligned} \frac{\mathrm{d}M}{\mathrm{d}t} &= -\frac{C_D}{\delta}\,V\,r\,v \\ C_D &= 2.0\cdot10^{-3} \\ \delta &= 550\ \text{m} \end{aligned}`,
    symbols: [
      M,
      { tex: "t", key: "hurricane_t", unit: "s" },
      { tex: "C_D", key: "hurricane_CD" },
      { tex: String.raw`\delta`, key: "hurricane_delta", unit: "m" },
      { tex: "V", key: "hurricane_V", unit: "m/s" },
      NEAR,
      V,
    ],
  },
  equator: {
    tex: String.raw`u = \sqrt{\frac{2\,\big(p(R) - p(r)\big)}{\rho}}`,
    symbols: [{ tex: "u", key: "hurricane_u", unit: "m/s" }, P, R, NEAR, RHO],
  },
  eye: {
    tex: String.raw`D = 2\,r`,
    symbols: [
      { tex: "D", key: "hurricane_D", unit: "km" },
      { ...NEAR, unit: "km" },
    ],
  },
  bound: {
    tex: String.raw`v_p = \sqrt{\frac{C_k}{C_D}\,\frac{T_s - T_o}{T_o}\,\Delta k}`,
    symbols: [
      { tex: "v_p", key: "hurricane_vp", unit: "m/s" },
      { tex: "C_k", key: "hurricane_Ck" },
      { tex: "C_D", key: "hurricane_CD" },
      { tex: "T_s", key: "hurricane_Ts", unit: "K" },
      { tex: "T_o", key: "hurricane_To", unit: "K" },
      { tex: String.raw`\Delta k`, key: "hurricane_dk", unit: "J/kg" },
    ],
  },
});
