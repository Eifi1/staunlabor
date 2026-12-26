import { exhibitChecks } from "../check-types";
import cases from "./creakingdoor.json";

const LIMIT = { tex: "v_c", key: "creakingdoor_vc", unit: "m/s" };
const REST = { tex: String.raw`\mu_s`, key: "creakingdoor_mus" };
const SLIDE = { tex: String.raw`\mu_k`, key: "creakingdoor_muk" };
const LOAD = { tex: "N", key: "creakingdoor_N", unit: "N" };
const DRAG = { tex: "c", key: "creakingdoor_c", unit: "kg/s" };

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`v_c = \frac{(\mu_s - \mu_k)\,N}{\sqrt{2\pi\,c\,\sqrt{k\,m}}}`,
    symbols: [
      LIMIT,
      REST,
      SLIDE,
      LOAD,
      DRAG,
      { tex: "k", key: "creakingdoor_k", unit: "N/m" },
      { tex: "m", key: "creakingdoor_m", unit: "kg" },
    ],
  },
  hold: {
    tex: String.raw`F = \mu_s\,N`,
    symbols: [{ tex: "F", key: "creakingdoor_F", unit: "N" }, REST, LOAD],
  },
  oiled: {
    tex: String.raw`\mu_s = \mu_k \;\Rightarrow\; n = 0`,
    symbols: [REST, SLIDE, { tex: "n", key: "creakingdoor_n" }],
  },
  least: {
    tex: String.raw`\frac{s\,N\,(\mu_s - \mu_k)}{w_0\,(1 + w^*/w_0)^2} = c`,
    symbols: [
      { tex: "w^*", key: "creakingdoor_wstar", unit: "m/s" },
      { tex: "s", key: "creakingdoor_s" },
      LOAD,
      REST,
      SLIDE,
      { tex: "w_0", key: "creakingdoor_w0", unit: "m/s" },
      DRAG,
    ],
  },
  pace: {
    tex: String.raw`\frac{\bar{u}}{D} \approx 1`,
    symbols: [
      { tex: String.raw`\bar{u}`, key: "creakingdoor_ubar" },
      { tex: "D", key: "creakingdoor_D" },
    ],
  },
});
