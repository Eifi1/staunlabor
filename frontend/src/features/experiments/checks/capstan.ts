import { exhibitChecks } from "../check-types";
import cases from "./capstan.json";

export const CHECKS = exhibitChecks(cases, {
  euler_table: {
    tex: String.raw`Q = P\,e^{-\lambda\gamma}, \qquad \gamma = 4\tfrac{1}{2} \cdot 2\pi = 9\pi, \quad \lambda = \tfrac{1}{3}`,
    symbols: [
      { tex: "Q", key: "capstan_Q", unit: "N" },
      { tex: "P", key: "capstan_P", unit: "N" },
      { tex: String.raw`\lambda`, key: "capstan_lambda" },
      { tex: String.raw`\gamma`, key: "capstan_gamma", unit: "rad" },
    ],
  },
  euler_half: {
    tex: String.raw`Q_{\max} = P\,e^{\lambda\gamma}, \qquad \gamma = \pi, \quad \lambda = \tfrac{1}{3}`,
    symbols: [
      { tex: String.raw`Q_{\max}`, key: "capstan_Qmax", unit: "N" },
      { tex: "P", key: "capstan_P", unit: "N" },
      { tex: String.raw`\lambda`, key: "capstan_lambda" },
      { tex: String.raw`\gamma`, key: "capstan_gamma", unit: "rad" },
    ],
  },
  bollard: {
    tex: String.raw`\frac{F_h}{F_z} = e^{-\mu_H\,\alpha}, \qquad \alpha = 6\pi`,
    symbols: [
      { tex: "F_h, F_z", key: "capstan_Fhz", unit: "N" },
      { tex: String.raw`\mu_H`, key: "capstan_muH" },
      { tex: String.raw`\alpha`, key: "capstan_alpha", unit: "rad" },
    ],
  },
  samson: {
    tex: String.raw`\frac{T_1}{T_2} = e^{\mu\theta}, \qquad \theta = 8 \cdot 2\pi`,
    symbols: [
      { tex: "T_1, T_2", key: "capstan_T12", unit: "N" },
      { tex: String.raw`\mu`, key: "capstan_mu" },
      { tex: String.raw`\theta`, key: "capstan_theta", unit: "rad" },
    ],
  },
  nimitz: {
    tex: String.raw`\frac{T_\text{load}}{T_\text{hold}} = e^{\mu\varphi}, \qquad \varphi = 5 \cdot 2\pi`,
    symbols: [
      { tex: String.raw`T_\text{load}, T_\text{hold}`, key: "capstan_Tlh", unit: "N" },
      { tex: String.raw`\mu`, key: "capstan_mu" },
      { tex: String.raw`\varphi`, key: "capstan_phi", unit: "rad" },
    ],
  },
  catch: {
    tex: String.raw`\frac{T_L\,e^{-\mu_k\varphi}}{T_L\,e^{-\mu_s\varphi}} = e^{(\mu_s - \mu_k)\,\varphi}, \qquad \varphi = 3 \cdot 2\pi`,
    symbols: [
      { tex: String.raw`\mu_s, \mu_k`, key: "capstan_musk" },
      { tex: String.raw`\varphi`, key: "capstan_phi", unit: "rad" },
    ],
  },
});
