import { exhibitChecks } from "../check-types";
import cases from "./stoneskip.json";

const VALLEY = [
  { tex: String.raw`v_\mathrm{least}`, key: "stoneskip_vleast", unit: "m/s" },
  { tex: String.raw`\alpha`, key: "stoneskip_alpha", unit: "rad" },
  { tex: String.raw`\beta`, key: "stoneskip_beta", unit: "rad" },
];

export const CHECKS = exhibitChecks(cases, {
  valley: {
    tex: String.raw`v_\mathrm{least}(\alpha = 26^\circ,\ \beta = 20^\circ)`,
    symbols: VALLEY,
  },
  magic: {
    tex: String.raw`v_\mathrm{least}(\alpha = 20^\circ,\ \beta = 20^\circ)`,
    symbols: VALLEY,
  },
  spin: {
    tex: String.raw`N \approx \frac{R\,\omega^2}{g}, \quad \omega = 2\pi \cdot 14\ \text{s}^{-1}`,
    symbols: [
      { tex: "N", key: "stoneskip_N" },
      { tex: "R", key: "stoneskip_R", unit: "m" },
      { tex: String.raw`\omega`, key: "stoneskip_omega", unit: "rad/s" },
      { tex: "g", key: "stoneskip_g", unit: "m/s²" },
    ],
  },
  carry: {
    tex: String.raw`v_\mathrm{carry} = \sqrt{\frac{2\,\sigma\,d\,g}{C \sin^2\!\alpha\,\cos\alpha}}`,
    symbols: [
      { tex: String.raw`v_\mathrm{carry}`, key: "stoneskip_vcarry", unit: "m/s" },
      { tex: String.raw`\sigma`, key: "stoneskip_sigma" },
      { tex: "d", key: "stoneskip_d", unit: "m" },
      { tex: "g", key: "stoneskip_g", unit: "m/s²" },
      { tex: "C", key: "stoneskip_C" },
      { tex: String.raw`\alpha`, key: "stoneskip_alpha", unit: "rad" },
    ],
  },
  hop: {
    tex: String.raw`x = \frac{2\,v_x\,v_z}{g}`,
    symbols: [
      { tex: "x", key: "stoneskip_x", unit: "m" },
      { tex: "v_x", key: "stoneskip_vx", unit: "m/s" },
      { tex: "v_z", key: "stoneskip_vz", unit: "m/s" },
      { tex: "g", key: "stoneskip_g", unit: "m/s²" },
    ],
  },
  brake: {
    tex: String.raw`\begin{aligned} \Delta v_x = {}& \bigl(v_\mathrm{down} + v_\mathrm{up} \\ &+ g\,T\bigr) \tan\alpha \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta v_x`, key: "stoneskip_dvx", unit: "m/s" },
      { tex: String.raw`v_\mathrm{down}`, key: "stoneskip_vdown", unit: "m/s" },
      { tex: String.raw`v_\mathrm{up}`, key: "stoneskip_vup", unit: "m/s" },
      { tex: "g", key: "stoneskip_g", unit: "m/s²" },
      { tex: "T", key: "stoneskip_T", unit: "s" },
      { tex: String.raw`\alpha`, key: "stoneskip_alpha", unit: "rad" },
    ],
  },
});
