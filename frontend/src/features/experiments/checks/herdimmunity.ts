import { exhibitChecks } from "../check-types";
import cases from "./herdimmunity.json";

const R0 = { tex: "R_0", key: "herdimmunity_R0" };
const ENOUGH = { tex: "p_c", key: "herdimmunity_pc" };
const VACCINATED = { tex: "v", key: "herdimmunity_v" };

export const CHECKS = exhibitChecks(cases, {
  measles: {
    tex: String.raw`p_c = 1 - \frac{1}{R_0} = 1 - \frac{1}{15}`,
    symbols: [ENOUGH, R0],
  },
  flu: {
    tex: String.raw`p_z = 1 - \frac{1}{R_p} = 1 - \frac{1}{1.3}`,
    symbols: [
      { tex: "p_z", key: "herdimmunity_extra" },
      { tex: "R_p", key: "herdimmunity_Rp" },
    ],
  },
  met: {
    tex: String.raw`R = R_0\,(1 - v) = 15 \cdot 0.05`,
    symbols: [{ tex: "R", key: "herdimmunity_R" }, R0, VACCINATED],
  },
  clusters: {
    tex: String.raw`\begin{aligned} p_c^* &= 1 - \frac{1}{R_0\,\varphi} \\ \varphi &= \frac{1.29}{0.75} \end{aligned}`,
    symbols: [{ tex: "p_c^*", key: "herdimmunity_pcs" }, R0, { tex: String.raw`\varphi`, key: "herdimmunity_phi" }],
  },
  wave: {
    tex: String.raw`r = 1 - e^{-R_0\,r}`,
    symbols: [{ tex: "r", key: "herdimmunity_r" }, R0],
  },
  who: {
    tex: String.raw`p_c = 1 - \frac{1}{R_0} = 1 - \frac{1}{18}`,
    symbols: [ENOUGH, R0],
  },
});
