import { exhibitChecks } from "../check-types";
import cases from "./warmcity.json";

const B = { tex: "B", key: "warmcity_B", unit: "W/m²" };
const NET = { tex: "Q", key: "warmcity_Q", unit: "W/m²" };
const HEIGHT = { tex: "H", key: "warmcity_H", unit: "m" };
const WIDTH = { tex: "b", key: "warmcity_b", unit: "m" };
const MU = { tex: String.raw`\mu`, key: "warmcity_mu", unit: "J/(m²·K·√s)" };
const OMEGA = { tex: String.raw`\omega`, key: "warmcity_omega", unit: "1/s" };

const SHARE = { tex: String.raw`g = \frac{\sum B}{\sum Q}`, symbols: [{ tex: "g", key: "warmcity_g" }, B, NET] };

export const CHECKS = exhibitChecks(cases, {
  grass_day: SHARE,
  grass_night: SHARE,
  oke: {
    tex: String.raw`\Delta T_\text{max} = 7.45 + 3.97\,\ln\frac{H}{b}`,
    symbols: [{ tex: String.raw`\Delta T_\text{max}`, key: "warmcity_dTmax", unit: "°C" }, HEIGHT, WIDTH],
  },
  swing: {
    tex: String.raw`\Delta T = \frac{q}{\mu\,\sqrt{\omega}}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "warmcity_dT", unit: "K" },
      { tex: "q", key: "warmcity_q", unit: "W/m²" },
      MU,
      OMEGA,
    ],
  },
  lag: {
    tex: String.raw`t = \frac{\pi/4}{\omega} = \frac{P}{8}`,
    symbols: [{ tex: "t", key: "warmcity_t", unit: "h" }, OMEGA, { tex: "P", key: "warmcity_P", unit: "h" }],
  },
  sky: {
    tex: String.raw`\psi = \frac{b\,\psi_b + 2H\,\psi_H}{b + 2H}`,
    symbols: [
      { tex: String.raw`\psi`, key: "warmcity_psi" },
      { tex: String.raw`\psi_b`, key: "warmcity_psib" },
      { tex: String.raw`\psi_H`, key: "warmcity_psiH" },
      HEIGHT,
      WIDTH,
    ],
  },
});
