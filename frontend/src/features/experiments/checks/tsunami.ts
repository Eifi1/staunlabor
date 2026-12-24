import { exhibitChecks } from "../check-types";
import cases from "./tsunami.json";

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`c = \sqrt{g\,h} = \sqrt{9.81 \cdot 4600}`,
    symbols: [
      { tex: "c", key: "tsunami_c", unit: "m/s" },
      { tex: "g", key: "tsunami_g", unit: "m/s²" },
      { tex: "h", key: "tsunami_h", unit: "m" },
    ],
  },
  green: {
    tex: String.raw`\frac{a_2}{a_1} = \left(\frac{h_1}{h_2}\right)^{1/4} = 16^{1/4} = 2`,
    symbols: [
      { tex: "a_1, a_2", key: "tsunami_a12", unit: "m" },
      { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
    ],
  },
  edge: {
    tex: String.raw`\frac{a_2}{a_1} = \frac{2\sqrt{h_1}}{\sqrt{h_1} + \sqrt{h_2}} = \frac{2 \cdot 4}{4 + 1}`,
    symbols: [
      { tex: "a_1, a_2", key: "tsunami_a12", unit: "m" },
      { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
    ],
  },
  long: {
    tex: String.raw`c = \frac{\omega}{k}, \qquad \omega^2 = g\,k \tanh(k\,h)`,
    symbols: [
      { tex: "c", key: "tsunami_c", unit: "m/s" },
      { tex: String.raw`\omega`, key: "tsunami_omega", unit: "1/s" },
      { tex: "k", key: "tsunami_k", unit: "1/m" },
      { tex: "g", key: "tsunami_g", unit: "m/s²" },
      { tex: "h", key: "tsunami_h", unit: "m" },
    ],
  },
  current: {
    tex: String.raw`u = a_1 \left(\frac{h_1}{h_2}\right)^{1/4} \sqrt{\frac{g}{h_2}}`,
    symbols: [
      { tex: "u", key: "tsunami_u", unit: "m/s" },
      { tex: "a_1", key: "tsunami_a1", unit: "m" },
      { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
      { tex: "g", key: "tsunami_g", unit: "m/s²" },
    ],
  },
  hilo: {
    tex: String.raw`t = \frac{D}{\sqrt{g\,h}}, \qquad \cos\frac{D}{R} = \sin\varphi_1 \sin\varphi_2 + \cos\varphi_1 \cos\varphi_2 \cos\Delta\lambda`,
    symbols: [
      { tex: "t", key: "tsunami_t", unit: "h" },
      { tex: "D", key: "tsunami_D", unit: "km" },
      { tex: "g", key: "tsunami_g", unit: "m/s²" },
      { tex: "h", key: "tsunami_h", unit: "m" },
      { tex: "R", key: "tsunami_R", unit: "km" },
      { tex: String.raw`\varphi_1, \varphi_2`, key: "tsunami_phi", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "tsunami_dlambda", unit: "°" },
    ],
  },
});
