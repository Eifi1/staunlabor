import { exhibitChecks } from "../check-types";
import cases from "./barcode.json";

export const CHECKS = exhibitChecks(cases, {
  pen: {
    tex: String.raw`\begin{gathered} S = 4 + 0 + 0 + 18 + 3 + 24 \\ {} + 1 + 9 + 3 + 9 + 9 + 9 = 89 \end{gathered}`,
    symbols: [{ tex: "S", key: "barcode_S12" }],
  },
  swap: {
    tex: String.raw`\begin{gathered} \Delta S = (3 \cdot 6 + 1) \\ {} - (3 \cdot 1 + 6) = 10 \end{gathered}`,
    symbols: [{ tex: "\\Delta S", key: "barcode_dS" }],
  },
  missed: {
    tex: String.raw`q = \frac{10}{18+16+\dots+2} = \frac{10}{90}`,
    symbols: [{ tex: "q", key: "barcode_q" }],
  },
  isbn: {
    tex: String.raw`\begin{gathered} S = 27 + 42 + 24 + 24 \\ {} + 3 + 10 + 2 = 132 = 12 \cdot 11 \end{gathered}`,
    symbols: [{ tex: "S", key: "barcode_S10" }],
  },
  iban: {
    tex: String.raw`r = Z - 97 \left\lfloor \tfrac{Z}{97} \right\rfloor = 1`,
    symbols: [
      { tex: "r", key: "barcode_r" },
      { tex: "Z", key: "barcode_Z" },
    ],
  },
  ahv: {
    tex: String.raw`\begin{gathered} p = 130 - (7 + 15 + 6 + 3 \\ {} + 2 + 9 + 4 + 15 + 6 \\ {} + 21 + 8 + 27) = 7 \end{gathered}`,
    symbols: [{ tex: "p", key: "barcode_p" }],
  },
});
