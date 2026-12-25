import { exhibitChecks } from "../check-types";
import cases from "./twinkle.json";

export const CHECKS = exhibitChecks(cases, {
  patch: {
    tex: String.raw`r_F = \sqrt{\lambda z}`,
    symbols: [
      { tex: "r_F", key: "twinkle_rF", unit: "m" },
      { tex: String.raw`\lambda`, key: "twinkle_lambda", unit: "m" },
      { tex: "z", key: "twinkle_z", unit: "m" },
    ],
  },
  point: {
    tex: String.raw`s = \sqrt{19.21\,\lambda^{-7/6}\,z^{5/6}\,J}`,
    symbols: [
      { tex: "s", key: "twinkle_s" },
      { tex: String.raw`\lambda`, key: "twinkle_lambda", unit: "m" },
      { tex: "z", key: "twinkle_z", unit: "m" },
      { tex: "J", key: "twinkle_J", unit: "m^(1/3)" },
    ],
  },
  telescope: {
    tex: String.raw`\begin{aligned} s &= \sqrt{17.34\,D^{-7/3}\,z^2\,J} \\ D &= 2\ \text{m} \end{aligned}`,
    symbols: [
      { tex: "s", key: "twinkle_s" },
      { tex: "D", key: "twinkle_D", unit: "m" },
      { tex: "z", key: "twinkle_z", unit: "m" },
      { tex: "J", key: "twinkle_J", unit: "m^(1/3)" },
    ],
  },
  horizon: {
    tex: String.raw`\begin{aligned} \frac{s(30^\circ)}{s(90^\circ)} &= \sqrt{(\cos\gamma)^{-11/6}} \\ &= 2^{11/12} \\ \gamma &= 60^\circ \end{aligned}`,
    symbols: [
      { tex: "s", key: "twinkle_s" },
      { tex: String.raw`\gamma`, key: "twinkle_gamma", unit: "°" },
    ],
  },
  planet: {
    tex: String.raw`\begin{aligned} s &= \sqrt{17.34\,(\theta z)^{-7/3}\,z^2\,J} \\ \theta &= 40'' \end{aligned}`,
    symbols: [
      { tex: "s", key: "twinkle_s" },
      { tex: String.raw`\theta`, key: "twinkle_theta", unit: "rad" },
      { tex: "z", key: "twinkle_z", unit: "m" },
      { tex: "J", key: "twinkle_J", unit: "m^(1/3)" },
    ],
  },
});
