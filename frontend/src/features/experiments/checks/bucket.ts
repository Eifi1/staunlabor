import { exhibitChecks } from "../check-types";
import cases from "./bucket.json";

export const CHECKS = exhibitChecks(cases, {
  pin: {
    tex: String.raw`\Pi = \frac{|Q|^2}{8\pi\rho c}, \quad Q = i\omega\rho S U, \quad L = 10\log_{10}\frac{\Pi}{1\ \text{pW}} - 10\log_{10}4\pi, \qquad \omega = 2\pi \cdot 440\ \text{Hz},\ S = \pi\,(1.5\ \text{mm})^2,\ U = 2\ \text{mm/s}`,
    symbols: [
      { tex: String.raw`\Pi`, key: "bucket_Pi", unit: "W" },
      { tex: "Q", key: "bucket_Q", unit: "Pa·m" },
      { tex: String.raw`\omega`, key: "bucket_omega", unit: "1/s" },
      { tex: String.raw`\rho`, key: "bucket_rho", unit: "kg/m³" },
      { tex: "c", key: "bucket_c", unit: "m/s" },
      { tex: "S", key: "bucket_S", unit: "m²" },
      { tex: "U", key: "bucket_U", unit: "m/s" },
      { tex: "L", key: "bucket_L", unit: "dB" },
    ],
  },
  ka_one: {
    tex: String.raw`r = 1 - \frac{J_1(2ka)}{ka}, \quad J_1(x) = \sum_{m=0}^{\infty} \frac{(-1)^m}{m!\,(m+1)!}\left(\frac{x}{2}\right)^{2m+1}, \qquad ka = 1`,
    symbols: [
      { tex: "r", key: "bucket_r" },
      { tex: "J_1", key: "bucket_J1" },
      { tex: "ka", key: "bucket_ka" },
      { tex: "x", key: "bucket_x" },
      { tex: "m", key: "bucket_m" },
    ],
  },
  closed_face: {
    tex: String.raw`r_\text{pipe}(1) = 0.238, \quad r_\text{cap}(1) = 0.316, \qquad r = \tfrac12\left(1 - J_1(2)\right)`,
    symbols: [
      { tex: String.raw`r_\text{pipe}`, key: "bucket_rpipe" },
      { tex: String.raw`r_\text{cap}`, key: "bucket_rcap" },
      { tex: "r", key: "bucket_r" },
      { tex: "J_1", key: "bucket_J1" },
    ],
  },
  free_disc: {
    tex: String.raw`r = \frac{\Pi}{\tfrac12\,\rho c S U^2} = \frac{16}{27\pi^2}\,(ka)^4, \qquad ka = \frac{2\pi \cdot 50\ \text{Hz}}{343\ \text{m/s}} \cdot 2\ \text{cm}`,
    symbols: [
      { tex: "r", key: "bucket_r" },
      { tex: String.raw`\Pi`, key: "bucket_Pi", unit: "W" },
      { tex: String.raw`\rho`, key: "bucket_rho", unit: "kg/m³" },
      { tex: "c", key: "bucket_c", unit: "m/s" },
      { tex: "S", key: "bucket_S", unit: "m²" },
      { tex: "U", key: "bucket_U", unit: "m/s" },
      { tex: "ka", key: "bucket_ka" },
    ],
  },
  two_sources: {
    tex: String.raw`\frac{\Pi_2}{\Pi_1} = \frac12\int_0^\pi \left|1 - e^{ikd\cos\theta}\right|^2 \sin\theta\,\mathrm{d}\theta, \qquad d = 25\ \text{cm} + \frac{8 \cdot 12\ \text{cm}}{3\pi},\ f = 100\ \text{Hz}`,
    symbols: [
      { tex: String.raw`\Pi_2/\Pi_1`, key: "bucket_ratio" },
      { tex: "kd", key: "bucket_kd" },
      { tex: "d", key: "bucket_d", unit: "m" },
      { tex: String.raw`\theta`, key: "bucket_theta", unit: "rad" },
    ],
  },
  low_gain: {
    tex: String.raw`\Delta L = 40\,\log_{10}\frac{D}{d_s}, \qquad D = 240\ \text{mm},\ d_s = 3\ \text{mm}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "bucket_DL", unit: "dB" },
      { tex: "D", key: "bucket_D", unit: "mm" },
      { tex: "d_s", key: "bucket_ds", unit: "mm" },
    ],
  },
});
