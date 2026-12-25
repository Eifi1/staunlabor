import { exhibitChecks } from "../check-types";
import cases from "./disc.json";

export const CHECKS = exhibitChecks(cases, {
  jupiter: {
    tex: String.raw`\begin{aligned} L_J &= m_J\sqrt{G M a\,(1 - e^2)} \\ \frac{L_J}{L} &= \frac{1.90 \cdot 10^{43}}{3.15 \cdot 10^{43}} = 60.3\,\% \end{aligned}`,
    symbols: [
      { tex: "L_J", key: "disc_LJ", unit: "kg·m²/s" },
      { tex: "L", key: "disc_L", unit: "kg·m²/s" },
      { tex: "m_J", key: "disc_mJ", unit: "kg" },
      { tex: "G M", key: "disc_GM", unit: "m³/s²" },
      { tex: "a", key: "disc_a", unit: "m" },
      { tex: "e", key: "disc_e" },
    ],
  },
  sun: {
    tex: String.raw`\frac{S}{L} = \frac{1.92 \cdot 10^{41}}{3.15 \cdot 10^{43}} = 0.61\,\%`,
    symbols: [
      { tex: "S", key: "disc_S", unit: "kg·m²/s" },
      { tex: "L", key: "disc_L", unit: "kg·m²/s" },
    ],
  },
  mercury: {
    tex: String.raw`\begin{aligned} \vec L &= \textstyle\sum_k \vec L_k \\ \cos i &= \frac{\vec L_M \cdot \vec L}{L_M\,L} \end{aligned}`,
    symbols: [
      { tex: String.raw`\vec L_k`, key: "disc_Lk", unit: "kg·m²/s" },
      { tex: String.raw`\vec L`, key: "disc_L", unit: "kg·m²/s" },
      { tex: String.raw`\vec L_M`, key: "disc_LM", unit: "kg·m²/s" },
      { tex: "i", key: "disc_i", unit: "°" },
    ],
  },
  round: {
    tex: String.raw`\begin{aligned} \sin\beta &= \frac{4\pi r^2 - 2 \cdot 2\pi r h}{4\pi r^2} = \frac{1}{2} \\ h &= r\,(1 - \sin\beta) \end{aligned}`,
    symbols: [
      { tex: "r", key: "disc_r", unit: "R" },
      { tex: "h", key: "disc_h", unit: "R" },
      { tex: String.raw`\beta`, key: "disc_beta", unit: "°" },
    ],
  },
  spin: {
    tex: String.raw`\begin{aligned} \ell &= (2p - 1)\,\langle \sqrt{r} \rangle\,\langle |\cos i| \rangle \\ &= 0.6 \cdot 0.893 \cdot \tfrac{1}{2} = 0.268 \end{aligned}`,
    symbols: [
      { tex: String.raw`\ell`, key: "disc_ell" },
      { tex: "p", key: "disc_p" },
      { tex: "r", key: "disc_r", unit: "R" },
      { tex: "i", key: "disc_i", unit: "°" },
    ],
  },
  meeting: {
    tex: String.raw`\begin{aligned} v' &= v \cos 45^\circ \\ \frac{r'}{r} &= \Bigl(\frac{v'}{v}\Bigr)^2 = \frac{1}{2} \end{aligned}`,
    symbols: [
      { tex: "v,\\ v'", key: "disc_v", unit: "m/s" },
      { tex: "r,\\ r'", key: "disc_rr", unit: "m" },
    ],
  },
});
