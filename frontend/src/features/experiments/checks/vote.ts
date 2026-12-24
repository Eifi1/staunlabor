import { exhibitChecks } from "../check-types";
import cases from "./vote.json";

export const CHECKS = exhibitChecks(cases, {
  duel: {
    tex: String.raw`n_{CA} = 7 + 6 = 13`,
    symbols: [{ tex: "n_{CA}", key: "vote_nCA" }],
  },
  points: {
    tex: String.raw`\begin{aligned} P_B &= 2\,e_B + z_B \\ &= 2 \cdot 39 + 31 = 109 \end{aligned}`,
    symbols: [
      { tex: "P_B", key: "vote_PB" },
      { tex: "e_B", key: "vote_eB" },
      { tex: "z_B", key: "vote_zB" },
    ],
  },
  three: {
    tex: String.raw`p_3 = 3\,q_3 - \tfrac{1}{2} = 5.556\ \%`,
    symbols: [
      { tex: "p_3", key: "vote_p" },
      { tex: "q_3", key: "vote_q" },
    ],
  },
  hundred: {
    tex: String.raw`p_{101} = 3\,q_{101} - \tfrac{1}{2} = 8.690\ \%`,
    symbols: [
      { tex: "p_{101}", key: "vote_p" },
      { tex: "q_{101}", key: "vote_q" },
    ],
  },
  worth: {
    tex: String.raw`8 = 6 + 14\,g \;\Rightarrow\; g = \tfrac{1}{7}`,
    symbols: [{ tex: "g", key: "vote_g" }],
  },
  drawn: {
    tex: String.raw`\frac{K}{10\,000} = \frac{575}{10\,000} \approx p_3`,
    symbols: [
      { tex: "K", key: "vote_K" },
      { tex: "p_3", key: "vote_p" },
    ],
  },
});
