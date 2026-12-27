import { exhibitChecks } from "../check-types";
import cases from "./mentalrotation.json";

const T = { tex: "t", key: "mentalrotation_t", unit: "s" };
const T0 = { tex: "t_0", key: "mentalrotation_t0", unit: "s" };
const THETA = { tex: String.raw`\theta`, key: "mentalrotation_theta", unit: "°" };
const OMEGA = { tex: String.raw`\omega`, key: "mentalrotation_omega", unit: "°/s" };
const POINTS = { tex: String.raw`\theta_i,\ t_i`, key: "mentalrotation_points", unit: "°, s" };
const MEANS = { tex: String.raw`\bar\theta,\ \bar t`, key: "mentalrotation_means", unit: "°, s" };
const SLOPE = { tex: "b", key: "mentalrotation_b", unit: "s/°" };

export const CHECKS = exhibitChecks(cases, {
  quickest: {
    tex: String.raw`\begin{aligned} t &= t_0 + \frac{\theta}{\omega} \\ &= 1 + \frac{180}{60} \end{aligned}`,
    symbols: [T, T0, THETA, OMEGA],
  },
  slope: {
    tex: String.raw`b = \frac{\sum(\theta_i - \bar\theta)(t_i - \bar t)}{\sum(\theta_i - \bar\theta)^2}`,
    symbols: [SLOPE, POINTS, MEANS],
  },
  start: {
    tex: String.raw`a = \bar t - b\,\bar\theta`,
    symbols: [{ tex: "a", key: "mentalrotation_a", unit: "s" }, SLOPE, MEANS],
  },
  slowest: {
    tex: String.raw`\begin{aligned} \omega &= \frac{180}{6 - 1} = 36 \\ t &= 1 + \frac{180}{36} \end{aligned}`,
    symbols: [OMEGA, T],
  },
  mirrored: {
    tex: String.raw`\begin{aligned} t &= t_0 + \frac{\theta}{\omega} + t_S \\ &= 1 + \frac{90}{60} + 1 \end{aligned}`,
    symbols: [T, T0, THETA, OMEGA, { tex: "t_S", key: "mentalrotation_ts", unit: "s" }],
  },
  fits: {
    tex: String.raw`n = 1 + 2 + 2 + 3`,
    symbols: [{ tex: "n", key: "mentalrotation_n" }],
  },
});
