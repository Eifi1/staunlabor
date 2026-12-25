import { exhibitChecks } from "../check-types";
import cases from "./iondrive.json";

export const CHECKS = exhibitChecks(cases, {
  ion: {
    tex: String.raw`v_i = \sqrt{\frac{2\,e\,V}{M}}, \qquad V = 1100\ \text{V}`,
    symbols: [
      { tex: "v_i", key: "iondrive_vi", unit: "km/s" },
      { tex: "e", key: "iondrive_e", unit: "C" },
      { tex: "V", key: "iondrive_V", unit: "V" },
      { tex: "M", key: "iondrive_M", unit: "kg" },
    ],
  },
  nstar: {
    tex: String.raw`\begin{gathered} T = 1.65\,\gamma\,I\,\sqrt{V} \\ I = \frac{P}{V + \varepsilon} = 1.76\ \text{A} \end{gathered}`,
    symbols: [
      { tex: "T", key: "iondrive_T", unit: "mN" },
      { tex: String.raw`\gamma`, key: "iondrive_gamma" },
      { tex: "I", key: "iondrive_I", unit: "A" },
      { tex: "V", key: "iondrive_V", unit: "V" },
      { tex: "P", key: "iondrive_P", unit: "W" },
      { tex: String.raw`\varepsilon`, key: "iondrive_eps", unit: "V" },
    ],
  },
  xips: {
    tex: String.raw`\begin{gathered} T = 1.65\,\gamma\,I\,\sqrt{V} \\ I = 3\ \text{A}, \quad V = 1200\ \text{V} \end{gathered}`,
    symbols: [
      { tex: "T", key: "iondrive_T", unit: "mN" },
      { tex: String.raw`\gamma`, key: "iondrive_gamma" },
      { tex: "I", key: "iondrive_I", unit: "A" },
      { tex: "V", key: "iondrive_V", unit: "V" },
    ],
  },
  leg: {
    tex: String.raw`\begin{gathered} v = v_e \ln\frac{m_0}{m_0 - \dot m\,t} \\ m_0 = 1218\ \text{kg}, \quad t = 270\ \text{d} \end{gathered}`,
    symbols: [
      { tex: "v", key: "iondrive_v", unit: "km/s" },
      { tex: "v_e", key: "iondrive_ve", unit: "km/s" },
      { tex: "m_0", key: "iondrive_m0", unit: "kg" },
      { tex: String.raw`\dot m`, key: "iondrive_mdot", unit: "kg/d" },
      { tex: "t", key: "iondrive_t", unit: "d" },
    ],
  },
  chemical: {
    tex: String.raw`\begin{gathered} v_c = I_{sp}\,g_0 \ln\frac{m_0}{m_1} \\ I_{sp} = 312\ \text{s}, \quad m_1 = 793\ \text{kg} \end{gathered}`,
    symbols: [
      { tex: "v_c", key: "iondrive_vc", unit: "km/s" },
      { tex: "I_{sp}", key: "iondrive_Isp", unit: "s" },
      { tex: "g_0", key: "iondrive_g0", unit: "m/s²" },
      { tex: "m_0", key: "iondrive_m0", unit: "kg" },
      { tex: "m_1", key: "iondrive_m1", unit: "kg" },
    ],
  },
  level: {
    tex: String.raw`t = \frac{m_0}{\dot m}\left(1 - e^{-v_c/v_e}\right)`,
    symbols: [
      { tex: "t", key: "iondrive_t", unit: "d" },
      { tex: "m_0", key: "iondrive_m0", unit: "kg" },
      { tex: String.raw`\dot m`, key: "iondrive_mdot", unit: "kg/d" },
      { tex: "v_c", key: "iondrive_vc", unit: "km/s" },
      { tex: "v_e", key: "iondrive_ve", unit: "km/s" },
    ],
  },
});
