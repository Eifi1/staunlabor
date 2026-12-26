import { exhibitChecks } from "../check-types";
import cases from "./coolroof.json";

const T = { tex: "T", key: "coolroof_T", unit: "K" };
const AIR = { tex: "T_a", key: "coolroof_Ta", unit: "K" };
const R = { tex: "R", key: "coolroof_R" };
const EMITS = { tex: String.raw`\varepsilon`, key: "coolroof_eps" };
const SKY = { tex: String.raw`\varepsilon_\text{sky}`, key: "coolroof_sky" };
const SUN = { tex: "G", key: "coolroof_G", unit: "W/m²" };
const AIR_HEAT = { tex: "h", key: "coolroof_h", unit: "W/(m²·K)" };
const SIGMA = { tex: String.raw`\sigma`, key: "coolroof_sigma", unit: "W/(m²·K⁴)" };
const POWER = { tex: "P", key: "coolroof_P", unit: "W/m²" };

const BALANCE = {
  tex: String.raw`\begin{gathered} (1-R)\,G + \varepsilon\,\varepsilon_\text{sky}\,\sigma T_a^4 \\ {} + h\,(T_a - T) = \varepsilon\,\sigma T^4 \end{gathered}`,
  symbols: [R, SUN, EMITS, SKY, SIGMA, AIR, AIR_HEAT, T],
};
const SPARE = {
  tex: String.raw`\begin{aligned} P = {} & \varepsilon\,(1-\varepsilon_\text{sky})\,\sigma T_a^4 \\ & {} - (1-R)\,G \end{aligned}`,
  symbols: [POWER, EMITS, SKY, SIGMA, AIR, R, SUN],
};

export const CHECKS = exhibitChecks(cases, {
  black: BALANCE,
  white: BALANCE,
  day: SPARE,
  night: SPARE,
  least: {
    tex: String.raw`R_\text{min} = 1 - \frac{\varepsilon\,(1-\varepsilon_\text{sky})\,\sigma T_a^4}{G}`,
    symbols: [{ tex: String.raw`R_\text{min}`, key: "coolroof_Rmin" }, EMITS, SKY, SIGMA, AIR, SUN],
  },
  window: {
    tex: String.raw`f = \frac{\pi}{\sigma T_a^4} \int_{8\,\text{µm}}^{13\,\text{µm}} B(\lambda, T_a)\,d\lambda`,
    symbols: [
      { tex: "f", key: "coolroof_f" },
      { tex: "B", key: "coolroof_B", unit: "W/(m²·sr·m)" },
      { tex: String.raw`\lambda`, key: "coolroof_lambda", unit: "m" },
      SIGMA,
      AIR,
    ],
  },
});
