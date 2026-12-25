import { exhibitChecks } from "../check-types";
import cases from "./pumping.json";

export const CHECKS = exhibitChecks(cases, {
  spin_up: {
    tex: String.raw`L_1^2\,\omega_1 = L_2^2\,\omega_2 \ \Rightarrow\ \frac{\omega_2}{\omega_1} = \left(\frac{L_1}{L_2}\right)^2, \qquad L_1 = 2\ \text{m},\ L_2 = 1.8\ \text{m}`,
    symbols: [
      { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
      { tex: String.raw`\omega_1, \omega_2`, key: "pumping_w12", unit: "rad/s" },
    ],
  },
  cubed: {
    tex: String.raw`1 - \cos A_1 = \left(\frac{L_1}{L_2}\right)^3 (1 - \cos A_0), \qquad A_0 = 10^\circ`,
    symbols: [
      { tex: "A_0", key: "pumping_A0", unit: "°" },
      { tex: "A_1", key: "pumping_A1", unit: "°" },
      { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
    ],
  },
  brake: {
    tex: String.raw`1 - \cos A_4 = \left(\frac{L_2}{L_1}\right)^{12} (1 - \cos A_0), \qquad A_0 = 30^\circ`,
    symbols: [
      { tex: "A_0", key: "pumping_A0", unit: "°" },
      { tex: "A_4", key: "pumping_A4", unit: "°" },
      { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
    ],
  },
  threshold: {
    tex: String.raw`m_{\min} = \frac{\pi}{6Q}, \quad Q = \frac{\omega_0}{2\gamma} = 100, \qquad \frac{L_1 - L_2}{L_1} = \frac{2m}{1 + m}`,
    symbols: [
      { tex: String.raw`m, m_{\min}`, key: "pumping_m" },
      { tex: "Q", key: "pumping_Q" },
      { tex: String.raw`\omega_0, \gamma`, key: "pumping_w0g", unit: "1/s" },
      { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
    ],
  },
  timing: {
    tex: String.raw`G(\delta) = 1 + 3\,s\,\cos 2\delta, \qquad s = \frac{\Delta L}{L_1} = 0.05, \quad \delta = 45^\circ`,
    symbols: [
      { tex: "G", key: "pumping_G" },
      { tex: "s", key: "pumping_s" },
      { tex: String.raw`\delta`, key: "pumping_delta", unit: "°" },
    ],
  },
  botafumeiro: {
    tex: String.raw`n = \left\lceil \frac{\ln\big((1 - \cos 82^\circ)/(1 - \cos 13^\circ)\big)}{3\,\ln(L_1/L_2)} \right\rceil, \qquad L_1 = 20.6\ \text{m},\ L_2 = 17.7\ \text{m}`,
    symbols: [
      { tex: "n", key: "pumping_n" },
      { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
    ],
  },
});
