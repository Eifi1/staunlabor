import { exhibitChecks } from "../check-types";
import cases from "./twoways.json";

export const CHECKS = exhibitChecks(cases, {
  dark: {
    tex: String.raw`P_1 = (T + R)^2 = 1`,
    symbols: [
      { tex: "P_1", key: "twoways_P1" },
      { tex: "T", key: "twoways_T" },
      { tex: "R", key: "twoways_R" },
    ],
  },
  quarter: {
    tex: String.raw`P_2 = T\,R = \tfrac{1}{2}\cdot\tfrac{1}{2} = \tfrac{1}{4}`,
    symbols: [
      { tex: "P_2", key: "twoways_P2" },
      { tex: "T", key: "twoways_T" },
      { tex: "R", key: "twoways_R" },
    ],
  },
  third: {
    tex: String.raw`G = \sum_{n=1}^{\infty}\frac{1}{4^n} = \frac{1}{3}`,
    symbols: [
      { tex: "G", key: "twoways_G" },
      { tex: "n", key: "twoways_n" },
    ],
  },
  almost: {
    tex: String.raw`\frac{P_2}{P_\mathrm{H}} = \frac{T\,R}{R} = T`,
    symbols: [
      { tex: "P_2", key: "twoways_P2" },
      { tex: String.raw`P_\mathrm{H}`, key: "twoways_PH" },
      { tex: "T", key: "twoways_T" },
      { tex: "R", key: "twoways_R" },
    ],
  },
  turn: {
    tex: String.raw`P_2 = \sin^2\frac{\varphi}{2}`,
    symbols: [
      { tex: "P_2", key: "twoways_P2" },
      { tex: String.raw`\varphi`, key: "twoways_phi", unit: "°" },
    ],
  },
  photons: {
    tex: String.raw`m = \sum_{n=1}^{\infty} n\,\frac{3}{4}\left(\frac{1}{4}\right)^{n-1} = \frac{4}{3}`,
    symbols: [
      { tex: "m", key: "twoways_m" },
      { tex: "n", key: "twoways_n" },
    ],
  },
});
