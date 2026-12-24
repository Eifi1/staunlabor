import { exhibitChecks } from "../check-types";
import cases from "./polymer.json";

export const CHECKS = exhibitChecks(cases, {
  hundred: {
    tex: String.raw`\bar X = \frac{1}{1 - p} = \frac{1}{1 - 0.99} = 100`,
    symbols: [
      { tex: String.raw`\bar X`, key: "polymer_X" },
      { tex: "p", key: "polymer_p" },
    ],
  },
  excess: {
    tex: String.raw`\bar X \to \frac{1 + r}{1 - r} = \frac{1.99}{0.01} = 199`,
    symbols: [
      { tex: String.raw`\bar X`, key: "polymer_X" },
      { tex: "r", key: "polymer_r" },
    ],
  },
  alone: {
    tex: String.raw`P_1 = (1 - p)\,p^0 = 1 - 0.9`,
    symbols: [
      { tex: "P_1", key: "polymer_P1" },
      { tex: "p", key: "polymer_p" },
    ],
  },
  ten_thousand: {
    tex: String.raw`p = 1 - \frac{m}{M} = 1 - \frac{113.16}{10\,000}`,
    symbols: [
      { tex: "p", key: "polymer_p" },
      { tex: "m", key: "polymer_m", unit: "g/mol" },
      { tex: "M", key: "polymer_M", unit: "g/mol" },
    ],
  },
  net: {
    tex: String.raw`p_\mathrm{c} = \frac{1}{\sqrt{r\,(1 + \rho)}} = \frac{1}{\sqrt 2}`,
    symbols: [
      { tex: String.raw`p_\mathrm{c}`, key: "polymer_pc" },
      { tex: "r", key: "polymer_r" },
      { tex: String.raw`\rho`, key: "polymer_rho" },
    ],
  },
  edge: {
    tex: String.raw`\frac{1}{r} = \rho + 1 = 1.5 \ \Rightarrow\ p_\mathrm{c} = 1`,
    symbols: [
      { tex: "r", key: "polymer_r" },
      { tex: String.raw`\rho`, key: "polymer_rho" },
      { tex: String.raw`p_\mathrm{c}`, key: "polymer_pc" },
    ],
  },
});
