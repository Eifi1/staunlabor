import { exhibitChecks } from "../check-types";
import cases from "./levers.json";

const HAND = { tex: "F", key: "levers_F", unit: "N" };
const LOAD = { tex: "N", key: "levers_N", unit: "N" };
const HAND_ARM = { tex: "a", key: "levers_a", unit: "cm" };
const LOAD_ARM = { tex: "b", key: "levers_b", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  nut: {
    tex: String.raw`\begin{gathered}N = F\,\frac{a}{b} \\ = 18\cdot\frac{5.75}{0.75}\ \text{lb} = 138\ \text{lb}\end{gathered}`,
    symbols: [LOAD, HAND, HAND_ARM, LOAD_ARM],
  },
  joint: {
    tex: String.raw`\begin{gathered}J = N - F \\ = 138 - 18\ \text{lb} = 120\ \text{lb}\end{gathered}`,
    symbols: [{ tex: "J", key: "levers_J", unit: "N" }, LOAD, HAND],
  },
  scissors: {
    tex: String.raw`\begin{gathered}N = F\,\frac{a}{b} \\ = 70\cdot\frac{8}{4}\ \text{N}\end{gathered}`,
    symbols: [LOAD, HAND, HAND_ARM, LOAD_ARM],
  },
  half: {
    tex: String.raw`\begin{gathered}\frac{N}{F} = \frac{a}{b} = \frac{5}{10} \\ N = \frac{20}{2}\ \text{N}\end{gathered}`,
    symbols: [LOAD, HAND, HAND_ARM, LOAD_ARM],
  },
  way: {
    tex: String.raw`\begin{gathered}\frac{s_a}{s_b} = \frac{a}{b} \\ s_b = \frac{8}{0.5}\ \text{mm}\end{gathered}`,
    symbols: [
      { tex: "s_a", key: "levers_sa", unit: "mm" },
      { tex: "s_b", key: "levers_sb", unit: "mm" },
      HAND_ARM,
      LOAD_ARM,
    ],
  },
  walnut: {
    tex: String.raw`\begin{gathered}F_W = W\,\frac{b}{a} \\ = 273.96\cdot\frac{10}{4}\ \text{N}\end{gathered}`,
    symbols: [
      { tex: "F_W", key: "levers_FW", unit: "N" },
      { tex: "W", key: "levers_W", unit: "N" },
      HAND_ARM,
      LOAD_ARM,
    ],
  },
});
