import { exhibitChecks } from "../check-types";
import cases from "./sunsync.json";

const I = { tex: "i", key: "sunsync_i", unit: "°" };
const A = { tex: "a", key: "sunsync_a", unit: "km" };
const R = { tex: "R", key: "sunsync_R", unit: "km" };
const N = { tex: "n", key: "sunsync_n", unit: "rad/s" };
const J2 = { tex: "J_2", key: "sunsync_J2" };
const MU = { tex: String.raw`\mu`, key: "sunsync_mu", unit: "km³/s²" };

const SYNC = String.raw`\cos i = -\left(\frac{a}{12\,352\ \text{km}}\right)^{7/2}`;

export const CHECKS = exhibitChecks(cases, {
  sentinel: {
    tex: String.raw`\begin{gathered} ${SYNC} \\ a = R + 786\ \text{km} \end{gathered}`,
    symbols: [I, A, R],
  },
  wikipedia: {
    tex: String.raw`\begin{gathered} ${SYNC} \\ a = 7200\ \text{km} \end{gathered}`,
    symbols: [I, A],
  },
  lap: {
    tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{a^3}{\mu}} \\ a = R + 893.79\ \text{km} \end{gathered}`,
    symbols: [{ tex: "T", key: "sunsync_T", unit: "s" }, A, R, MU],
  },
  westward: {
    tex: String.raw`\dot\Omega = -\frac{3}{2}\,J_2 \left(\frac{R}{a}\right)^{2} n\,\cos i`,
    symbols: [{ tex: String.raw`\dot\Omega`, key: "sunsync_node", unit: "°/d" }, J2, R, A, N, I],
  },
  limit: {
    tex: String.raw`\frac{3}{2}\,J_2 \left(\frac{R}{a}\right)^{2} \sqrt{\frac{\mu}{a^3}} = \omega_\odot`,
    symbols: [A, J2, R, MU, { tex: String.raw`\omega_\odot`, key: "sunsync_sun", unit: "rad/s" }],
  },
  latitude: {
    tex: String.raw`\begin{aligned} \sin\Delta &= -\frac{\tan 47^\circ}{\tan 98.62^\circ} \\ t &= 10.5\ \text{h} + \frac{\Delta}{15^\circ/\text{h}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "sunsync_Delta", unit: "°" },
      { tex: "t", key: "sunsync_t", unit: "h" },
    ],
  },
});
