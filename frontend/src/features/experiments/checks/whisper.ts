import { exhibitChecks } from "../check-types";
import cases from "./whisper.json";

export const CHECKS = exhibitChecks(cases, {
  parallel: {
    tex: String.raw`y^2 = 4 f x, \qquad F = (f,\ 0) \;\Rightarrow\; \alpha = 0`,
    symbols: [
      { tex: "x, y", key: "whisper_xy", unit: "m" },
      { tex: "f", key: "whisper_f", unit: "m" },
      { tex: "F", key: "whisper_focus" },
      { tex: String.raw`\alpha`, key: "whisper_tilt", unit: "°" },
    ],
  },
  focus: {
    tex: String.raw`4FD = R^2 \;\Rightarrow\; F = \frac{R^2}{4D}`,
    symbols: [
      { tex: "F", key: "whisper_F", unit: "m" },
      { tex: "D", key: "whisper_depth", unit: "m" },
      { tex: "R", key: "whisper_R", unit: "m" },
    ],
  },
  gain: {
    tex: String.raw`G = \left(\frac{\pi d}{\lambda}\right)^2 e_A, \qquad \lambda = \frac{c}{\nu}, \qquad 10\,\log_{10} G`,
    symbols: [
      { tex: "G", key: "whisper_G" },
      { tex: "d", key: "whisper_d", unit: "m" },
      { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
      { tex: "e_A", key: "whisper_eA" },
      { tex: "c", key: "whisper_c", unit: "m/s" },
      { tex: String.raw`\nu`, key: "whisper_nu", unit: "Hz" },
    ],
  },
  level: {
    tex: String.raw`\frac{P_r}{P_t} = G_t G_r \left(\frac{\lambda}{4\pi d}\right)^2, \qquad \Delta L = 10\,\log_{10}\frac{G\,G\,(\lambda/4\pi d)^2}{1\cdot 1\,(\lambda/4\pi d)^2} = 10\,\log_{10}(G\,G)`,
    symbols: [
      { tex: String.raw`P_r/P_t`, key: "whisper_share" },
      { tex: "G_t, G_r", key: "whisper_Gtr" },
      { tex: "G", key: "whisper_G" },
      { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
      { tex: "d", key: "whisper_dist", unit: "m" },
      { tex: String.raw`\Delta L`, key: "whisper_dL", unit: "dB" },
    ],
  },
  open_air: {
    tex: String.raw`\Delta L = 10\,\log_{10}\frac{I(d)}{I(2d)} + a\,d = 10\,\log_{10} 4 + a\,d, \qquad a = 8.686\,f^2\left[1.84\cdot 10^{-11}\left(\frac{p_a}{p_r}\right)^{-1}\left(\frac{T}{T_0}\right)^{\frac12} + \left(\frac{T}{T_0}\right)^{-\frac52}\left(\frac{0.01275\,e^{-2239.1/T}}{f_{rO} + f^2/f_{rO}} + \frac{0.1068\,e^{-3352/T}}{f_{rN} + f^2/f_{rN}}\right)\right]`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "whisper_dL", unit: "dB" },
      { tex: "I", key: "whisper_I", unit: "W/m²" },
      { tex: "d", key: "whisper_dist", unit: "m" },
      { tex: "a", key: "whisper_alpha", unit: "dB/m" },
      { tex: "f", key: "whisper_nu", unit: "Hz" },
      { tex: "p_a, p_r", key: "whisper_pressure", unit: "kPa" },
      { tex: "T, T_0", key: "whisper_temperature", unit: "K" },
      { tex: "f_{rO}, f_{rN}", key: "whisper_relax", unit: "Hz" },
    ],
  },
  practice: {
    tex: String.raw`G_{\text{real}} = 10\,\log_{10}\left[e_P\left(\frac{\pi D}{\lambda}\right)^2\eta_O\right] \approx 15\ \text{dB}, \qquad D = 1\ \text{m}, \quad \nu = 1\ \text{kHz}`,
    symbols: [
      { tex: String.raw`G_{\text{real}}`, key: "whisper_Greal", unit: "dB" },
      { tex: "e_P", key: "whisper_eP" },
      { tex: "D", key: "whisper_d", unit: "m" },
      { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
      { tex: String.raw`\eta_O`, key: "whisper_etaO" },
      { tex: String.raw`\nu`, key: "whisper_nu", unit: "Hz" },
    ],
  },
});
