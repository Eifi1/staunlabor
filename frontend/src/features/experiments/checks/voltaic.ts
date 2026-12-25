import { exhibitChecks } from "../check-types";
import cases from "./voltaic.json";

export const CHECKS = exhibitChecks(cases, {
  daniell: {
    tex: String.raw`E = E^\circ_{\mathrm{Cu}} - E^\circ_{\mathrm{Zn}} = 0.340\,\mathrm{V} + 0.7618\,\mathrm{V} = 1.1018\,\mathrm{V}`,
    symbols: [
      { tex: "E", key: "voltaic_Etab", unit: "V" },
      { tex: String.raw`E^\circ_{\mathrm{Cu}}, E^\circ_{\mathrm{Zn}}`, key: "voltaic_E0", unit: "V" },
    ],
  },
  loaded: {
    tex: String.raw`U = E\,\frac{R}{R + r}, \qquad r = R\left(\frac{0.9\,\mathrm{V}}{0.33\,\mathrm{V}} - 1\right) = 1727\,\Omega`,
    symbols: [
      { tex: "U", key: "voltaic_U", unit: "V" },
      { tex: "E", key: "voltaic_E", unit: "V" },
      { tex: "R", key: "voltaic_R", unit: "Ω" },
      { tex: "r", key: "voltaic_r", unit: "Ω" },
    ],
  },
  slope: {
    tex: String.raw`\frac{\Delta E}{\Delta \ln [\mathrm{Zn^{2+}}]} = -\frac{R_g T}{2F} = -0.0127\,\mathrm{V}`,
    symbols: [
      { tex: "E", key: "voltaic_E", unit: "V" },
      { tex: String.raw`[\mathrm{Zn^{2+}}]`, key: "voltaic_Zn", unit: "mol/L" },
      { tex: "R_g", key: "voltaic_Rg", unit: "J/(mol·K)" },
      { tex: "T", key: "voltaic_T", unit: "K" },
      { tex: "F", key: "voltaic_F", unit: "C/mol" },
    ],
  },
  three: {
    tex: String.raw`I = \frac{3E - U_D}{3r} = \frac{2.742\,\mathrm{V} - 1.7\,\mathrm{V}}{5181\,\Omega}`,
    symbols: [
      { tex: "I", key: "voltaic_I", unit: "A" },
      { tex: "E", key: "voltaic_E", unit: "V" },
      { tex: "U_D", key: "voltaic_UD", unit: "V" },
      { tex: "r", key: "voltaic_r", unit: "Ω" },
    ],
  },
  zinc: {
    tex: String.raw`m = \frac{I\,t\,M}{2F}`,
    symbols: [
      { tex: "m", key: "voltaic_m", unit: "g" },
      { tex: "I", key: "voltaic_I", unit: "A" },
      { tex: "t", key: "voltaic_t", unit: "s" },
      { tex: "M", key: "voltaic_M", unit: "g/mol" },
      { tex: "F", key: "voltaic_F", unit: "C/mol" },
    ],
  },
  bulb: {
    tex: String.raw`N = \left\lceil \frac{P}{E^2/(4r)} \right\rceil = \left\lceil \frac{1.19\,\mathrm{W}}{0.1209\,\mathrm{mW}} \right\rceil`,
    symbols: [
      { tex: "N", key: "voltaic_N" },
      { tex: "P", key: "voltaic_P", unit: "W" },
      { tex: "E", key: "voltaic_E", unit: "V" },
      { tex: "r", key: "voltaic_r", unit: "Ω" },
    ],
  },
});
