import { exhibitChecks } from "../check-types";
import cases from "./oneminute.json";

const SIGMA = { tex: String.raw`\sigma`, key: "oneminute_sigma", unit: "s" };
const W = { tex: "w", key: "oneminute_w" };
const MEAN = { tex: "t", key: "oneminute_t", unit: "s" };
const ASKED = { tex: "T", key: "oneminute_T", unit: "s" };
const JUDGED = { tex: "U", key: "oneminute_U", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  scalar: {
    tex: String.raw`\sigma = w\,t = \frac{1}{10} \cdot 20\ \text{s}`,
    symbols: [SIGMA, W, MEAN],
  },
  counted: {
    tex: String.raw`\sigma = \sqrt{N}\,\sigma_1 = \sqrt{60} \cdot 0.1\ \text{s}`,
    symbols: [
      SIGMA,
      { tex: "N", key: "oneminute_N" },
      { tex: String.raw`\sigma_1`, key: "oneminute_sigma1", unit: "s" },
    ],
  },
  two_thirds: {
    tex: String.raw`P(\mu - \sigma \le t \le \mu + \sigma)`,
    symbols: [{ tex: "P", key: "oneminute_P" }, { tex: String.raw`\mu`, key: "oneminute_mu", unit: "s" }, SIGMA, MEAN],
  },
  waiting: {
    tex: String.raw`t = \frac{T^2}{U} = \frac{(60\ \text{s})^2}{66.5\ \text{s}}`,
    symbols: [MEAN, ASKED, JUDGED],
  },
  busy: {
    tex: String.raw`t = \frac{T^2}{U} = \frac{(60\ \text{s})^2}{55\ \text{s}}`,
    symbols: [MEAN, ASKED, JUDGED],
  },
  surer: {
    tex: String.raw`\begin{gathered} t = 54.14\ \text{s}, \quad \sigma = 0.699\ \text{s} \\ P(54\ \text{s} \le t \le 66\ \text{s}) \end{gathered}`,
    symbols: [{ tex: "P", key: "oneminute_P" }, MEAN, SIGMA],
  },
});
