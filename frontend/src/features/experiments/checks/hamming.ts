import { exhibitChecks } from "../check-types";
import cases from "./hamming.json";

export const CHECKS = exhibitChecks(cases, {
  hamming_1950: {
    tex: String.raw`z_1 = r_1 \oplus r_3 \oplus r_5 \oplus r_7, \quad z_2 = r_2 \oplus r_3 \oplus r_6 \oplus r_7, \quad z_4 = r_4 \oplus r_5 \oplus r_6 \oplus r_7, \qquad s = 4z_4 + 2z_2 + z_1 = 101_2 = 5`,
    symbols: [
      { tex: "z_c", key: "hamming_zc" },
      { tex: "r_i", key: "hamming_ri" },
      { tex: "s", key: "hamming_s" },
    ],
  },
  tables: {
    tex: String.raw`x = (p_1, p_2, d_1, p_4, d_2, d_3, d_4, p_8), \qquad 2^4 = 16`,
    symbols: [
      { tex: "x", key: "hamming_x" },
      { tex: "p_c", key: "hamming_pc" },
      { tex: "d_i", key: "hamming_di" },
      { tex: "p_8", key: "hamming_p8" },
    ],
  },
  two_flips: {
    tex: String.raw`s = i \oplus j, \qquad \hat{x} = x \oplus e_i \oplus e_j \oplus e_s, \qquad \binom{7}{2} = 21`,
    symbols: [
      { tex: "i, j", key: "hamming_ij" },
      { tex: "s", key: "hamming_s" },
      { tex: String.raw`\hat{x}`, key: "hamming_xhat" },
      { tex: "e_i", key: "hamming_ei" },
    ],
  },
  eighth_bit: {
    tex: String.raw`p_8 = r_1 \oplus \cdots \oplus r_7, \qquad r_1 \oplus \cdots \oplus r_8 = 0,\ s \ne 0, \qquad \binom{8}{2} = 28`,
    symbols: [
      { tex: "p_8", key: "hamming_p8" },
      { tex: "r_i", key: "hamming_ri" },
      { tex: "s", key: "hamming_s" },
    ],
  },
  block_error: {
    tex: String.raw`p_B = \sum_{r=2}^{7} \binom{7}{r} f^r (1-f)^{7-r}, \qquad f = 0.1`,
    symbols: [
      { tex: "p_B", key: "hamming_pB" },
      { tex: "f", key: "hamming_f" },
      { tex: "r", key: "hamming_r" },
    ],
  },
  seven_percent: {
    tex: String.raw`p_b = \frac{1}{4} \sum_{e} f^{|e|} (1-f)^{7-|e|}\, w_d(e), \qquad f = 0.1`,
    symbols: [
      { tex: "p_b", key: "hamming_pb" },
      { tex: "f", key: "hamming_f" },
      { tex: "e", key: "hamming_e" },
      { tex: "w_d(e)", key: "hamming_wd" },
    ],
  },
});
