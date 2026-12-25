import { exhibitChecks } from "../check-types";
import cases from "./maze.json";

export const CHECKS = exhibitChecks(cases, {
  count: {
    tex: String.raw`N = \det L'`,
    symbols: [
      { tex: "N", key: "maze_N" },
      { tex: "L'", key: "maze_L" },
    ],
  },
  round: {
    tex: String.raw`s = 2\,(C - 1)`,
    symbols: [
      { tex: "s", key: "maze_s" },
      { tex: "C", key: "maze_C" },
    ],
  },
  turns: { tex: String.raw`z = -\frac{360^\circ}{90^\circ}`, symbols: [{ tex: "z", key: "maze_z" }] },
  drunk: {
    tex: String.raw`\bar n_{1\to 2} + \bar n_{2\to 1} = 2\,P\,d`,
    symbols: [
      { tex: String.raw`\bar n_{1\to 2}`, key: "maze_n12" },
      { tex: String.raw`\bar n_{2\to 1}`, key: "maze_n21" },
      { tex: "P", key: "maze_P" },
      { tex: "d", key: "maze_d" },
    ],
  },
  dead_ends: {
    tex: String.raw`p = \frac{8}{\pi^2}\left(1 - \frac{2}{\pi}\right)`,
    symbols: [{ tex: "p", key: "maze_p" }],
  },
  filling: {
    tex: "d = R - 1",
    symbols: [
      { tex: "d", key: "maze_d" },
      { tex: "R", key: "maze_rest" },
    ],
  },
});
