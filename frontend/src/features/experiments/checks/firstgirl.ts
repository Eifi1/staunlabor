import { exhibitChecks } from "../check-types";
import cases from "./firstgirl.json";

const SIZE = { tex: "E[N]", key: "firstgirl_N" };
const CHANCE = { tex: "p", key: "firstgirl_p" };

export const CHECKS = exhibitChecks(cases, {
  children: { tex: String.raw`E[N] = \frac{1}{p}`, symbols: [SIZE, CHANCE] },
  own: {
    tex: String.raw`\begin{aligned} \bar a &= \sum_{n=1}^{\infty} \frac{1}{2^n} \cdot \frac{1}{n} \\ &= \ln 2 \end{aligned}`,
    symbols: [
      { tex: String.raw`\bar a`, key: "firstgirl_a" },
      { tex: "n", key: "firstgirl_n" },
    ],
  },
  ahead: {
    tex: String.raw`P = 1 - \frac{1}{2^{12}} \binom{12}{6}`,
    symbols: [{ tex: "P", key: "firstgirl_P" }],
  },
  natural: { tex: String.raw`E[N] = \frac{100 + 105}{100}`, symbols: [SIZE] },
  siblings: {
    tex: String.raw`g_J = \frac{\sigma^2 + m^2}{m}`,
    symbols: [
      { tex: "g_J", key: "firstgirl_g" },
      { tex: "m", key: "firstgirl_m" },
      { tex: String.raw`\sigma^2`, key: "firstgirl_s" },
    ],
  },
  drawn: {
    tex: String.raw`a = \frac{M}{K}`,
    symbols: [
      { tex: "a", key: "firstgirl_share" },
      { tex: "M", key: "firstgirl_M" },
      { tex: "K", key: "firstgirl_K" },
    ],
  },
});
