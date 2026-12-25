import { exhibitChecks } from "../check-types";
import cases from "./wellwater.json";

export const CHECKS = exhibitChecks(cases, {
  exercise: {
    tex: String.raw`s = \frac{Q}{2\pi T}\,\ln\frac{R}{r}`,
    symbols: [
      { tex: "s", key: "wellwater_s", unit: "m" },
      { tex: "Q", key: "wellwater_Q", unit: "m³/s" },
      { tex: "T", key: "wellwater_T", unit: "m²/s" },
      { tex: "R", key: "wellwater_R", unit: "m" },
      { tex: "r", key: "wellwater_r", unit: "m" },
    ],
  },
  double: {
    tex: String.raw`\frac{s(2Q)}{s(Q)} = 2`,
    symbols: [
      { tex: "s", key: "wellwater_s", unit: "m" },
      { tex: "Q", key: "wellwater_Q", unit: "m³/s" },
    ],
  },
  hill: {
    tex: String.raw`\int_{-\infty}^{\infty} T\,\left.\frac{\partial s}{\partial x}\right|_{x=0} \mathrm{d}y = Q`,
    symbols: [
      { tex: "s", key: "wellwater_s", unit: "m" },
      { tex: "Q", key: "wellwater_Q", unit: "m³/s" },
      { tex: "T", key: "wellwater_T", unit: "m²/s" },
      { tex: "x", key: "wellwater_x", unit: "m" },
      { tex: "y", key: "wellwater_y", unit: "m" },
    ],
  },
  free: {
    tex: String.raw`\begin{gathered} Q_1 = \frac{2\pi T\,(h_1 - z_1) - Q_2\,\Lambda}{\ln(2x_1/r_w)} \\ Q_2 = \frac{2\pi T\,(h_2 - z_2) - Q_1\,\Lambda}{\ln(2x_2/r_w)} \\ \Lambda = \ln\frac{x_1 + x_2}{|x_1 - x_2|} \end{gathered}`,
    symbols: [
      { tex: "Q_1, Q_2", key: "wellwater_Q12", unit: "m³/s" },
      { tex: "T", key: "wellwater_T", unit: "m²/s" },
      { tex: "h_1, h_2", key: "wellwater_h12", unit: "m" },
      { tex: "z_1, z_2", key: "wellwater_z12", unit: "m" },
      { tex: "x_1, x_2", key: "wellwater_x12", unit: "m" },
      { tex: "r_w", key: "wellwater_rw", unit: "m" },
      { tex: String.raw`\Lambda`, key: "wellwater_Lambda" },
    ],
  },
  neighbour: {
    tex: String.raw`Q_1 = \frac{2\pi T\,(h_2 - z_2)}{\ln\dfrac{x_1 + x_2}{|x_1 - x_2|}}`,
    symbols: [
      { tex: "Q_1", key: "wellwater_Q1", unit: "m³/s" },
      { tex: "T", key: "wellwater_T", unit: "m²/s" },
      { tex: "h_2", key: "wellwater_h2", unit: "m" },
      { tex: "z_2", key: "wellwater_z2", unit: "m" },
      { tex: "x_1, x_2", key: "wellwater_x12", unit: "m" },
    ],
  },
  years: {
    tex: String.raw`t = \frac{x\,n}{K\,i}`,
    symbols: [
      { tex: "t", key: "wellwater_t", unit: "s" },
      { tex: "x", key: "wellwater_x", unit: "m" },
      { tex: "n", key: "wellwater_n" },
      { tex: "K", key: "wellwater_K", unit: "m/s" },
      { tex: "i", key: "wellwater_i" },
    ],
  },
});
