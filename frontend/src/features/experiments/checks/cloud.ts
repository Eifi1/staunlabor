import { exhibitChecks } from "../check-types";
import cases from "./cloud.json";

export const CHECKS = exhibitChecks(cases, {
  flux: {
    tex: String.raw`\bar N = I\,A\,t = 1\ \text{cm}^{-2}\,\text{min}^{-1} \cdot (20\ \text{cm})^2 \cdot 1\ \text{min}, \qquad \sigma_N = \sqrt{\bar N}`,
    symbols: [
      { tex: String.raw`\bar N`, key: "cloud_N" },
      { tex: "I", key: "cloud_I", unit: "1/(cm²·min)" },
      { tex: "A", key: "cloud_A", unit: "cm²" },
      { tex: "t", key: "cloud_t", unit: "min" },
      { tex: String.raw`\sigma_N`, key: "cloud_sigma" },
    ],
  },
  decay_length: {
    tex: String.raw`\lambda = \beta\gamma\,c\,\tau = \sqrt{\left(\frac{E}{mc^2}\right)^2 - 1}\; c\,\tau, \qquad E = 2.4\ \text{GeV}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "cloud_lambda", unit: "m" },
      { tex: "E", key: "cloud_E", unit: "MeV" },
      { tex: "mc^2", key: "cloud_m", unit: "MeV" },
      { tex: String.raw`\tau`, key: "cloud_tau", unit: "s" },
      { tex: "c", key: "cloud_c", unit: "m/s" },
    ],
  },
  dilation: {
    tex: String.raw`\frac{t}{\tau'} = \frac{\beta\gamma_0 - \beta\gamma_1}{\operatorname{arcosh}\gamma_0 - \operatorname{arcosh}\gamma_1}, \qquad \gamma = \frac{1}{\sqrt{1 - \beta^2}}, \quad \beta_0 = 0.9952,\ \beta_1 = 0.9889`,
    symbols: [
      { tex: "t", key: "cloud_lab", unit: "s" },
      { tex: String.raw`\tau'`, key: "cloud_proper", unit: "s" },
      { tex: String.raw`\gamma_0, \gamma_1`, key: "cloud_g01" },
      { tex: String.raw`\beta_0, \beta_1`, key: "cloud_b01" },
    ],
  },
  sea_level: {
    tex: String.raw`N_1 = N_0\,e^{-\tau'/\tau}, \qquad \tau' = \frac{L\,(\operatorname{arcosh}\gamma_0 - \operatorname{arcosh}\gamma_1)}{(\gamma_0 - \gamma_1)\,c}, \qquad N_0 = 563\ \text{h}^{-1},\ L = 1917\ \text{m}`,
    symbols: [
      { tex: "N_0, N_1", key: "cloud_N01", unit: "1/h" },
      { tex: String.raw`\tau'`, key: "cloud_proper", unit: "s" },
      { tex: String.raw`\tau`, key: "cloud_tau", unit: "s" },
      { tex: "L", key: "cloud_L", unit: "m" },
      { tex: String.raw`\gamma_0, \gamma_1`, key: "cloud_g01" },
    ],
  },
  alpha_range: {
    tex: String.raw`R_G = 0.325\ \text{cm}\cdot\left(\frac{E}{\text{MeV}}\right)^{3/2}, \qquad R_A = \frac{R_\rho}{\rho} = \frac{5.048\cdot 10^{-3}\ \text{g/cm}^2}{1.2250\cdot 10^{-3}\ \text{g/cm}^3}`,
    symbols: [
      { tex: "R_G", key: "cloud_RG", unit: "cm" },
      { tex: "R_A", key: "cloud_RA", unit: "cm" },
      { tex: "E", key: "cloud_Ea", unit: "MeV" },
      { tex: String.raw`R_\rho`, key: "cloud_Rrho", unit: "g/cm²" },
      { tex: String.raw`\rho`, key: "cloud_rho", unit: "g/cm³" },
    ],
  },
  latent_heat: {
    tex: String.raw`\frac{dp}{dT} = \frac{p\,L}{R\,T^2} \quad\Rightarrow\quad L = R\,T^2 \ln 10\,\frac{B}{(C + \vartheta)^2}, \qquad \vartheta = 25\ ^\circ\text{C}`,
    symbols: [
      { tex: "p", key: "cloud_p", unit: "Pa" },
      { tex: "T", key: "cloud_T", unit: "K" },
      { tex: "L", key: "cloud_Lv", unit: "J/mol" },
      { tex: "R", key: "cloud_gas", unit: "J/(mol·K)" },
      { tex: "B, C", key: "cloud_BC" },
      { tex: String.raw`\vartheta`, key: "cloud_theta", unit: "°C" },
    ],
  },
});
