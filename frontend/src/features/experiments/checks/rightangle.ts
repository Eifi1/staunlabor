import { exhibitChecks } from "../check-types";
import cases from "./rightangle.json";

const PHI = { tex: String.raw`\varphi`, key: "rightangle_phi", unit: "°" };
const THETA = { tex: String.raw`\theta`, key: "rightangle_theta", unit: "°" };
const M1 = { tex: "M", key: "rightangle_M", unit: "kg" };
const M2 = { tex: "m", key: "rightangle_m", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  right: {
    tex: String.raw`2\,v_1'\,v_2'\cos\psi = 0 \;\Rightarrow\; \psi = 90^\circ`,
    symbols: [
      { tex: "v_1',\\ v_2'", key: "rightangle_v12", unit: "m/s" },
      { tex: String.raw`\psi`, key: "rightangle_psi", unit: "°" },
    ],
  },
  keeps: {
    tex: String.raw`\begin{aligned} v_1' &= v\,\sin\theta \\ v &= 0.5\ \text{m/s}, \quad \sin\theta = 0.8 \end{aligned}`,
    symbols: [
      { tex: "v_1'", key: "rightangle_v1", unit: "m/s" },
      { tex: "v", key: "rightangle_v", unit: "m/s" },
      THETA,
    ],
  },
  heavy: {
    tex: String.raw`\begin{aligned} \tan\varphi &= \frac{m\,\sin\chi}{M + m\,\cos\chi} \\ \theta &= \frac{180^\circ - \chi}{2}, \quad m = 2M \end{aligned}`,
    symbols: [PHI, THETA, { tex: String.raw`\chi`, key: "rightangle_chi", unit: "°" }, M1, M2],
  },
  hydrogen: {
    tex: String.raw`\begin{aligned} \frac{M}{m} &= \frac{\sin(2\theta + \varphi)}{\sin\varphi} \\ \theta &= 65^\circ 39', \quad \frac{m}{M} = 0.2517 \end{aligned}`,
    symbols: [M1, M2, PHI, THETA],
  },
  oxygen: {
    tex: String.raw`\begin{aligned} \frac{M}{m} &= \frac{\sin(2\theta + \varphi)}{\sin\varphi} \\ \theta &= 45^\circ 12', \quad \frac{m}{M} = \frac{16}{4} \end{aligned}`,
    symbols: [M1, M2, PHI, THETA],
  },
  loss: {
    tex: String.raw`\begin{aligned} \tan\psi &= \frac{\sin\theta}{\tfrac{1}{2}(1 - e)\cos\theta} \\ \theta &= 30^\circ, \quad e = 0.9 \end{aligned}`,
    symbols: [{ tex: String.raw`\psi`, key: "rightangle_psi", unit: "°" }, THETA, { tex: "e", key: "rightangle_e" }],
  },
});
