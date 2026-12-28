import { exhibitChecks } from "../check-types";
import cases from "./memorywire.json";

const temperature = { tex: "T", key: "memorywire_T", unit: "°C" };
const coolingStart = { tex: "M_s", key: "memorywire_Ms", unit: "°C" };
const stress = { tex: String.raw`\sigma`, key: "memorywire_sigma", unit: "MPa" };
const turned = { tex: String.raw`\xi_S`, key: "memorywire_xiS" };
const most = { tex: String.raw`\varepsilon_L`, key: "memorywire_epsL" };
const bend = [
  { tex: String.raw`\varphi`, key: "memorywire_phi", unit: "rad" },
  { tex: "L", key: "memorywire_L", unit: "mm" },
  { tex: "d", key: "memorywire_d", unit: "mm" },
];

export const CHECKS = exhibitChecks(cases, {
  cooled: {
    tex: String.raw`\xi_T = \tfrac12\left(1 + \cos\pi\,\frac{T - M_f}{M_s - M_f}\right)`,
    symbols: [
      { tex: String.raw`\xi_T`, key: "memorywire_xiT" },
      temperature,
      { tex: "M_f", key: "memorywire_Mf", unit: "°C" },
      coolingStart,
    ],
  },
  start: {
    tex: String.raw`\sigma_0 = \sigma_s + C_M\,(T - M_s)`,
    symbols: [
      { tex: String.raw`\sigma_0`, key: "memorywire_sigma0", unit: "MPa" },
      { tex: String.raw`\sigma_s`, key: "memorywire_sigmas", unit: "MPa" },
      { tex: "C_M", key: "memorywire_CM", unit: "MPa/K" },
      temperature,
      coolingStart,
    ],
  },
  half: {
    tex: String.raw`\frac{\varphi_W}{\varphi_F} = \tfrac12\left(1 + \cos\pi\,\frac{T - A_s}{A_f - A_s}\right)`,
    symbols: [
      { tex: String.raw`\varphi_W`, key: "memorywire_phiW", unit: "°" },
      { tex: String.raw`\varphi_F`, key: "memorywire_phiF", unit: "°" },
      temperature,
      { tex: "A_s", key: "memorywire_As", unit: "°C" },
      { tex: "A_f", key: "memorywire_Af", unit: "°C" },
    ],
  },
  pull: {
    tex: String.raw`\begin{aligned} \varphi &= \frac{2L}{d}\left(\frac{\sigma}{E} + \varepsilon_L\,\xi_S\right) \\ E &= E_A + \xi_S\,(E_M - E_A) \end{aligned}`,
    symbols: [
      ...bend,
      stress,
      { tex: "E", key: "memorywire_E", unit: "MPa" },
      most,
      turned,
      { tex: "E_A", key: "memorywire_EA", unit: "MPa" },
      { tex: "E_M", key: "memorywire_EM", unit: "MPa" },
    ],
  },
  stays: {
    tex: String.raw`\varphi_F = \frac{2L}{d}\,\varepsilon_L\,\xi_S`,
    symbols: [{ tex: String.raw`\varphi_F`, key: "memorywire_phiF", unit: "rad" }, bend[1], bend[2], most, turned],
  },
  springy: {
    tex: String.raw`T > A_f \;\Rightarrow\; \varphi_F = 0`,
    symbols: [
      temperature,
      { tex: "A_f", key: "memorywire_Af", unit: "°C" },
      { tex: String.raw`\varphi_F`, key: "memorywire_phiF", unit: "°" },
    ],
  },
});
