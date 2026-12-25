import { exhibitChecks } from "../check-types";
import cases from "./matchstick.json";

const RISE = { tex: String.raw`\Delta T`, key: "matchstick_dT", unit: "K" };
const HEAT = { tex: "q", key: "matchstick_q", unit: "W/m²" };
const RADIUS = { tex: "r", key: "matchstick_r", unit: "m" };
const KAPPA = { tex: String.raw`\kappa`, key: "matchstick_kappa", unit: "W/(m·K)" };
const SPEED = { tex: "v", key: "matchstick_v", unit: "m/s" };
const SPREAD = { tex: "D", key: "matchstick_D", unit: "m²/s" };
const NEEDED = { tex: String.raw`\vartheta_z`, key: "matchstick_needed", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  oven: {
    tex: String.raw`\vartheta_z \approx 200\,^\circ\text{C}`,
    symbols: [NEEDED],
  },
  heat: {
    tex: String.raw`W_h = 14\ \text{cal}`,
    symbols: [{ tex: "W_h", key: "matchstick_Wh", unit: "J" }],
  },
  flash: {
    tex: String.raw`\Delta T = \frac{q\,r}{\kappa}\,\frac{1}{\sqrt{1 + \dfrac{\pi\,r\,v}{8\,D}}}`,
    symbols: [RISE, HEAT, RADIUS, KAPPA, SPEED, SPREAD],
  },
  heating: {
    tex: String.raw`\begin{gathered} \Delta T = q\,\sqrt{\frac{4\,t}{\pi\,\kappa\,\varrho\,c}} \\[4pt] t = \frac{2\,r}{v} \end{gathered}`,
    symbols: [
      RISE,
      HEAT,
      { tex: "t", key: "matchstick_t", unit: "s" },
      KAPPA,
      { tex: String.raw`\varrho`, key: "matchstick_rho", unit: "kg/m³" },
      { tex: "c", key: "matchstick_c", unit: "J/(kg·K)" },
      RADIUS,
      SPEED,
    ],
  },
  quick: {
    tex: String.raw`\Delta T(v) = \vartheta_z - \vartheta_0`,
    symbols: [RISE, SPEED, NEEDED, { tex: String.raw`\vartheta_0`, key: "matchstick_room", unit: "°C" }],
  },
  warm: {
    tex: String.raw`\Delta T_h = \frac{\mu\,F\,s}{m\,c}`,
    symbols: [
      { tex: String.raw`\Delta T_h`, key: "matchstick_dTh", unit: "K" },
      { tex: String.raw`\mu`, key: "matchstick_mu" },
      { tex: "F", key: "matchstick_F", unit: "N" },
      { tex: "s", key: "matchstick_s", unit: "m" },
      { tex: "m", key: "matchstick_m", unit: "kg" },
      { tex: "c", key: "matchstick_c", unit: "J/(kg·K)" },
    ],
  },
});
