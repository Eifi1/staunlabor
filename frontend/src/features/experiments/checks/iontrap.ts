import { exhibitChecks } from "../check-types";
import cases from "./iontrap.json";

export const CHECKS = exhibitChecks(cases, {
  edge: {
    tex: String.raw`1 - q - \frac{q^2}{8} + \frac{q^3}{64} - \cdots = 0, \qquad V_0 = \frac{q\,m\,r_0^2\,\Omega^2}{2e}`,
    symbols: [
      { tex: "q", key: "iontrap_q" },
      { tex: "V_0", key: "iontrap_V0", unit: "V" },
      { tex: "m", key: "iontrap_m", unit: "kg" },
      { tex: "r_0", key: "iontrap_r0", unit: "m" },
      { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
      { tex: "e", key: "iontrap_e", unit: "C" },
    ],
  },
  swing: {
    tex: String.raw`-\nu^2 + \cfrac{q^2}{(\nu+2)^2 - \cdots} + \cfrac{q^2}{(\nu-2)^2 - \cdots} = 0, \qquad f_s = \frac{\nu f}{2}`,
    symbols: [
      { tex: String.raw`\nu`, key: "iontrap_nu" },
      { tex: "q", key: "iontrap_q" },
      { tex: "f", key: "iontrap_f", unit: "Hz" },
      { tex: "f_s", key: "iontrap_fs", unit: "Hz" },
    ],
  },
  simple: {
    tex: String.raw`f_s = \frac{1}{2\pi}\,\frac{e V_0}{\sqrt{2}\,\Omega\,m\,r_0^2}`,
    symbols: [
      { tex: "f_s", key: "iontrap_fs", unit: "Hz" },
      { tex: "e", key: "iontrap_e", unit: "C" },
      { tex: "V_0", key: "iontrap_V0", unit: "V" },
      { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
      { tex: "m", key: "iontrap_m", unit: "kg" },
      { tex: "r_0", key: "iontrap_r0", unit: "m" },
    ],
  },
  depth: {
    tex: String.raw`D = \frac{1}{2}\,m\,r_0^2\left(\frac{e V_0}{\sqrt{2}\,\Omega\,m\,r_0^2}\right)^{2}`,
    symbols: [
      { tex: "D", key: "iontrap_D", unit: "J" },
      { tex: "m", key: "iontrap_m", unit: "kg" },
      { tex: "r_0", key: "iontrap_r0", unit: "m" },
      { tex: "e", key: "iontrap_e", unit: "C" },
      { tex: "V_0", key: "iontrap_V0", unit: "V" },
      { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
    ],
  },
  pair: {
    tex: String.raw`d = \left(\frac{2 e^2}{4\pi\varepsilon_0\,m\,\omega_z^2}\right)^{1/3}`,
    symbols: [
      { tex: "d", key: "iontrap_d", unit: "m" },
      { tex: "e", key: "iontrap_e", unit: "C" },
      { tex: String.raw`\varepsilon_0`, key: "iontrap_eps0", unit: "F/m" },
      { tex: "m", key: "iontrap_m", unit: "kg" },
      { tex: String.raw`\omega_z`, key: "iontrap_omegaz", unit: "rad/s" },
    ],
  },
  still: {
    tex: String.raw`t = \frac{\operatorname{arcosh}(1/0.12)}{\sqrt{e V_0/(m\,r_0^2)}}`,
    symbols: [
      { tex: "t", key: "iontrap_t", unit: "s" },
      { tex: "e", key: "iontrap_e", unit: "C" },
      { tex: "V_0", key: "iontrap_V0", unit: "V" },
      { tex: "m", key: "iontrap_m", unit: "kg" },
      { tex: "r_0", key: "iontrap_r0", unit: "m" },
    ],
  },
});
