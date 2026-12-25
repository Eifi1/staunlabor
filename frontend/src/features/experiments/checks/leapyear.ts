import { exhibitChecks } from "../check-types";
import cases from "./leapyear.json";

const D = { tex: "d", key: "leapyear_d", unit: "d" };
const N = { tex: "N", key: "leapyear_N", unit: "a" };
const T = { tex: "T", key: "leapyear_T", unit: "d" };
const Y = { tex: String.raw`\bar{Y}`, key: "leapyear_Y", unit: "d" };

const APART = String.raw`N = \frac{1}{\lvert T - \bar{Y} \rvert}`;
const apart = (mean: string, year = "365.2422") => ({
  tex: String.raw`\begin{gathered} ${APART} \\ \bar{Y} = ${mean}\ \text{d} \\ T = ${year}\ \text{d} \end{gathered}`,
  symbols: [N, T, Y],
});

export const CHECKS = exhibitChecks(cases, {
  century: {
    tex: String.raw`\begin{gathered} d = 100\,(T - 365\ \text{d}) \\ T = 365.2422\ \text{d} \end{gathered}`,
    symbols: [D, T],
  },
  julian: apart("365.25"),
  reform: {
    tex: String.raw`\begin{gathered} -d = 365 \cdot 1257 \\ {} + L - 1257\,T \\ L = 314\ \text{d} \end{gathered}`,
    symbols: [D, { tex: "L", key: "leapyear_L", unit: "d" }, T],
  },
  gregorian: apart("365.2425"),
  march: apart("365.2425", "365.24237"),
  christmas: {
    tex: String.raw`c = 279 - 383 \cdot 0.2422`,
    symbols: [{ tex: "c", key: "leapyear_c", unit: "d" }],
  },
});
