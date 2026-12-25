import { exhibitChecks } from "../check-types";
import cases from "./mains.json";

export const CHECKS = exhibitChecks(cases, {
  falls: {
    tex: String.raw`\left|\frac{\mathrm{d}f}{\mathrm{d}t}\right| = \frac{f_0\,\Delta P}{T_a\,P} = \frac{50 \cdot 3}{10 \cdot 150}`,
    symbols: [
      { tex: "f", key: "mains_f", unit: "Hz" },
      { tex: "t", key: "mains_t", unit: "s" },
      { tex: "f_0", key: "mains_f0", unit: "Hz" },
      { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
      { tex: "T_a", key: "mains_Ta", unit: "s" },
      { tex: "P", key: "mains_P", unit: "GW" },
    ],
  },
  table: {
    tex: String.raw`\lambda = \frac{R}{0.2\ \text{Hz}} + k\,P = 15 + 0.01 \cdot 150`,
    symbols: [
      { tex: String.raw`\lambda`, key: "mains_lambda", unit: "GW/Hz" },
      { tex: "R", key: "mains_R", unit: "GW" },
      { tex: "k", key: "mains_k", unit: "1/Hz" },
      { tex: "P", key: "mains_P", unit: "GW" },
    ],
  },
  stays: {
    tex: String.raw`\Delta f = \frac{\Delta P}{\lambda} = \frac{3}{16.5}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
      { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
      { tex: String.raw`\lambda`, key: "mains_lambda", unit: "GW/Hz" },
    ],
  },
  lowest: {
    tex: String.raw`\Delta f(t) = c\,\big(1 - e^{-a t}\big) - b\,t, \quad a = \frac{k\,P\,f_0}{T_a\,P},\ b = \frac{R}{T_R\,k\,P},\ c = \frac{\Delta P}{k\,P} + \frac{b}{a}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
      { tex: "t", key: "mains_t", unit: "s" },
      { tex: "a", key: "mains_a", unit: "1/s" },
      { tex: "b", key: "mains_b", unit: "Hz/s" },
      { tex: "c", key: "mains_c", unit: "Hz" },
      { tex: "k", key: "mains_k", unit: "1/Hz" },
      { tex: "P", key: "mains_P", unit: "GW" },
      { tex: "f_0", key: "mains_f0", unit: "Hz" },
      { tex: "T_a", key: "mains_Ta", unit: "s" },
      { tex: "R", key: "mains_R", unit: "GW" },
      { tex: "T_R", key: "mains_TR", unit: "s" },
      { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
    ],
  },
  used_up: {
    tex: String.raw`\Delta f = \frac{\Delta P - R}{k\,P} = \frac{4 - 3}{0.01 \cdot 300}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
      { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
      { tex: "R", key: "mains_R", unit: "GW" },
      { tex: "k", key: "mains_k", unit: "1/Hz" },
      { tex: "P", key: "mains_P", unit: "GW" },
    ],
  },
  clocks: {
    tex: String.raw`\tau = \frac{f_0 - \bar f}{f_0}\,t = \frac{50 - 49.996}{50} \cdot 50 \cdot 86\,400\ \text{s}`,
    symbols: [
      { tex: String.raw`\tau`, key: "mains_tau", unit: "s" },
      { tex: "f_0", key: "mains_f0", unit: "Hz" },
      { tex: String.raw`\bar f`, key: "mains_fbar", unit: "Hz" },
      { tex: "t", key: "mains_t", unit: "s" },
    ],
  },
});
