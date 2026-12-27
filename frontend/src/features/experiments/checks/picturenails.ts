import { exhibitChecks } from "../check-types";
import cases from "./picturenails.json";

const x1 = { tex: "x_1", key: "picturenails_x1" };
const x2 = { tex: "x_2", key: "picturenails_x2" };
const x3 = { tex: "x_3", key: "picturenails_x3" };
const back = { tex: "x_k^{-1}", key: "picturenails_back" };
const turns = { tex: "L", key: "picturenails_turns" };
const n = { tex: "n", key: "picturenails_n" };

export const CHECKS = exhibitChecks(cases, {
  trick: { tex: String.raw`x_1\, x_2\, x_1^{-1} x_2^{-1}`, symbols: [x1, x2, back] },
  three: { tex: "L = 2^n + 2^{n-1} - 2", symbols: [turns, n] },
  four_long: { tex: "L = 2^n + 2^{n-1} - 2", symbols: [turns, n] },
  four_short: { tex: "L = n^2", symbols: [turns, n] },
  two_of_three: { tex: String.raw`x_1\, x_2\, x_3\, x_1^{-1} x_2^{-1} x_3^{-1}`, symbols: [x1, x2, x3, back] },
  mixed: { tex: String.raw`x_1\, x_2\, x_3\, x_1^{-1} x_3^{-1} x_2^{-1}`, symbols: [x1, x2, x3, back] },
});
