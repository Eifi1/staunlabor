import { exhibitChecks } from "../check-types";
import cases from "./friendsfriends.json";

const OWN = { tex: "x_i", key: "friendsfriends_x" };
const FRIENDS = { tex: "y_i", key: "friendsfriends_y" };
const PEOPLE = { tex: "n", key: "friendsfriends_n" };
const LISTED = { tex: "F", key: "friendsfriends_F" };
const EACH = { tex: "G", key: "friendsfriends_G" };

export const CHECKS = exhibitChecks(cases, {
  listed: {
    tex: String.raw`F = \frac{\sum x_i^2}{\sum x_i} = \frac{60}{20}`,
    symbols: [LISTED, OWN],
  },
  each: {
    tex: String.raw`G = \frac{1}{n} \sum y_i = \frac{23.92}{8}`,
    symbols: [EACH, PEOPLE, FRIENDS],
  },
  fewer: {
    tex: String.raw`N = \#\{\,i : x_i < y_i\,\}`,
    symbols: [{ tex: "N", key: "friendsfriends_N" }, OWN, FRIENDS],
  },
  star: {
    tex: String.raw`G = \frac{(n-1)^2 + 1}{n} = \frac{82}{10}`,
    symbols: [EACH, PEOPLE],
  },
  exception: {
    tex: String.raw`M = \#\{\,i : x_i > y_i\,\}`,
    symbols: [{ tex: "M", key: "friendsfriends_M" }, OWN, FRIENDS],
  },
  marketville: {
    tex: String.raw`F = \frac{\sum k^2 N_k}{\sum k\,N_k} = \frac{1302}{388}`,
    symbols: [LISTED, { tex: "k", key: "friendsfriends_k" }, { tex: "N_k", key: "friendsfriends_Nk" }],
  },
});
