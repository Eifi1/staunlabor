import { exhibitChecks } from "../check-types";
import cases from "./smallworld.json";

const STEPS = { tex: "L", key: "smallworld_L" };
const PEOPLE = { tex: "n", key: "smallworld_n" };
const FRIENDS = { tex: "k", key: "smallworld_k" };
const START = { tex: "C_0", key: "smallworld_C0" };

export const CHECKS = exhibitChecks(cases, {
  sketch: {
    tex: String.raw`\begin{gathered} L = \frac{2S + 5}{19} \\ S = 2\,(1+2+3+4)+5 \end{gathered}`,
    symbols: [STEPS, { tex: "S", key: "smallworld_S" }],
  },
  ring: {
    tex: String.raw`L \approx \frac{n}{2k}`,
    symbols: [STEPS, PEOPLE, FRIENDS],
  },
  clique: {
    tex: String.raw`C_0 = \frac{3\,(k-2)}{4\,(k-1)}`,
    symbols: [START, FRIENDS],
  },
  cubed: {
    tex: String.raw`C \approx C_0\,(1-p)^3`,
    symbols: [{ tex: "C", key: "smallworld_C" }, START, { tex: "p", key: "smallworld_p" }],
  },
  random: {
    tex: String.raw`L \approx \frac{\ln n}{\ln k}`,
    symbols: [STEPS, PEOPLE, FRIENDS],
  },
  letters: {
    tex: String.raw`Z = \frac{\sum z\,N_z}{\sum N_z}`,
    symbols: [
      { tex: "Z", key: "smallworld_Z" },
      { tex: "z", key: "smallworld_z" },
      { tex: "N_z", key: "smallworld_N" },
    ],
  },
});
