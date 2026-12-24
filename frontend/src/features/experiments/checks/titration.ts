import { exhibitChecks } from "../check-types";
import cases from "./titration.json";

export const CHECKS = exhibitChecks(cases, {
  before: {
    tex: String.raw`\begin{gathered} \mathrm{pH} = -\log_{10} \frac{0.0100\,\mathrm{mmol}}{49.90\,\mathrm{mL}} \\ {} = 3.698 \end{gathered}`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "titration_pH" }],
  },
  after: {
    tex: String.raw`\begin{gathered} [\mathrm{OH^-}] = \frac{0.0100\,\mathrm{mmol}}{50.10\,\mathrm{mL}} \\ \mathrm{pH} = 14 + \log_{10} [\mathrm{OH^-}] \\ {} = 10.300 \end{gathered}`,
    symbols: [
      { tex: String.raw`[\mathrm{OH^-}]`, key: "titration_OH", unit: "mol/L" },
      { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
    ],
  },
  vinegar: {
    tex: String.raw`\begin{gathered} [\mathrm{OH^-}] = \sqrt{\frac{K_w}{K_a} \cdot \frac{c}{2}} \\ {} = 5.34 \cdot 10^{-6}\ \mathrm{mol/L} \end{gathered}`,
    symbols: [
      { tex: String.raw`[\mathrm{OH^-}]`, key: "titration_OH", unit: "mol/L" },
      { tex: "K_w", key: "titration_Kw", unit: "(mol/L)²" },
      { tex: "K_a", key: "titration_Ka", unit: "mol/L" },
      { tex: "c", key: "titration_c", unit: "mol/L" },
    ],
  },
  half: {
    tex: String.raw`\begin{gathered} \mathrm{pH} = \mathrm{p}K_a + \log_{10} \frac{[\mathrm{A^-}]}{[\mathrm{HA}]} \\ {} = \mathrm{p}K_a \end{gathered}`,
    symbols: [
      { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
      { tex: String.raw`\mathrm{p}K_a`, key: "titration_pKa" },
      { tex: String.raw`[\mathrm{A^-}]`, key: "titration_A", unit: "mol/L" },
      { tex: String.raw`[\mathrm{HA}]`, key: "titration_HA", unit: "mol/L" },
    ],
  },
  thin: {
    tex: String.raw`\begin{gathered} x\,(x - d) = K_w \\ \mathrm{pH} = 14 + \log_{10} x \end{gathered}`,
    symbols: [
      { tex: "x", key: "titration_x", unit: "mol/L" },
      { tex: "d", key: "titration_d", unit: "mol/L" },
      { tex: "K_w", key: "titration_Kw", unit: "(mol/L)²" },
      { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
    ],
  },
  pink: {
    tex: String.raw`\begin{gathered} f = \frac{K_1 K_2}{h^2 + K_1 h + K_1 K_2} \\ {} = 0.740 \end{gathered}`,
    symbols: [
      { tex: "f", key: "titration_f" },
      { tex: "h", key: "titration_h", unit: "mol/L" },
      { tex: "K_1, K_2", key: "titration_K12", unit: "mol/L" },
    ],
  },
});
