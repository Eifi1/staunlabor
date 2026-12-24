import { exhibitChecks } from "../check-types";
import cases from "./surfer.json";

export const CHECKS = exhibitChecks(cases, {
  eleven: {
    tex: String.raw`x_B = \frac{222\,822\,800}{579\,662\,461}`,
    symbols: [{ tex: "x_B", key: "surfer_xB", unit: "%" }],
  },
  half: {
    tex: String.raw`x_E = \frac{12\,(4 d^2 - 3 d - 1)}{7 d^4 + 28 d^2 + 12 d - 132}`,
    symbols: [
      { tex: "x_E", key: "surfer_xE", unit: "%" },
      { tex: "d", key: "surfer_d" },
    ],
  },
  three: {
    tex: String.raw`x_A = x_C, \quad x_B = \tfrac12 x_A, \quad x_C = \tfrac12 x_A + x_B, \quad x_A + x_B + x_C = 1`,
    symbols: [{ tex: "x_A, x_B, x_C", key: "surfer_xABC", unit: "%" }],
  },
  farm: {
    tex: String.raw`y = \frac{x}{1 - d^2} + \frac{d}{1 + d} \cdot \frac{m}{N}, \qquad x = \frac{1 - d^6}{N}`,
    symbols: [
      { tex: "y", key: "surfer_y", unit: "%" },
      { tex: "x", key: "surfer_x" },
      { tex: "d", key: "surfer_d" },
      { tex: "m", key: "surfer_m" },
      { tex: "N", key: "surfer_N" },
    ],
  },
  rate: {
    tex: String.raw`\frac{e_{k+1}}{e_k} \to |\lambda_2| = d`,
    symbols: [
      { tex: "e_k", key: "surfer_e" },
      { tex: String.raw`\lambda_2`, key: "surfer_lambda" },
      { tex: "d", key: "surfer_d" },
    ],
  },
  run: {
    tex: String.raw`\frac{n_B}{n} \approx x_B`,
    symbols: [
      { tex: "n_B", key: "surfer_nB" },
      { tex: "n", key: "surfer_n" },
      { tex: "x_B", key: "surfer_xB", unit: "%" },
    ],
  },
});
