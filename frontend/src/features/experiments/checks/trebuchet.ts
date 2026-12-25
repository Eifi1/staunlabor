import { exhibitChecks } from "../check-types";
import cases from "./trebuchet.json";

export const CHECKS = exhibitChecks(cases, {
  fall: {
    tex: String.raw`\Delta U = (M L_2 - m_b L_{\mathrm{CM}})\,g\,(1 + \cos\theta_i)`,
    symbols: [
      { tex: String.raw`\Delta U`, key: "trebuchet_DU", unit: "J" },
      { tex: "M", key: "trebuchet_M", unit: "kg" },
      { tex: "L_2", key: "trebuchet_L2", unit: "m" },
      { tex: "m_b", key: "trebuchet_mb", unit: "kg" },
      { tex: String.raw`L_{\mathrm{CM}}`, key: "trebuchet_LCM", unit: "m" },
      { tex: "g", key: "trebuchet_g", unit: "m/s²" },
      { tex: String.raw`\theta_i`, key: "trebuchet_theta", unit: "°" },
    ],
  },
  start: {
    tex: String.raw`a = g\,\frac{L_2\sin^2\theta_i\,(M L_2 - m_b L_{\mathrm{CM}})}{M L_2^2\sin^2\theta_i + I_b + m L_1^2\cos^2\theta_i}`,
    symbols: [
      { tex: "a", key: "trebuchet_a", unit: "m/s²" },
      { tex: "g", key: "trebuchet_g", unit: "m/s²" },
      { tex: "M", key: "trebuchet_M", unit: "kg" },
      { tex: "L_2", key: "trebuchet_L2", unit: "m" },
      { tex: "m_b", key: "trebuchet_mb", unit: "kg" },
      { tex: String.raw`L_{\mathrm{CM}}`, key: "trebuchet_LCM", unit: "m" },
      { tex: String.raw`\theta_i`, key: "trebuchet_theta", unit: "°" },
      { tex: "I_b", key: "trebuchet_I", unit: "kg·m²" },
      { tex: "m", key: "trebuchet_m", unit: "kg" },
      { tex: "L_1", key: "trebuchet_L1", unit: "m" },
    ],
  },
  reach: {
    tex: String.raw`R = \frac{v^2}{2g}\left(\sin 2A + \sqrt{\sin^2 2A + \frac{8 g h}{v^2}\cos^2 A}\right) + x`,
    symbols: [
      { tex: "R", key: "trebuchet_R", unit: "m" },
      { tex: "v", key: "trebuchet_v", unit: "m/s" },
      { tex: "g", key: "trebuchet_g", unit: "m/s²" },
      { tex: "A", key: "trebuchet_A", unit: "°" },
      { tex: "h", key: "trebuchet_h", unit: "m" },
      { tex: "x", key: "trebuchet_x", unit: "m" },
    ],
  },
  share: {
    tex: String.raw`\varepsilon = \frac{T}{\Delta U} = \frac{\tfrac12 m v^2 + m g h}{\Delta U}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "trebuchet_eps" },
      { tex: "T", key: "trebuchet_T", unit: "J" },
      { tex: String.raw`\Delta U`, key: "trebuchet_DU", unit: "J" },
      { tex: "m", key: "trebuchet_m", unit: "kg" },
      { tex: "v", key: "trebuchet_v", unit: "m/s" },
      { tex: "g", key: "trebuchet_g", unit: "m/s²" },
      { tex: "h", key: "trebuchet_h", unit: "m" },
    ],
  },
  air: {
    tex: String.raw`R_{\mathrm{air}} = R\left(1 - \tfrac12 \cdot 0.003 \cdot \frac{R}{\sqrt[3]{m}}\right)`,
    symbols: [
      { tex: String.raw`R_{\mathrm{air}}`, key: "trebuchet_Rair", unit: "m" },
      { tex: "R", key: "trebuchet_R", unit: "m" },
      { tex: "m", key: "trebuchet_m", unit: "kg" },
    ],
  },
});
