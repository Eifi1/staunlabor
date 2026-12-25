import { exhibitChecks } from "../check-types";
import cases from "./forest.json";

export const CHECKS = exhibitChecks(cases, {
  square: {
    tex: String.raw`\tilde p = \operatorname{median}_k\, p^*_k \approx p_c = 0.59274621, \qquad \sigma_{\tilde p} = \sqrt{\frac{\pi}{2}}\,\frac{\sigma}{\sqrt{N}}`,
    symbols: [
      { tex: String.raw`\tilde p`, key: "forest_middle" },
      { tex: "p_c", key: "forest_pc" },
      { tex: String.raw`\sigma`, key: "forest_sigma" },
      { tex: "N", key: "forest_N" },
      { tex: String.raw`\sigma_{\tilde p}`, key: "forest_error" },
    ],
  },
  cardy: {
    tex: String.raw`\pi_h = \frac{3\,\Gamma(\frac{2}{3})}{\Gamma(\frac{1}{3})^2}\,\eta^{1/3}\,{}_2F_1\!\left(\tfrac{1}{3}, \tfrac{2}{3}; \tfrac{4}{3}; \eta\right), \quad \eta = \left(\frac{1-k}{1+k}\right)^2, \quad r = \frac{K(1-k^2)}{2K(k^2)} = 1 \;\Rightarrow\; \pi_h = \tfrac{1}{2}`,
    symbols: [
      { tex: String.raw`\pi_h`, key: "forest_pi" },
      { tex: String.raw`\eta`, key: "forest_eta" },
      { tex: "k", key: "forest_k" },
      { tex: "r", key: "forest_r" },
      { tex: "K", key: "forest_K" },
    ],
  },
  triangular: {
    tex: String.raw`\tilde p = \operatorname{median}_k\, p^*_k \approx p_c = \tfrac{1}{2}, \qquad \sigma_{\tilde p} = \sqrt{\frac{\pi}{2}}\,\frac{\sigma}{\sqrt{N}}`,
    symbols: [
      { tex: String.raw`\tilde p`, key: "forest_middle" },
      { tex: "p_c", key: "forest_pc" },
      { tex: String.raw`\sigma`, key: "forest_sigma" },
      { tex: "N", key: "forest_N" },
      { tex: String.raw`\sigma_{\tilde p}`, key: "forest_error" },
    ],
  },
  hex: {
    tex: String.raw`P_L(p) + P_L(1-p) = 1 \;\Rightarrow\; P_4\!\left(\tfrac{1}{2}\right) = \frac{32\,768}{65\,536} = \tfrac{1}{2}`,
    symbols: [
      { tex: "P_L", key: "forest_PL" },
      { tex: "p", key: "forest_p" },
    ],
  },
  two_by_two: {
    tex: String.raw`P = \sum_{x \in A} p^{k}(1-p)^{4-k} = 1 - (1-p^2)^2 = 2p^2 - p^4`,
    symbols: [
      { tex: "P", key: "forest_P" },
      { tex: "A", key: "forest_A" },
      { tex: "k", key: "forest_trees" },
      { tex: "p", key: "forest_p" },
    ],
  },
});
