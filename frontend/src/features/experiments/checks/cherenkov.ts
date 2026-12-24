import { exhibitChecks } from "../check-types";
import cases from "./cherenkov.json";

export const CHECKS = exhibitChecks(cases, {
  threshold: {
    tex: String.raw`\begin{aligned} E_\text{s} &= m\,c^2\left(\frac{1}{\sqrt{1 - 1/n^2}} - 1\right) \\ &= 0.511\ \text{MeV}\cdot 0.517, \qquad n = 1.33 \end{aligned}`,
    symbols: [
      { tex: String.raw`E_\text{s}`, key: "cherenkov_Es", unit: "MeV" },
      { tex: "m\\,c^2", key: "cherenkov_mc2", unit: "MeV" },
      { tex: "n", key: "cherenkov_n" },
    ],
  },
  table: {
    tex: String.raw`\begin{aligned} E_\text{s} &= m\,c^2\left(\frac{1}{\sqrt{1 - 1/n^2}} - 1\right) \\ &= 0.511\ \text{MeV}\cdot 0.565, \qquad n = 1.3 \end{aligned}`,
    symbols: [
      { tex: String.raw`E_\text{s}`, key: "cherenkov_Es", unit: "MeV" },
      { tex: "m\\,c^2", key: "cherenkov_mc2", unit: "MeV" },
      { tex: "n", key: "cherenkov_n" },
    ],
  },
  widest: {
    tex: String.raw`\theta = \arccos\frac{1}{n\,\beta}, \qquad n = 1.33,\ \beta \to 1`,
    symbols: [
      { tex: String.raw`\theta`, key: "cherenkov_theta", unit: "°" },
      { tex: "n", key: "cherenkov_n" },
      { tex: String.raw`\beta`, key: "cherenkov_beta" },
    ],
  },
  lecture: {
    tex: String.raw`\tan\theta = \sqrt{\beta^2 n^2 - 1} = \sqrt{0.869^2 \cdot 1.3371^2 - 1}`,
    symbols: [
      { tex: String.raw`\theta`, key: "cherenkov_theta", unit: "°" },
      { tex: String.raw`\beta`, key: "cherenkov_beta" },
      { tex: "n", key: "cherenkov_n" },
    ],
  },
  photons: {
    tex: String.raw`\begin{aligned} N &= 2\pi\,\alpha\,\sin^2\theta\left(\frac{1}{\lambda_1} - \frac{1}{\lambda_2}\right) \\ \lambda_1 &= 400\ \text{nm}, \quad \lambda_2 = 700\ \text{nm} \end{aligned}`,
    symbols: [
      { tex: "N", key: "cherenkov_N", unit: "1/m" },
      { tex: String.raw`\alpha`, key: "cherenkov_alpha" },
      { tex: String.raw`\theta`, key: "cherenkov_theta", unit: "°" },
      { tex: String.raw`\lambda_1, \lambda_2`, key: "cherenkov_band", unit: "m" },
    ],
  },
  blue: {
    tex: String.raw`\frac{P(450\ \text{nm})}{P(650\ \text{nm})} = \left(\frac{650}{450}\right)^3 = 3.01`,
    symbols: [{ tex: String.raw`P(\lambda)`, key: "cherenkov_P" }],
  },
});
