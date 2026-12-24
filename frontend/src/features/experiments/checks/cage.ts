import { exhibitChecks } from "../check-types";
import cases from "./cage.json";

export const CHECKS = exhibitChecks(cases, {
  shell_inside: {
    tex: String.raw`\vec E = 0 \quad (r < R)`,
    symbols: [
      { tex: String.raw`\vec E`, key: "cage_E", unit: "V/m" },
      { tex: "R", key: "cage_R", unit: "m" },
    ],
  },
  shell_surface: {
    tex: String.raw`E(R, 0) = 2E_0`,
    symbols: [
      { tex: "E", key: "cage_E", unit: "V/m" },
      { tex: "E_0", key: "cage_E0", unit: "V/m" },
      { tex: "R", key: "cage_R", unit: "m" },
    ],
  },
  cage_centre: {
    tex: String.raw`\frac{E}{E_0} = \frac{1}{1 + \dfrac{n}{2\ln\frac{1}{r n}}}, \qquad r = \frac{e^{-\gamma}}{\sqrt 8}\,h`,
    symbols: [
      { tex: "E/E_0", key: "cage_share" },
      { tex: "n", key: "cage_n" },
      { tex: "r", key: "cage_r" },
      { tex: String.raw`\gamma`, key: "cage_gamma" },
      { tex: "h", key: "cage_h", unit: "rad" },
    ],
  },
  doubling: {
    tex: String.raw`\frac{E_{24}}{E_{12}} = \frac{1 + 12/\left(2\ln\frac{1}{12 r}\right)}{1 + 24/\left(2\ln\frac{1}{24 r}\right)}`,
    symbols: [
      { tex: "E_{12}, E_{24}", key: "cage_E", unit: "V/m" },
      { tex: "r", key: "cage_r" },
    ],
  },
  ripple: {
    tex: String.raw`\frac{c_3(r_2)}{c_3(r_1)} = \left(\frac{r_2}{r_1}\right)^{N-1}, \qquad N = 4`,
    symbols: [
      { tex: "c_3", key: "cage_c", unit: "V" },
      { tex: "r_1, r_2", key: "cage_r12", unit: "m" },
      { tex: "N", key: "cage_n" },
    ],
  },
  settled: {
    tex: String.raw`\varphi_k = A\left(\lambda^k - \lambda^{-k}\right)\cos\theta, \qquad \cosh\ln\lambda = 2 - \cos h`,
    symbols: [
      { tex: String.raw`\varphi_k`, key: "cage_phi", unit: "kV" },
      { tex: String.raw`\lambda`, key: "cage_lambda" },
      { tex: "k", key: "cage_k" },
      { tex: "h", key: "cage_h", unit: "rad" },
    ],
  },
});
