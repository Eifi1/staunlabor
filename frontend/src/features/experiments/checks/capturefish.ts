import { exhibitChecks } from "../check-types";
import cases from "./capturefish.json";

const ESTIMATE = { tex: String.raw`\hat N`, key: "capturefish_N" };

export const CHECKS = exhibitChecks(cases, {
  hares: {
    tex: String.raw`\hat N_\text{C} = \frac{949 \cdot 422}{168} - 1`,
    symbols: [{ tex: String.raw`\hat N_\text{C}`, key: "capturefish_NC" }],
  },
  turtles: {
    tex: String.raw`\begin{aligned} N_+ &= 19.5 + \frac{10.5 \cdot 5.5}{5.5}\,e^{1.96\,\sigma} \\ \sigma^2 &= \tfrac{1}{5.5} + \tfrac{1}{10.5} + \tfrac{1}{5.5} \\ &\quad + \tfrac{5.5}{10.5 \cdot 5.5} \end{aligned}`,
    symbols: [
      { tex: "N_+", key: "capturefish_Nplus" },
      { tex: String.raw`\sigma`, key: "capturefish_sigma" },
    ],
  },
  salamanders: {
    tex: String.raw`\hat N = \frac{552 \cdot 312}{200}`,
    symbols: [ESTIMATE],
  },
  thousand: {
    tex: String.raw`P = \frac{22}{500}`,
    symbols: [{ tex: "P", key: "capturefish_P", unit: "%" }],
  },
  lost: {
    tex: String.raw`\hat N = \frac{1000}{1 - 0.2}`,
    symbols: [ESTIMATE],
  },
  shy: {
    tex: String.raw`\hat N = 100 + \frac{1000 - 100}{0.5}`,
    symbols: [ESTIMATE],
  },
});
