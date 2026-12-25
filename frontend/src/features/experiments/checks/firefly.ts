import { exhibitChecks } from "../check-types";
import cases from "./firefly.json";

export const CHECKS = exhibitChecks(cases, {
  crowd: {
    tex: String.raw`\bar{r} = \frac{1}{40}\,\sum_{i=1}^{40} r_i`,
    symbols: [
      { tex: String.raw`\bar{r}`, key: "firefly_rbar" },
      { tex: "r_i", key: "firefly_ri" },
      { tex: "i", key: "firefly_i" },
    ],
  },
  standoff: {
    tex: String.raw`\varphi^* = \frac{e^{b(1+E)} - 1}{(e^{b} - 1)\,(e^{bE} + 1)}`,
    symbols: [
      { tex: String.raw`\varphi^*`, key: "firefly_still" },
      { tex: "b", key: "firefly_b" },
      { tex: "E", key: "firefly_E" },
    ],
  },
  growth: {
    tex: String.raw`\frac{\varphi_2 - \varphi^*}{\varphi_1 - \varphi^*} = e^{2bE}`,
    symbols: [
      { tex: String.raw`\varphi_1`, key: "firefly_phi1" },
      { tex: String.raw`\varphi_2`, key: "firefly_phi2" },
      { tex: String.raw`\varphi^*`, key: "firefly_still" },
      { tex: "b", key: "firefly_b" },
      { tex: "E", key: "firefly_E" },
    ],
  },
  product: {
    tex: String.raw`e^{2 b E} = e^{2 b' E'}, \qquad b E = b' E'`,
    symbols: [
      { tex: "b, b'", key: "firefly_bs" },
      { tex: "E, E'", key: "firefly_Es" },
    ],
  },
  straight: {
    tex: String.raw`\varphi_{r+1} = \varphi_r`,
    symbols: [
      { tex: String.raw`\varphi_r`, key: "firefly_phir" },
      { tex: "r", key: "firefly_r" },
    ],
  },
  meeting: {
    tex: String.raw`m \ge \frac{1}{b E}\,\ln\frac{1 - \varphi^*}{\varphi^* - \varphi_1}`,
    symbols: [
      { tex: "m", key: "firefly_m" },
      { tex: "b", key: "firefly_b" },
      { tex: "E", key: "firefly_E" },
      { tex: String.raw`\varphi^*`, key: "firefly_still" },
      { tex: String.raw`\varphi_1`, key: "firefly_phi1" },
    ],
  },
});
