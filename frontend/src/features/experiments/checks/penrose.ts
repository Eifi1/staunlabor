import { exhibitChecks } from "../check-types";
import cases from "./penrose.json";

export const CHECKS = exhibitChecks(cases, {
  sun_five: {
    tex: String.raw`\frac{k_5}{d_5} = \frac{10\,F_{11}}{10\,F_{10}} = \frac{890}{550} = \frac{89}{55}, \qquad \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}^{n} = \begin{pmatrix} F_{2n+1} & F_{2n} \\ F_{2n} & F_{2n-1} \end{pmatrix}`,
    symbols: [
      { tex: "k_n", key: "penrose_kn" },
      { tex: "d_n", key: "penrose_dn" },
      { tex: "F_j", key: "penrose_F" },
    ],
  },
  star_five: {
    tex: String.raw`\frac{k_5}{d_5} = \frac{10\,F_{10}}{10\,F_{9}} = \frac{550}{340} = \frac{55}{34}`,
    symbols: [
      { tex: "k_n", key: "penrose_kn" },
      { tex: "d_n", key: "penrose_dn" },
      { tex: "F_j", key: "penrose_F" },
    ],
  },
  golden: {
    tex: String.raw`\frac{k}{d} = \frac{N_T + N_t}{N_T} = 1 + \frac{1}{\tau} = \tau, \qquad \frac{N_T}{N_t} = \tau`,
    symbols: [
      { tex: "k", key: "penrose_k" },
      { tex: "d", key: "penrose_d" },
      { tex: "N_T", key: "penrose_thick" },
      { tex: "N_t", key: "penrose_thin" },
      { tex: String.raw`\tau`, key: "penrose_tau" },
    ],
  },
  area: {
    tex: String.raw`\frac{A_K}{A_D} = \varphi = \frac{1 + \sqrt{5}}{2}`,
    symbols: [
      { tex: "A_K", key: "penrose_AK" },
      { tex: "A_D", key: "penrose_AD" },
      { tex: String.raw`\varphi`, key: "penrose_phi" },
    ],
  },
  seven: {
    tex: String.raw`\sum_i \alpha_i = 360^\circ, \qquad N = 7`,
    symbols: [
      { tex: String.raw`\alpha_i`, key: "penrose_alpha", unit: "°" },
      { tex: "N", key: "penrose_ways" },
    ],
  },
  ace: {
    tex: String.raw`\frac{N_a}{N_k} = 1`,
    symbols: [
      { tex: "N_k", key: "penrose_notches" },
      { tex: "N_a", key: "penrose_filled" },
    ],
  },
});
