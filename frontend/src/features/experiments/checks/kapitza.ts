import { exhibitChecks } from "../check-types";
import cases from "./kapitza.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  bound: {
    tex: String.raw`a\,\omega > \sqrt{2\,g\,l} \;\Rightarrow\; f = \frac{\omega}{2\pi} = \frac{\sqrt{2\,g\,l}}{2\pi\,a}`,
    symbols: [
      { tex: "a", key: "kap_a", unit: "m" },
      { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
      G,
      { tex: "l", key: "kap_l", unit: "m" },
      { tex: "f", key: "kap_f", unit: "Hz" },
    ],
  },
  mathieu: {
    tex: String.raw`w'' + (\lambda - 2q\cos 2z)\,w = 0, \quad \lambda = a_0(q) = -\tfrac12 q^2 + \tfrac{7}{128}q^4 - \tfrac{29}{2304}q^6 + \tfrac{68687}{18874368}q^8, \quad \lambda = -\frac{4g}{l\,\omega^2}, \quad q = \frac{2a}{l}`,
    symbols: [
      { tex: "w", key: "kap_w", unit: "rad" },
      { tex: String.raw`\lambda`, key: "kap_lambda" },
      { tex: "q", key: "kap_q" },
      { tex: "z", key: "kap_z", unit: "rad" },
      { tex: "a_0", key: "kap_a0" },
      G,
      { tex: "l", key: "kap_l", unit: "m" },
      { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
      { tex: "a", key: "kap_a", unit: "m" },
    ],
  },
  wobble: {
    tex: String.raw`T = \frac{2\pi}{\Omega}, \qquad \Omega^2 = \frac{a^2\omega^2}{2\,l^2} - \frac{g}{l}`,
    symbols: [
      { tex: "T", key: "kap_period", unit: "s" },
      { tex: String.raw`\Omega`, key: "kap_Omega", unit: "1/s" },
      { tex: "a", key: "kap_a", unit: "m" },
      { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
      { tex: "l", key: "kap_l", unit: "m" },
      G,
    ],
  },
  swing_up: {
    tex: String.raw`\Delta f = \frac{1}{2\pi}\left(\sqrt{\frac{4g}{l\,b_1(q)}} - \sqrt{\frac{4g}{l\,a_1(q)}}\right), \quad a_1, b_1 = 1 \pm q - \tfrac18 q^2 \mp \tfrac{1}{64}q^3 - \tfrac{1}{1536}q^4 \pm \dots, \quad q = \frac{2a}{l}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "kap_band", unit: "Hz" },
      G,
      { tex: "l", key: "kap_l", unit: "m" },
      { tex: "a_1, b_1", key: "kap_a1b1" },
      { tex: "q", key: "kap_q" },
      { tex: "a", key: "kap_a", unit: "m" },
    ],
  },
});
