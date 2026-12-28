import { exhibitChecks } from "../check-types";
import cases from "./slipperyice.json";

const FRICTION = { tex: String.raw`\mu`, key: "slipperyice_mu" };
const TEMPERATURE = { tex: String.raw`\vartheta`, key: "slipperyice_theta", unit: "°C" };
const HARDNESS = { tex: "P_h", key: "slipperyice_Ph", unit: "MPa" };
const LOAD = { tex: "N", key: "slipperyice_N", unit: "N" };
const BALL = { tex: "a", key: "slipperyice_a", unit: "mm" };
const LAYER = [
  { tex: "c", key: "slipperyice_c" },
  { tex: String.raw`\Delta E`, key: "slipperyice_dE", unit: "J/mol" },
  { tex: "R", key: "slipperyice_R", unit: "J/(mol·K)" },
  { tex: "T", key: "slipperyice_T", unit: "K" },
];

export const CHECKS = exhibitChecks(cases, {
  cold: {
    tex: String.raw`\mu = c\,e^{\Delta E/(R\,T)}`,
    symbols: [FRICTION, ...LAYER],
  },
  best: {
    tex: String.raw`\begin{gathered} c\,e^{\Delta E/(R\,T)} \\[2pt] = \frac{4\sqrt{2}}{3\,\pi^{3/2}}\,\frac{1}{a}\sqrt{\frac{N}{P_h}} \end{gathered}`,
    symbols: [...LAYER, BALL, LOAD, HARDNESS],
  },
  joly: {
    tex: String.raw`P_m = -13.5\,\vartheta`,
    symbols: [{ tex: "P_m", key: "slipperyice_Pm", unit: "MPa" }, TEMPERATURE],
  },
  yields: {
    tex: String.raw`-13.5\,\vartheta = 19.2 - 1.01\,\vartheta`,
    symbols: [TEMPERATURE],
  },
  groove: {
    tex: String.raw`\mu = \frac{4\sqrt{2}}{3\,\pi^{3/2}}\,\frac{1}{a}\sqrt{\frac{N}{P_h}}`,
    symbols: [FRICTION, BALL, LOAD, HARDNESS],
  },
  way: {
    tex: String.raw`s = \frac{v^2}{2\,\mu\,g}`,
    symbols: [
      { tex: "s", key: "slipperyice_s", unit: "m" },
      { tex: "v", key: "slipperyice_v", unit: "m/s" },
      FRICTION,
      { tex: "g", key: "slipperyice_g", unit: "m/s²" },
    ],
  },
});
