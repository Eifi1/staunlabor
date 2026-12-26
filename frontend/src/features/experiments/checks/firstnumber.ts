import { exhibitChecks } from "../check-types";
import cases from "./firstnumber.json";

const INDEX = String.raw`w = \frac{m_h - m_t}{z_h - z_t}`;
const PULL = { tex: "w", key: "firstnumber_w" };
const LOW = { tex: "z_t", key: "firstnumber_zt" };
const HIGH = { tex: "z_h", key: "firstnumber_zh" };
const SAID_LOW = { tex: "m_t", key: "firstnumber_mt" };
const SAID_HIGH = { tex: "m_h", key: "firstnumber_mh" };
const MEAN = {
  tex: String.raw`\bar a = \frac{1}{n} \sum_{i=1}^{n} |a_i|`,
  symbols: [
    { tex: String.raw`\bar a`, key: "firstnumber_mean" },
    { tex: "a_i", key: "firstnumber_a" },
    { tex: "n", key: "firstnumber_n" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  wheel: { tex: INDEX, symbols: [PULL, SAID_LOW, SAID_HIGH, LOW, HIGH] },
  own: {
    tex: String.raw`x = z_t + \frac{m_t - z_t}{1 - w}`,
    symbols: [{ tex: "x", key: "firstnumber_x" }, LOW, SAID_LOW, PULL],
  },
  half: {
    tex: String.raw`w = \frac{y - x}{z - x}`,
    symbols: [
      PULL,
      { tex: "x", key: "firstnumber_x" },
      { tex: "y", key: "firstnumber_y" },
      { tex: "z", key: "firstnumber_z" },
    ],
  },
  students: MEAN,
  above: MEAN,
  people: { tex: INDEX, symbols: [PULL, SAID_LOW, SAID_HIGH, LOW, HIGH] },
});
