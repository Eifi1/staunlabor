import { exhibitChecks } from "../check-types";
import cases from "./ink.json";

export const CHECKS = exhibitChecks(cases, {
  dimension: {
    tex: String.raw`N \propto R_g^{\,D}, \qquad D \approx 1.71, \qquad \sigma_D = 0.081`,
    symbols: [
      { tex: "N", key: "ink_N" },
      { tex: "R_g", key: "ink_Rg" },
      { tex: "D", key: "ink_D" },
      { tex: String.raw`\sigma_D`, key: "ink_sigma_D" },
    ],
  },
  sticking: {
    tex: String.raw`\frac{N - 1}{T} \approx s = \tfrac{1}{2}, \qquad \sigma = \sqrt{\frac{s\,(1 - s)}{T}}`,
    symbols: [
      { tex: "N", key: "ink_N" },
      { tex: "T", key: "ink_tries" },
      { tex: "s", key: "ink_s" },
      { tex: String.raw`\sigma`, key: "ink_error" },
    ],
  },
  fastest: {
    tex: String.raw`\frac{d}{dk}\left(k V - \frac{\sigma b^2}{12\mu}\,k^3\right) = 0 \;\Rightarrow\; \lambda_c = \frac{2\pi}{k} = \pi b \sqrt{\frac{\sigma}{\mu V}}`,
    symbols: [
      { tex: "k", key: "ink_k", unit: "1/m" },
      { tex: "V", key: "ink_V", unit: "m/s" },
      { tex: String.raw`\sigma`, key: "ink_sigma", unit: "N/m" },
      { tex: "b", key: "ink_b", unit: "m" },
      { tex: String.raw`\mu`, key: "ink_mu", unit: "Pa·s" },
      { tex: String.raw`\lambda_c`, key: "ink_lambda_c", unit: "m" },
    ],
  },
  fjord: {
    tex: String.raw`W_0 \approx \tfrac{1}{2}\,\lambda_c = \frac{\pi b}{2} \sqrt{\frac{\sigma}{\mu V}}`,
    symbols: [
      { tex: "W_0", key: "ink_W0", unit: "m" },
      { tex: String.raw`\lambda_c`, key: "ink_lambda_c", unit: "m" },
      { tex: "b", key: "ink_b", unit: "m" },
      { tex: String.raw`\sigma`, key: "ink_sigma", unit: "N/m" },
      { tex: String.raw`\mu`, key: "ink_mu", unit: "Pa·s" },
      { tex: "V", key: "ink_V", unit: "m/s" },
    ],
  },
  finger: {
    tex: String.raw`x = \frac{2(1-\lambda)}{\pi}\,\ln\cos\frac{\pi y}{2\lambda} \;\Rightarrow\; y \to \lambda \;\; (x \to -\infty), \qquad \lambda = \tfrac{1}{2}`,
    symbols: [
      { tex: "x", key: "ink_x" },
      { tex: "y", key: "ink_y" },
      { tex: String.raw`\lambda`, key: "ink_lambda" },
    ],
  },
});
