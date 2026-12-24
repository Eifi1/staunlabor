import { exhibitChecks } from "../check-types";
import cases from "./rubens.json";

export const CHECKS = exhibitChecks(cases, {
  fundamental: {
    tex: String.raw`\lambda = \frac{2L}{n}, \qquad f = \frac{v}{\lambda} = \frac{n\,v}{2L}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
      { tex: "L", key: "rubens_L", unit: "m" },
      { tex: "n", key: "rubens_n" },
      { tex: "f", key: "rubens_f", unit: "Hz" },
      { tex: "v", key: "rubens_v", unit: "m/s" },
    ],
  },
  air: {
    tex: String.raw`f = \frac{n\,v}{2L}, \qquad v_{\text{air}} = 343\ \mathrm{m/s}`,
    symbols: [
      { tex: "f", key: "rubens_f", unit: "Hz" },
      { tex: "n", key: "rubens_n" },
      { tex: String.raw`v, v_{\text{air}}`, key: "rubens_v_air", unit: "m/s" },
      { tex: "L", key: "rubens_L", unit: "m" },
    ],
  },
  spacing: {
    tex: String.raw`c = \lambda f, \qquad d = \frac{\lambda}{2} = \frac{c}{2f}`,
    symbols: [
      { tex: "c", key: "rubens_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
      { tex: "f", key: "rubens_tone", unit: "Hz" },
      { tex: "d", key: "rubens_d", unit: "m" },
    ],
  },
  tall: {
    tex: String.raw`N_{\text{nodes}} = n, \qquad N_{\text{antinodes}} = n + 1`,
    symbols: [
      { tex: String.raw`N_{\text{nodes}}`, key: "rubens_nodes" },
      { tex: String.raw`N_{\text{antinodes}}`, key: "rubens_antinodes" },
      { tex: "n", key: "rubens_n" },
    ],
  },
  speed: {
    tex: String.raw`c = \lambda f = 2\,d\,f`,
    symbols: [
      { tex: "c", key: "rubens_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
      { tex: "f", key: "rubens_tone", unit: "Hz" },
      { tex: "d", key: "rubens_d", unit: "m" },
    ],
  },
  flow: {
    tex: String.raw`\frac{h}{h_0} = \frac{\bar Q}{Q_0} = \Big\langle \sqrt{\max(0,\ 1 + r\sin\theta)} \Big\rangle_\theta, \qquad r = \frac{|\hat p|}{p_g}`,
    symbols: [
      { tex: String.raw`h, h_0`, key: "rubens_h", unit: "m" },
      { tex: String.raw`\bar Q, Q_0`, key: "rubens_q", unit: "m³/s" },
      { tex: "r", key: "rubens_r" },
      { tex: String.raw`\theta`, key: "rubens_theta", unit: "rad" },
      { tex: String.raw`|\hat p|`, key: "rubens_p", unit: "Pa" },
      { tex: "p_g", key: "rubens_pg", unit: "Pa" },
    ],
  },
});
