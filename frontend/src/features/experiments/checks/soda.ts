import { exhibitChecks } from "../check-types";
import cases from "./soda.json";

export const CHECKS = exhibitChecks(cases, {
  held: {
    tex: String.raw`c = 0.0336 \cdot 4 \cdot 44.01 = 5.9\,\mathrm{g/L}`,
    symbols: [{ tex: "c", key: "soda_c", unit: "g/L" }],
  },
  cold: {
    tex: String.raw`\begin{gathered} k = 0.034 \cdot e^{\,2400 \left( \frac{1}{278.15} - \frac{1}{298.15} \right)} \\ \frac{c}{p} = 44.01\,k = 2.67 \end{gathered}`,
    symbols: [
      { tex: "k", key: "soda_k", unit: "mol/(L·bar)" },
      { tex: "c", key: "soda_c", unit: "g/L" },
      { tex: "p", key: "soda_p", unit: "bar" },
    ],
  },
  table: {
    tex: String.raw`p = 3.72\,\mathrm{atm}`,
    symbols: [{ tex: "p", key: "soda_p", unit: "atm" }],
  },
  germ: {
    tex: String.raw`r_\mathrm{k} \approx 0.5\,\mathrm{\mu m}`,
    symbols: [{ tex: String.raw`r_\mathrm{k}`, key: "soda_rk", unit: "µm" }],
  },
  candy: {
    tex: String.raw`c^{*} = (3.2 \pm 0.4)\,\mathrm{g/L}`,
    symbols: [{ tex: "c^{*}", key: "soda_cs", unit: "g/L" }],
  },
  half: {
    tex: String.raw`\begin{gathered} P = \frac{6.7 / 44.01}{0.0382 + \frac{0.54}{0.5 \cdot 24.37}} + 1.013 \\ {} = 2.86\,\mathrm{bar} \end{gathered}`,
    symbols: [{ tex: "P", key: "soda_pi", unit: "bar" }],
  },
});
