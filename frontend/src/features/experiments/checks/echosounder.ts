import { exhibitChecks } from "../check-types";
import cases from "./echosounder.json";

const E = { tex: "e", key: "echosounder_e", unit: "m" };
const H = { tex: "h", key: "echosounder_h", unit: "m" };
const THETA = { tex: String.raw`\theta`, key: "echosounder_theta", unit: "°" };
const BETA = { tex: String.raw`\beta`, key: "echosounder_beta", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  time: {
    tex: String.raw`t = \frac{2\,h}{c}`,
    symbols: [{ tex: "t", key: "echosounder_t", unit: "s" }, H, { tex: "c", key: "echosounder_c", unit: "m/s" }],
  },
  top: {
    tex: String.raw`\begin{aligned} c &= a_1 + a_2 T + a_3 T^2 \\ &\quad + a_4 T^3 + a_5 (S - 35) \\ &\quad + a_8 T (S - 35) \end{aligned}`,
    symbols: [
      { tex: "c", key: "echosounder_c", unit: "m/s" },
      { tex: "T", key: "echosounder_T", unit: "°C" },
      { tex: "S", key: "echosounder_S", unit: "‰" },
      { tex: String.raw`a_1 \ldots a_8`, key: "echosounder_a" },
    ],
  },
  spot: {
    tex: String.raw`d = 2\,h\,\tan\frac{\beta}{2}`,
    symbols: [{ tex: "d", key: "echosounder_d", unit: "m" }, H, BETA],
  },
  slope: {
    tex: String.raw`e = h\,\cos\theta`,
    symbols: [E, H, THETA],
  },
  shown: {
    tex: String.raw`\tan\theta' = \sin\theta`,
    symbols: [{ tex: String.raw`\theta'`, key: "echosounder_shown", unit: "°" }, THETA],
  },
  wall: {
    tex: String.raw`\begin{aligned} e &= \min_x \sqrt{x^2 + h(x)^2} \\ |x| &\le h(x)\,\tan\frac{\beta}{2} \end{aligned}`,
    symbols: [E, { tex: "x", key: "echosounder_x", unit: "m" }, { ...H, tex: "h(x)" }, BETA],
  },
});
