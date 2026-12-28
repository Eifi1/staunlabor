import { exhibitChecks } from "../check-types";
import cases from "./paperplane.json";

const RATIO = { tex: "G", key: "paperplane_G" };
const ANGLE = { tex: String.raw`\alpha`, key: "paperplane_alpha", unit: "rad" };
const PLACE = { tex: "p", key: "paperplane_p" };
const SPEED = { tex: "v", key: "paperplane_v", unit: "m/s" };
const GRAVITY = { tex: "g", key: "paperplane_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  best: {
    tex: String.raw`G = \frac{c_A(\alpha)}{c_W(\alpha)}`,
    symbols: [RATIO, { tex: "c_A", key: "paperplane_cA" }, { tex: "c_W", key: "paperplane_cW" }, ANGLE],
  },
  edge: {
    tex: String.raw`p(0) \approx 0.3`,
    symbols: [PLACE],
  },
  quarter: {
    tex: String.raw`r = \frac{1}{2}\,\frac{m_K}{m_P + m_K}`,
    symbols: [
      { tex: "r", key: "paperplane_r" },
      { tex: "m_K", key: "paperplane_mK", unit: "g" },
      { tex: "m_P", key: "paperplane_mP", unit: "g" },
    ],
  },
  dive: {
    tex: String.raw`v = \sqrt{\frac{2\,m\,g}{\varrho\,A\,c_0}}`,
    symbols: [
      SPEED,
      { tex: "m", key: "paperplane_m", unit: "kg" },
      GRAVITY,
      { tex: String.raw`\varrho`, key: "paperplane_rho", unit: "kg/m³" },
      { tex: "A", key: "paperplane_A", unit: "m²" },
      { tex: "c_0", key: "paperplane_c0" },
    ],
  },
  slope: {
    tex: String.raw`\tan\gamma = \frac{1}{G}`,
    symbols: [{ tex: String.raw`\gamma`, key: "paperplane_gamma", unit: "°" }, RATIO],
  },
  wave: {
    tex: String.raw`T = \sqrt{2}\,\pi\,\frac{v}{g}`,
    symbols: [{ tex: "T", key: "paperplane_T", unit: "s" }, SPEED, GRAVITY],
  },
});
