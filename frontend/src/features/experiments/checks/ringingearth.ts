import { exhibitChecks } from "../check-types";
import cases from "./ringingearth.json";

const PERIOD = { tex: "T", key: "ringingearth_T", unit: "s" };
const FREQUENCY = { tex: "f", key: "ringingearth_f", unit: "Hz" };
const QUALITY = { tex: "Q", key: "ringingearth_Q" };
const HALF = { tex: "t_{1/2}", key: "ringingearth_half", unit: "s" };
const SPACING = { tex: String.raw`\delta`, key: "ringingearth_delta", unit: "Hz" };
const FADING = { tex: String.raw`t_{1/2} = \frac{Q\,\ln 2}{\pi f}`, symbols: [HALF, QUALITY, FREQUENCY] };

export const CHECKS = exhibitChecks(cases, {
  slowest: { tex: String.raw`T = \frac{1}{f}`, symbols: [PERIOD, FREQUENCY] },
  breathing: { tex: String.raw`T = \frac{1}{f}`, symbols: [PERIOD, FREQUENCY] },
  half: FADING,
  long: FADING,
  turn: {
    tex: String.raw`T_U = \frac{1}{\delta}`,
    symbols: [{ tex: "T_U", key: "ringingearth_round", unit: "s" }, SPACING],
  },
  five: {
    tex: String.raw`\begin{aligned} u &= e^{-\pi f t/Q} \sum_{m=-2}^{2} a_m \cos\varphi_m \\[4pt] \varphi_m &= m\,(\lambda + 2\pi\,\delta\,t) \end{aligned}`,
    symbols: [
      { tex: "u", key: "ringingearth_u" },
      FREQUENCY,
      { tex: "t", key: "ringingearth_t", unit: "s" },
      QUALITY,
      { tex: "m", key: "ringingearth_m" },
      { tex: "a_m", key: "ringingearth_a" },
      { tex: String.raw`\varphi_m`, key: "ringingearth_phi" },
      { tex: String.raw`\lambda`, key: "ringingearth_lambda" },
      SPACING,
    ],
  },
});
