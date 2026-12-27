import { exhibitChecks } from "../check-types";
import cases from "./highjump.json";

const G = { tex: "g", key: "highjump_g", unit: "m/s²" };
const V = { tex: "v", key: "highjump_v", unit: "m/s" };
const H = { tex: "H", key: "highjump_H", unit: "m" };
const HL = { tex: "h_L", key: "highjump_hL", unit: "m" };
const SHARE = { tex: "m_i", key: "highjump_mi" };

export const CHECKS = exhibitChecks(cases, {
  rise: {
    tex: String.raw`\begin{gathered} H - h_0 = \frac{v^2}{2\,g} \\ v = 4.62\ \text{m/s} \end{gathered}`,
    symbols: [H, { tex: "h_0", key: "highjump_h0", unit: "m" }, V, G],
  },
  standing: {
    tex: String.raw`\frac{h_S}{h} = \frac{1}{h}\sum_i m_i\,z_i`,
    symbols: [
      { tex: "h_S", key: "highjump_hS", unit: "m" },
      { tex: "h", key: "highjump_h", unit: "m" },
      SHARE,
      { tex: "z_i", key: "highjump_zi", unit: "m" },
    ],
  },
  hips: {
    tex: String.raw`d = z_H - \sum_i m_i\,z_i`,
    symbols: [
      { tex: "d", key: "highjump_d", unit: "m" },
      { tex: "z_H", key: "highjump_zH", unit: "m" },
      SHARE,
      { tex: "z_i", key: "highjump_zi", unit: "m" },
    ],
  },
  level: {
    tex: String.raw`\begin{gathered} h_L \approx H \\ H = h_0 + \frac{v^2}{2\,g} \\ h_0 = 1.35\ \text{m} \\ v = 4.37\ \text{m/s} \end{gathered}`,
    symbols: [HL, H, { tex: "h_0", key: "highjump_h0", unit: "m" }, V, G],
  },
  bow: {
    tex: String.raw`\begin{gathered} d = -\sum_i m_i\,z_i \\ z_{k+1} = z_k - l_k\,\sin(k\,\beta) \\ \beta = 25^\circ \end{gathered}`,
    symbols: [
      { tex: "d", key: "highjump_d", unit: "m" },
      SHARE,
      { tex: "z_i", key: "highjump_zih", unit: "m" },
      { tex: "z_k", key: "highjump_zk", unit: "m" },
      { tex: "l_k", key: "highjump_lk", unit: "m" },
      { tex: String.raw`\beta`, key: "highjump_beta", unit: "°" },
    ],
  },
  board: {
    tex: String.raw`\begin{gathered} u\,t + s\cos\omega t - r\sin\omega t = 0 \\ h_L = H + \min_s z \\ z = -s\sin\omega t - r\cos\omega t \\ \qquad {} - \tfrac12\,g\,t^2 \end{gathered}`,
    symbols: [
      HL,
      H,
      { tex: "z", key: "highjump_z", unit: "m" },
      { tex: "s", key: "highjump_s", unit: "m" },
      { tex: "r", key: "highjump_r", unit: "m" },
      { tex: "u", key: "highjump_u", unit: "m/s" },
      { tex: "t", key: "highjump_t", unit: "s" },
      { tex: String.raw`\omega`, key: "highjump_omega", unit: "rad/s" },
      G,
    ],
  },
});
