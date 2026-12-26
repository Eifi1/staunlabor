import { exhibitChecks } from "../check-types";
import cases from "./rectifier.json";

const CREST = { tex: String.raw`\hat U`, key: "rectifier_crest", unit: "V" };
const MEAN = { tex: String.raw`\bar U`, key: "rectifier_mean", unit: "V" };
const DROP = { tex: "U_D", key: "rectifier_UD", unit: "V" };
const VARIES = { tex: String.raw`\Delta U`, key: "rectifier_dU", unit: "V" };
const PACE = { tex: "f", key: "rectifier_f", unit: "Hz" };
const STORE = { tex: "C", key: "rectifier_C", unit: "F" };

export const CHECKS = exhibitChecks(cases, {
  four: { tex: String.raw`\bar U = \frac{2\,\hat U}{\pi}`, symbols: [MEAN, CREST] },
  one: { tex: String.raw`\bar U = \frac{\hat U}{\pi}`, symbols: [MEAN, CREST] },
  rule: {
    tex: String.raw`\Delta U \approx \frac{I}{2\,f\,C}`,
    symbols: [VARIES, { tex: "I", key: "rectifier_I", unit: "A" }, PACE, STORE],
  },
  crest: {
    tex: String.raw`U_m = \sqrt{2}\;U_S - 2\,U_D`,
    symbols: [{ tex: "U_m", key: "rectifier_Um", unit: "V" }, { tex: "U_S", key: "rectifier_US", unit: "V" }, DROP],
  },
  gaps: {
    tex: String.raw`g = \frac{2}{\pi}\,\arcsin\frac{2\,U_D}{\hat U}`,
    symbols: [{ tex: "g", key: "rectifier_g" }, DROP, CREST],
  },
  fast: {
    tex: String.raw`\begin{aligned} q &= 2\pi f R C, \quad v = \frac{2\,U_D}{\hat U} \\ -q\cos\alpha &= \sin\alpha - v \\ \sin\beta - v &= (\sin\alpha - v) \\ &\quad \cdot e^{-(\pi + \beta - \alpha)/q} \\ \Delta U &= \hat U\,(1 - \sin\beta) \end{aligned}`,
    symbols: [
      { tex: "q", key: "rectifier_q" },
      PACE,
      { tex: "R", key: "rectifier_R", unit: "Ω" },
      STORE,
      { tex: "v", key: "rectifier_v" },
      DROP,
      CREST,
      { tex: String.raw`\alpha`, key: "rectifier_alpha", unit: "rad" },
      { tex: String.raw`\beta`, key: "rectifier_beta", unit: "rad" },
      VARIES,
    ],
  },
});
