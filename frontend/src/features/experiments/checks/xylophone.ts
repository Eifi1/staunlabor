import { exhibitChecks } from "../check-types";
import cases from "./xylophone.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  fundamental: {
    tex: String.raw`f_1 = \frac{\omega_1}{2\pi} = \frac{22.3733}{2\pi L^2}\sqrt{\frac{E\,I}{\mu}}, \qquad I = \frac{b\,t^3}{12}, \quad \mu = \rho\,b\,t`,
    symbols: [
      { tex: "f_1", key: "xylophone_f1", unit: "Hz" },
      { tex: "L", key: "xylophone_L", unit: "m" },
      { tex: "E", key: "xylophone_E", unit: "Pa" },
      { tex: "I", key: "xylophone_I", unit: "m⁴" },
      { tex: String.raw`\mu`, key: "xylophone_mu", unit: "kg/m" },
      { tex: "b", key: "xylophone_b", unit: "m" },
      { tex: "t", key: "xylophone_t", unit: "m" },
      { tex: String.raw`\rho`, key: "density", unit: "kg/m³" },
    ],
  },
  second: {
    tex: String.raw`\frac{f_2}{f_1} = \left(\frac{\beta_2 L}{\beta_1 L}\right)^2 = \left(\frac{2.49975}{1.50562}\right)^2`,
    symbols: [
      { tex: "f_n", key: "xylophone_fn", unit: "Hz" },
      { tex: String.raw`\beta_n L`, key: "xylophone_betaL" },
    ],
  },
  third: {
    tex: String.raw`\frac{f_3}{f_1} = \left(\frac{\beta_3 L}{\beta_1 L}\right)^2 = \left(\frac{3.50001}{1.50562}\right)^2`,
    symbols: [
      { tex: "f_n", key: "xylophone_fn", unit: "Hz" },
      { tex: String.raw`\beta_n L`, key: "xylophone_betaL" },
    ],
  },
  node: {
    tex: String.raw`\frac{x_1}{L} = 0.224`,
    symbols: [
      { tex: "x_1", key: "xylophone_x1", unit: "m" },
      { tex: "L", key: "xylophone_L", unit: "m" },
    ],
  },
  cut: {
    tex: String.raw`\frac{f_{\text{arch}}}{f_{\text{rect}}} = \frac{481.6\ \text{Hz}}{925.2\ \text{Hz}}, \qquad c = \frac{2\sqrt{2 R\,d' - d'^2}}{L} = \frac{2\sqrt{2 \cdot 500 \cdot 10 - 10^2}\ \text{mm}}{300\ \text{mm}}`,
    symbols: [
      { tex: String.raw`f_{\text{arch}}`, key: "xylophone_farch", unit: "Hz" },
      { tex: String.raw`f_{\text{rect}}`, key: "xylophone_frect", unit: "Hz" },
      { tex: "c", key: "xylophone_c" },
      { tex: "R", key: "xylophone_R", unit: "m" },
      { tex: "d'", key: "xylophone_dd", unit: "m" },
      { tex: "L", key: "xylophone_L", unit: "m" },
    ],
  },
  rolling: {
    tex: String.raw`v = \sqrt{2\,a\,s}, \qquad a = \frac{g\,\sin\theta}{1 + (r_g/r)^2}, \qquad \left(\frac{r_g}{r}\right)^2 = \frac{2}{5}`,
    symbols: [
      { tex: "v", key: "xylophone_v", unit: "m/s" },
      { tex: "a", key: "xylophone_a", unit: "m/s²" },
      { tex: "s", key: "xylophone_s", unit: "m" },
      G,
      { tex: String.raw`\theta`, key: "xylophone_theta", unit: "°" },
      { tex: "r_g/r", key: "xylophone_rg" },
    ],
  },
});
