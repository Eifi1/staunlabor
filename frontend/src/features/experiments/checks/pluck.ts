import { exhibitChecks } from "../check-types";
import cases from "./pluck.json";

export const CHECKS = exhibitChecks(cases, {
  open: {
    tex: String.raw`f = \frac{v}{2L} = \frac{1}{2L}\sqrt{\frac{T}{\mu}} = \frac{1}{2\ \text{m}}\sqrt{\frac{121\ \text{N}}{0.0025\ \text{kg/m}}} = 110\ \text{Hz}`,
    symbols: [
      { tex: "f", key: "pluck_f", unit: "Hz" },
      { tex: "v", key: "pluck_v", unit: "m/s" },
      { tex: "L", key: "pluck_L", unit: "m" },
      { tex: "T", key: "pluck_T", unit: "N" },
      { tex: String.raw`\mu`, key: "pluck_mu", unit: "kg/m" },
    ],
  },
  fifth: {
    tex: String.raw`f_1 \propto \frac{1}{L}: \qquad \frac{f_1\!\left(\tfrac{2}{3}L\right)}{f_1(L)} = \frac{L}{\tfrac{2}{3}L} = \frac{3}{2}`,
    symbols: [
      { tex: "f_1", key: "pluck_f1", unit: "Hz" },
      { tex: "L", key: "pluck_L", unit: "m" },
    ],
  },
  swing: {
    tex: String.raw`A_n = \frac{2h}{n^2\pi^2}\,\frac{L^2}{d(L - d)}\,\sin\frac{dn\pi}{L}, \qquad n = 2,\ d = 0.2\ \text{m},\ h = 5\ \text{mm}`,
    symbols: [
      { tex: "A_n", key: "pluck_An", unit: "mm" },
      { tex: "h", key: "pluck_h", unit: "mm" },
      { tex: "n", key: "pluck_n" },
      { tex: "d", key: "pluck_d", unit: "m" },
      { tex: "L", key: "pluck_L", unit: "m" },
    ],
  },
  young: {
    tex: String.raw`d = \frac{L}{2}: \qquad A_n \propto \sin\frac{n\pi}{2} = 0 \quad (n = 2, 4, \ldots, 12)`,
    symbols: [
      { tex: "A_n", key: "pluck_An", unit: "mm" },
      { tex: "n", key: "pluck_n" },
      { tex: "d", key: "pluck_d", unit: "m" },
      { tex: "L", key: "pluck_L", unit: "m" },
    ],
  },
  mirror: {
    tex: String.raw`y\!\left(x, \tfrac{T_1}{2}\right) = -\,y_0(L - x), \qquad y\!\left(L - d, \tfrac{T_1}{2}\right) = -h`,
    symbols: [
      { tex: "y", key: "pluck_y", unit: "mm" },
      { tex: "y_0", key: "pluck_y0", unit: "mm" },
      { tex: "x", key: "pluck_x", unit: "m" },
      { tex: "T_1", key: "pluck_T1", unit: "s" },
      { tex: "d", key: "pluck_d", unit: "m" },
      { tex: "h", key: "pluck_h", unit: "mm" },
    ],
  },
  series: {
    tex: String.raw`y(x, t) = \sum_{n=1}^{10\,000} A_n \sin\frac{n\pi x}{L}\,\cos\!\left(2\pi\,\frac{nc}{2L}\,t\right), \qquad x = 0.35\ \text{m},\ t = 0.3\,\frac{2L}{c}`,
    symbols: [
      { tex: "y", key: "pluck_y", unit: "mm" },
      { tex: "A_n", key: "pluck_An", unit: "mm" },
      { tex: "x", key: "pluck_x", unit: "m" },
      { tex: "t", key: "pluck_t", unit: "s" },
      { tex: "c", key: "pluck_c", unit: "m/s" },
      { tex: "L", key: "pluck_L", unit: "m" },
    ],
  },
});
