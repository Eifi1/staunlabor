import { exhibitChecks } from "../check-types";
import cases from "./birthday.json";

export const CHECKS = exhibitChecks(cases, {
  even_odds: {
    tex: String.raw`P(23) = 1 - \frac{365!}{(365-23)!\,365^{23}} = 1 - \prod_{i=1}^{22}\left(1 - \frac{i}{365}\right)`,
    symbols: [
      { tex: "P(n)", key: "birthday_P" },
      { tex: "i", key: "birthday_i" },
    ],
  },
  mean_first: {
    tex: String.raw`\bar n = 1 + Q(M), \qquad Q(M) = \sum_{k=1}^{M} \frac{M!}{(M-k)!\,M^k}, \qquad M = 365`,
    symbols: [
      { tex: String.raw`\bar n`, key: "birthday_mean" },
      { tex: "Q(M)", key: "birthday_Q" },
      { tex: "M", key: "birthday_M" },
      { tex: "k", key: "birthday_k" },
    ],
  },
  yours: {
    tex: String.raw`q(n) = 1 - \left(\frac{364}{365}\right)^{n} > \frac{1}{2} \quad\Rightarrow\quad n \ge 253`,
    symbols: [
      { tex: "q(n)", key: "birthday_q" },
      { tex: "n", key: "birthday_others" },
    ],
  },
  three: {
    tex: String.raw`N_k = \min\left\{N : P_k(N) > \tfrac{1}{2}\right\}, \qquad N_3 = 88`,
    symbols: [
      { tex: "N_k", key: "birthday_Nk" },
      { tex: "P_k(N)", key: "birthday_Pk" },
      { tex: "k", key: "birthday_kshare" },
    ],
  },
  real_births: {
    tex: String.raw`P(n) = 1 - n!\,e_n(p_1, \dots, p_{366}), \qquad p_d = \frac{w_d}{\sum_{e} w_e}, \qquad \min\left\{n : P(n) > \tfrac{1}{2}\right\} = 23`,
    symbols: [
      { tex: "P(n)", key: "birthday_P" },
      { tex: "e_n", key: "birthday_en" },
      { tex: "p_d", key: "birthday_pd" },
      { tex: "w_d", key: "birthday_wd" },
    ],
  },
  rooms: {
    tex: String.raw`\bar n_R = \frac{1}{R}\sum_{r=1}^{R} n_r \approx 1 + Q(365), \qquad R = 1000`,
    symbols: [
      { tex: String.raw`\bar n_R`, key: "birthday_mean_rooms" },
      { tex: "n_r", key: "birthday_nr" },
      { tex: "R", key: "birthday_R" },
      { tex: "Q(M)", key: "birthday_Q" },
    ],
  },
});
