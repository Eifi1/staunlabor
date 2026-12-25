import { exhibitChecks } from "../check-types";
import cases from "./countersteer.json";

export const CHECKS = exhibitChecks(cases, {
  spin_motorbike: {
    tex: String.raw`\frac{2\,m\,r}{M\,h} = \frac{2 \cdot 9.0 \cdot 0.29}{300 \cdot 0.60} = 0.029`,
    symbols: [
      { tex: "m", key: "countersteer_m", unit: "kg" },
      { tex: "r", key: "countersteer_r", unit: "m" },
      { tex: "M", key: "countersteer_M", unit: "kg" },
      { tex: "h", key: "countersteer_h", unit: "m" },
    ],
  },
  spin_bicycle: {
    tex: String.raw`\begin{aligned} \frac{2\,m\,r}{M\,h} &= \frac{2 \cdot 0.87 \cdot 0.33}{100 \cdot 1.25} \\ &= 0.0046 \end{aligned}`,
    symbols: [
      { tex: "m", key: "countersteer_m", unit: "kg" },
      { tex: "r", key: "countersteer_r", unit: "m" },
      { tex: "M", key: "countersteer_M", unit: "kg" },
      { tex: "h", key: "countersteer_h", unit: "m" },
    ],
  },
  lean: {
    tex: String.raw`\varphi = \arctan\frac{v^2}{g\,\rho}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "countersteer_phi", unit: "°" },
      { tex: "v", key: "countersteer_v", unit: "m/s" },
      { tex: "g", key: "countersteer_g", unit: "m/s²" },
      { tex: String.raw`\rho`, key: "countersteer_rho", unit: "m" },
    ],
  },
  bars: {
    tex: String.raw`\delta = \frac{L}{\rho}`,
    symbols: [
      { tex: String.raw`\delta`, key: "countersteer_delta", unit: "rad" },
      { tex: "L", key: "countersteer_L", unit: "m" },
      { tex: String.raw`\rho`, key: "countersteer_rho", unit: "m" },
    ],
  },
  forced: {
    tex: String.raw`\begin{aligned} |\varphi| &= \delta\,\frac{A}{G}\,(\cosh k t - 1) \\ &\quad + \delta\,\frac{B}{k\,I}\,\sinh k t \\ k &= \sqrt{G/I} \end{aligned}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "countersteer_phi", unit: "rad" },
      { tex: String.raw`\delta`, key: "countersteer_delta", unit: "rad" },
      { tex: "A", key: "countersteer_A", unit: "N·m" },
      { tex: "B", key: "countersteer_B", unit: "N·m·s" },
      { tex: "G", key: "countersteer_G", unit: "N·m" },
      { tex: "I", key: "countersteer_I", unit: "kg·m²" },
      { tex: "t", key: "countersteer_t", unit: "s" },
      { tex: "k", key: "countersteer_k", unit: "1/s" },
    ],
  },
  hold: {
    tex: String.raw`T = \frac{2\,I_0\,b\,\Delta\,v^2}{r\,h\,L\,\rho}`,
    symbols: [
      { tex: "T", key: "countersteer_T", unit: "N·m" },
      { tex: "I_0", key: "countersteer_I0", unit: "kg·m²" },
      { tex: "b", key: "countersteer_b", unit: "m" },
      { tex: String.raw`\Delta`, key: "countersteer_Delta", unit: "m" },
      { tex: "v", key: "countersteer_v", unit: "m/s" },
      { tex: "r", key: "countersteer_r", unit: "m" },
      { tex: "h", key: "countersteer_h", unit: "m" },
      { tex: "L", key: "countersteer_L", unit: "m" },
      { tex: String.raw`\rho`, key: "countersteer_rho", unit: "m" },
    ],
  },
});
