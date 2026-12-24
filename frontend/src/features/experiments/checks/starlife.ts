import { exhibitChecks } from "../check-types";
import cases from "./starlife.json";

export const CHECKS = exhibitChecks(cases, {
  ten_suns: {
    tex: String.raw`\tau = 10^{10}\,\text{a} \cdot \frac{m}{1.4\,m^{3.5}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "starlife_tau", unit: "a" },
      { tex: "m", key: "starlife_m" },
    ],
  },
  sun_fuel: {
    tex: String.raw`\tau_\odot = \frac{0.1 \cdot 0.007\,M_\odot\,c^2}{L_\odot}`,
    symbols: [
      { tex: String.raw`\tau_\odot`, key: "starlife_tausun", unit: "s" },
      { tex: String.raw`M_\odot`, key: "starlife_Msun", unit: "kg" },
      { tex: "c", key: "starlife_c", unit: "m/s" },
      { tex: String.raw`L_\odot`, key: "starlife_Lsun", unit: "W" },
    ],
  },
  nine_suns: {
    tex: String.raw`\tau = 10^{10}\,\text{a} \cdot \frac{m}{1.4\,m^{3.5}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "starlife_tau", unit: "a" },
      { tex: "m", key: "starlife_m" },
    ],
  },
  sirius: {
    tex: String.raw`\frac{L}{L_\odot} = 1.4\,m^{3.5}`,
    symbols: [
      { tex: "L", key: "starlife_L", unit: "W" },
      { tex: String.raw`L_\odot`, key: "starlife_Lsun", unit: "W" },
      { tex: "m", key: "starlife_m" },
    ],
  },
  m67: {
    tex: String.raw`m_* = \left(\frac{10^{10}\,\text{a}}{t}\right)^{1/3}`,
    symbols: [
      { tex: "m_*", key: "starlife_mstar" },
      { tex: "t", key: "starlife_t", unit: "a" },
    ],
  },
  pleiades: {
    tex: String.raw`m_* = \left(\frac{10^{10}\,\text{a}}{1.4\,t}\right)^{1/2.5}`,
    symbols: [
      { tex: "m_*", key: "starlife_mstar" },
      { tex: "t", key: "starlife_t", unit: "a" },
    ],
  },
});
