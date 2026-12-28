import { exhibitChecks } from "../check-types";
import cases from "./ruby.json";

export const CHECKS = exhibitChecks(cases, {
  ruby_first: {
    tex: String.raw`\lambda_1 = \frac{h c}{\Delta} = \frac{1239.8\ \text{eV nm}}{2.23\ \text{eV}}`,
    symbols: [
      { tex: String.raw`\lambda_1`, key: "ruby_lambda1", unit: "nm" },
      { tex: String.raw`\Delta`, key: "ruby_delta", unit: "eV" },
      { tex: "h c", key: "ruby_hc", unit: "eV nm" },
    ],
  },
  emerald_first: {
    tex: String.raw`\lambda_1 = \frac{h c}{\Delta} = \frac{1239.8\ \text{eV nm}}{2.05\ \text{eV}}`,
    symbols: [
      { tex: String.raw`\lambda_1`, key: "ruby_lambda1", unit: "nm" },
      { tex: String.raw`\Delta`, key: "ruby_delta", unit: "eV" },
      { tex: "h c", key: "ruby_hc", unit: "eV nm" },
    ],
  },
  emerald_second: {
    tex: String.raw`\begin{aligned} \lambda_2 &= \frac{h c}{E_2}, \quad \Delta = 2.05\ \text{eV} \\ E_2 &= \tfrac{15}{2}B + \tfrac{3}{2}\Delta \\ &\quad - \tfrac{1}{2}\sqrt{225B^2 + \Delta^2 - 18B\Delta} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda_2`, key: "ruby_lambda2", unit: "nm" },
      { tex: "E_2", key: "ruby_E2", unit: "eV" },
      { tex: String.raw`\Delta`, key: "ruby_delta", unit: "eV" },
      { tex: "B", key: "ruby_B", unit: "eV" },
      { tex: "h c", key: "ruby_hc", unit: "eV nm" },
    ],
  },
  half_way: {
    tex: String.raw`\begin{aligned} \lambda_2 &= \frac{h c}{E_2}, \quad \Delta = 2.14\ \text{eV} \\ E_2 &= \tfrac{15}{2}B + \tfrac{3}{2}\Delta \\ &\quad - \tfrac{1}{2}\sqrt{225B^2 + \Delta^2 - 18B\Delta} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda_2`, key: "ruby_lambda2", unit: "nm" },
      { tex: "E_2", key: "ruby_E2", unit: "eV" },
      { tex: String.raw`\Delta`, key: "ruby_delta", unit: "eV" },
      { tex: "B", key: "ruby_B", unit: "eV" },
      { tex: "h c", key: "ruby_hc", unit: "eV nm" },
    ],
  },
  ruby_depth: {
    tex: String.raw`\begin{aligned} \tau &= n\,d\,\sigma \\ n &= \tfrac{1}{100} \cdot \tfrac{2}{5} \cdot 1.178 \cdot 10^{23}\ \text{cm}^{-3} \end{aligned}`,
    symbols: [
      { tex: String.raw`\tau`, key: "ruby_tau" },
      { tex: "n", key: "ruby_n", unit: "1/cm³" },
      { tex: "d", key: "ruby_d", unit: "cm" },
      { tex: String.raw`\sigma`, key: "ruby_sigma", unit: "cm²" },
    ],
  },
  emerald_depth: {
    tex: String.raw`\begin{aligned} \tau &= n\,d\,\sigma \\ n &= \tfrac{1}{100} \cdot \frac{2\,\rho\,N_\text{A}}{M} \end{aligned}`,
    symbols: [
      { tex: String.raw`\tau`, key: "ruby_tau" },
      { tex: "n", key: "ruby_n", unit: "1/cm³" },
      { tex: "d", key: "ruby_d", unit: "cm" },
      { tex: String.raw`\sigma`, key: "ruby_sigma", unit: "cm²" },
      { tex: String.raw`\rho`, key: "ruby_rho", unit: "g/cm³" },
      { tex: String.raw`N_\text{A}`, key: "ruby_NA", unit: "1/mol" },
      { tex: "M", key: "ruby_M", unit: "g/mol" },
    ],
  },
});
