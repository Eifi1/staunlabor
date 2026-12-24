import { exhibitChecks } from "../check-types";
import cases from "./snowflake.json";

export const CHECKS = exhibitChecks(cases, {
  first: {
    tex: String.raw`w_1 = \beta + \frac{3}{12}\,\beta + \gamma`,
    symbols: [
      { tex: "w_1", key: "snowflake_w1" },
      { tex: String.raw`\beta`, key: "snowflake_beta" },
      { tex: String.raw`\gamma`, key: "snowflake_gamma" },
    ],
  },
  plate: {
    tex: String.raw`N = 1 + 3\,n\,(n + 1), \qquad n = \gamma\,t`,
    symbols: [
      { tex: "N", key: "snowflake_N" },
      { tex: "n", key: "snowflake_n" },
      { tex: String.raw`\gamma`, key: "snowflake_gamma" },
      { tex: "t", key: "snowflake_t" },
    ],
  },
  water: {
    tex: String.raw`\sum w = (1 - \beta) + \sum\,(\beta - u) + \gamma\,Z`,
    symbols: [
      { tex: "w", key: "snowflake_w" },
      { tex: String.raw`\beta`, key: "snowflake_beta" },
      { tex: "u", key: "snowflake_u" },
      { tex: String.raw`\gamma`, key: "snowflake_gamma" },
      { tex: "Z", key: "snowflake_Z" },
    ],
  },
  corner: {
    tex: String.raw`\frac{a_\mathrm{c}}{a_\mathrm{m}}, \qquad a = \tfrac{1}{12}\sum_{i=1}^{6} u_i`,
    symbols: [
      { tex: String.raw`a_\mathrm{c}`, key: "snowflake_ac" },
      { tex: String.raw`a_\mathrm{m}`, key: "snowflake_am" },
      { tex: "u_i", key: "snowflake_ui" },
    ],
  },
  alike: {
    tex: String.raw`g = \frac{N_6}{N}`,
    symbols: [
      { tex: "g", key: "snowflake_g" },
      { tex: "N_6", key: "snowflake_N6" },
      { tex: "N", key: "snowflake_N" },
    ],
  },
});
