import { exhibitChecks } from "../check-types";
import cases from "./vformation.json";

export const CHECKS = exhibitChecks(cases, {
  wide: {
    tex: String.raw`\begin{aligned} S_2 &= -\frac{2}{\pi^2}\Bigg(\ln\left[1 - \left(\frac{\pi/4}{\eta}\right)^2\right]^2 \\ &\quad - \frac{2R_0 - R_- - R_+}{\xi} \\ &\quad - \ln\frac{(\xi + R_-)(\xi + R_+)}{(\xi + R_0)^2}\Bigg) \\ R_0 &= \sqrt{\xi^2 + \eta^2}, \quad \eta = 2 \\ R_\pm &= \sqrt{\xi^2 + (\eta \pm \pi/4)^2}, \quad \xi = \tfrac{2}{1.5} \end{aligned}`,
    symbols: [
      { tex: "S_2", key: "vformation_S2" },
      { tex: String.raw`\xi`, key: "vformation_xi" },
      { tex: String.raw`\eta`, key: "vformation_eta" },
      { tex: String.raw`R_0, R_\pm`, key: "vformation_R" },
    ],
  },
  five: {
    tex: String.raw`\begin{aligned} \bar S &= -\frac{2}{5}\sum_{k=1}^{4}(5 - k)\,\sigma_k \\ \sigma_k &= \frac{1}{\pi^2}\ln\left[1 - \left(\frac{\pi/4}{2k}\right)^2\right]^2 \end{aligned}`,
    symbols: [
      { tex: String.raw`\bar S`, key: "vformation_Smean" },
      { tex: String.raw`\sigma_k`, key: "vformation_sigma" },
      { tex: "k", key: "vformation_k" },
    ],
  },
  share: {
    tex: String.raw`\frac{S_2}{S_1 + S_2} = 98.5\ \%`,
    symbols: [
      { tex: "S_1", key: "vformation_S1" },
      { tex: "S_2", key: "vformation_S2" },
    ],
  },
  sweet: {
    tex: String.raw`o = \frac{-g}{b} \approx 10\ \%`,
    symbols: [
      { tex: "o", key: "vformation_o" },
      { tex: "g", key: "vformation_g", unit: "m" },
      { tex: "b", key: "vformation_b", unit: "m" },
    ],
  },
  most: {
    tex: String.raw`S_{\max} \approx 2 \cdot 36\ \% = 72\ \%`,
    symbols: [{ tex: String.raw`S_{\max}`, key: "vformation_Smax" }],
  },
  behind: {
    tex: String.raw`\begin{aligned} D &\propto L^2 \\ S_1 + S_2 &= 2 - 2^2 = -2 \\ S_1 &= 0 \ \Rightarrow\ S_2 = -2 \end{aligned}`,
    symbols: [
      { tex: "D", key: "vformation_D", unit: "N" },
      { tex: "L", key: "vformation_L", unit: "N" },
      { tex: "S_1", key: "vformation_S1" },
      { tex: "S_2", key: "vformation_S2" },
    ],
  },
});
