import { exhibitChecks } from "../check-types";
import cases from "./sudoku.json";

const tries = { tex: "t", key: "sudoku_t" };

export const CHECKS = exhibitChecks(cases, {
  peers: { tex: String.raw`n = 8 + 8 + 4 = 20`, symbols: [{ tex: "n", key: "sudoku_n" }] },
  fillings: {
    tex: String.raw`P = \prod_z m_z = 4.628 \cdot 10^{38}`,
    symbols: [
      { tex: "P", key: "sudoku_p" },
      { tex: "m_z", key: "sudoku_m" },
    ],
  },
  guesses: { tex: String.raw`t = 25`, symbols: [tries] },
  easy: { tex: String.raw`t = 0`, symbols: [tries] },
  trap: { tex: String.raw`Z = 987\,654\,321`, symbols: [{ tex: "Z", key: "sudoku_z" }] },
  sixteen: { tex: String.raw`E = 0`, symbols: [{ tex: "E", key: "sudoku_e" }] },
});
