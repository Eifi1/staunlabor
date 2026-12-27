import { exhibitChecks } from "../check-types";
import cases from "./sauerkraut.json";

const PH = { tex: String.raw`\mathrm{pH}`, key: "sauerkraut_ph" };
const FREE = { tex: "H", key: "sauerkraut_H", unit: "mmol/L" };
const DAY = { tex: "t", key: "sauerkraut_t", unit: "d" };
const ACID = [
  { tex: "L", key: "sauerkraut_L", unit: "mmol/L" },
  FREE,
  PH,
  { tex: "M", key: "sauerkraut_M", unit: "g/mol" },
];
/** The acid of which so much is undissociated, in the cabbage's juice. */
const acidWith = (free: string) =>
  String.raw`\begin{gathered} H\,10^{\mathrm{pH} - 3.86} = 25\,(6 - \mathrm{pH}) \\[4pt] H = ${free} \\[4pt] L = H + 25\,(6 - \mathrm{pH}) \\[4pt] m = L\,M \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  double: {
    tex: String.raw`t_2 = \frac{\ln 2}{\mu} = 120\,\mathrm{min}`,
    symbols: [
      { tex: "t_2", key: "sauerkraut_t2", unit: "min" },
      { tex: String.raw`\mu`, key: "sauerkraut_mu", unit: "1/min" },
    ],
  },
  barrel2: { tex: String.raw`\mathrm{pH}(t = 2) = 4.5`, symbols: [PH, DAY] },
  barrel4: { tex: String.raw`\mathrm{pH}(t = 4) = 4.1`, symbols: [PH, DAY] },
  early: {
    tex: String.raw`\begin{aligned} \mu &= 0.00235 \cdot (0.976 - 0.926) \\ &\quad\cdot (6 - 4.23)(9.53 - 6) \\ &\quad\cdot (10 + 3.32)^2 \\[4pt] n &= \frac{24\,\mu}{\ln 2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\mu`, key: "sauerkraut_mu", unit: "1/h" },
      { tex: "n", key: "sauerkraut_n", unit: "1/d" },
    ],
  },
  stop: { tex: acidWith("10.7"), symbols: [...ACID, { tex: "m", key: "sauerkraut_m", unit: "g/L" }] },
  end: { tex: acidWith("35.59"), symbols: [...ACID, { tex: "m", key: "sauerkraut_m", unit: "g/L" }] },
});
