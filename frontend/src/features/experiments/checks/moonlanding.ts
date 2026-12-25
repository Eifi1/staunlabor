import { exhibitChecks } from "../check-types";
import cases from "./moonlanding.json";

const DV = { tex: String.raw`\Delta v`, key: "moonlanding_dv", unit: "m/s" };
const VE = { tex: "v_e", key: "moonlanding_ve", unit: "m/s" };
const M0 = { tex: "m_0", key: "moonlanding_m0", unit: "kg" };
const G = { tex: "g", key: "moonlanding_g", unit: "m/s²" };
const T = { tex: "t", key: "moonlanding_t", unit: "s" };
const V = { tex: "v", key: "moonlanding_v", unit: "m/s" };
const V0 = { tex: "v_0", key: "moonlanding_v0", unit: "m/s" };
const V1 = { tex: "v_1", key: "moonlanding_v1", unit: "m/s" };
const H0 = { tex: "h_0", key: "moonlanding_h0", unit: "m" };
const F = { tex: "F", key: "moonlanding_F", unit: "N" };
const MB = { tex: "m_b", key: "moonlanding_mb", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  seconds: {
    tex: String.raw`\begin{gathered} \Delta v = g\,t = 85\ \text{ft/s} \\ t = 120\ \text{s} - 104\ \text{s} \end{gathered}`,
    symbols: [DV, G, T],
  },
  margin: {
    tex: String.raw`m_b(t = 32\ \text{s}) = 301\ \text{lb}`,
    symbols: [MB, T],
  },
  rocket: {
    tex: String.raw`\begin{gathered} m_b = m_0\left(1 - e^{-g t/v_e}\right) \\ m_0 = 7420\ \text{kg}, \quad t = 100\ \text{s} \end{gathered}`,
    symbols: [MB, M0, G, T, VE],
  },
  fall: {
    tex: String.raw`v = \sqrt{v_0^2 + 2\,g\,h_0}`,
    symbols: [V, V0, G, H0],
  },
  latest: {
    tex: String.raw`h_z = \frac{m_0}{F}\left(g\,h_0 + \frac{v_0^2 - v_1^2}{2}\right)`,
    symbols: [{ tex: "h_z", key: "moonlanding_hz", unit: "m" }, M0, F, G, H0, V0, V1],
  },
  empty: {
    tex: String.raw`\begin{gathered} \Delta v = v_e \ln\frac{m_0}{m_1} \\ \Delta v = v_0 - v_1 + g\,(t_b + t_s) \\ t_b = \frac{v_0 - v_1}{F/m_0 - g} \\ s_b = \frac{v_0 + v_1}{2}\,t_b \\ h_d = h_0 - s_b - v_1 t_s \\ v = \sqrt{v_1^2 + 2\,g\,h_d} \end{gathered}`,
    symbols: [
      DV,
      VE,
      M0,
      { tex: "m_1", key: "moonlanding_m1", unit: "kg" },
      V0,
      V1,
      G,
      { tex: "t_b", key: "moonlanding_tb", unit: "s" },
      { tex: "t_s", key: "moonlanding_ts", unit: "s" },
      F,
      { tex: "s_b", key: "moonlanding_sb", unit: "m" },
      { tex: "h_d", key: "moonlanding_hd", unit: "m" },
      H0,
      V,
    ],
  },
});
