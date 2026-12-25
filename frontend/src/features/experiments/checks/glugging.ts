import { exhibitChecks } from "../check-types";
import cases from "./glugging.json";

const TIME = { tex: "T_e", key: "glugging_te", unit: "s" };
const OPEN = { tex: "T_0", key: "glugging_t0", unit: "s" };
const HEIGHT = { tex: "H", key: "glugging_height", unit: "m" };
const WIDTH = { tex: "D", key: "glugging_width", unit: "m" };
const HOLE = { tex: "d", key: "glugging_hole", unit: "m" };
const GRAVITY = { tex: "g", key: "glugging_g", unit: "m/s²" };
const PERIOD = { tex: "T", key: "glugging_period", unit: "s" };
const WATER = { tex: String.raw`\rho`, key: "glugging_rho", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  scaling: {
    tex: String.raw`\begin{gathered} T_e = \frac{3.0\,H}{\sqrt{g\,D}}\left(\frac{D}{d}\right)^{5/2} \\[4pt] H = 0.447\ \text{m} \\ D = 0.11\ \text{m}, \quad d = 0.03\ \text{m} \end{gathered}`,
    symbols: [TIME, HEIGHT, WIDTH, HOLE, GRAVITY],
  },
  filmed: {
    tex: String.raw`\begin{gathered} T_e \approx 8\ \text{s} \\ V = 490\ \text{mL}, \quad d = 21.6\ \text{mm} \end{gathered}`,
    symbols: [TIME, { tex: "V", key: "glugging_volume", unit: "mL" }, { tex: "d", key: "glugging_hole", unit: "mm" }],
  },
  rhythm: {
    tex: String.raw`\begin{gathered} f = \frac{1}{T} \approx 6\ \text{Hz} \\ h = 21\ \text{cm}, \quad d = 30\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "f", key: "glugging_f", unit: "Hz" },
      PERIOD,
      { tex: "h", key: "glugging_water", unit: "cm" },
      { tex: "d", key: "glugging_hole", unit: "mm" },
    ],
  },
  spring: {
    tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{\rho\,z\,(h + m)}{\gamma\,p_0}} \\[4pt] m = \left(\frac{D}{d}\right)^{2}\left(l + \frac{\pi d}{4}\right) \\[4pt] z = h = 0.08\ \text{m}, \quad l = 0.025\ \text{m} \\ D = 0.0625\ \text{m} \\ d = 0.0216\ \text{m} \end{gathered}`,
    symbols: [
      PERIOD,
      WATER,
      { tex: "z", key: "glugging_air", unit: "m" },
      { tex: "h", key: "glugging_water", unit: "m" },
      { tex: "m", key: "glugging_mass", unit: "m" },
      { tex: String.raw`\gamma`, key: "glugging_gamma" },
      { tex: "p_0", key: "glugging_p0", unit: "Pa" },
      WIDTH,
      HOLE,
      { tex: "l", key: "glugging_neck", unit: "m" },
    ],
  },
  torricelli: {
    tex: String.raw`\begin{gathered} T_0 = \left(\frac{D}{d}\right)^{2}\sqrt{\frac{2H}{g}} \\[4pt] H = 0.16\ \text{m} \\ D = 0.0625\ \text{m} \\ d = 0.0216\ \text{m} \end{gathered}`,
    symbols: [OPEN, HEIGHT, WIDTH, HOLE, GRAVITY],
  },
  swirl: {
    tex: String.raw`\begin{gathered} T_s = T_0\sqrt{\frac{1+x}{(1-x)^3} + \frac{2.2\,\rho_a}{\rho\,x^2}} \\[4pt] T_0 = 1.512\ \text{s}, \quad x = 0.25 \end{gathered}`,
    symbols: [
      { tex: "T_s", key: "glugging_ts", unit: "s" },
      OPEN,
      { tex: "x", key: "glugging_core" },
      { tex: String.raw`\rho_a`, key: "glugging_rhoa", unit: "kg/m³" },
      WATER,
    ],
  },
});
