import { exhibitChecks } from "../check-types";
import cases from "./tictactoe.json";

const N = { tex: "N", key: "tictactoe_N" };

export const CHECKS = exhibitChecks(cases, {
  games: {
    tex: String.raw`N = 255\,168 < 9!`,
    symbols: [N, { tex: "9!", key: "tictactoe_orders" }],
  },
  first: {
    tex: String.raw`N_{\times} = 131\,184`,
    symbols: [{ tex: String.raw`N_{\times}`, key: "tictactoe_Nx" }],
  },
  positions: {
    tex: "S = 5478",
    symbols: [{ tex: "S", key: "tictactoe_S" }],
  },
  edge: {
    tex: "R = 1 + 2 + 1",
    symbols: [{ tex: "R", key: "tictactoe_R" }],
  },
  cut: {
    tex: String.raw`\begin{aligned} K &= (1 + 3 + 6 + 4) \\ &\quad - 2\,(1 + 1) \end{aligned}`,
    symbols: [{ tex: "K", key: "tictactoe_K" }],
  },
  guess: {
    tex: String.raw`P = \tfrac{2}{3}\left(1 - m \cdot \tfrac{1}{2}\right)`,
    symbols: [
      { tex: "P", key: "tictactoe_P" },
      { tex: "m", key: "tictactoe_m" },
    ],
  },
});
