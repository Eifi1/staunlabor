import { exhibitChecks } from "../check-types";
import cases from "./siren.json";

export const CHECKS = exhibitChecks(cases, {
  ports: {
    tex: String.raw`f = N\,n = 9 \cdot \frac{2800}{60\ \text{s}} = 420\ \text{Hz}`,
    symbols: [
      { tex: "f", key: "siren_f", unit: "Hz" },
      { tex: "N", key: "siren_N" },
      { tex: "n", key: "siren_n", unit: "1/s" },
    ],
  },
  tone: {
    tex: String.raw`f = N\,n = 24 \cdot 11\ \text{s}^{-1} = 264\ \text{Hz}`,
    symbols: [
      { tex: "f", key: "siren_f", unit: "Hz" },
      { tex: "N", key: "siren_N" },
      { tex: "n", key: "siren_n", unit: "1/s" },
    ],
  },
  chord: {
    tex: String.raw`\frac{f_{30}}{f_{24}} = \frac{30\,n}{24\,n} = \frac{5}{4}`,
    symbols: [
      { tex: "f_{30}", key: "siren_f30", unit: "Hz" },
      { tex: "f_{24}", key: "siren_f24", unit: "Hz" },
      { tex: "n", key: "siren_n", unit: "1/s" },
    ],
  },
  pulse: {
    tex: String.raw`A_n = \frac{2}{\pi}\,\frac{|\sin(\pi n d)|}{n}, \qquad d = 0.2, \quad n = 3`,
    symbols: [
      { tex: "A_n", key: "siren_An" },
      { tex: "n", key: "siren_line" },
      { tex: "d", key: "siren_d" },
    ],
  },
  triangle: {
    tex: String.raw`A_n \propto \frac{1}{n^2}\ (n = 1, 3, 5, \ldots), \qquad \frac{A_3}{A_1} = \frac{1}{9}`,
    symbols: [
      { tex: "A_n", key: "siren_An" },
      { tex: "n", key: "siren_line" },
    ],
  },
  seebeck: {
    tex: String.raw`A_m = 2\,\left|\frac{1}{2}\int_0^2 g(x)\,e^{-i\pi m x}\,dx\right|, \qquad \frac{A_1}{A_2}`,
    symbols: [
      { tex: "A_m", key: "siren_Am" },
      { tex: "m", key: "siren_m" },
      { tex: "g(x)", key: "siren_g" },
      { tex: "x", key: "siren_x" },
    ],
  },
});
