import { exhibitChecks } from "../check-types";
import cases from "./solarstorm.json";

export const CHECKS = exhibitChecks(cases, {
  two_grounds: {
    tex: String.raw`\frac{E_2}{E_1} = \sqrt{\frac{\rho_2}{\rho_1}} = \sqrt2`,
    symbols: [
      { tex: String.raw`E_1,\ E_2`, key: "solarstorm_E12", unit: "V/km" },
      { tex: String.raw`\rho_1,\ \rho_2`, key: "solarstorm_rho12", unit: "Ω·m" },
    ],
  },
  in_time: {
    tex: String.raw`\begin{aligned} E(t) &= \sqrt{\frac{\rho}{\pi\mu_0}} \\ &\ \cdot \int_0^\infty \frac{\dot B(t-\tau)}{\sqrt\tau}\,\mathrm{d}\tau \end{aligned}`,
    symbols: [
      { tex: "E", key: "solarstorm_E", unit: "V/m" },
      { tex: "t", key: "solarstorm_t", unit: "s" },
      { tex: String.raw`\rho`, key: "solarstorm_rho", unit: "Ω·m" },
      { tex: String.raw`\mu_0`, key: "solarstorm_mu0", unit: "V·s/(A·m)" },
      { tex: String.raw`\dot B`, key: "solarstorm_Bdot", unit: "T/s" },
      { tex: String.raw`\tau`, key: "solarstorm_tau", unit: "s" },
    ],
  },
  depth: {
    tex: String.raw`\delta \approx 503\,\sqrt{\frac{\rho}{f}}`,
    symbols: [
      { tex: String.raw`\delta`, key: "solarstorm_delta", unit: "m" },
      { tex: String.raw`\rho`, key: "solarstorm_rho", unit: "Ω·m" },
      { tex: "f", key: "solarstorm_f", unit: "1/s" },
    ],
  },
  two_stations: {
    tex: String.raw`\begin{gathered} \mathbf{I} = (\mathbf{1} + \mathbf{Y}\mathbf{Z})^{-1}\,\mathbf{J} \\ J = \frac{E\,L}{R_\ell} \end{gathered}`,
    symbols: [
      { tex: String.raw`\mathbf{I}`, key: "solarstorm_I_vec", unit: "A" },
      { tex: String.raw`\mathbf{Y}`, key: "solarstorm_Y", unit: "1/Ω" },
      { tex: String.raw`\mathbf{Z}`, key: "solarstorm_Z", unit: "Ω" },
      { tex: String.raw`\mathbf{J},\ J`, key: "solarstorm_J", unit: "A" },
      { tex: "E", key: "solarstorm_E", unit: "V/km" },
      { tex: "L", key: "solarstorm_L", unit: "km" },
      { tex: String.raw`R_\ell`, key: "solarstorm_R_l", unit: "Ω" },
    ],
  },
  severe: {
    tex: String.raw`I_2 = I_1\,\frac{E_2}{E_1}`,
    symbols: [
      { tex: String.raw`I_1,\ I_2`, key: "solarstorm_I12", unit: "A" },
      { tex: String.raw`E_1,\ E_2`, key: "solarstorm_E12", unit: "V/km" },
    ],
  },
  halfway: {
    tex: String.raw`\begin{gathered} \frac{r\,L}{3} = 2R_\mathrm{s} \\ \frac{I}{3} = \frac12\cdot\frac{E}{r} \end{gathered}`,
    symbols: [
      { tex: "r", key: "solarstorm_r", unit: "Ω/km" },
      { tex: "L", key: "solarstorm_L", unit: "km" },
      { tex: String.raw`R_\mathrm{s}`, key: "solarstorm_R_s", unit: "Ω" },
      { tex: "I", key: "solarstorm_I", unit: "A" },
      { tex: "E", key: "solarstorm_E", unit: "V/km" },
    ],
  },
});
