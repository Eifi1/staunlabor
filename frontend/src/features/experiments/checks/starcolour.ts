import { exhibitChecks } from "../check-types";
import cases from "./starcolour.json";

const TEMPERATURE = { tex: "T", key: "starcolour_T", unit: "K" };
const SUN = { tex: String.raw`T_\odot`, key: "starcolour_Tsun", unit: "K" };
const INDEX = { tex: "c", key: "starcolour_c" };
const THERMOMETER = {
  tex: String.raw`\begin{aligned} \frac{T}{4600\ \text{K}} ={}& \frac{1}{0.92\,c + 1.7} \\ &+ \frac{1}{0.92\,c + 0.62} \end{aligned}`,
  symbols: [TEMPERATURE, INDEX],
};
const LIGHT = {
  tex: String.raw`\frac{L}{L_\odot} = \left(\frac{R}{R_\odot}\right)^2 \left(\frac{T}{T_\odot}\right)^4`,
  symbols: [
    { tex: String.raw`L, L_\odot`, key: "starcolour_L", unit: "W" },
    { tex: String.raw`R, R_\odot`, key: "starcolour_R", unit: "m" },
    TEMPERATURE,
    SUN,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  thermometer: THERMOMETER,
  index: THERMOMETER,
  sirius: LIGHT,
  dwarf: LIGHT,
  wien: {
    tex: String.raw`\lambda = \frac{b}{T}, \quad b = 2898\ \text{µm·K}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "starcolour_lambda", unit: "nm" },
      { tex: "b", key: "starcolour_b", unit: "µm·K" },
      TEMPERATURE,
    ],
  },
  surface: {
    tex: String.raw`\frac{M}{M_\odot} = \left(\frac{T}{T_\odot}\right)^4`,
    symbols: [{ tex: String.raw`M, M_\odot`, key: "starcolour_M", unit: "W/m²" }, TEMPERATURE, SUN],
  },
});
