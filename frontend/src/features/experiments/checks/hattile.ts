import { exhibitChecks } from "../check-types";
import cases from "./hattile.json";

export const CHECKS = exhibitChecks(cases, {
  area: {
    tex: String.raw`\begin{gathered} A = \sqrt{3}\,\bigl(2a^2 + \sqrt{3}\,ab + b^2\bigr) \\ a = 1, \quad b = \sqrt{3} \end{gathered}`,
    symbols: [
      { tex: "A", key: "hattile_A" },
      { tex: "a", key: "hattile_a" },
      { tex: "b", key: "hattile_b" },
    ],
  },
  laid: {
    tex: String.raw`\frac{K}{N} = 8`,
    symbols: [
      { tex: "K", key: "hattile_K" },
      { tex: "N", key: "hattile_N" },
    ],
  },
  growth: {
    tex: String.raw`\frac{N_4}{N_3} \approx \varphi^4 = \left(\frac{1 + \sqrt{5}}{2}\right)^{\!4}`,
    symbols: [
      { tex: "N_n", key: "hattile_Nn" },
      { tex: String.raw`\varphi`, key: "hattile_phi" },
    ],
  },
  mirrored: {
    tex: String.raw`\begin{gathered} p' = p + s, \quad s' = 5p + 6s \\ \frac{p + s}{p} \to \varphi^4 \end{gathered}`,
    symbols: [
      { tex: "p, s", key: "hattile_ps" },
      { tex: "p', s'", key: "hattile_next" },
      { tex: String.raw`\varphi`, key: "hattile_phi" },
    ],
  },
  shell: {
    tex: String.raw`\frac{H}{3\,M} = 1`,
    symbols: [
      { tex: "H", key: "hattile_H" },
      { tex: "M", key: "hattile_M" },
    ],
  },
  ways: {
    tex: String.raw`W = \frac{360^\circ}{60^\circ} = 6`,
    symbols: [{ tex: "W", key: "hattile_W" }],
  },
});
