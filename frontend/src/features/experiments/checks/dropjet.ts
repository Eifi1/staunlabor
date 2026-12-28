import { exhibitChecks } from "../check-types";
import cases from "./dropjet.json";

const DROP_SPEED = { tex: "V", key: "dropjet_V", unit: "m/s" };
const JET = { tex: String.raw`V_\mathrm{j}`, key: "dropjet_Vj", unit: "m/s" };
const ACROSS = { tex: "D", key: "dropjet_D", unit: "m" };
const GRAVITY = { tex: "g", key: "dropjet_g", unit: "m/s²" };
const CRATER = { tex: "R", key: "dropjet_R", unit: "m" };
const RADIUS = { tex: "r", key: "dropjet_r", unit: "m" };
const SHARE = { tex: String.raw`\Phi`, key: "dropjet_Phi" };

export const CHECKS = exhibitChecks(cases, {
  onset: {
    tex: String.raw`\mathrm{Fr} = \frac{V^2}{g\,D}`,
    symbols: [{ tex: String.raw`\mathrm{Fr}`, key: "dropjet_Fr" }, DROP_SPEED, GRAVITY, ACROSS],
  },
  fastest: {
    tex: String.raw`\frac{V_\mathrm{j}}{V}`,
    symbols: [JET, DROP_SPEED],
  },
  opening: {
    tex: String.raw`T = \frac{\mathrm{B}(\tfrac12, \tfrac58)}{2}\,\sqrt{\frac{\xi\,R}{g}}`,
    symbols: [
      { tex: "T", key: "dropjet_T", unit: "s" },
      { tex: String.raw`\mathrm{B}`, key: "dropjet_B" },
      { tex: String.raw`\xi`, key: "dropjet_xi" },
      CRATER,
      GRAVITY,
    ],
  },
  crater: {
    tex: String.raw`R = r\left(\frac{8}{3}\,\Phi\,\frac{V^2}{g\,r}\right)^{1/4}`,
    symbols: [CRATER, RADIUS, SHARE, DROP_SPEED, GRAVITY],
  },
  photo: {
    tex: String.raw`\bar v = \frac{z_2 - z_1}{t_2 - t_1}`,
    symbols: [
      { tex: String.raw`\bar v`, key: "dropjet_vmean", unit: "m/s" },
      { tex: "z_1, z_2", key: "dropjet_z", unit: "m" },
      { tex: "t_1, t_2", key: "dropjet_t", unit: "s" },
    ],
  },
  ethanol: {
    tex: String.raw`\frac{V_\mathrm{e}}{V_\mathrm{w}} = \sqrt{\frac{\gamma_\mathrm{e}\,\rho_\mathrm{w}}{\gamma_\mathrm{w}\,\rho_\mathrm{e}}}`,
    symbols: [
      { tex: String.raw`V_\mathrm{e}, V_\mathrm{w}`, key: "dropjet_Vew", unit: "m/s" },
      { tex: String.raw`\gamma_\mathrm{e}, \gamma_\mathrm{w}`, key: "dropjet_gamma", unit: "N/m" },
      { tex: String.raw`\rho_\mathrm{e}, \rho_\mathrm{w}`, key: "dropjet_rho", unit: "kg/m³" },
    ],
  },
});
