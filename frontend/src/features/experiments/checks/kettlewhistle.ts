import { exhibitChecks } from "../check-types";
import cases from "./kettlewhistle.json";

const TONE = { tex: "f", key: "kettlewhistle_f", unit: "Hz" };
const HEAT = { tex: "P", key: "kettlewhistle_P", unit: "W" };
const HOLE = { tex: String.raw`\delta`, key: "kettlewhistle_delta", unit: "m" };
const SPEED = { tex: "U", key: "kettlewhistle_U", unit: "m/s" };
const DENSITY = { tex: String.raw`\rho`, key: "kettlewhistle_rho", unit: "kg/m³" };
const BOIL = { tex: "L_v", key: "kettlewhistle_Lv", unit: "J/kg" };
const SOUND = { tex: "c", key: "kettlewhistle_c", unit: "m/s" };
const SPOUT = { tex: "L", key: "kettlewhistle_L", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  rings: {
    tex: String.raw`\begin{gathered} f = 0.2\,\frac{U}{\delta} \\[4pt] U = \frac{4P}{\pi\,\delta^2\,\rho\,L_v} \end{gathered}`,
    symbols: [TONE, SPEED, HOLE, HEAT, DENSITY, BOIL],
  },
  chamber: {
    tex: String.raw`f_K = \frac{c}{2\pi}\sqrt{\frac{A}{V\,\delta}}`,
    symbols: [
      { tex: "f_K", key: "kettlewhistle_fK", unit: "Hz" },
      SOUND,
      { tex: "A", key: "kettlewhistle_A", unit: "m²" },
      { tex: "V", key: "kettlewhistle_V", unit: "m³" },
      HOLE,
    ],
  },
  spout: {
    tex: String.raw`\begin{gathered} f_3 = \frac{3\,c}{4L} \\[4pt] c = \sqrt{\frac{\gamma\,R\,T}{M}} \end{gathered}`,
    symbols: [
      { tex: "f_3", key: "kettlewhistle_f3", unit: "Hz" },
      SOUND,
      SPOUT,
      { tex: String.raw`\gamma`, key: "kettlewhistle_gamma" },
      { tex: "R", key: "kettlewhistle_R", unit: "J/(mol·K)" },
      { tex: "T", key: "kettlewhistle_T", unit: "K" },
      { tex: "M", key: "kettlewhistle_M", unit: "kg/mol" },
    ],
  },
  speed: {
    tex: String.raw`U = \frac{4P}{\pi\,\delta^2\,\rho\,L_v}`,
    symbols: [SPEED, HEAT, HOLE, DENSITY, BOIL],
  },
  switch: {
    tex: String.raw`P = 2000\,\frac{\pi\,\mu\,\delta\,L_v}{4}`,
    symbols: [HEAT, { tex: String.raw`\mu`, key: "kettlewhistle_mu", unit: "Pa·s" }, HOLE, BOIL],
  },
  meet: {
    tex: String.raw`\begin{gathered} f = 0.2\,\frac{4P}{\pi\,\delta^3\,\rho\,L_v} \\[4pt] f_1 = \frac{c}{4L} \end{gathered}`,
    symbols: [TONE, HEAT, HOLE, DENSITY, BOIL, { tex: "f_1", key: "kettlewhistle_f1", unit: "Hz" }, SOUND, SPOUT],
  },
});
