import { exhibitChecks } from "../check-types";
import cases from "./arcs.json";
import { G, THETA } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  range: {
    tex: String.raw`d = \frac{v^2 \sin 2\theta}{g}, \quad v = \sqrt{2 g h}, \qquad h = 1\ \text{m}, \quad \theta = 45^\circ`,
    symbols: [
      { tex: "d", key: "arcs_d", unit: "m" },
      { tex: "v", key: "arcs_v", unit: "m/s" },
      THETA,
      G,
      { tex: "h", key: "arcs_h", unit: "m" },
    ],
  },
  thicker: {
    tex: String.raw`\frac{r}{a} = \left(1 + \frac{2 g z}{U_0^2}\right)^{-1/4}, \quad z = -\frac{U_0^2 \sin^2\theta}{2g}, \qquad \theta = 45^\circ`,
    symbols: [
      { tex: "r", key: "arcs_r", unit: "m" },
      { tex: "a", key: "arcs_a", unit: "m" },
      { tex: "z", key: "arcs_z", unit: "m" },
      { tex: "U_0", key: "arcs_U0", unit: "m/s" },
      THETA,
      G,
    ],
  },
  sag: {
    tex: String.raw`(\bar x, \bar y) = \frac{1}{N}\sum_{k=1}^{N} \big(x(t_k), y(t_k)\big), \quad y(t) = v_0 t \sin\theta - \tfrac12 g t^2, \qquad s = y_\text{arc}(\bar x) - \bar y \approx \frac{g\,\Delta t^2}{24}, \quad N = 10\,000, \ \Delta t = 0.1\ \text{s}`,
    symbols: [
      { tex: String.raw`\bar x, \bar y`, key: "arcs_mean", unit: "m" },
      { tex: "N", key: "arcs_N" },
      { tex: "t_k", key: "arcs_tk", unit: "s" },
      { tex: "v_0", key: "arcs_v", unit: "m/s" },
      { tex: "s", key: "arcs_sag", unit: "m" },
      { tex: String.raw`\Delta t`, key: "arcs_dt", unit: "s" },
      THETA,
      G,
    ],
  },
  wavelength: {
    tex: String.raw`\omega^2 = \frac{\sigma k}{\rho a^2}\,\frac{I_1(ka)}{I_0(ka)}\,\left(1 - k^2 a^2\right), \qquad \lambda_\text{max} = \frac{2\pi}{k_\text{max}} \approx 9.02\,a, \quad a = 4\ \text{mm}`,
    symbols: [
      { tex: String.raw`\omega`, key: "arcs_omega", unit: "1/s" },
      { tex: String.raw`\sigma`, key: "arcs_sigma", unit: "N/m" },
      { tex: "k", key: "arcs_k", unit: "1/m" },
      { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
      { tex: "a", key: "arcs_a", unit: "m" },
      { tex: "I_0, I_1", key: "arcs_bessel" },
      { tex: String.raw`\lambda_\text{max}`, key: "arcs_lambda", unit: "m" },
    ],
  },
  breakup: {
    tex: String.raw`\frac{L}{D} = \ln\frac{D}{2\delta_0}\,\mathrm{We}^{1/2}\,(1 + 3Z), \quad \delta_0 = \sqrt{\frac{k_B T}{\sqrt{8}\,\pi^2 \gamma}}, \quad \mathrm{We} = \frac{\rho D V^2}{\gamma}, \quad Z = \frac{\mu}{\sqrt{2 \rho R \gamma}}`,
    symbols: [
      { tex: "L", key: "arcs_L", unit: "m" },
      { tex: "D = 2R", key: "arcs_D", unit: "m" },
      { tex: String.raw`\delta_0`, key: "arcs_delta0", unit: "m" },
      { tex: String.raw`\mathrm{We}`, key: "arcs_We" },
      { tex: "Z", key: "arcs_Z" },
      { tex: "k_B T", key: "arcs_kT", unit: "J" },
      { tex: String.raw`\gamma`, key: "arcs_sigma", unit: "N/m" },
      { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
      { tex: "V", key: "arcs_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "arcs_mu", unit: "Pa·s" },
    ],
  },
  growth: {
    tex: String.raw`t_\text{B} = 2.91\,\sqrt{\frac{\rho R_0^3}{\sigma}}, \quad R_0 = 5\ \text{mm}; \qquad t_e = \sqrt{\frac{\rho D^3}{\sigma}}\,(1 + 3Z), \quad D = 1\ \text{cm}`,
    symbols: [
      { tex: String.raw`t_\text{B}`, key: "arcs_tB", unit: "s" },
      { tex: "t_e", key: "arcs_te", unit: "s" },
      { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
      { tex: "R_0", key: "arcs_R0", unit: "m" },
      { tex: String.raw`\sigma`, key: "arcs_sigma", unit: "N/m" },
      { tex: "D", key: "arcs_D", unit: "m" },
      { tex: "Z", key: "arcs_Z" },
    ],
  },
});
