import { exhibitChecks } from "../check-types";
import cases from "./threeflips.json";

const NUMBERS = { tex: String.raw`AA,\, AB,\, BB,\, BA`, key: "threeflips_numbers" };
const CHANCE = {
  tex: String.raw`P_B = \frac{AA - AB}{AA - AB + BB - BA}`,
  symbols: [{ tex: "P_B", key: "threeflips_PB" }, NUMBERS],
};

export const CHECKS = exhibitChecks(cases, {
  heads: CHANCE,
  pair: CHANCE,
  even: CHANCE,
  wait: {
    tex: String.raw`w_A = 2 \cdot AA`,
    symbols: [
      { tex: "w_A", key: "threeflips_w" },
      { tex: "AA", key: "threeflips_AA" },
    ],
  },
  length: {
    tex: String.raw`\ell = \frac{2\,(AA \cdot BB - AB \cdot BA)}{AA + BB - AB - BA}`,
    symbols: [{ tex: String.raw`\ell`, key: "threeflips_length" }, NUMBERS],
  },
  drawn: CHANCE,
});
