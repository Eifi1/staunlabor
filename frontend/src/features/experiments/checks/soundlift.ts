import { exhibitChecks } from "../check-types";
import cases from "./soundlift.json";

export const CHECKS = exhibitChecks(cases, {
  burst: {
    tex: String.raw`\mathrm{Ba}_\text{cr} = \frac{A^2 R_s}{\sigma\rho c^2} \approx 2.6 \ldots 3.6`,
    symbols: [
      { tex: String.raw`\mathrm{Ba}_\text{cr}`, key: "soundlift_Bacr" },
      { tex: "A", key: "soundlift_A", unit: "Pa" },
      { tex: "R_s", key: "soundlift_Rs", unit: "m" },
      { tex: String.raw`\sigma`, key: "soundlift_sigma", unit: "N/m" },
      { tex: String.raw`\rho`, key: "soundlift_rho", unit: "kg/m³" },
      { tex: "c", key: "soundlift_c", unit: "m/s" },
    ],
  },
  wide: {
    tex: String.raw`R^*_\text{cr} = \frac{R}{R_s} \approx 1.4 \ldots 1.5`,
    symbols: [
      { tex: String.raw`R^*_\text{cr}`, key: "soundlift_Rstar" },
      { tex: "R", key: "soundlift_R", unit: "m" },
      { tex: "R_s", key: "soundlift_Rs", unit: "m" },
    ],
  },
  wind: {
    tex: String.raw`U = \frac{P_0}{\rho_a v_0}\,\frac{1}{\sqrt2}, \qquad \hat U = \sqrt2\,U`,
    symbols: [
      { tex: "U", key: "soundlift_U", unit: "m/s" },
      { tex: "P_0", key: "soundlift_A", unit: "Pa" },
      { tex: String.raw`\rho_a`, key: "soundlift_rho", unit: "kg/m³" },
      { tex: "v_0", key: "soundlift_c", unit: "m/s" },
      { tex: String.raw`\hat U`, key: "soundlift_Uhat", unit: "m/s" },
    ],
  },
  least: {
    tex: String.raw`\begin{aligned} p_0^\text{min} &= \sqrt{\frac{8\rho_0\rho_p c_0^2\,g}{5k}} \\ L &= 20\log_{10}\frac{p_0^\text{min}}{\sqrt2\cdot 20\,\text{µPa}} \end{aligned}`,
    symbols: [
      { tex: String.raw`p_0^\text{min}`, key: "soundlift_pmin", unit: "Pa" },
      { tex: String.raw`\rho_0`, key: "soundlift_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_p`, key: "soundlift_rhop", unit: "kg/m³" },
      { tex: "c_0", key: "soundlift_c", unit: "m/s" },
      { tex: "g", key: "soundlift_g", unit: "m/s²" },
      { tex: "k", key: "soundlift_k", unit: "1/m" },
      { tex: "L", key: "soundlift_L", unit: "dB" },
    ],
  },
  twice: {
    tex: String.raw`\frac{\mathrm{d}}{\mathrm{d}\chi}\left[s - \frac{\mathrm{Ba}}{12}\,(1 + \kappa)\right]_{\chi = 2} = 0`,
    symbols: [
      { tex: String.raw`\chi`, key: "soundlift_chi" },
      { tex: "s", key: "soundlift_s" },
      { tex: String.raw`\mathrm{Ba}`, key: "soundlift_Ba" },
      { tex: String.raw`\kappa`, key: "soundlift_kappa" },
    ],
  },
  half: {
    tex: String.raw`\begin{gathered} A_\text{cr} = \sqrt{\frac{\mathrm{Ba}_\text{cr}\,\sigma\rho c^2}{R_s}} \\ \Rightarrow\ \Delta L = 10\log_{10} 2 \end{gathered}`,
    symbols: [
      { tex: String.raw`A_\text{cr}`, key: "soundlift_Acr", unit: "Pa" },
      { tex: String.raw`\mathrm{Ba}_\text{cr}`, key: "soundlift_Bacr" },
      { tex: String.raw`\sigma`, key: "soundlift_sigma", unit: "N/m" },
      { tex: String.raw`\rho`, key: "soundlift_rho", unit: "kg/m³" },
      { tex: "c", key: "soundlift_c", unit: "m/s" },
      { tex: "R_s", key: "soundlift_Rs", unit: "m" },
      { tex: String.raw`\Delta L`, key: "soundlift_dL", unit: "dB" },
    ],
  },
});
