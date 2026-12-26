import { exhibitChecks } from "../check-types";
import cases from "./permafrost.json";

const WARMTH = { tex: "I_t", key: "permafrost_It", unit: "°C·d" };
const COLD = { tex: "I_f", key: "permafrost_If", unit: "°C·d" };
const YEAR = { tex: "P", key: "permafrost_P", unit: "d" };
const SWING = { tex: "A", key: "permafrost_A", unit: "K" };
const MEAN = { tex: "T_m", key: "permafrost_Tm", unit: "°C" };
const ANGLE = { tex: "a", key: "permafrost_a", unit: "rad" };
const THAWED = { tex: "k_t", key: "permafrost_kt", unit: "W/(m·K)" };
const FROZEN = { tex: "k_f", key: "permafrost_kf", unit: "W/(m·K)" };
const BELOW = { tex: "T_u", key: "permafrost_Tu", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  warmth: {
    tex: String.raw`\begin{aligned} I_t &= \frac{P}{\pi}\,\big(A\sin a + T_m\,a\big) \\ \cos a &= \tfrac{3}{15} \end{aligned}`,
    symbols: [WARMTH, YEAR, SWING, MEAN, ANGLE],
  },
  depth: {
    tex: String.raw`\begin{aligned} \xi_t &= \sqrt{\frac{2\,k_t\,I_t}{L\,\varphi\,\rho}} \\ &= \sqrt{\frac{2 \cdot 1.55 \cdot 1230 \cdot 86\,400}{334\,000 \cdot 455}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\xi_t`, key: "permafrost_xi", unit: "m" },
      THAWED,
      WARMTH,
      { tex: "L", key: "permafrost_L", unit: "J/kg" },
      { tex: String.raw`\varphi`, key: "permafrost_phi" },
      { tex: String.raw`\rho`, key: "permafrost_rho", unit: "kg/m³" },
    ],
  },
  below: {
    tex: String.raw`\begin{aligned} T_u &= \frac{1}{P}\left(\frac{k_t}{k_f}\,I_t - I_f\right) \\ &= \frac{0.829 \cdot 1230 - 2325}{365} \end{aligned}`,
    symbols: [BELOW, YEAR, THAWED, FROZEN, WARMTH, COLD],
  },
  prudhoe: {
    tex: String.raw`\begin{aligned} z &= \frac{K\,(-T_u)}{q} \\ &= \frac{3.372 \cdot 10.9}{0.0552} \end{aligned}`,
    symbols: [
      { tex: "z", key: "permafrost_z", unit: "m" },
      { tex: "K", key: "permafrost_K", unit: "W/(m·K)" },
      BELOW,
      { tex: "q", key: "permafrost_q", unit: "W/m²" },
    ],
  },
  snow: {
    tex: String.raw`\begin{aligned} n &= \frac{k_t\,I_t}{k_f\,I_f} \\ &= \frac{1.55 \cdot 896}{1.87 \cdot 3086} \end{aligned}`,
    symbols: [{ tex: "n", key: "permafrost_n" }, THAWED, FROZEN, WARMTH, COLD],
  },
  peat: {
    tex: String.raw`\begin{aligned} T_u &= \frac{1}{P}\left(\frac{k_t}{k_f}\,I_t - I_f\right) \\ &= \frac{0.572 \cdot 1835 - 1652}{365} \end{aligned}`,
    symbols: [BELOW, YEAR, THAWED, FROZEN, WARMTH, COLD],
  },
});
