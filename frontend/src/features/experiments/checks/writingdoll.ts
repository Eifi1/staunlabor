import { exhibitChecks } from "../check-types";
import cases from "./writingdoll.json";

const BASE = { tex: "r_0", key: "writingdoll_r0", unit: "mm" };
const LEVER = { tex: "L", key: "writingdoll_L" };
const PIECES = { tex: "n", key: "writingdoll_n" };
const ALPHA = { tex: String.raw`\alpha`, key: "writingdoll_alpha", unit: "°" };
const RISE = { tex: "h", key: "writingdoll_h", unit: "mm" };
const TURN = { tex: "u", key: "writingdoll_u" };
const STEEP = String.raw`\tan\alpha = \frac{h}{r_0}\cdot\frac{n}{2\pi\,u}`;

export const CHECKS = exhibitChecks(cases, {
  largest: {
    tex: String.raw`r = r_0 + \frac{b}{L}`,
    symbols: [
      { tex: "r", key: "writingdoll_r", unit: "mm" },
      BASE,
      { tex: "b", key: "writingdoll_b", unit: "mm" },
      LEVER,
    ],
  },
  steepest: { tex: STEEP, symbols: [ALPHA, RISE, BASE, PIECES, TURN] },
  crowded: { tex: STEEP, symbols: [ALPHA, RISE, BASE, PIECES, TURN] },
  corner: {
    tex: String.raw`\begin{gathered} \Delta \approx L\,\rho\left(\frac{1}{\cos\alpha} - 1\right) \\[4pt] \tan\alpha = \frac{h}{r}\cdot\frac{n}{2\pi\,u} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "writingdoll_delta", unit: "mm" },
      LEVER,
      { tex: String.raw`\rho`, key: "writingdoll_rho", unit: "mm" },
      ALPHA,
      RISE,
      { tex: "r", key: "writingdoll_r", unit: "mm" },
      PIECES,
      TURN,
    ],
  },
  room: {
    tex: String.raw`a = \frac{2\pi\,r_0}{n}`,
    symbols: [{ tex: "a", key: "writingdoll_a", unit: "mm" }, BASE, PIECES],
  },
});
