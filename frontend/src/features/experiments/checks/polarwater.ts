import { exhibitChecks } from "../check-types";
import cases from "./polarwater.json";

export const CHECKS = exhibitChecks(cases, {
  plates: {
    tex: String.raw`\frac{q}{m} = \frac{d}{E\,\left(\tfrac{1}{2}t_1^2 + t_1 t_2\right)}`,
    symbols: [
      { tex: "q/m", key: "polarwater_charge", unit: "C/kg" },
      { tex: "d", key: "polarwater_d", unit: "m" },
      { tex: "E", key: "polarwater_field", unit: "V/m" },
      { tex: "t_1, t_2", key: "polarwater_times", unit: "s" },
    ],
  },
  ions: {
    tex: String.raw`c = \frac{q}{m}\,\frac{\rho}{F}`,
    symbols: [
      { tex: "c", key: "polarwater_c", unit: "mol/m³" },
      { tex: "q/m", key: "polarwater_charge", unit: "C/kg" },
      { tex: String.raw`\rho`, key: "polarwater_rho", unit: "kg/m³" },
      { tex: "F", key: "polarwater_F", unit: "C/mol" },
    ],
  },
  bjerrum: {
    tex: String.raw`\lambda = \frac{e^2}{4\pi\varepsilon_0\,\varepsilon\,k_\text{B}T}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "polarwater_lambda", unit: "m" },
      { tex: "e", key: "polarwater_e", unit: "C" },
      { tex: String.raw`\varepsilon_0`, key: "polarwater_eps0", unit: "F/m" },
      { tex: String.raw`\varepsilon`, key: "polarwater_eps" },
      { tex: String.raw`k_\text{B}`, key: "polarwater_kB", unit: "J/K" },
      { tex: "T", key: "polarwater_T", unit: "K" },
    ],
  },
  dipoles: {
    tex: String.raw`a_\text{D} = 6\varepsilon_0\,\frac{\varepsilon - 1}{\varepsilon + 2}\,\frac{E^2}{\rho\,r}`,
    symbols: [
      { tex: String.raw`a_\text{D}`, key: "polarwater_a_dipole", unit: "m/s²" },
      { tex: String.raw`\varepsilon_0`, key: "polarwater_eps0", unit: "F/m" },
      { tex: String.raw`\varepsilon`, key: "polarwater_eps" },
      { tex: "E", key: "polarwater_field", unit: "V/m" },
      { tex: String.raw`\rho`, key: "polarwater_rho", unit: "kg/m³" },
      { tex: "r", key: "polarwater_r", unit: "m" },
    ],
  },
  share: {
    tex: String.raw`\begin{aligned} S &= \frac{t}{t + RC} \\ RC &= \frac{2\varepsilon_0\,\ell^2}{\sigma\,a^2\,\ln(\ell/a)} \end{aligned}`,
    symbols: [
      { tex: "S", key: "polarwater_share" },
      { tex: "t", key: "polarwater_t", unit: "s" },
      { tex: "RC", key: "polarwater_RC", unit: "s" },
      { tex: String.raw`\varepsilon_0`, key: "polarwater_eps0", unit: "F/m" },
      { tex: String.raw`\sigma`, key: "polarwater_sigma", unit: "S/m" },
      { tex: String.raw`\ell, a`, key: "polarwater_thread", unit: "m" },
    ],
  },
  shift: {
    tex: String.raw`\ddot{\vec x} = \vec g + \left(\frac{q}{m}\,E + a_\text{D}\right)\vec n`,
    symbols: [
      { tex: String.raw`\ddot{\vec x}`, key: "polarwater_acceleration", unit: "m/s²" },
      { tex: String.raw`\vec g`, key: "polarwater_g", unit: "m/s²" },
      { tex: "q/m", key: "polarwater_charge", unit: "C/kg" },
      { tex: "E", key: "polarwater_field", unit: "V/m" },
      { tex: String.raw`a_\text{D}`, key: "polarwater_a_dipole", unit: "m/s²" },
      { tex: String.raw`\vec n`, key: "polarwater_n" },
    ],
  },
});
