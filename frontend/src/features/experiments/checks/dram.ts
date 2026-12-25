import { exhibitChecks } from "../check-types";
import cases from "./dram.json";

const INTERVAL = { tex: "I", key: "dram_I", unit: "s" };
const ROWS = { tex: "N", key: "dram_N" };

export const CHECKS = exhibitChecks(cases, {
  gap: {
    tex: String.raw`\begin{gathered} \tau = \frac{I}{N} \\[4pt] I = 0.064\ \text{s}, \quad N = 8192 \end{gathered}`,
    symbols: [{ tex: String.raw`\tau`, key: "dram_gap", unit: "s" }, INTERVAL, ROWS],
  },
  busy: {
    tex: String.raw`\begin{gathered} S = N\,t_z \\[4pt] N = 8192 \\ t_z = \frac{4}{133\ \text{MHz}} = 30\ \text{ns} \end{gathered}`,
    symbols: [{ tex: "S", key: "dram_S", unit: "s" }, ROWS, { tex: "t_z", key: "dram_tz", unit: "s" }],
  },
  ten_warmer: {
    tex: String.raw`\begin{gathered} 1 - \frac{T(\theta + 10)}{T(\theta)} \\[4pt] = 1 - e^{-0.498} \end{gathered}`,
    symbols: [
      { tex: "T", key: "dram_T", unit: "s" },
      { tex: String.raw`\theta`, key: "dram_theta", unit: "°C" },
    ],
  },
  hot: {
    tex: String.raw`\begin{gathered} T_{85} = T_{45}\,e^{-0.0625 \cdot 40} \\[4pt] T_{45} = 24 \cdot 0.064\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "T_{85}", key: "dram_T85", unit: "s" },
      { tex: "T_{45}", key: "dram_T45", unit: "s" },
    ],
  },
  nudge: {
    tex: String.raw`\begin{gathered} \Delta V = \left(V - \frac{V_0}{2}\right)\frac{C}{C + C_L} \\[4pt] V = V_0 = 1.2\ \text{V} \\ C = 24\ \text{fF}, \quad C_L = 144\ \text{fF} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "dram_dV", unit: "V" },
      { tex: "V", key: "dram_V", unit: "V" },
      { tex: "V_0", key: "dram_V0", unit: "V" },
      { tex: "C", key: "dram_C", unit: "F" },
      { tex: "C_L", key: "dram_CL", unit: "F" },
    ],
  },
});
