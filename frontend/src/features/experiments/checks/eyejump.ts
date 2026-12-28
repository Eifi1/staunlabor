import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./eyejump.json";

const JUMP: CheckSymbol = { tex: "D", key: "eyejump_D", unit: "ms" };
const ANGLE: CheckSymbol = { tex: "A", key: "eyejump_A", unit: "°" };
const LEAD: CheckSymbol = { tex: "L", key: "eyejump_L", unit: "ms" };
const FIRST: CheckSymbol = { tex: "S", key: "eyejump_S", unit: "ms" };
const NEXT: CheckSymbol = { tex: "R", key: "eyejump_R", unit: "ms" };
const EXCESS: CheckSymbol = { tex: "E", key: "eyejump_E", unit: "ms" };

/** What seems a second after a jump, by the jump and the 50 ms before it. */
const SECOND = {
  tex: String.raw`S = R - D - L`,
  symbols: [FIRST, NEXT, JUMP, LEAD],
};

export const CHECKS = exhibitChecks(cases, {
  narrow: SECOND,
  wide: SECOND,
  jump: {
    tex: String.raw`D = 21\,\mathrm{ms} + 2.2\,\tfrac{\mathrm{ms}}{°}\cdot A`,
    symbols: [JUMP, ANGLE],
  },
  lengths: {
    tex: String.raw`\begin{gathered} E = D + L, \\[0.4em] \tfrac{1}{4}(87 + 95 + 126 + 119) \\[0.2em] = 106.75 \end{gathered}`,
    symbols: [EXCESS, JUMP, LEAD],
  },
  faster: {
    tex: String.raw`C = R\left(1 - \frac{1}{1.12}\right)`,
    symbols: [{ tex: "C", key: "eyejump_C", unit: "ms" }, NEXT],
  },
  chance: {
    tex: String.raw`p = \frac{D + L}{R}`,
    symbols: [{ tex: "p", key: "eyejump_p" }, JUMP, LEAD, NEXT],
  },
});
