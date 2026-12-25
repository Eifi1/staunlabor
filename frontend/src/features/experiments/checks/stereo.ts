import { exhibitChecks } from "../check-types";
import cases from "./stereo.json";

const SHIFT = { tex: "A", key: "stereo_A", unit: "%" };
const LEVEL = { tex: String.raw`\Delta L`, key: "stereo_DL", unit: "dB" };
const LEAD = { tex: String.raw`\Delta t`, key: "stereo_Dt", unit: "ms" };
const PER_DB = { tex: "Z_L", key: "stereo_ZL", unit: "%/dB" };
const PER_MS = { tex: "Z_t", key: "stereo_Zt", unit: "%/ms" };

export const CHECKS = exhibitChecks(cases, {
  both: {
    tex: String.raw`\begin{aligned} A &= Z_L\,\Delta L + Z_t\,\Delta t \\ &= 37.5\,\% + 32.5\,\% \end{aligned}`,
    symbols: [SHIFT, PER_DB, LEVEL, PER_MS, LEAD],
  },
  level: {
    tex: String.raw`\begin{gathered} A = Z_L\,\Delta L \\ \Delta L = 6.5\ \text{dB} \end{gathered}`,
    symbols: [SHIFT, PER_DB, LEVEL],
  },
  time: {
    tex: String.raw`\begin{gathered} A = Z_t\,\Delta t \\ \Delta t = 0.48\ \text{ms} \end{gathered}`,
    symbols: [SHIFT, PER_MS, LEAD],
  },
  twice: {
    tex: String.raw`\frac{\tan\varphi}{\tan\varphi_0} = \frac{g_R - g_L}{g_R + g_L} = \frac{2 - 1}{2 + 1}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "stereo_phi", unit: "°" },
      { tex: String.raw`\varphi_0`, key: "stereo_phi0", unit: "°" },
      { tex: String.raw`g_L,\ g_R`, key: "stereo_g" },
    ],
  },
  worth: {
    tex: String.raw`\frac{Z_L}{Z_t} = \frac{7.5\ \text{\%/dB}}{130\ \text{\%/ms}}`,
    symbols: [PER_DB, PER_MS],
  },
  beside: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{d_L - d_R}{c} \\[4pt] d_{L,R}^2 = \left(\tfrac{b}{2} \pm x\right)^2 + \tfrac{3}{4}\,b^2 \end{gathered}`,
    symbols: [
      LEAD,
      { tex: String.raw`d_L,\ d_R`, key: "stereo_d", unit: "m" },
      { tex: "c", key: "stereo_c", unit: "m/s" },
      { tex: "b", key: "stereo_b", unit: "m" },
      { tex: "x", key: "stereo_x", unit: "m" },
    ],
  },
});
