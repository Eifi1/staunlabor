import { exhibitChecks } from "../check-types";
import cases from "./bowlinghook.json";

const U = { tex: "u_0", key: "bowlinghook_u0", unit: "m/s" };
const V = { tex: "v_0", key: "bowlinghook_v0", unit: "m/s" };
const MU = { tex: String.raw`\mu`, key: "bowlinghook_mu" };
const G = { tex: "g", key: "bowlinghook_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  slip: {
    tex: String.raw`\begin{aligned} u_0^2 &= (v_x - r\omega_y)^2 \\ &\quad + (v_y + r\omega_x)^2 \\ v_y &= 8\ \text{m/s}, \quad v_x = 0 \\ \omega_x &= \omega_y = -30\ \text{rad/s} \end{aligned}`,
    symbols: [
      U,
      { tex: "v_x,\\ v_y", key: "bowlinghook_vxy", unit: "m/s" },
      { tex: String.raw`\omega_x,\ \omega_y`, key: "bowlinghook_omega", unit: "rad/s" },
      { tex: "r", key: "bowlinghook_r", unit: "m" },
    ],
  },
  slides: {
    tex: String.raw`t = \frac{2\,u_0}{7\,\mu g}, \quad \mu = 0.2`,
    symbols: [{ tex: "t", key: "bowlinghook_t", unit: "s" }, U, MU, G],
  },
  oiled: {
    tex: String.raw`\begin{aligned} \vec r &= \vec v_0\,t + \tfrac{1}{2}\,\mu g\,t^2\,\vec e \\ \mu &= 0.04 \end{aligned}`,
    symbols: [
      { tex: String.raw`\vec r`, key: "bowlinghook_place", unit: "m" },
      { ...V, tex: String.raw`\vec v_0` },
      { tex: "t", key: "bowlinghook_tpins", unit: "s" },
      { tex: String.raw`\vec e`, key: "bowlinghook_e" },
      MU,
      G,
    ],
  },
  turn: {
    tex: String.raw`\begin{aligned} \tan\theta &= \frac{2\,w\sin\alpha}{5\,v_0 + 2\,w\cos\alpha} \\ w &= 3.977\ \text{m/s}, \quad \alpha = 45^\circ \end{aligned}`,
    symbols: [
      { tex: String.raw`\theta`, key: "bowlinghook_theta", unit: "°" },
      { tex: "w", key: "bowlinghook_w", unit: "m/s" },
      { tex: String.raw`\alpha`, key: "bowlinghook_alpha", unit: "°" },
      V,
    ],
  },
  stepped: {
    tex: String.raw`\begin{aligned} \dot v_x &= -\mu g\,\frac{v_x - r\omega_y}{u} \\ \dot v_y &= -\mu g\,\frac{v_y + r\omega_x}{u} \end{aligned}`,
    symbols: [
      { tex: "v_x,\\ v_y", key: "bowlinghook_vxy", unit: "m/s" },
      { tex: String.raw`\omega_x,\ \omega_y`, key: "bowlinghook_omega", unit: "rad/s" },
      { tex: "r", key: "bowlinghook_r", unit: "m" },
      { tex: "u", key: "bowlinghook_u", unit: "m/s" },
      MU,
      G,
    ],
  },
  real: {
    tex: String.raw`\begin{aligned} x_r &= 15\ \text{m} \\ v_0 &= 8\ \text{m/s}, \quad \omega = 30\ \text{rad/s} \\ \alpha &= 15^\circ \end{aligned}`,
    symbols: [
      { tex: "x_r", key: "bowlinghook_xr", unit: "m" },
      V,
      { tex: String.raw`\omega`, key: "bowlinghook_spin", unit: "rad/s" },
      { tex: String.raw`\alpha`, key: "bowlinghook_alpha", unit: "°" },
    ],
  },
});
