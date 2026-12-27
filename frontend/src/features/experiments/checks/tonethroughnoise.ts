import { exhibitChecks } from "../check-types";
import cases from "./tonethroughnoise.json";

const LIMIT = { tex: String.raw`L_{\max}`, key: "tonethroughnoise_Lmax", unit: "dB" };
const QUIET = { tex: "T", key: "tonethroughnoise_T", unit: "dB" };
const NOISE = { tex: "N", key: "tonethroughnoise_N", unit: "dB" };
const EDGES = { tex: String.raw`f_1,\ f_2`, key: "tonethroughnoise_edges", unit: "Hz" };
const PASSED = { tex: "B", key: "tonethroughnoise_B", unit: "Hz" };
const FILTER = { tex: "b", key: "tonethroughnoise_b", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  silence: {
    tex: String.raw`\begin{aligned} T &= 3.64 - 6.5\,e^{-0.6\,(1 - 3.3)^2} \\ &\quad + 0.001 = 3.37\ \text{dB} \end{aligned}`,
    symbols: [QUIET],
  },
  hirsh: {
    tex: String.raw`\begin{aligned} L_{\max} &= N - 10 \log_{10}\frac{f_2 - f_1}{1\ \text{Hz}} \\ &\quad + 74.2\ \text{dB} - 59.1\ \text{dB} \end{aligned}`,
    symbols: [LIMIT, NOISE, EDGES],
  },
  wide: {
    tex: String.raw`L_{\max} = N + 10 \log_{10}\frac{0.4\,b}{f_2 - f_1}`,
    symbols: [LIMIT, NOISE, FILTER, EDGES],
  },
  page: {
    tex: String.raw`\begin{aligned} 10^{L_{\max}/10} &= \frac{0.4\,B}{f_2 - f_1}\,10^{N/10} \\ &\quad + 10^{T/10} \end{aligned}`,
    symbols: [LIMIT, PASSED, EDGES, NOISE, QUIET],
  },
  above: {
    tex: String.raw`\begin{gathered} B = R(f_1) - R(f_2) \\[4pt] R(f) = \tfrac{b}{4}\,(2 + p\,g)\,e^{-p\,g} \end{gathered}`,
    symbols: [
      PASSED,
      { tex: "R(f)", key: "tonethroughnoise_R", unit: "Hz" },
      EDGES,
      FILTER,
      { tex: "p", key: "tonethroughnoise_p" },
      { tex: "g", key: "tonethroughnoise_g" },
    ],
  },
  louder: {
    tex: String.raw`\Delta = 10 \log_{10}(1 + 0.4)`,
    symbols: [{ tex: String.raw`\Delta`, key: "tonethroughnoise_Delta", unit: "dB" }],
  },
});
