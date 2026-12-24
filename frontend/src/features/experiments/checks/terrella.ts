import { exhibitChecks } from "../check-types";
import cases from "./terrella.json";

export const CHECKS = exhibitChecks(cases, {
  gyroradius: {
    tex: String.raw`r_c = \frac{\gamma\,m\,v}{|q|\,B}, \qquad \gamma = 1 + \frac{E_K}{m c^2}, \qquad v = c\,\sqrt{1 - \frac{1}{\gamma^2}}`,
    symbols: [
      { tex: "r_c", key: "terrella_rc", unit: "mm" },
      { tex: String.raw`\gamma`, key: "terrella_gamma" },
      { tex: "m", key: "terrella_m", unit: "kg" },
      { tex: "v", key: "terrella_v", unit: "m/s" },
      { tex: "q", key: "terrella_q", unit: "C" },
      { tex: "B", key: "terrella_B", unit: "T" },
      { tex: "E_K", key: "terrella_EK", unit: "eV" },
      { tex: "c", key: "terrella_c", unit: "m/s" },
    ],
  },
  dipole: {
    tex: String.raw`|\vec B| = \frac{\mu_0\,M}{4\pi\,a^3}\,\sqrt{4\cos^2\theta + \sin^2\theta} = B_0\,\sqrt{4\cos^2 40^\circ + \sin^2 40^\circ}`,
    symbols: [
      { tex: String.raw`\vec B`, key: "terrella_B", unit: "mT" },
      { tex: String.raw`\mu_0`, key: "terrella_mu0", unit: "T·m/A" },
      { tex: "M", key: "terrella_M", unit: "A·m²" },
      { tex: "a", key: "terrella_a", unit: "m" },
      { tex: String.raw`\theta`, key: "terrella_theta", unit: "°" },
      { tex: "B_0", key: "terrella_B0", unit: "mT" },
    ],
  },
  stormer: {
    tex: String.raw`C_{st} = \sqrt{\frac{M\,q\,\mu_0}{4\pi\,\gamma\,m\,v}}, \qquad M = \frac{4\pi\,a^3 B_0}{\mu_0}`,
    symbols: [
      { tex: "C_{st}", key: "terrella_Cst", unit: "cm" },
      { tex: "M", key: "terrella_M", unit: "A·m²" },
      { tex: "q", key: "terrella_q", unit: "C" },
      { tex: String.raw`\mu_0`, key: "terrella_mu0", unit: "T·m/A" },
      { tex: String.raw`\gamma`, key: "terrella_gamma" },
      { tex: "m", key: "terrella_m", unit: "kg" },
      { tex: "v", key: "terrella_v", unit: "m/s" },
      { tex: "a", key: "terrella_a", unit: "m" },
      { tex: "B_0", key: "terrella_B0", unit: "T" },
    ],
  },
  ring: {
    tex: String.raw`C_{st}\,\frac{\cos^2\lambda}{1 + \sqrt{1 + \cos^3\lambda}} = a \quad\Rightarrow\quad \lambda = 42.28^\circ`,
    symbols: [
      { tex: "C_{st}", key: "terrella_Cst", unit: "cm" },
      { tex: String.raw`\lambda`, key: "terrella_lambda", unit: "°" },
      { tex: "a", key: "terrella_a", unit: "cm" },
    ],
  },
  speed: {
    tex: String.raw`\frac{\vec v_{k+1/2} - \vec v_{k-1/2}}{\Delta t} = \frac{q}{m}\,\frac{\vec v_{k+1/2} + \vec v_{k-1/2}}{2} \times \vec B \quad\Rightarrow\quad |\vec v_{k+1/2}| = |\vec v_{k-1/2}|`,
    symbols: [
      { tex: String.raw`\vec v_{k\pm1/2}`, key: "terrella_vk", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "terrella_dt", unit: "s" },
      { tex: "q", key: "terrella_q", unit: "C" },
      { tex: "m", key: "terrella_m", unit: "kg" },
      { tex: String.raw`\vec B`, key: "terrella_B", unit: "T" },
    ],
  },
});
