import { exhibitChecks } from "../check-types";
import cases from "./freekick.json";

export const CHECKS = exhibitChecks(cases, {
  filmed: {
    tex: String.raw`\begin{aligned} C_D &= C_0(v) + 0.533\,S \\ S &= \frac{r\,\omega}{v} \end{aligned}`,
    symbols: [
      { tex: "C_D", key: "freekick_CD" },
      { tex: "C_0", key: "freekick_C0" },
      { tex: "S", key: "freekick_S" },
      { tex: "r", key: "freekick_r", unit: "m" },
      { tex: String.raw`\omega`, key: "freekick_omega", unit: "rad/s" },
      { tex: "v", key: "freekick_v", unit: "m/s" },
    ],
  },
  tunnel: {
    tex: String.raw`C_L = 0.35\,(1 - e^{-0.0000239\,\mathrm{Re}\,S})`,
    symbols: [
      { tex: "C_L", key: "freekick_CL" },
      { tex: String.raw`\mathrm{Re}`, key: "freekick_Re" },
      { tex: "S", key: "freekick_S" },
    ],
  },
  force: {
    tex: String.raw`L = \tfrac{1}{2}\,\rho\,C_L\,A\,v^2`,
    symbols: [
      { tex: "L", key: "freekick_L", unit: "N" },
      { tex: String.raw`\rho`, key: "freekick_rho", unit: "kg/m³" },
      { tex: "C_L", key: "freekick_CL" },
      { tex: "A", key: "freekick_A", unit: "m²" },
      { tex: "v", key: "freekick_v", unit: "m/s" },
    ],
  },
  straight: {
    tex: String.raw`y(T) = 20.1\ \text{m}`,
    symbols: [
      { tex: "y", key: "freekick_y", unit: "m" },
      { tex: "T", key: "freekick_T", unit: "s" },
    ],
  },
  bar: {
    tex: String.raw`\begin{aligned} z(T) &= h - r \\ &= 2.44\ \text{m} - 0.11\ \text{m} \end{aligned}`,
    symbols: [
      { tex: "z", key: "freekick_z", unit: "m" },
      { tex: "T", key: "freekick_T", unit: "s" },
      { tex: "h", key: "freekick_h", unit: "m" },
      { tex: "r", key: "freekick_r", unit: "m" },
    ],
  },
  circle: {
    tex: String.raw`\frac{m\,v^2}{R} = L \ \Rightarrow\ R = \frac{2\,m}{\rho\,C_L\,A}`,
    symbols: [
      { tex: "R", key: "freekick_R", unit: "m" },
      { tex: "m", key: "freekick_m", unit: "kg" },
      { tex: "v", key: "freekick_v", unit: "m/s" },
      { tex: "L", key: "freekick_L", unit: "N" },
      { tex: String.raw`\rho`, key: "freekick_rho", unit: "kg/m³" },
      { tex: "C_L", key: "freekick_CL" },
      { tex: "A", key: "freekick_A", unit: "m²" },
    ],
  },
});
