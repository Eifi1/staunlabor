import { exhibitChecks } from "../check-types";
import cases from "./inductor.json";

export const CHECKS = exhibitChecks(cases, {
  peak: {
    tex: String.raw`\varepsilon = N\,B\,A\,\omega\,\sin\omega t, \qquad \varepsilon_0 = N\,A\,B\,\omega`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "inductor_eps", unit: "V" },
      { tex: "N", key: "inductor_N" },
      { tex: "B", key: "inductor_B", unit: "T" },
      { tex: "A", key: "inductor_A", unit: "m²" },
      { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
      { tex: "t", key: "inductor_t", unit: "s" },
      { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
    ],
  },
  east_west: {
    tex: String.raw`B_\perp = \sqrt{X^2 + Z^2}, \qquad \varepsilon_0 = N\,A\,B_\perp\,\omega`,
    symbols: [
      { tex: String.raw`B_\perp`, key: "inductor_Bperp", unit: "T" },
      { tex: "X", key: "inductor_X", unit: "T" },
      { tex: "Z", key: "inductor_Z", unit: "T" },
      { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
      { tex: "N", key: "inductor_N" },
      { tex: "A", key: "inductor_A", unit: "m²" },
      { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
    ],
  },
  dip: {
    tex: String.raw`\varepsilon_0 = N\,A\,B\,\omega\,\lvert\sin(\delta - I)\rvert = 0 \iff \delta = I`,
    symbols: [
      { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
      { tex: "B", key: "inductor_Btotal", unit: "T" },
      { tex: String.raw`\delta`, key: "inductor_delta", unit: "°" },
      { tex: "I", key: "inductor_incl", unit: "°" },
    ],
  },
  needle: {
    tex: String.raw`\hat s = \frac{\omega_0^2\, I_0/I_\mathrm{fs}}{Z_m\,\omega}, \qquad Z_m = \sqrt{(2\omega_0\zeta)^2 + \frac{(\omega_0^2 - \omega^2)^2}{\omega^2}}`,
    symbols: [
      { tex: String.raw`\hat s`, key: "inductor_s" },
      { tex: String.raw`\omega_0`, key: "inductor_omega0", unit: "1/s" },
      { tex: "I_0", key: "inductor_I0", unit: "A" },
      { tex: String.raw`I_\mathrm{fs}`, key: "inductor_Ifs", unit: "A" },
      { tex: "Z_m", key: "inductor_Zm", unit: "1/s" },
      { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
      { tex: String.raw`\zeta`, key: "inductor_zeta" },
    ],
  },
  energy: {
    tex: String.raw`\vec\mu = N\,I\,A\,\hat n, \quad \vec\tau = \vec\mu \times \vec B, \qquad W = -\int \tau\,d\theta = \frac{U_0^2}{2R}\,T`,
    symbols: [
      { tex: String.raw`\vec\mu`, key: "inductor_mu", unit: "A·m²" },
      { tex: "I", key: "inductor_current", unit: "A" },
      { tex: String.raw`\hat n`, key: "inductor_n" },
      { tex: String.raw`\vec\tau`, key: "inductor_tau", unit: "N·m" },
      { tex: String.raw`\vec B`, key: "inductor_B", unit: "T" },
      { tex: "W", key: "inductor_W", unit: "J" },
      { tex: String.raw`\theta`, key: "inductor_theta", unit: "rad" },
      { tex: "U_0", key: "inductor_eps0", unit: "V" },
      { tex: "R", key: "inductor_R", unit: "Ω" },
      { tex: "T", key: "inductor_T", unit: "s" },
    ],
  },
});
