import { exhibitChecks } from "../check-types";
import cases from "./whalesong.json";

export const CHECKS = exhibitChecks(cases, {
  mackenzie: {
    tex: String.raw`\begin{aligned} c = {}&1448.96 + 4.591\,T \\ &- 0.05304\,T^2 \\ &+ 0.0002374\,T^3 \\ &+ 0.0163\,z \\ &+ 1.675\cdot 10^{-7} z^2 \\ &- 7.139\cdot 10^{-13}\,T z^3 \end{aligned}`,
    symbols: [
      { tex: "c", key: "whalesong_c", unit: "m/s" },
      { tex: "T", key: "whalesong_T", unit: "°C" },
      { tex: "z", key: "whalesong_z", unit: "m" },
    ],
  },
  axis: {
    tex: String.raw`\left.\frac{dc}{dz}\right|_{z_\text{a}} = 0`,
    symbols: [
      { tex: "c", key: "whalesong_c", unit: "m/s" },
      { tex: "z", key: "whalesong_z", unit: "m" },
      { tex: String.raw`z_\text{a}`, key: "whalesong_za", unit: "m" },
    ],
  },
  zone: {
    tex: String.raw`L = 2\int \frac{\cos\theta}{\sin\theta}\,dz`,
    symbols: [
      { tex: "L", key: "whalesong_L", unit: "m" },
      { tex: String.raw`\theta`, key: "whalesong_theta", unit: "°" },
      { tex: "z", key: "whalesong_z", unit: "m" },
    ],
  },
  heard: {
    tex: String.raw`t = \frac{r}{c_\text{a}}`,
    symbols: [
      { tex: "t", key: "whalesong_t", unit: "s" },
      { tex: "r", key: "whalesong_r", unit: "m" },
      { tex: String.raw`c_\text{a}`, key: "whalesong_ca", unit: "m/s" },
    ],
  },
  limit: {
    tex: String.raw`\theta_\text{m} = \arccos\frac{c_\text{s}}{c_0}`,
    symbols: [
      { tex: String.raw`\theta_\text{m}`, key: "whalesong_thetam", unit: "°" },
      { tex: String.raw`c_\text{s}`, key: "whalesong_cs", unit: "m/s" },
      { tex: "c_0", key: "whalesong_c0", unit: "m/s" },
    ],
  },
  gain: {
    tex: String.raw`g = \frac{2\,r\,\sin\theta_\text{m}}{D}`,
    symbols: [
      { tex: "g", key: "whalesong_times" },
      { tex: "r", key: "whalesong_r", unit: "m" },
      { tex: String.raw`\theta_\text{m}`, key: "whalesong_thetam", unit: "°" },
      { tex: "D", key: "whalesong_D", unit: "m" },
    ],
  },
});
