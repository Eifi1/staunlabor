import { exhibitChecks } from "../check-types";
import cases from "./venusphases.json";

const RATIO = { tex: "a", key: "venusphases_a" };
const DISTANCE = { tex: "d", key: "venusphases_d" };
const TO_SUN = { tex: "s", key: "venusphases_s" };
const DISC = {
  tex: String.raw`\delta = \frac{2R}{d}`,
  symbols: [
    { tex: String.raw`\delta`, key: "venusphases_delta", unit: "″" },
    { tex: "R", key: "venusphases_R", unit: "km" },
    { tex: "d", key: "venusphases_dkm", unit: "km" },
  ],
};
const LIT = {
  tex: String.raw`\begin{gathered} k = \frac{1 + \cos i}{2} \\ \cos i = \frac{d^2 + s^2 - 1}{2\,d\,s} \end{gathered}`,
  symbols: [{ tex: "k", key: "venusphases_k" }, { tex: "i", key: "venusphases_i", unit: "°" }, DISTANCE, TO_SUN],
};

export const CHECKS = exhibitChecks(cases, {
  near: DISC,
  far: DISC,
  half: LIT,
  days: {
    tex: String.raw`\begin{gathered} d = \sqrt{a^2 + 3} - 2a \\ \cos\varphi = \frac{1 + a^2 - d^2}{2a} \\ t = \frac{\varphi}{360°}\,S \end{gathered}`,
    symbols: [
      DISTANCE,
      RATIO,
      { tex: String.raw`\varphi`, key: "venusphases_phi", unit: "°" },
      { tex: "t", key: "venusphases_t", unit: "d" },
      { tex: "S", key: "venusphases_S", unit: "d" },
    ],
  },
  lit: LIT,
  old: LIT,
});
