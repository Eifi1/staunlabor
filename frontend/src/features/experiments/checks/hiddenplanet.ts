import { exhibitChecks } from "../check-types";
import cases from "./hiddenplanet.json";

const REFLECTED = {
  tex: String.raw`C = \frac{p}{\pi} \left(\frac{r}{a}\right)^{2}`,
  symbols: [
    { tex: "C", key: "hiddenplanet_C" },
    { tex: "p", key: "hiddenplanet_p" },
    { tex: "r", key: "hiddenplanet_r", unit: "m" },
    { tex: "a", key: "hiddenplanet_a", unit: "m" },
  ],
};
const GLOWING = {
  tex: String.raw`C = \frac{B(T)}{B(T_\star)} \left(\frac{r}{R}\right)^{2}`,
  symbols: [
    { tex: "C", key: "hiddenplanet_C" },
    { tex: "B(T)", key: "hiddenplanet_B" },
    { tex: "T", key: "hiddenplanet_T", unit: "K" },
    { tex: String.raw`T_\star`, key: "hiddenplanet_Ts", unit: "K" },
    { tex: "r", key: "hiddenplanet_r", unit: "m" },
    { tex: "R", key: "hiddenplanet_R", unit: "m" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  earth: REFLECTED,
  jupiter: REFLECTED,
  warm: GLOWING,
  young: GLOWING,
  telescope: {
    tex: String.raw`D = \frac{3\,\lambda}{\theta}`,
    symbols: [
      { tex: "D", key: "hiddenplanet_D", unit: "m" },
      { tex: String.raw`\lambda`, key: "hiddenplanet_lambda", unit: "m" },
      { tex: String.raw`\theta`, key: "hiddenplanet_theta", unit: "rad" },
    ],
  },
  even: {
    tex: String.raw`h = \frac{N\,\lambda}{4} \sqrt{\frac{S}{\pi}}`,
    symbols: [
      { tex: "h", key: "hiddenplanet_h", unit: "nm" },
      { tex: "N", key: "hiddenplanet_N" },
      { tex: String.raw`\lambda`, key: "hiddenplanet_lambda", unit: "nm" },
      { tex: "S", key: "hiddenplanet_S" },
    ],
  },
});
