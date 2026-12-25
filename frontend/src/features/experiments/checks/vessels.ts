import { exhibitChecks } from "../check-types";
import cases from "./vessels.json";

export const CHECKS = exhibitChecks(cases, {
  cost: {
    tex: String.raw`\frac{P}{\ell} = \frac{8\,\mu\,Q^2}{\pi\,r^4} + \lambda\,\pi\,r^2`,
    symbols: [
      { tex: "P", key: "vessels_P", unit: "W" },
      { tex: String.raw`\ell`, key: "vessels_l", unit: "m" },
      { tex: String.raw`\mu`, key: "vessels_mu", unit: "Pa·s" },
      { tex: "Q", key: "vessels_Q", unit: "m³/s" },
      { tex: "r", key: "vessels_r", unit: "m" },
      { tex: String.raw`\lambda`, key: "vessels_lambda", unit: "W/m³" },
    ],
  },
  drag: {
    tex: String.raw`\tau = \sqrt{\lambda\,\mu}`,
    symbols: [
      { tex: String.raw`\tau`, key: "vessels_tau", unit: "Pa" },
      { tex: String.raw`\lambda`, key: "vessels_lambda", unit: "W/m³" },
      { tex: String.raw`\mu`, key: "vessels_mu", unit: "Pa·s" },
    ],
  },
  young: {
    tex: String.raw`\frac{d_0}{d_1} = \sqrt[3]{2}`,
    symbols: [
      { tex: "d_0", key: "vessels_d0", unit: "m" },
      { tex: "d_1", key: "vessels_d1", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`\frac{\Delta p_{1/2}}{\Delta p} = \frac{1}{(1/2)^4}`,
    symbols: [
      { tex: String.raw`\Delta p_{1/2}`, key: "vessels_ph", unit: "Pa" },
      { tex: String.raw`\Delta p`, key: "vessels_p", unit: "Pa" },
    ],
  },
  least: {
    tex: String.raw`\frac{P_{\min}}{\ell} = \min_r\left(\frac{8\,\mu\,Q^2}{\pi\,r^4} + \lambda\,\pi\,r^2\right)`,
    symbols: [
      { tex: String.raw`P_{\min}`, key: "vessels_Pmin", unit: "W" },
      { tex: String.raw`\ell`, key: "vessels_l", unit: "m" },
      { tex: String.raw`\mu`, key: "vessels_mu", unit: "Pa·s" },
      { tex: "Q", key: "vessels_Q", unit: "m³/s" },
      { tex: "r", key: "vessels_r", unit: "m" },
      { tex: String.raw`\lambda`, key: "vessels_lambda", unit: "W/m³" },
    ],
  },
  coronary: {
    tex: String.raw`\begin{aligned} d_1 &= d_0\,2^{-1/2.39} \\ k &= 100\left(\frac{P}{P_{\min}} - 1\right) \end{aligned}`,
    symbols: [
      { tex: "d_0", key: "vessels_d0", unit: "m" },
      { tex: "d_1", key: "vessels_d1", unit: "m" },
      { tex: "k", key: "vessels_k", unit: "%" },
      { tex: "P", key: "vessels_P", unit: "W" },
      { tex: String.raw`P_{\min}`, key: "vessels_Pmin", unit: "W" },
    ],
  },
});
