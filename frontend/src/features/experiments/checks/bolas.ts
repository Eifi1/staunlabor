import { exhibitChecks } from "../check-types";
import cases from "./bolas.json";

export const CHECKS = exhibitChecks(cases, {
  across: {
    tex: String.raw`\begin{gathered} v_\perp = V\,\sin\varphi \\ V = 15\ \text{m/s}, \quad \varphi = 75^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`v_\perp`, key: "bolas_vq", unit: "m/s" },
      { tex: "V", key: "bolas_V", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "bolas_phi", unit: "°" },
    ],
  },
  half: {
    tex: String.raw`\begin{gathered} \frac{E'}{E} = \frac{1}{3}\,\bigl(\sin^2\varphi_1 \\ {} + \sin^2\varphi_2 + \sin^2\varphi_3\bigr) \\ \varphi = 75^\circ,\ 195^\circ,\ 315^\circ \end{gathered}`,
    symbols: [
      { tex: "E", key: "bolas_E", unit: "J" },
      { tex: "E'", key: "bolas_E1", unit: "J" },
      { tex: String.raw`\varphi_1, \varphi_2, \varphi_3`, key: "bolas_phis", unit: "°" },
    ],
  },
  slack: {
    tex: String.raw`\begin{gathered} |\vec p + \vec u\,t| = |\vec p| \\ \Rightarrow\ t = -\frac{2\,\vec p\cdot\vec u}{u^2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\vec p`, key: "bolas_p", unit: "m" },
      { tex: String.raw`\vec u, u`, key: "bolas_u", unit: "m/s" },
      { tex: "t", key: "bolas_t_slack", unit: "s" },
    ],
  },
  kept_speed: {
    tex: String.raw`\begin{gathered} v_\text{end} = v_\perp \\ v_\perp = \omega\,\ell - V\sin\varphi \end{gathered}`,
    symbols: [
      { tex: String.raw`v_\text{end}`, key: "bolas_vend", unit: "m/s" },
      { tex: String.raw`v_\perp`, key: "bolas_vq", unit: "m/s" },
      { tex: String.raw`\omega`, key: "bolas_omega", unit: "1/s" },
      { tex: String.raw`\ell`, key: "bolas_l", unit: "m" },
      { tex: "V", key: "bolas_V", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "bolas_phi", unit: "°" },
    ],
  },
  turns: {
    tex: String.raw`\begin{gathered} N = \frac{\ell - s_1}{2\pi\,a} \\ s_1 = \sqrt{(a + b)^2 - a^2} \end{gathered}`,
    symbols: [
      { tex: "N", key: "bolas_N" },
      { tex: String.raw`\ell`, key: "bolas_l", unit: "m" },
      { tex: "s_1", key: "bolas_s1", unit: "m" },
      { tex: "a", key: "bolas_a", unit: "m" },
      { tex: "b", key: "bolas_b", unit: "m" },
    ],
  },
  winding_time: {
    tex: String.raw`\begin{gathered} t = \frac{a}{2\,v_\perp}\,(w_0^2 - w_1^2) \\ w_0 = \frac{\ell}{a}, \quad w_1 = \frac{s_1}{a} \end{gathered}`,
    symbols: [
      { tex: "t", key: "bolas_t_wind", unit: "s" },
      { tex: "a", key: "bolas_a", unit: "m" },
      { tex: String.raw`v_\perp`, key: "bolas_vq", unit: "m/s" },
      { tex: "w_0, w_1", key: "bolas_w", unit: "rad" },
      { tex: String.raw`\ell`, key: "bolas_l", unit: "m" },
      { tex: "s_1", key: "bolas_s1", unit: "m" },
    ],
  },
});
