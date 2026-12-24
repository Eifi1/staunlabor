import { exhibitChecks } from "../check-types";
import cases from "./mars.json";

export const CHECKS = exhibitChecks(cases, {
  flight: {
    tex: String.raw`t = \tfrac{1}{2}\,a^{3/2}, \qquad a = \frac{1 + 1.523691}{2}`,
    symbols: [
      { tex: "t", key: "mars_t", unit: "a" },
      { tex: "a", key: "mars_a", unit: "au" },
    ],
  },
  lead: {
    tex: String.raw`\alpha = 180^\circ\left(1 - \frac{1}{2\sqrt{2}}\sqrt{\left(\frac{r_1}{r_2} + 1\right)^3}\right)`,
    symbols: [
      { tex: String.raw`\alpha`, key: "mars_alpha", unit: "°" },
      { tex: "r_1", key: "mars_r1", unit: "km" },
      { tex: "r_2", key: "mars_r2", unit: "km" },
    ],
  },
  push: {
    tex: String.raw`\Delta v = V_1 - V_0 = 32.730 - 29.785\ \text{km/s}`,
    symbols: [
      { tex: String.raw`\Delta v`, key: "mars_dv", unit: "km/s" },
      { tex: "V_1", key: "mars_V1", unit: "km/s" },
      { tex: "V_0", key: "mars_V0", unit: "km/s" },
    ],
  },
  window: {
    tex: String.raw`\frac{1}{S} = \frac{1}{T_E} - \frac{1}{T_M}`,
    symbols: [
      { tex: "S", key: "mars_S", unit: "d" },
      { tex: "T_E", key: "mars_TE", unit: "d" },
      { tex: "T_M", key: "mars_TM", unit: "d" },
    ],
  },
  wait: {
    tex: String.raw`w = \frac{360^\circ - 2\beta}{360^\circ}\,S, \qquad \beta = 75.14^\circ`,
    symbols: [
      { tex: "w", key: "mars_w", unit: "a" },
      { tex: String.raw`\beta`, key: "mars_beta", unit: "°" },
      { tex: "S", key: "mars_S", unit: "a" },
    ],
  },
  fast: {
    tex: String.raw`\begin{aligned} t &= \frac{2}{r_1 V_1}\int_0^{\theta} \frac{r^2}{2}\,\mathrm{d}\varphi \\ r &= \frac{r_1\,(1 + e)}{1 + e\cos\varphi} \end{aligned}`,
    symbols: [
      { tex: "t", key: "mars_t", unit: "s" },
      { tex: "r_1", key: "mars_r1", unit: "km" },
      { tex: "V_1", key: "mars_V1", unit: "km/s" },
      { tex: String.raw`\theta`, key: "mars_theta", unit: "rad" },
      { tex: String.raw`\varphi`, key: "mars_phi", unit: "rad" },
      { tex: "r", key: "mars_r", unit: "km" },
      { tex: "e", key: "mars_e" },
    ],
  },
});
