import { exhibitChecks } from "../check-types";
import cases from "./catalyst.json";

export const CHECKS = exhibitChecks(cases, {
  reactor: {
    tex: String.raw`X = 1 - e^{-k_\mathrm{G}\,t}, \qquad t = 0.25\ \text{s}`,
    symbols: [
      { tex: "X", key: "catalyst_X" },
      { tex: String.raw`k_\mathrm{G}`, key: "catalyst_kG", unit: "1/s" },
      { tex: "t", key: "catalyst_t", unit: "s" },
    ],
  },
  area: {
    tex: String.raw`A = 2.74\ \tfrac{\text{m}^2}{\text{l}} \cdot 0.86\ \text{l}`,
    symbols: [{ tex: "A", key: "catalyst_A", unit: "m²" }],
  },
  edge: {
    tex: String.raw`\begin{aligned} a_\mathrm{NO} &= \frac{h^2}{h^2 + (\lambda - 1)^2} \\ \lambda &= \tfrac{1}{0.997} \end{aligned}`,
    symbols: [
      { tex: String.raw`a_\mathrm{NO}`, key: "catalyst_aNO" },
      { tex: "h", key: "catalyst_h" },
      { tex: String.raw`\lambda`, key: "catalyst_lambda" },
    ],
  },
  warm: {
    tex: String.raw`\begin{aligned} X &= 1 - 2^{-0.99\,k/k_0} \\ \ln\frac{k}{k_0} &= \frac{107\,000}{8.314}\left(\frac{1}{493} - \frac{1}{523}\right) \end{aligned}`,
    symbols: [
      { tex: "X", key: "catalyst_X" },
      { tex: "k", key: "catalyst_k", unit: "1/s" },
      { tex: "k_0", key: "catalyst_k0", unit: "1/s" },
    ],
  },
  glassman: {
    tex: String.raw`\begin{aligned} X &= 1 - e^{-k_\mathrm{G}\,t} \\ t &= 0.033\ \text{s} \\ k_\mathrm{G} &= 10^{14.6}\, e^{-167\,360/(8.314\,\cdot\,1123)} \\ &\quad \cdot [\mathrm{H_2O}]^{1/2}\, [\mathrm{O_2}]^{1/4} \end{aligned}`,
    symbols: [
      { tex: "X", key: "catalyst_X" },
      { tex: String.raw`k_\mathrm{G}`, key: "catalyst_kG", unit: "1/s" },
      { tex: "t", key: "catalyst_t", unit: "s" },
      { tex: String.raw`[\mathrm{H_2O}]`, key: "catalyst_water", unit: "mol/cm³" },
      { tex: String.raw`[\mathrm{O_2}]`, key: "catalyst_oxygen", unit: "mol/cm³" },
    ],
  },
  missing: {
    tex: String.raw`\begin{gathered} X = \frac{r}{r + 0.02 \cdot 25/64.16} \\ r = 0.0078 \end{gathered}`,
    symbols: [
      { tex: "X", key: "catalyst_X" },
      { tex: "r", key: "catalyst_r" },
    ],
  },
});
