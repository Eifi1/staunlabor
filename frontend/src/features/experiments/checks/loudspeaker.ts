import { exhibitChecks } from "../check-types";
import cases from "./loudspeaker.json";

export const CHECKS = exhibitChecks(cases, {
  box_tone: {
    tex: String.raw`f_\mathrm{c} = f_\mathrm{s}\sqrt{1 + \frac{V_\mathrm{as}}{V}}`,
    symbols: [
      { tex: String.raw`f_\mathrm{c}`, key: "loudspeaker_fc", unit: "Hz" },
      { tex: String.raw`f_\mathrm{s}`, key: "loudspeaker_fs", unit: "Hz" },
      { tex: String.raw`V_\mathrm{as}`, key: "loudspeaker_Vas", unit: "L" },
      { tex: "V", key: "loudspeaker_V", unit: "L" },
    ],
  },
  box_quality: {
    tex: String.raw`Q_\mathrm{tc} = Q_\mathrm{ts}\sqrt{1 + \frac{V_\mathrm{as}}{V}}`,
    symbols: [
      { tex: String.raw`Q_\mathrm{tc}`, key: "loudspeaker_Qtc" },
      { tex: String.raw`Q_\mathrm{ts}`, key: "loudspeaker_Qts" },
      { tex: String.raw`V_\mathrm{as}`, key: "loudspeaker_Vas", unit: "L" },
      { tex: "V", key: "loudspeaker_V", unit: "L" },
    ],
  },
  loudness: {
    tex: String.raw`\begin{gathered} L = 20 \lg \frac{p}{20\ \text{µPa}} \\ p = \frac{\rho\,S\,B l\,U}{2\pi\,r\,R_\mathrm{e}\,M} \end{gathered}`,
    symbols: [
      { tex: "L", key: "loudspeaker_L", unit: "dB" },
      { tex: "p", key: "loudspeaker_p", unit: "Pa" },
      { tex: String.raw`\rho`, key: "loudspeaker_rho", unit: "kg/m³" },
      { tex: "S", key: "loudspeaker_S", unit: "m²" },
      { tex: "B l", key: "loudspeaker_Bl", unit: "T·m" },
      { tex: "U", key: "loudspeaker_U", unit: "V" },
      { tex: "r", key: "loudspeaker_r", unit: "m" },
      { tex: String.raw`R_\mathrm{e}`, key: "loudspeaker_Re", unit: "Ω" },
      { tex: "M", key: "loudspeaker_M", unit: "kg" },
    ],
  },
  peak: {
    tex: String.raw`Z_\mathrm{max} = R_\mathrm{e}\left(1 + \frac{Q_\mathrm{ms}}{Q_\mathrm{es}}\right)`,
    symbols: [
      { tex: String.raw`Z_\mathrm{max}`, key: "loudspeaker_Z", unit: "Ω" },
      { tex: String.raw`R_\mathrm{e}`, key: "loudspeaker_Re", unit: "Ω" },
      { tex: String.raw`Q_\mathrm{ms}`, key: "loudspeaker_Qms" },
      { tex: String.raw`Q_\mathrm{es}`, key: "loudspeaker_Qes" },
    ],
  },
  share: {
    tex: String.raw`\eta_0 = \frac{4\pi^2 f_\mathrm{s}^3\,V_\mathrm{as}}{c^3\,Q_\mathrm{es}}`,
    symbols: [
      { tex: String.raw`\eta_0`, key: "loudspeaker_eta" },
      { tex: String.raw`f_\mathrm{s}`, key: "loudspeaker_fs", unit: "Hz" },
      { tex: String.raw`V_\mathrm{as}`, key: "loudspeaker_Vas", unit: "m³" },
      { tex: "c", key: "loudspeaker_c", unit: "m/s" },
      { tex: String.raw`Q_\mathrm{es}`, key: "loudspeaker_Qes" },
    ],
  },
  flat_box: {
    tex: String.raw`\begin{gathered} \frac{1}{Q_\mathrm{ts}} = \frac{1}{Q_\mathrm{ms}} + \frac{1}{Q_\mathrm{es}} \\ V = \frac{V_\mathrm{as}}{\frac{1}{2 Q_\mathrm{ts}^2} - 1} \end{gathered}`,
    symbols: [
      { tex: String.raw`Q_\mathrm{ts}`, key: "loudspeaker_Qts" },
      { tex: String.raw`Q_\mathrm{ms}`, key: "loudspeaker_Qms" },
      { tex: String.raw`Q_\mathrm{es}`, key: "loudspeaker_Qes" },
      { tex: "V", key: "loudspeaker_V", unit: "L" },
      { tex: String.raw`V_\mathrm{as}`, key: "loudspeaker_Vas", unit: "L" },
    ],
  },
});
