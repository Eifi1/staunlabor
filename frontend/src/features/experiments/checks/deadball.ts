import { exhibitChecks } from "../check-types";
import cases from "./deadball.json";
import { G } from "./symbols";

const BOUNCE = { tex: "e", key: "deadball_e" };
const BALL = { tex: "m", key: "deadball_m", unit: "kg" };
const ANSWERS = { tex: "M_e", key: "deadball_Me", unit: "kg" };
const HEIGHT = { tex: "H", key: "deadball_H", unit: "m" };
const WIDTH = { tex: "b", key: "deadball_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  twice: {
    tex: String.raw`\frac{J_1}{J_0} = \frac{1 + 1}{1 + 0} = 2`,
    symbols: [
      { tex: "J_1", key: "deadball_J1", unit: "N·s" },
      { tex: "J_0", key: "deadball_J0", unit: "N·s" },
    ],
  },
  tips: {
    tex: String.raw`\begin{gathered}\omega_k = 2p\,\sin\frac{\alpha}{2} \\ p = \sqrt{\frac{3g}{4R}}\end{gathered}`,
    symbols: [
      { tex: String.raw`\omega_k`, key: "deadball_wk", unit: "rad/s" },
      { tex: "p", key: "deadball_p", unit: "1/s" },
      { tex: String.raw`\alpha`, key: "deadball_alpha", unit: "rad" },
      G,
      { tex: "R", key: "deadball_R", unit: "m" },
    ],
  },
  beam: {
    tex: String.raw`y \approx \tfrac{2}{3}\,H`,
    symbols: [{ tex: "y", key: "deadball_y", unit: "m" }, HEIGHT],
  },
  rebound: {
    tex: String.raw`\frac{h'}{h} = e^2`,
    symbols: [{ tex: "h'", key: "deadball_h1", unit: "m" }, { tex: "h", key: "deadball_h", unit: "m" }, BOUNCE],
  },
  after: {
    tex: String.raw`\begin{gathered}v = u\,\frac{m - e\,M_e}{m + M_e} \\ M_e = \frac{3}{4}\,\frac{M\,H^2}{H^2 + b^2}\end{gathered}`,
    symbols: [
      { tex: "v", key: "deadball_v", unit: "m/s" },
      { tex: "u", key: "deadball_u", unit: "m/s" },
      BALL,
      BOUNCE,
      ANSWERS,
      { tex: "M", key: "deadball_M", unit: "kg" },
      HEIGHT,
      WIDTH,
    ],
  },
  lost: {
    tex: String.raw`\Delta = (1 - e^2)\,\frac{M_e}{m + M_e}`,
    symbols: [{ tex: String.raw`\Delta`, key: "deadball_delta" }, BOUNCE, ANSWERS, BALL],
  },
});
