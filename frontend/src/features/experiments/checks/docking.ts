import { exhibitChecks } from "../check-types";
import cases from "./docking.json";

const N = { tex: "n", key: "docking_n", unit: "1/s" };
const DV = { tex: String.raw`\Delta v`, key: "docking_dv", unit: "m/s" };
const MU = { tex: String.raw`\mu`, key: "docking_mu", unit: "m³/s²" };
const A = { tex: "a", key: "docking_a", unit: "m" };
const L = { tex: "L", key: "docking_L", unit: "m" };
const S = { tex: "s", key: "docking_s", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  rate: {
    tex: String.raw`\begin{gathered} n = \sqrt{\frac{\mu}{a^3}} \\ a = 6\,793\,137\ \text{m} \end{gathered}`,
    symbols: [N, MU, A],
  },
  above: {
    tex: String.raw`\begin{aligned} h &= \frac{2\,\Delta v}{n}\,(1 - \cos nt) \\ nt &= \pi: \quad h = \frac{4\,\Delta v}{n} \end{aligned}`,
    symbols: [{ tex: "h", key: "docking_h", unit: "m" }, DV, N, { tex: "t", key: "docking_t", unit: "s" }],
  },
  behind: {
    tex: String.raw`\begin{aligned} s &= -L \\ &\quad + \frac{\Delta v}{n}\,(4\sin nt - 3nt) \\ nt &= 2\pi: \\ s &= -L - \frac{6\pi\,\Delta v}{n} \end{aligned}`,
    symbols: [S, L, DV, N, { tex: "t", key: "docking_t", unit: "s" }],
  },
  phasing: {
    tex: String.raw`\begin{aligned} T_2 &= T_1 - \frac{L}{v_1} \\ a_2 &= \left(\frac{\sqrt{\mu}\,T_2}{2\pi}\right)^{2/3} \\ \Delta v &= v_1 - \sqrt{\mu\left(\frac{2}{a} - \frac{1}{a_2}\right)} \end{aligned}`,
    symbols: [
      { tex: "T_1", key: "docking_T1", unit: "s" },
      { tex: "T_2", key: "docking_T2", unit: "s" },
      L,
      { tex: "v_1", key: "docking_v1", unit: "m/s" },
      A,
      { tex: "a_2", key: "docking_a2", unit: "m" },
      MU,
      DV,
    ],
  },
  upwards: {
    tex: String.raw`\begin{aligned} s &= -L - \frac{2u}{n}\,(1 - \cos nt) \\ nt &= \pi: \quad s = -L - \frac{4u}{n} \end{aligned}`,
    symbols: [S, L, { tex: "u", key: "docking_u", unit: "m/s" }, N, { tex: "t", key: "docking_t", unit: "s" }],
  },
  hurry: {
    tex: String.raw`\begin{gathered} \delta v_0 = -\Phi_{rv}^{-1}\,\Phi_{rr}\,\delta r_0 \\ \Delta v = 2\,|\delta v_0| \end{gathered}`,
    symbols: [
      { tex: String.raw`\delta v_0`, key: "docking_v0", unit: "m/s" },
      { tex: String.raw`\Phi_{rv},\ \Phi_{rr}`, key: "docking_phi" },
      { tex: String.raw`\delta r_0`, key: "docking_r0", unit: "m" },
      { tex: String.raw`\Delta v`, key: "docking_both", unit: "m/s" },
    ],
  },
});
