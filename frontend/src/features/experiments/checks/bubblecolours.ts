import { exhibitChecks } from "../check-types";
import cases from "./bubblecolours.json";

export const CHECKS = exhibitChecks(cases, {
  bright: {
    tex: String.raw`\begin{gathered} 2 n h = \tfrac{1}{2}\lambda \\ n = 1.333, \quad \lambda = 550\ \text{nm} \end{gathered}`,
    symbols: [
      { tex: "h", key: "bubblecolours_h", unit: "nm" },
      { tex: "n", key: "bubblecolours_n" },
      { tex: String.raw`\lambda`, key: "bubblecolours_lambda", unit: "nm" },
    ],
  },
  white: {
    tex: String.raw`h = 3\tfrac{7}{8} \cdot 10^{-6} \cdot 25.4\ \text{mm}`,
    symbols: [{ tex: "h", key: "bubblecolours_h", unit: "nm" }],
  },
  violet: {
    tex: String.raw`h = 8\tfrac{3}{8} \cdot 10^{-6} \cdot 25.4\ \text{mm}`,
    symbols: [{ tex: "h", key: "bubblecolours_h", unit: "nm" }],
  },
  slant: {
    tex: String.raw`\frac{h_{75}}{h_0} = \frac{14\tfrac{1}{2}}{10}`,
    symbols: [
      { tex: "h_{75}", key: "bubblecolours_h75", unit: "nm" },
      { tex: "h_0", key: "bubblecolours_h0", unit: "nm" },
    ],
  },
  black: {
    tex: String.raw`\begin{aligned} R &= \Big| r - (1 - r^2)\,r\,e^{2i\varphi} \\ &\quad - (1 - r^2)\,r^3 e^{4i\varphi} - \dots \Big|^2 \\ r &= \frac{1 - n}{1 + n}, \quad \varphi = \frac{2\pi n h}{\lambda} \\ h &= 4\ \text{nm}, \quad \lambda = 550\ \text{nm} \end{aligned}`,
    symbols: [
      { tex: "R", key: "bubblecolours_R" },
      { tex: "r", key: "bubblecolours_r" },
      { tex: "n", key: "bubblecolours_n" },
      { tex: String.raw`\varphi`, key: "bubblecolours_phi", unit: "rad" },
      { tex: "h", key: "bubblecolours_h", unit: "nm" },
      { tex: String.raw`\lambda`, key: "bubblecolours_lambda", unit: "nm" },
    ],
  },
  halfway: {
    tex: String.raw`\begin{aligned} t &= 10\ \text{s} \cdot \left(\frac{1000\ \text{nm}}{h}\right)^{0.72} \\ &\quad \cdot 4^{1/2.5} \\ h &= 200\ \text{nm} \end{aligned}`,
    symbols: [
      { tex: "t", key: "bubblecolours_t", unit: "s" },
      { tex: "h", key: "bubblecolours_h", unit: "nm" },
    ],
  },
});
