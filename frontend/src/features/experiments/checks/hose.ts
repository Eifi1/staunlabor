import { exhibitChecks } from "../check-types";
import cases from "./hose.json";

export const CHECKS = exhibitChecks(cases, {
  root: {
    tex: String.raw`\cosh\lambda\,\cos\lambda + 1 = 0, \qquad \lambda_1 = 0.596864\,\pi`,
    symbols: [{ tex: String.raw`\lambda`, key: "hose_lambda" }],
  },
  second: {
    tex: String.raw`\cosh\lambda\,\cos\lambda + 1 = 0, \qquad \lambda_2 = 1.49418\,\pi`,
    symbols: [{ tex: String.raw`\lambda`, key: "hose_lambda" }],
  },
  frequency: {
    tex: String.raw`\omega_1 = \frac{3.5160}{L^2}\sqrt{\frac{EI}{\mu}} \;\Rightarrow\; \omega_1\,L^2\sqrt{\frac{\mu}{EI}} = \lambda_1^2 = 3.5160`,
    symbols: [
      { tex: String.raw`\omega_1`, key: "hose_omega1", unit: "1/s" },
      { tex: "L", key: "hose_L", unit: "m" },
      { tex: "EI", key: "hose_EI", unit: "N·m²" },
      { tex: String.raw`\mu`, key: "hose_mu", unit: "kg/m" },
      { tex: String.raw`\lambda_1`, key: "hose_lambda" },
    ],
  },
  beck: {
    tex: String.raw`\beta = 0: \quad \eta'''' + u^2\,\eta'' + \ddot\eta = 0, \qquad p = \frac{P L^2}{EI} = u_\mathrm{cr}^2 \approx 20.05`,
    symbols: [
      { tex: String.raw`\beta`, key: "hose_beta" },
      { tex: String.raw`\eta`, key: "hose_eta" },
      { tex: "u", key: "hose_u" },
      { tex: "p", key: "hose_p" },
      { tex: "P", key: "hose_P", unit: "N" },
      { tex: "L", key: "hose_L", unit: "m" },
      { tex: "EI", key: "hose_EI", unit: "N·m²" },
      { tex: String.raw`u_\mathrm{cr}`, key: "hose_ucr" },
    ],
  },
  hanging: {
    tex: String.raw`\eta'''' + \left[u^2 - \gamma\,(1 - \xi)\right]\eta'' + 2\sqrt{\beta}\,u\,\dot\eta' + \gamma\,\eta' + \ddot\eta = 0, \qquad \beta = 0.142, \ \gamma = 18.9: \ u_\mathrm{cr}`,
    symbols: [
      { tex: String.raw`\eta`, key: "hose_eta" },
      { tex: String.raw`\xi`, key: "hose_xi" },
      { tex: "u", key: "hose_u" },
      { tex: String.raw`\beta`, key: "hose_beta" },
      { tex: String.raw`\gamma`, key: "hose_gamma" },
      { tex: String.raw`u_\mathrm{cr}`, key: "hose_ucr" },
    ],
  },
  thrust: {
    tex: String.raw`T = v\,\frac{dm}{dt}, \qquad v = U = \frac{Q}{A}, \quad \frac{dm}{dt} = \rho\,Q \;\Rightarrow\; T = \rho\,A\,U^2`,
    symbols: [
      { tex: "T", key: "hose_T", unit: "N" },
      { tex: "v", key: "hose_v", unit: "m/s" },
      { tex: String.raw`\frac{dm}{dt}`, key: "hose_dmdt", unit: "kg/s" },
      { tex: "U", key: "hose_U", unit: "m/s" },
      { tex: "Q", key: "hose_Q", unit: "m³/s" },
      { tex: "A", key: "hose_A", unit: "m²" },
      { tex: String.raw`\rho`, key: "hose_rho", unit: "kg/m³" },
    ],
  },
});
