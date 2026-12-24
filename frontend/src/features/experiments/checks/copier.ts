import { exhibitChecks } from "../check-types";
import cases from "./copier.json";

export const CHECKS = exhibitChecks(cases, {
  thin: {
    tex: String.raw`V = \tfrac12 \cdot 700\,\mathrm{V}`,
    symbols: [{ tex: "V", key: "copier_V", unit: "V" }],
  },
  thick: {
    tex: String.raw`V = \tfrac12 \cdot 700\,\mathrm{V}`,
    symbols: [{ tex: "V", key: "copier_V", unit: "V" }],
  },
  yield: {
    tex: String.raw`\eta = \frac{C\,E}{e}\left|\frac{\mathrm{d}V}{\mathrm{d}X}\right|_0`,
    symbols: [
      { tex: String.raw`\eta`, key: "copier_eta" },
      { tex: "C", key: "copier_C", unit: "F/m²" },
      { tex: "E", key: "copier_E", unit: "J" },
      { tex: "e", key: "copier_e", unit: "C" },
      {
        tex: String.raw`\left|\frac{\mathrm{d}V}{\mathrm{d}X}\right|_0`,
        key: "copier_slope",
        unit: "V·m²/J",
      },
    ],
  },
  full: {
    tex: String.raw`\Delta V = q\,m\left(\frac{h}{2\,\varepsilon_0\varepsilon_t} + \frac{d}{\varepsilon_0\varepsilon_d}\right)`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "copier_dV", unit: "V" },
      { tex: "q", key: "copier_q", unit: "C/kg" },
      { tex: "m", key: "copier_m", unit: "kg/m²" },
      { tex: "h", key: "copier_h", unit: "m" },
      { tex: "d", key: "copier_d", unit: "m" },
      { tex: String.raw`\varepsilon_0`, key: "copier_eps0", unit: "F/m" },
      { tex: String.raw`\varepsilon_t`, key: "copier_epst" },
      { tex: String.raw`\varepsilon_d`, key: "copier_epsd" },
    ],
  },
  covered: {
    tex: String.raw`B = 1 - e^{-N\,\pi r^2}`,
    symbols: [
      { tex: "B", key: "copier_B" },
      { tex: "N", key: "copier_N", unit: "1/m²" },
      { tex: "r", key: "copier_r", unit: "m" },
    ],
  },
  pull: {
    tex: String.raw`F = \frac{Q^2}{4\pi\varepsilon_0\,(2r)^2}`,
    symbols: [
      { tex: "F", key: "copier_F", unit: "N" },
      { tex: "Q", key: "copier_Q", unit: "C" },
      { tex: "r", key: "copier_r", unit: "m" },
      { tex: String.raw`\varepsilon_0`, key: "copier_eps0", unit: "F/m" },
    ],
  },
});
