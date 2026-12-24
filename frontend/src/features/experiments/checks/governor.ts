import { exhibitChecks } from "../check-types";
import cases from "./governor.json";

export const CHECKS = exhibitChecks(cases, {
  angle: {
    tex: String.raw`\cos\varphi = \frac{g\,t^2}{4\pi^2 l} = \frac{9.80665 \cdot 1.2^2}{4\pi^2 \cdot 0.5}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
      { tex: "g", key: "governor_g", unit: "m/s²" },
      { tex: "t", key: "governor_t", unit: "s" },
      { tex: "l", key: "governor_l", unit: "m" },
    ],
  },
  slower: {
    tex: String.raw`\omega = \sqrt{\frac{g}{l\cos\varphi}}, \qquad \cos\varphi = 0.7154 + \frac{0.8 - 0.5}{2\,l\,k}`,
    symbols: [
      { tex: String.raw`\omega`, key: "governor_omega", unit: "rad/s" },
      { tex: "g", key: "governor_g", unit: "m/s²" },
      { tex: "l", key: "governor_l", unit: "m" },
      { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
      { tex: "k", key: "governor_k", unit: "1/m" },
    ],
  },
  droop: {
    tex: String.raw`d = \frac{n_{10} - n_{90}}{n_{10}} = \frac{55.43 - 45.90}{55.43}`,
    symbols: [
      { tex: "d", key: "governor_d", unit: "%" },
      { tex: "n_{10}, n_{90}", key: "governor_n", unit: "1/min" },
    ],
  },
  edge: {
    tex: String.raw`c = \frac{4\,l\,k\cos\varphi}{S} = \frac{4 \cdot 0.5 \cdot 5 \cdot 0.7154}{4}`,
    symbols: [
      { tex: "c", key: "governor_c", unit: "1/s" },
      { tex: "l", key: "governor_l", unit: "m" },
      { tex: "k", key: "governor_k", unit: "1/m" },
      { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
      { tex: "S", key: "governor_S", unit: "s" },
    ],
  },
  beat: {
    tex: String.raw`T = \frac{2\pi}{\omega\,\sin\varphi} = \frac{1.2\ \text{s}}{\sin 44.32^\circ}`,
    symbols: [
      { tex: "T", key: "governor_T", unit: "s" },
      { tex: String.raw`\omega`, key: "governor_omega", unit: "rad/s" },
      { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
    ],
  },
  runaway: {
    tex: String.raw`n = n_0 + (u - L)\,n_0\,\frac{t}{S} = 50 + 0.3 \cdot 50 \cdot \frac{4}{4}`,
    symbols: [
      { tex: "n, n_0", key: "governor_n0", unit: "1/min" },
      { tex: "u", key: "governor_u" },
      { tex: "L", key: "governor_L" },
      { tex: "t", key: "governor_time", unit: "s" },
      { tex: "S", key: "governor_S", unit: "s" },
    ],
  },
});
