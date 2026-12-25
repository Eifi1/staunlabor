import { exhibitChecks } from "../check-types";
import cases from "./treewind.json";

export const CHECKS = exhibitChecks(cases, {
  vogel: {
    tex: String.raw`F \propto u^{2+V}, \quad V = -0.72`,
    symbols: [
      { tex: "F", key: "treewind_F", unit: "N" },
      { tex: "u", key: "treewind_u", unit: "m/s" },
      { tex: "V", key: "treewind_V" },
    ],
  },
  half: {
    tex: String.raw`\frac{M}{M_\mathrm{s}} = \left(\frac{u}{u_0}\right)^{-n}`,
    symbols: [
      { tex: "M", key: "treewind_M", unit: "N m" },
      { tex: String.raw`M_\mathrm{s}`, key: "treewind_Ms", unit: "N m" },
      { tex: "u", key: "treewind_u", unit: "m/s" },
      { tex: "u_0", key: "treewind_u0", unit: "m/s" },
      { tex: "n", key: "treewind_n" },
    ],
  },
  snap: {
    tex: String.raw`M_\mathrm{T} = \frac{\pi}{32}\,k\,\sigma\,d^3\,\frac{a}{a - 1.3\,\mathrm{m}}`,
    symbols: [
      { tex: String.raw`M_\mathrm{T}`, key: "treewind_MT", unit: "N m" },
      { tex: "k", key: "treewind_k" },
      { tex: String.raw`\sigma`, key: "treewind_sigma", unit: "Pa" },
      { tex: "d", key: "treewind_d", unit: "m" },
      { tex: "a", key: "treewind_a", unit: "m" },
    ],
  },
  uproot: {
    tex: String.raw`M_\mathrm{W} = K\,\rho_\mathrm{H}\,V_\mathrm{H}`,
    symbols: [
      { tex: String.raw`M_\mathrm{W}`, key: "treewind_MW", unit: "N m" },
      { tex: "K", key: "treewind_K", unit: "N m/kg" },
      { tex: String.raw`\rho_\mathrm{H}`, key: "treewind_rhoH", unit: "kg/m³" },
      { tex: String.raw`V_\mathrm{H}`, key: "treewind_VH", unit: "m³" },
    ],
  },
  stiff: {
    tex: String.raw`u_\mathrm{s} = \sqrt{\frac{2\,M_\mathrm{W}}{w\,\rho\,C_0\,A\,a}}`,
    symbols: [
      { tex: String.raw`u_\mathrm{s}`, key: "treewind_us", unit: "m/s" },
      { tex: String.raw`M_\mathrm{W}`, key: "treewind_MW", unit: "N m" },
      { tex: "w", key: "treewind_w" },
      { tex: String.raw`\rho`, key: "treewind_rho", unit: "kg/m³" },
      { tex: "C_0", key: "treewind_C0" },
      { tex: "A", key: "treewind_A", unit: "m²" },
      { tex: "a", key: "treewind_a", unit: "m" },
    ],
  },
  gives: {
    tex: String.raw`u_\mathrm{max} = u_0 \left(\frac{u_\mathrm{s}}{u_0}\right)^{\frac{2}{2-n}}`,
    symbols: [
      { tex: String.raw`u_\mathrm{max}`, key: "treewind_umax", unit: "m/s" },
      { tex: "u_0", key: "treewind_u0", unit: "m/s" },
      { tex: String.raw`u_\mathrm{s}`, key: "treewind_us", unit: "m/s" },
      { tex: "n", key: "treewind_n" },
    ],
  },
});
