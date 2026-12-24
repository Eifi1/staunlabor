import { exhibitChecks } from "../check-types";
import cases from "./atomclock.json";

export const CHECKS = exhibitChecks(cases, {
  toss: {
    tex: String.raw`T = 2\sqrt{\frac{2h}{g}}`,
    symbols: [
      { tex: "T", key: "atomclock_T", unit: "s" },
      { tex: "h", key: "atomclock_h", unit: "m" },
      { tex: "g", key: "atomclock_g", unit: "m/s²" },
    ],
  },
  width: {
    tex: String.raw`\Delta\nu \approx \frac{1}{2T}`,
    symbols: [
      { tex: String.raw`\Delta\nu`, key: "atomclock_width", unit: "Hz" },
      { tex: "T", key: "atomclock_T", unit: "s" },
    ],
  },
  one: {
    tex: String.raw`P_1 = \frac{\sin^2\!\left(\frac{\pi}{2}\sqrt{1 + (2\delta\tau)^2}\right)}{1 + (2\delta\tau)^2}`,
    symbols: [
      { tex: "P_1", key: "atomclock_P" },
      { tex: String.raw`\delta`, key: "atomclock_delta", unit: "Hz" },
      { tex: String.raw`\tau`, key: "atomclock_tau", unit: "s" },
    ],
  },
  two: {
    tex: String.raw`P_2 \approx \cos^2(\pi\,\delta\,T)`,
    symbols: [
      { tex: "P_2", key: "atomclock_P" },
      { tex: String.raw`\delta`, key: "atomclock_delta", unit: "Hz" },
      { tex: "T", key: "atomclock_T", unit: "s" },
    ],
  },
  chance: {
    tex: String.raw`\sigma = \frac{1}{\pi}\,\frac{\Delta\nu}{\nu_0}\sqrt{\frac{T_c}{t\,N}}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "atomclock_sigma" },
      { tex: String.raw`\Delta\nu`, key: "atomclock_width", unit: "Hz" },
      { tex: String.raw`\nu_0`, key: "atomclock_nu0", unit: "Hz" },
      { tex: "T_c", key: "atomclock_Tc", unit: "s" },
      { tex: "t", key: "atomclock_t", unit: "s" },
      { tex: "N", key: "atomclock_N" },
    ],
  },
  height: {
    tex: String.raw`\frac{\Delta\nu_h}{\nu_0} = \frac{g\,H}{c^2}`,
    symbols: [
      { tex: String.raw`\Delta\nu_h`, key: "atomclock_shift", unit: "Hz" },
      { tex: String.raw`\nu_0`, key: "atomclock_nu0", unit: "Hz" },
      { tex: "g", key: "atomclock_g", unit: "m/s²" },
      { tex: "H", key: "atomclock_H", unit: "m" },
      { tex: "c", key: "atomclock_c", unit: "m/s" },
    ],
  },
});
