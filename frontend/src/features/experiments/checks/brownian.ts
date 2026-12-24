import { exhibitChecks } from "../check-types";
import cases from "./brownian.json";

export const CHECKS = exhibitChecks(cases, {
  viscosity: {
    tex: String.raw`\eta = A\,e^{B/(T - C)}`,
    symbols: [
      { tex: String.raw`\eta`, key: "brownian_eta", unit: "mPa·s" },
      { tex: "A", key: "brownian_a", unit: "mPa·s" },
      { tex: "B", key: "brownian_b", unit: "K" },
      { tex: "C", key: "brownian_c", unit: "K" },
      { tex: "T", key: "brownian_temperature", unit: "K" },
    ],
  },
  stokes_einstein: {
    tex: String.raw`D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`,
    symbols: [
      { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
      { tex: String.raw`k_\mathrm{B}`, key: "brownian_boltzmann", unit: "J/K" },
      { tex: "T", key: "brownian_temperature", unit: "K" },
      { tex: String.raw`\eta`, key: "brownian_eta", unit: "Pa·s" },
      { tex: "r", key: "brownian_radius", unit: "m" },
    ],
  },
  warm: {
    tex: String.raw`\frac{D_{70}}{D_{20}} = \frac{T_{70}}{T_{20}}\cdot\frac{\eta_{20}}{\eta_{70}}`,
    symbols: [
      { tex: String.raw`D_{70}, D_{20}`, key: "brownian_diffusion_at", unit: "µm²/s" },
      { tex: String.raw`T_{70}, T_{20}`, key: "brownian_temperature_at", unit: "K" },
      { tex: String.raw`\eta_{20}, \eta_{70}`, key: "brownian_eta_at", unit: "mPa·s" },
    ],
  },
  small: {
    tex: String.raw`\frac{D(r_1)}{D(r_2)} = \frac{r_2}{r_1} = 10`,
    symbols: [
      { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
      { tex: "r_1", key: "brownian_small", unit: "µm" },
      { tex: "r_2", key: "brownian_large", unit: "µm" },
    ],
  },
  run: {
    tex: String.raw`\overline{x^2} = \frac{1}{2N}\sum_{i=1}^{N}\left(x_i^2 + y_i^2\right) \approx 2\,D\,t, \qquad \sigma_{\overline{x^2}} = \frac{2\,D\,t}{\sqrt{N}}`,
    symbols: [
      { tex: String.raw`\overline{x^2}`, key: "brownian_measured", unit: "µm²" },
      { tex: "N", key: "brownian_droplets" },
      { tex: "x_i, y_i", key: "brownian_xy", unit: "µm" },
      { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
      { tex: "t", key: "brownian_time", unit: "s" },
      { tex: String.raw`\sigma_{\overline{x^2}}`, key: "brownian_error", unit: "µm²" },
    ],
  },
});
