import { exhibitChecks } from "../check-types";
import cases from "./silo.json";

const share = {
  tex: String.raw`\begin{aligned} \frac{P}{m} &= \frac{M}{m}\left(1 - e^{-m/M}\right) \\ M &= \frac{\rho\,s^3}{4K} \end{aligned}`,
  symbols: [
    { tex: "P", key: "silo_P", unit: "kg" },
    { tex: "m", key: "silo_m", unit: "kg" },
    { tex: "M", key: "silo_M", unit: "kg" },
    { tex: String.raw`\rho`, key: "silo_rho", unit: "kg/m³" },
    { tex: "s", key: "silo_s", unit: "m" },
    { tex: "K", key: "silo_K" },
  ],
};
const cell = [
  { tex: "p", key: "silo_p", unit: "t/m²" },
  { tex: "s", key: "silo_s", unit: "m" },
  { tex: "x", key: "silo_x", unit: "m" },
];

export const CHECKS = exhibitChecks(cases, {
  midway: share,
  bigger: share,
  four: { tex: String.raw`p = s\left(1 - e^{-0.8\,x/s}\right)`, symbols: cell },
  three: {
    tex: String.raw`p_\text{s} = 0.75\,s\left(1 - e^{-0.8\,x/s}\right)`,
    symbols: [{ tex: String.raw`p_\text{s}`, key: "silo_ps", unit: "t/m²" }, ...cell.slice(1)],
  },
  water: {
    tex: String.raw`p = \rho g h`,
    symbols: [
      { tex: "p", key: "silo_pw", unit: "Pa" },
      { tex: String.raw`\rho`, key: "silo_rhow", unit: "kg/m³" },
      { tex: "g", key: "silo_g", unit: "m/s²" },
      { tex: "h", key: "silo_h", unit: "m" },
    ],
  },
  buckles: {
    tex: String.raw`\begin{aligned} \frac{N}{t} &= \frac{E\,t}{\sqrt{3\,(1 - \nu^2)}\,R} \\ N &= \int_0^h f k\,p\,\mathrm{d}x \end{aligned}`,
    symbols: [
      { tex: "N", key: "silo_N", unit: "N/m" },
      { tex: "t", key: "silo_t", unit: "m" },
      { tex: "E", key: "silo_E", unit: "Pa" },
      { tex: String.raw`\nu`, key: "silo_nu" },
      { tex: "R", key: "silo_R", unit: "m" },
      { tex: "h", key: "silo_h", unit: "m" },
      { tex: "f", key: "silo_f" },
      { tex: "k", key: "silo_k" },
      { tex: "p", key: "silo_pg", unit: "Pa" },
      { tex: "x", key: "silo_x", unit: "m" },
    ],
  },
});
