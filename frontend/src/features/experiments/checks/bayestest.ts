import { exhibitChecks } from "../check-types";
import cases from "./bayestest.json";

const WORTH = { tex: "P", key: "bayestest_P" };
const SHARE = { tex: "h", key: "bayestest_h" };
const FOUND = { tex: "e", key: "bayestest_e" };
const PASSED = { tex: "z", key: "bayestest_z" };

export const CHECKS = exhibitChecks(cases, {
  asked: {
    tex: String.raw`\begin{gathered} P = \frac{h\,e}{h\,e + (1-h)(1-z)} \\ = \frac{0.001}{0.001 + 0.999 \cdot 0.05} \\ = 1.96\,\% \end{gathered}`,
    symbols: [WORTH, SHARE, FOUND, PASSED],
  },
  rare: {
    tex: String.raw`\begin{aligned} P &= \tfrac{0.003 \cdot 0.99}{0.003 \cdot 0.99\, +\, 0.997 \cdot 0.01} \\ &\approx 23\,\% \end{aligned}`,
    symbols: [WORTH],
  },
  even: {
    tex: String.raw`\begin{gathered} \frac{P}{1-P} = \frac{h}{1-h} \cdot \frac{e}{1-z} \\ = \frac{1}{99} \cdot \frac{99}{1} = 1 \end{gathered}`,
    symbols: [WORTH, SHARE, FOUND, PASSED],
  },
  quiet: {
    tex: String.raw`Q = \frac{1820}{1820 + 10} \approx 99.45\,\%`,
    symbols: [{ tex: "Q", key: "bayestest_Q" }],
  },
  twice: {
    tex: String.raw`\begin{gathered} P_2 = \frac{h\,e^2}{h\,e^2 + (1-h)(1-z)^2} \\ = \tfrac{0.003 \cdot 0.99^2}{0.003 \cdot 0.99^2\, +\, 0.997 \cdot 0.01^2} \\ = 96.72\,\% \end{gathered}`,
    symbols: [{ tex: "P_2", key: "bayestest_P2" }, SHARE, FOUND, PASSED],
  },
  spam: {
    tex: String.raw`\begin{aligned} P &= \frac{0.5 \cdot 0.92}{0.5 \cdot 0.92 + 0.5 \cdot 0.0116} \\ &= 98.75\,\% \end{aligned}`,
    symbols: [WORTH],
  },
});
