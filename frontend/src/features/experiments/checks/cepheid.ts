import { exhibitChecks } from "../check-types";
import cases from "./cepheid.json";

export const CHECKS = exhibitChecks(cases, {
  law: {
    tex: String.raw`\begin{aligned} M = {}&-2.43\,(\log_{10} P - 1) \\ &- 4.05 \end{aligned}`,
    symbols: [
      { tex: "M", key: "cepheid_M", unit: "mag" },
      { tex: "P", key: "cepheid_P", unit: "d" },
    ],
  },
  parallax: {
    tex: String.raw`d = \frac{1}{p}`,
    symbols: [
      { tex: "d", key: "cepheid_d", unit: "pc" },
      { tex: "p", key: "cepheid_p", unit: "″" },
    ],
  },
  andromeda: {
    tex: String.raw`d = 10^{(m - M)/5 + 1}`,
    symbols: [
      { tex: "d", key: "cepheid_d", unit: "pc" },
      { tex: "m", key: "cepheid_m", unit: "mag" },
      { tex: "M", key: "cepheid_M", unit: "mag" },
    ],
  },
  hubble: {
    tex: String.raw`d = 10^{\mu/5 + 1}, \qquad \mu = 22.2`,
    symbols: [
      { tex: "d", key: "cepheid_d", unit: "pc" },
      { tex: String.raw`\mu`, key: "cepheid_mu", unit: "mag" },
    ],
  },
  leavitt: {
    tex: String.raw`\Delta\log_{10} P = \frac{1}{|b|} \approx 0.48`,
    symbols: [
      { tex: String.raw`\Delta\log_{10} P`, key: "cepheid_dP" },
      { tex: "b", key: "cepheid_b", unit: "mag" },
    ],
  },
  kinds: {
    tex: String.raw`\frac{d_1}{d_2} = 10^{1.5/5} = 1.995`,
    symbols: [{ tex: "d_1, d_2", key: "cepheid_d12", unit: "pc" }],
  },
});
