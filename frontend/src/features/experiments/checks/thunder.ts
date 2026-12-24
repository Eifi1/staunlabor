import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./thunder.json";

/** How long an upright flash's thunder lasts, and the air that bends its sound. */
const THUNDER_LASTS: CheckSymbol[] = [
  { tex: String.raw`\Delta t`, key: "thunder_dt", unit: "s" },
  { tex: "D", key: "thunder_D", unit: "m" },
  { tex: "H", key: "thunder_H", unit: "m" },
  { tex: "c", key: "thunder_c", unit: "m/s" },
];
const THUNDER_AIR: CheckSymbol[] = [
  { tex: "T_0", key: "thunder_T0", unit: "K" },
  { tex: String.raw`\Gamma`, key: "thunder_Gamma", unit: "K/m" },
];

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`c = 331.3\,\sqrt{1 + \frac{\vartheta}{273.15}}, \qquad \vartheta = 20\,^\circ\text{C}`,
    symbols: [
      { tex: "c", key: "thunder_c", unit: "m/s" },
      { tex: String.raw`\vartheta`, key: "thunder_temp", unit: "°C" },
    ],
  },
  mile: {
    tex: String.raw`t = \frac{s}{c}, \qquad s = 1609\ \text{m}`,
    symbols: [
      { tex: "t", key: "thunder_t", unit: "s" },
      { tex: "s", key: "thunder_s", unit: "m" },
      { tex: "c", key: "thunder_c", unit: "m/s" },
    ],
  },
  bolt: {
    tex: String.raw`\Delta t = \frac{\sqrt{D^2 + H^2} - D}{c}, \qquad D = 3\ \text{km}, \quad H = 5\ \text{km}`,
    symbols: THUNDER_LASTS,
  },
  lowest: {
    tex: String.raw`h = \frac{D^2\,\Gamma}{4\,T_0} \approx \frac{D^2}{2R}, \qquad D = 3\ \text{km}, \quad R = 55\ \text{km}`,
    symbols: [
      { tex: "h", key: "thunder_h", unit: "m" },
      { tex: "D", key: "thunder_D", unit: "m" },
      { tex: "R", key: "thunder_R", unit: "m" },
      ...THUNDER_AIR,
    ],
  },
  silence: {
    tex: String.raw`l = \sqrt{\frac{4\,T_0\,H}{\Gamma}}, \qquad H = 5\ \text{km}`,
    symbols: [{ tex: "l", key: "thunder_l", unit: "m" }, { tex: "H", key: "thunder_H", unit: "m" }, ...THUNDER_AIR],
  },
  farther: {
    tex: String.raw`\Delta t = \frac{\sqrt{D^2 + H^2} - \sqrt{D^2 + h^2}}{c}, \quad h = \frac{D^2\,\Gamma}{4\,T_0}, \qquad D = 10\ \text{km}`,
    symbols: [...THUNDER_LASTS, { tex: "h", key: "thunder_h", unit: "m" }, ...THUNDER_AIR],
  },
});
