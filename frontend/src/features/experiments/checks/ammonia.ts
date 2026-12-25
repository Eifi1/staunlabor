import { exhibitChecks } from "../check-types";
import cases from "./ammonia.json";

export const CHECKS = exhibitChecks(cases, {
  haber: {
    tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(500\,^\circ\mathrm{C})\cdot 200\,\mathrm{atm}`,
    symbols: [
      { tex: "z", key: "ammonia_z" },
      { tex: "K", key: "ammonia_K", unit: "1/atm" },
    ],
  },
  hundred: {
    tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(450\,^\circ\mathrm{C})\cdot 100\,\mathrm{atm}`,
    symbols: [
      { tex: "z", key: "ammonia_z" },
      { tex: "K", key: "ammonia_K", unit: "1/atm" },
    ],
  },
  thousand: {
    tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(450\,^\circ\mathrm{C}, P)\,P, \qquad P = 1000\,\mathrm{atm}`,
    symbols: [
      { tex: "z", key: "ammonia_z" },
      { tex: "K", key: "ammonia_K", unit: "1/atm" },
      { tex: "P", key: "ammonia_P", unit: "atm" },
    ],
  },
  tables: {
    tex: String.raw`\begin{gathered} q = \sqrt{\tfrac{27}{256}}\cdot 10^{-2.029}\,\tfrac{1}{\mathrm{bar}}\cdot 1.01325\,\mathrm{bar} \\ z = \frac{2q + 1 - \sqrt{4q + 1}}{2q} \end{gathered}`,
    symbols: [
      { tex: "q", key: "ammonia_q" },
      { tex: "z", key: "ammonia_z" },
    ],
  },
  heat: {
    tex: String.raw`\Delta H = -R\,\frac{\mathrm{d}\ln K}{\mathrm{d}(1/T)}`,
    symbols: [
      { tex: String.raw`\Delta H`, key: "ammonia_dH", unit: "kJ/mol" },
      { tex: "K", key: "ammonia_K", unit: "1/atm" },
      { tex: "T", key: "ammonia_T", unit: "K" },
      { tex: "R", key: "ammonia_R", unit: "J/(mol·K)" },
    ],
  },
  flow: {
    tex: String.raw`\tau = \frac{3600\,\mathrm{s}}{10\,000} = 0.36\,\mathrm{s}`,
    symbols: [{ tex: String.raw`\tau`, key: "ammonia_tau", unit: "s" }],
  },
});
