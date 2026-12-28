import { exhibitChecks } from "../check-types";
import cases from "./wrongpresent.json";

const N = { tex: "n", key: "wrongpresent_n" };
const P0 = { tex: "p_0", key: "wrongpresent_p0" };
const D = { tex: "D", key: "wrongpresent_D" };

export const CHECKS = exhibitChecks(cases, {
  four: {
    tex: String.raw`p_0 = \frac{D}{n!} = \frac{9}{24}`,
    symbols: [P0, D, N],
  },
  ten: {
    tex: String.raw`\begin{gathered} p_0 = \frac{D}{n!} \\ n = 10,\ D = 1\,334\,961 \end{gathered}`,
    symbols: [P0, D, N],
  },
  two: {
    tex: String.raw`\begin{gathered} p_2 = \frac{D_2}{n!} \\ n = 7,\ D_2 = 924 \end{gathered}`,
    symbols: [{ tex: "p_2", key: "wrongpresent_p2" }, { tex: "D_2", key: "wrongpresent_D2" }, N],
  },
  crowd: {
    tex: String.raw`p_0 \to \frac{1}{e}`,
    symbols: [P0, { tex: "e", key: "wrongpresent_e" }],
  },
  average: {
    tex: String.raw`A = 1`,
    symbols: [{ tex: "A", key: "wrongpresent_A" }],
  },
  until: {
    tex: String.raw`W = \frac{1}{p_0} = \frac{24}{9}`,
    symbols: [{ tex: "W", key: "wrongpresent_W" }, P0],
  },
});
