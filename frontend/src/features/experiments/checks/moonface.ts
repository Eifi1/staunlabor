import { exhibitChecks } from "../check-types";
import cases from "./moonface.json";

const TURN = { tex: "T", key: "moonface_T", unit: "s" };
const DISTANCE = { tex: "a", key: "moonface_a", unit: "m" };
const G = { tex: "G", key: "moonface_G", unit: "m³/(kg·s²)" };
const MASSES = { tex: "M, m", key: "moonface_masses", unit: "kg" };
const TIME = { tex: "t", key: "moonface_t", unit: "s" };
const GIVE = { tex: "k_2/Q", key: "moonface_give" };
const RADIUS = { tex: "R", key: "moonface_R", unit: "m" };
const RATES = [
  { tex: String.raw`\omega_0`, key: "moonface_omega0", unit: "rad/s" },
  { tex: "n", key: "moonface_n", unit: "rad/s" },
];

const MONTH = {
  tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{G(M + m)}}`,
  symbols: [TURN, DISTANCE, G, MASSES],
};

export const CHECKS = exhibitChecks(cases, {
  month: MONTH,
  titan: MONTH,
  iapetus: {
    tex: String.raw`t\,\frac{k_2}{Q} = 3.6 \cdot 10^5\ \text{a}`,
    symbols: [TIME, GIVE],
  },
  sixth: {
    tex: String.raw`\frac{t(2a)}{t(a)} = 2^6 = 64`,
    symbols: [TIME, DISTANCE],
  },
  himalia: {
    tex: String.raw`\omega = \omega_0 - \dot\omega\,t \approx \omega_0`,
    symbols: [
      { tex: String.raw`\omega`, key: "moonface_omega", unit: "rad/s" },
      RATES[0],
      { tex: String.raw`\dot\omega`, key: "moonface_omegadot", unit: "rad/s²" },
      TIME,
    ],
  },
  time: {
    tex: String.raw`\begin{aligned} t &= 2 \cdot \frac{\omega_0\,a^6 \cdot 0.4\,m R^2}{3\,G M^2\,(k_2/Q)\,R^5} \\ &\quad \cdot \left(1 - \frac{n}{\omega_0}\right) \end{aligned}`,
    symbols: [TIME, ...RATES, DISTANCE, MASSES, RADIUS, G, GIVE],
  },
});
