import { exhibitChecks } from "../check-types";
import cases from "./gong.json";

export const CHECKS = exhibitChecks(cases, {
  note: {
    tex: String.raw`\begin{gathered} f = \frac{\pi}{2}\sqrt{\frac{D}{\rho h}}\left(\frac{1}{a^2} + \frac{1}{b^2}\right) \\ D = \frac{E h^3}{12\,(1 - \nu^2)} \end{gathered}`,
    symbols: [
      { tex: "f", key: "gong_f", unit: "Hz" },
      { tex: "D", key: "gong_D", unit: "N·m" },
      { tex: String.raw`\rho`, key: "gong_rho", unit: "kg/m³" },
      { tex: "h", key: "gong_h", unit: "m" },
      { tex: "a, b", key: "gong_ab", unit: "m" },
      { tex: "E", key: "gong_E", unit: "N/m²" },
      { tex: String.raw`\nu`, key: "gong_nu" },
    ],
  },
  coupling: {
    tex: String.raw`\bar\Gamma = \Gamma^1_{111}\,(a\,b)^3`,
    symbols: [
      { tex: String.raw`\bar\Gamma`, key: "gong_Gammabar" },
      { tex: String.raw`\Gamma^1_{111}`, key: "gong_Gamma", unit: "1/m⁶" },
      { tex: "a, b", key: "gong_ab", unit: "m" },
    ],
  },
  soft_swing: {
    tex: String.raw`\begin{gathered} q_k(t) = \int_0^{T} \frac{P(s)}{M\,d_k}\,g_k(t - s)\,\mathrm{d}s \\ g_k(u) = e^{-\gamma u}\sin(d_k u) \\ P(s) = \frac{P_0}{2}\left(1 - \cos\frac{2\pi s}{T}\right) \end{gathered}`,
    symbols: [
      { tex: "q_k", key: "gong_qk", unit: "m" },
      { tex: "P, P_0", key: "gong_P", unit: "N" },
      { tex: "T", key: "gong_T", unit: "s" },
      { tex: "M", key: "gong_M", unit: "kg" },
      { tex: "d_k", key: "gong_dk", unit: "1/s" },
      { tex: "g_k", key: "gong_gk" },
      { tex: String.raw`\gamma`, key: "gong_gamma", unit: "1/s" },
      { tex: "t, s, u", key: "gong_t", unit: "s" },
    ],
  },
  plain: {
    tex: String.raw`\begin{gathered} \bar f = \frac{\sum_k E_k\,f_k}{\sum_k E_k} \\ E_k = \frac{M}{2}\left(\dot q_k^2 + \omega_k^2 q_k^2\right) \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar f`, key: "gong_fbar", unit: "Hz" },
      { tex: "f_k", key: "gong_fk", unit: "Hz" },
      { tex: "E_k", key: "gong_Ek", unit: "J" },
      { tex: "M", key: "gong_M", unit: "kg" },
      { tex: "q_k", key: "gong_qk", unit: "m" },
      { tex: String.raw`\omega_k`, key: "gong_omega", unit: "1/s" },
    ],
  },
  balance: {
    tex: String.raw`\begin{gathered} W = \int_0^{t} \Big(P\,v \\ {} - 2\gamma M \sum_k \dot q_k^2\Big)\,\mathrm{d}s \end{gathered}`,
    symbols: [
      { tex: "W", key: "gong_W", unit: "J" },
      { tex: "P", key: "gong_P", unit: "N" },
      { tex: "v", key: "gong_v", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "gong_gamma", unit: "1/s" },
      { tex: "M", key: "gong_M", unit: "kg" },
      { tex: "q_k", key: "gong_qk", unit: "m" },
      { tex: "t, s", key: "gong_t", unit: "s" },
    ],
  },
});
