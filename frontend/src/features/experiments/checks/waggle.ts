import { exhibitChecks } from "../check-types";
import cases from "./waggle.json";

export const CHECKS = exhibitChecks(cases, {
  left: {
    tex: String.raw`\alpha = \beta - A = 50^\circ - 90^\circ`,
    symbols: [
      { tex: String.raw`\alpha`, key: "waggle_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "waggle_beta", unit: "°" },
      { tex: "A", key: "waggle_A", unit: "°" },
    ],
  },
  west: {
    tex: String.raw`\alpha = \beta - A = 270^\circ - 180^\circ`,
    symbols: [
      { tex: String.raw`\alpha`, key: "waggle_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "waggle_beta", unit: "°" },
      { tex: "A", key: "waggle_A", unit: "°" },
    ],
  },
  run: {
    tex: String.raw`t = 2.20\ \text{s}`,
    symbols: [{ tex: "t", key: "waggle_t", unit: "s" }],
  },
  far: {
    tex: String.raw`t = 4\ \text{s}`,
    symbols: [{ tex: "t", key: "waggle_t", unit: "s" }],
  },
  noon: {
    tex: String.raw`\Delta\alpha = -\frac{15^\circ \cos\delta}{\sin(\varphi - \delta)}`,
    symbols: [
      { tex: String.raw`\Delta\alpha`, key: "waggle_da", unit: "°" },
      { tex: String.raw`\delta`, key: "waggle_delta", unit: "°" },
      { tex: String.raw`\varphi`, key: "waggle_phi", unit: "°" },
    ],
  },
  aside: {
    tex: String.raw`s = 2\,D\,\sin\frac{\sigma}{2}, \quad \sigma = \frac{1}{\sqrt{\kappa}}`,
    symbols: [
      { tex: "s", key: "waggle_s", unit: "m" },
      { tex: "D", key: "waggle_D", unit: "m" },
      { tex: String.raw`\sigma`, key: "waggle_sigma", unit: "rad" },
      { tex: String.raw`\kappa`, key: "waggle_kappa" },
    ],
  },
});
