import { exhibitChecks } from "../check-types";
import cases from "./snowball.json";

const SUN = { tex: "Q", key: "snowball_Q", unit: "W/m²" };
const OUT = { tex: "A", key: "snowball_A", unit: "W/m²" };
const PER_C = { tex: "B", key: "snowball_B", unit: "W/(m²·°C)" };
const CARRIED = { tex: "C", key: "snowball_C", unit: "W/(m²·°C)" };
const ICE = { tex: String.raw`\alpha_E`, key: "snowball_aE" };
const EDGE = { tex: "T_c", key: "snowball_Tc", unit: "°C" };
const SHARE = { tex: "g", key: "snowball_g" };
const EQUATOR = { tex: "s(0)", key: "snowball_s0" };

export const CHECKS = exhibitChecks(cases, {
  mean: {
    tex: String.raw`\begin{aligned} \bar T &= \frac{Q\,(1 - \alpha_E) - A}{B} \\ &= \frac{343 \cdot 0.38 - 202}{1.9} \end{aligned}`,
    symbols: [{ tex: String.raw`\bar T`, key: "snowball_Tm", unit: "°C" }, SUN, ICE, OUT, PER_C],
  },
  equator: {
    tex: String.raw`\begin{aligned} T_0 &= \frac{Q\,g - A}{B} \\ g &= (1 - \alpha_E)\,\frac{s(0) + C/B}{1 + C/B} \\ s(0) &= 1.241 \end{aligned}`,
    symbols: [{ tex: "T_0", key: "snowball_T0", unit: "°C" }, SHARE, SUN, ICE, OUT, PER_C, CARRIED, EQUATOR],
  },
  thaw: {
    tex: String.raw`\begin{aligned} Q_T &= \frac{A + B\,T_c}{g} \\ &= \frac{202 - 19}{0.4152} \end{aligned}`,
    symbols: [{ tex: "Q_T", key: "snowball_QT", unit: "W/m²" }, SHARE, OUT, PER_C, EDGE],
  },
  tip: {
    tex: String.raw`\begin{aligned} G_K &= A - A_0 \\ &= 202 - 211.641 \end{aligned}`,
    symbols: [{ tex: "G_K", key: "snowball_GK", unit: "W/m²" }, OUT, { tex: "A_0", key: "snowball_A0", unit: "W/m²" }],
  },
  latitude: {
    tex: String.raw`\begin{gathered} 0.347\,\eta^2 + 0.766\,\eta \\ {} - 0.596 = 0 \\ \varphi = \arcsin\eta \end{gathered}`,
    symbols: [
      { tex: String.raw`\eta`, key: "snowball_eta" },
      { tex: String.raw`\varphi`, key: "snowball_phi", unit: "°" },
    ],
  },
  gas: {
    tex: String.raw`\begin{aligned} G_T &= A + B\,T_c - Q\,g \\ &= 183 - 343 \cdot 0.4152 \end{aligned}`,
    symbols: [{ tex: "G_T", key: "snowball_GT", unit: "W/m²" }, SUN, SHARE, OUT, PER_C, EDGE],
  },
});
