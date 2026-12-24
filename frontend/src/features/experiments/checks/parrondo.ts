import { exhibitChecks } from "../check-types";
import cases from "./parrondo.json";

export const CHECKS = exhibitChecks(cases, {
  alone: {
    tex: String.raw`\pi_0 = \tfrac{5}{13}, \quad \pi_1 = \tfrac{2}{13}, \quad \pi_2 = \tfrac{6}{13}, \qquad \pi_0\,p_1 + (\pi_1 + \pi_2)\,p_2 = \tfrac{1}{2}, \quad p_1 = \tfrac{1}{10},\ p_2 = \tfrac{3}{4}`,
    symbols: [
      { tex: String.raw`\pi_0`, key: "parrondo_pi0" },
      { tex: String.raw`\pi_1, \pi_2`, key: "parrondo_pi12" },
      { tex: "p_1, p_2", key: "parrondo_p12" },
    ],
  },
  switched: {
    tex: String.raw`\pi_0' = \tfrac{245}{709} \approx 0.346, \qquad p_1' = \tfrac{1}{2}\left(\tfrac{1}{2} + \tfrac{1}{10}\right), \quad p_2' = \tfrac{1}{2}\left(\tfrac{1}{2} + \tfrac{3}{4}\right)`,
    symbols: [
      { tex: String.raw`\pi_0'`, key: "parrondo_pi0mix" },
      { tex: "p_1', p_2'", key: "parrondo_pmix" },
    ],
  },
  steady: {
    tex: String.raw`\pi_0 = 0.3836, \qquad M = 3, \quad \epsilon = 0.005`,
    symbols: [
      { tex: String.raw`\pi_0`, key: "parrondo_pi0" },
      { tex: "M", key: "parrondo_M" },
      { tex: String.raw`\epsilon`, key: "parrondo_eps" },
    ],
  },
  best: {
    tex: String.raw`\mu(ABABB) = \frac{3613392}{47747645} \approx 0.0756769`,
    symbols: [{ tex: String.raw`\mu`, key: "parrondo_mu" }],
  },
  two_two: {
    tex: String.raw`\bar X_{100} \approx 1.37, \qquad \left(A^2_{\varepsilon}\,B^2_{\varepsilon}\right)^{25}(0), \quad \varepsilon = 0.005`,
    symbols: [
      { tex: String.raw`\bar X_{100}`, key: "parrondo_X100" },
      { tex: String.raw`\varepsilon`, key: "parrondo_eps" },
    ],
  },
  critical: {
    tex: String.raw`\bar X_{100}(\varepsilon_c) = 0, \qquad \varepsilon_c \approx 0.012`,
    symbols: [
      { tex: String.raw`\bar X_{100}`, key: "parrondo_X100" },
      { tex: String.raw`\varepsilon_c`, key: "parrondo_epsc" },
    ],
  },
});
