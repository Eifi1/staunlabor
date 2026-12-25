import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./flashlag.json";

const LAG: CheckSymbol = { tex: "T", key: "flashlag_T", unit: "ms" };
const AVERAGED: CheckSymbol = { tex: "A", key: "flashlag_A", unit: "ms" };
const TURN: CheckSymbol = { tex: String.raw`t_\mathrm{c}`, key: "flashlag_tc", unit: "ms" };

export const CHECKS = exhibitChecks(cases, {
  slower: {
    tex: String.raw`\begin{gathered} A = T, \\[0.4em] \frac{3.3°}{180°/\mathrm{s}} = 18.3\ \mathrm{ms} \end{gathered}`,
    symbols: [AVERAGED, LAG],
  },
  stopped: {
    tex: String.raw`A = 0, \qquad t_\mathrm{c} = 0`,
    symbols: [AVERAGED, TURN],
  },
  turned: {
    tex: String.raw`\begin{gathered} A = -T, \\[0.4em] \frac{-6.47°}{360°/\mathrm{s}} = -18.0\ \mathrm{ms} \end{gathered}`,
    symbols: [AVERAGED, LAG],
  },
  cancelled: {
    tex: String.raw`\begin{gathered} A = 0, \\[0.4em] t_\mathrm{c} = 2T\left(1 - \tfrac{1}{\sqrt{2}}\right) \end{gathered}`,
    symbols: [AVERAGED, TURN, LAG],
  },
  aligned: {
    tex: String.raw`P = \Phi\!\left(\frac{T}{\sigma}\right)`,
    symbols: [
      { tex: "P", key: "flashlag_P" },
      { tex: String.raw`\Phi`, key: "flashlag_Phi" },
      LAG,
      { tex: String.raw`\sigma`, key: "flashlag_sigma", unit: "ms" },
    ],
  },
  way: {
    tex: String.raw`d = v\,T`,
    symbols: [{ tex: "d", key: "flashlag_d", unit: "%" }, { tex: "v", key: "flashlag_v", unit: "%/s" }, LAG],
  },
});
