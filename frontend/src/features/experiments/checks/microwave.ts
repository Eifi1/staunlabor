import { exhibitChecks } from "../check-types";
import cases from "./microwave.json";

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\lambda = \frac{c}{f}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "microwave_lambda", unit: "cm" },
      { tex: "c", key: "microwave_c", unit: "m/s" },
      { tex: "f", key: "microwave_f", unit: "Hz" },
    ],
  },
  marshmallows: {
    tex: String.raw`c = 2\,d\,f = 2 \cdot 6.1\ \text{cm} \cdot 2.45\ \text{GHz}`,
    symbols: [
      { tex: "c", key: "microwave_c", unit: "m/s" },
      { tex: "d", key: "microwave_d", unit: "cm" },
      { tex: "f", key: "microwave_f", unit: "Hz" },
    ],
  },
  box: {
    tex: String.raw`f_{mnl} = \frac{c}{2}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2 + \left(\frac{l}{h}\right)^2}`,
    symbols: [
      { tex: "f_{mnl}", key: "microwave_fmnl", unit: "Hz" },
      { tex: "m, n, l", key: "microwave_mnl" },
      { tex: "a, b, h", key: "microwave_abh", unit: "m" },
    ],
  },
  eighteen: {
    tex: String.raw`2.3\ \text{GHz} \le \frac{c}{2}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2 + \left(\frac{l}{h}\right)^2} \le 2.7\ \text{GHz}`,
    symbols: [
      { tex: "m, n, l", key: "microwave_mnl" },
      { tex: "a, b, h", key: "microwave_abh", unit: "m" },
    ],
  },
  depth: {
    tex: String.raw`\frac{P}{P_0} = e^{-x/D}, \qquad x = D`,
    symbols: [
      { tex: "P", key: "microwave_P", unit: "W" },
      { tex: "P_0", key: "microwave_P0", unit: "W" },
      { tex: "x", key: "microwave_x", unit: "cm" },
      { tex: "D", key: "microwave_D", unit: "cm" },
    ],
  },
  bounce: {
    tex: String.raw`E \propto \sum_{n,l} \frac{\cos(\beta x)}{\beta \sin(\beta a)}\,s_{nl}(y, z), \quad \beta^2 = k_0^2\left(1 - \tfrac{i}{Q}\right) - k_y^2 - k_z^2`,
    symbols: [
      { tex: "E", key: "microwave_E" },
      { tex: String.raw`\beta`, key: "microwave_beta", unit: "1/m" },
      { tex: "s_{nl}", key: "microwave_s" },
      { tex: "k_0", key: "microwave_k0", unit: "1/m" },
      { tex: "k_y, k_z", key: "microwave_kyz", unit: "1/m" },
      { tex: "Q", key: "microwave_Q" },
      { tex: "a", key: "microwave_a", unit: "m" },
    ],
  },
});
