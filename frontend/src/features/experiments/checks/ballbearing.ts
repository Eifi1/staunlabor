import { exhibitChecks } from "../check-types";
import cases from "./ballbearing.json";

export const CHECKS = exhibitChecks(cases, {
  cage: {
    tex: String.raw`k = \frac{1}{2} \left(1 - \frac{d}{D}\right)`,
    symbols: [
      { tex: "k", key: "ballbearing_k" },
      { tex: "d", key: "ballbearing_d", unit: "mm" },
      { tex: "D", key: "ballbearing_D", unit: "mm" },
    ],
  },
  spin: {
    tex: String.raw`2\,b = \frac{D}{d} \left(1 - \frac{d^2}{D^2}\right)`,
    symbols: [
      { tex: "b", key: "ballbearing_b" },
      { tex: "d", key: "ballbearing_d", unit: "mm" },
      { tex: "D", key: "ballbearing_D", unit: "mm" },
    ],
  },
  passes: {
    tex: String.raw`f = z\,k\,n`,
    symbols: [
      { tex: "f", key: "ballbearing_f", unit: "1/s" },
      { tex: "z", key: "ballbearing_z" },
      { tex: "k", key: "ballbearing_k" },
      { tex: "n", key: "ballbearing_n", unit: "1/s" },
    ],
  },
  hub: {
    tex: String.raw`k = \frac{1}{2} \left(1 + \frac{d}{D}\right)`,
    symbols: [
      { tex: "k", key: "ballbearing_k" },
      { tex: "d", key: "ballbearing_d", unit: "mm" },
      { tex: "D", key: "ballbearing_D", unit: "mm" },
    ],
  },
  heaviest: {
    tex: String.raw`Q_0 = \frac{F}{\sum \cos^{5/2}\psi}`,
    symbols: [
      { tex: "Q_0", key: "ballbearing_Q0", unit: "N" },
      { tex: "F", key: "ballbearing_F", unit: "N" },
      { tex: String.raw`\psi`, key: "ballbearing_psi", unit: "°" },
    ],
  },
  coast: {
    tex: String.raw`t = \frac{\pi\,n\,R^2}{\mu\,g\,r}`,
    symbols: [
      { tex: "t", key: "ballbearing_t", unit: "s" },
      { tex: "n", key: "ballbearing_n", unit: "1/s" },
      { tex: "R", key: "ballbearing_R", unit: "m" },
      { tex: String.raw`\mu`, key: "ballbearing_mu" },
      { tex: "g", key: "ballbearing_g", unit: "m/s²" },
      { tex: "r", key: "ballbearing_r", unit: "m" },
    ],
  },
});
