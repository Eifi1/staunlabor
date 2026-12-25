import { exhibitChecks } from "../check-types";
import cases from "./oceanacid.json";

const pH = [{ tex: String.raw`\mathrm{pH}`, key: "oceanacid_pH" }];
const omega = [{ tex: String.raw`\Omega`, key: "oceanacid_Omega" }];

export const CHECKS = exhibitChecks(cases, {
  surface: { tex: String.raw`\mathrm{pH} = 8.07 \pm 0.02`, symbols: pH },
  before: { tex: String.raw`\mathrm{pH} = 8.17`, symbols: pH },
  gas: {
    tex: String.raw`\begin{aligned} [\mathrm{CO_2^*}] &= e^{-3.5617} \cdot 10^{-3} \\ &= 28.4 \cdot 10^{-6} \end{aligned}`,
    symbols: [{ tex: String.raw`[\mathrm{CO_2^*}]`, key: "oceanacid_CO2", unit: "mol/kg" }],
  },
  needed: {
    tex: String.raw`\begin{aligned} [\mathrm{CO_3^{2-}}] &= \frac{K_\mathrm{sp}}{[\mathrm{Ca^{2+}}]} \\ &= \frac{6.48 \cdot 10^{-7}}{0.01028} \\ &= 63.1 \cdot 10^{-6} \end{aligned}`,
    symbols: [
      { tex: String.raw`[\mathrm{CO_3^{2-}}]`, key: "oceanacid_CO3", unit: "mol/kg" },
      { tex: String.raw`K_\mathrm{sp}`, key: "oceanacid_Ksp", unit: "(mol/kg)²" },
      { tex: String.raw`[\mathrm{Ca^{2+}}]`, key: "oceanacid_Ca", unit: "mol/kg" },
    ],
  },
  cold: { tex: String.raw`\Omega \approx 1.4`, symbols: omega },
  onset: {
    tex: String.raw`\Omega(p_1) = 1, \qquad p_1 = 511\ \text{ppm}`,
    symbols: [...omega, { tex: "p_1", key: "oceanacid_p1", unit: "ppm" }],
  },
});
