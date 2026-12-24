import { exhibitChecks } from "../check-types";
import cases from "./guess.json";

export const CHECKS = exhibitChecks(cases, {
  galton_ox: {
    tex: String.raw`e = \frac{\hat G - J}{J} = \frac{1207 - 1198}{1198} = \frac{9}{1198}`,
    symbols: [
      { tex: "e", key: "guess_e" },
      { tex: String.raw`\hat G`, key: "guess_estimate", unit: "lb" },
      { tex: "J", key: "guess_ox", unit: "lb" },
    ],
  },
  kao_median: {
    tex: String.raw`\tilde G = e^{\mu}, \qquad \mu = 0.87 \ln J + 0.68`,
    symbols: [
      { tex: String.raw`\tilde G`, key: "guess_median" },
      { tex: String.raw`\mu`, key: "guess_mu" },
      { tex: "J", key: "guess_J" },
    ],
  },
  kao_mean: {
    tex: String.raw`\bar G = e^{\mu + \sigma^2/2}, \qquad \sigma = 0.16 \ln J - 0.30, \qquad \sigma_{\bar G} = \frac{\bar G \sqrt{e^{\sigma^2} - 1}}{\sqrt{n}}`,
    symbols: [
      { tex: String.raw`\bar G`, key: "guess_mean" },
      { tex: String.raw`\mu`, key: "guess_mu" },
      { tex: String.raw`\sigma`, key: "guess_sigma" },
      { tex: "J", key: "guess_J" },
      { tex: "n", key: "guess_n" },
    ],
  },
  median_scatter: {
    tex: String.raw`\operatorname{Var}\!\left(\ln \tilde G_n\right) = \frac{1}{4n\,f(\mu)^2} = \frac{\pi\,\sigma^2}{2n}, \qquad f(\mu) = \frac{1}{\sigma \sqrt{2\pi}}`,
    symbols: [
      { tex: String.raw`\tilde G_n`, key: "guess_median_n" },
      { tex: "n", key: "guess_n" },
      { tex: String.raw`f(\mu)`, key: "guess_density" },
      { tex: String.raw`\sigma`, key: "guess_sigma" },
    ],
  },
  within_five: {
    tex: String.raw`P_{5\%} = \Phi\!\left(\frac{\ln 1.05 - b}{s}\right) - \Phi\!\left(\frac{\ln 0.95 - b}{s}\right), \qquad \Phi(x) = \tfrac12 \left[1 + \operatorname{erf}\frac{x}{\sqrt 2}\right]`,
    symbols: [
      { tex: String.raw`P_{5\%}`, key: "guess_P" },
      { tex: String.raw`\Phi`, key: "guess_Phi" },
      { tex: "b", key: "guess_b" },
      { tex: "s", key: "guess_s" },
    ],
  },
});
