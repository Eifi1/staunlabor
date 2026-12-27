import { exhibitChecks } from "../check-types";
import cases from "./screwthread.json";

const LEAD = { tex: "l", key: "screwthread_l", unit: "mm" };
const MIDDLE = { tex: "d_2", key: "screwthread_d2", unit: "mm" };
const TORQUE = { tex: "T", key: "screwthread_T", unit: "N·mm" };
const FORCE = { tex: "F", key: "screwthread_F", unit: "N" };
const SIZE = { tex: "d", key: "screwthread_d", unit: "mm" };
const RAMP = { tex: String.raw`\varphi`, key: "screwthread_phi", unit: "°" };
const FRICTION = { tex: String.raw`\mu`, key: "screwthread_mu" };

export const CHECKS = exhibitChecks(cases, {
  slope: {
    tex: String.raw`\tan\varphi = \frac{l}{\pi\,d_2}`,
    symbols: [RAMP, LEAD, MIDDLE],
  },
  smooth: {
    tex: String.raw`F = \frac{2\pi\,T}{l}`,
    symbols: [FORCE, TORQUE, LEAD],
  },
  rule: {
    tex: String.raw`F = \frac{T}{0.20\;d}`,
    symbols: [FORCE, TORQUE, SIZE],
  },
  tenth: {
    tex: String.raw`\eta = \frac{F\,l}{2\pi\,T}`,
    symbols: [{ tex: String.raw`\eta`, key: "screwthread_eta" }, FORCE, LEAD, TORQUE],
  },
  three: {
    tex: String.raw`\mu^* = \cos 30^\circ\;\frac{l}{\pi\,d_2}`,
    symbols: [{ tex: String.raw`\mu^*`, key: "screwthread_mustar" }, LEAD, MIDDLE],
  },
  loosen: {
    tex: String.raw`\begin{aligned} T' = F\,\bigl(&\tfrac12\,d_2\tan(\varrho - \varphi) \\ &+ 0.625\,\mu\,d\bigr) \end{aligned}`,
    symbols: [
      { tex: "T'", key: "screwthread_Tback", unit: "N·mm" },
      FORCE,
      MIDDLE,
      { tex: String.raw`\varrho`, key: "screwthread_rho", unit: "°" },
      RAMP,
      FRICTION,
      SIZE,
    ],
  },
});
