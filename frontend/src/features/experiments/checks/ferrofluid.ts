import { exhibitChecks } from "../check-types";
import cases from "./ferrofluid.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  wavelength: {
    tex: String.raw`k_c = \sqrt{\frac{\rho g}{\sigma}}, \qquad \lambda_c = \frac{2\pi}{k_c}`,
    symbols: [
      { tex: "k_c", key: "ferro_kc", unit: "1/mm" },
      { tex: String.raw`\lambda_c`, key: "ferro_lambda_c", unit: "mm" },
      { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
      G,
      { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
    ],
  },
  onset: {
    tex: String.raw`\begin{gathered} M(H) = M_S^*\left(\coth \gamma H - \frac{1}{\gamma H}\right), \quad \gamma = \frac{3\chi_0}{M_S^*}, \\ M_c^2 = \frac{2}{\mu_0}\left(1 + \frac{1}{r_0}\right)\sqrt{g\rho\sigma}, \quad r_0 = \frac{\sqrt{\mu_c\,\mu_t}}{\mu_0}, \quad B_c = \mu_0\,(H + M(H)) \end{gathered}`,
    symbols: [
      { tex: "M", key: "ferro_M", unit: "A/m" },
      { tex: "M_S^*", key: "ferro_MS", unit: "A/m" },
      { tex: String.raw`\chi_0`, key: "ferro_chi0" },
      { tex: "H", key: "ferro_H", unit: "A/m" },
      { tex: "M_c", key: "ferro_Mc", unit: "A/m" },
      { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
      { tex: "r_0", key: "ferro_r0" },
      { tex: String.raw`\mu_c, \mu_t`, key: "ferro_mu_ct", unit: "N/A²" },
      { tex: "B_c", key: "ferro_Bc", unit: "T" },
      { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
      G,
      { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
    ],
  },
  measured: {
    tex: String.raw`\frac{\left|B_{c,\text{page}} - B_{c,\text{exp}}\right|}{B_{c,\text{exp}}} \le 3\,\%`,
    symbols: [
      { tex: String.raw`B_{c,\text{page}}`, key: "ferro_Bc_page", unit: "mT" },
      { tex: String.raw`B_{c,\text{exp}}`, key: "ferro_Bc_exp", unit: "mT" },
    ],
  },
  line: {
    tex: String.raw`B_{c,\infty}^2 = \frac{2\mu_0\mu_r(\mu_r + 1)\sqrt{\rho\sigma g}}{(\mu_r - 1)^2}, \qquad M = (\mu_r - 1)\,H`,
    symbols: [
      { tex: String.raw`B_{c,\infty}`, key: "ferro_Bc", unit: "T" },
      { tex: String.raw`\mu_r`, key: "ferro_mur" },
      { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
      { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
      { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
      G,
      { tex: "M", key: "ferro_M", unit: "A/m" },
      { tex: "H", key: "ferro_H", unit: "A/m" },
    ],
  },
  growth: {
    tex: String.raw`\begin{gathered} \left(1 - \frac{i\omega}{2\nu q^2}\right)^2 + \frac{1}{4\rho\nu^2 q^4}\left[\rho g q + \sigma q^3 - \frac{(\mu_r - 1)^2}{(\mu_r + 1)\mu_0\mu_r} B^2 q^2\right] = \sqrt{1 - \frac{i\omega}{\nu q^2}}, \\ \omega = i\,s \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega`, key: "ferro_omega", unit: "1/s" },
      { tex: "s", key: "ferro_s", unit: "1/s" },
      { tex: String.raw`\nu`, key: "ferro_nu", unit: "m²/s" },
      { tex: "q", key: "ferro_q", unit: "1/m" },
      { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
      G,
      { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
      { tex: String.raw`\mu_r`, key: "ferro_mur" },
      { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
      { tex: "B", key: "ferro_B", unit: "T" },
    ],
  },
  water: {
    tex: String.raw`\lambda_m = 2\pi\sqrt{\frac{\sigma}{(\rho - \rho')\,g}}`,
    symbols: [
      { tex: String.raw`\lambda_m`, key: "ferro_lambda_m", unit: "m" },
      { tex: String.raw`\sigma`, key: "ferro_sigma_w", unit: "N/m" },
      { tex: String.raw`\rho`, key: "ferro_rho_w", unit: "kg/m³" },
      { tex: String.raw`\rho'`, key: "ferro_rho_air", unit: "kg/m³" },
      G,
    ],
  },
});
