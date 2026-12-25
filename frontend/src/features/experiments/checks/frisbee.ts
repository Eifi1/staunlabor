import { exhibitChecks } from "../check-types";
import cases from "./frisbee.json";

const MOMENT = [
  { tex: "M", key: "frisbee_M", unit: "N m" },
  { tex: String.raw`\rho`, key: "frisbee_rho", unit: "kg/m³" },
  { tex: "v", key: "frisbee_v", unit: "m/s" },
  { tex: "A", key: "frisbee_A", unit: "m²" },
  { tex: "d", key: "frisbee_d", unit: "m" },
  { tex: String.raw`C_\mathrm{M}`, key: "frisbee_CM" },
];

export const CHECKS = exhibitChecks(cases, {
  far: {
    tex: String.raw`R = \int_0^{T} v_x\,\mathrm d t`,
    symbols: [
      { tex: "R", key: "frisbee_R", unit: "m" },
      { tex: "v_x", key: "frisbee_vx", unit: "m/s" },
      { tex: "T", key: "frisbee_T", unit: "s" },
      { tex: "t", key: "frisbee_t", unit: "s" },
    ],
  },
  high: {
    tex: String.raw`H = h + \int_0^{t_H} v_y\,\mathrm d t`,
    symbols: [
      { tex: "H", key: "frisbee_H", unit: "m" },
      { tex: "h", key: "frisbee_h", unit: "m" },
      { tex: "v_y", key: "frisbee_vy", unit: "m/s" },
      { tex: "t_H", key: "frisbee_tH", unit: "s" },
      { tex: "t", key: "frisbee_t", unit: "s" },
    ],
  },
  glide: {
    tex: String.raw`\tan\beta = \frac{C_\mathrm{D}(9^\circ)}{C_\mathrm{L}(9^\circ)}`,
    symbols: [
      { tex: String.raw`\beta`, key: "frisbee_beta", unit: "°" },
      { tex: String.raw`C_\mathrm{D}`, key: "frisbee_CD" },
      { tex: String.raw`C_\mathrm{L}`, key: "frisbee_CL" },
    ],
  },
  roll: {
    tex: String.raw`\begin{gathered} \dot\varphi = \frac{-M}{I_\mathrm{s}\,\omega} \\ M = \tfrac12\,\rho\,v^2 A\,d\;C_\mathrm{M} \end{gathered}`,
    symbols: [
      { tex: String.raw`\dot\varphi`, key: "frisbee_phidot", unit: "rad/s" },
      { tex: String.raw`I_\mathrm{s}`, key: "frisbee_Is", unit: "kg m²" },
      { tex: String.raw`\omega`, key: "frisbee_omega", unit: "rad/s" },
      ...MOMENT,
    ],
  },
  nose: {
    tex: String.raw`\begin{gathered} \ddot\theta = \frac{M}{I_\mathrm{q}} \\ M = \tfrac12\,\rho\,v^2 A\,d\;C_\mathrm{M} \end{gathered}`,
    symbols: [
      { tex: String.raw`\ddot\theta`, key: "frisbee_thetaddot", unit: "rad/s²" },
      { tex: String.raw`I_\mathrm{q}`, key: "frisbee_Iq", unit: "kg m²" },
      ...MOMENT,
    ],
  },
  stone: {
    tex: String.raw`\begin{gathered} R = \frac{u_x}{g}\left(u_y + \sqrt{u_y^2 + 2\,g\,h}\right) \\ u_x = v\cos\beta_0, \quad u_y = v\sin\beta_0 \end{gathered}`,
    symbols: [
      { tex: "R", key: "frisbee_R", unit: "m" },
      { tex: "u_x, u_y", key: "frisbee_u", unit: "m/s" },
      { tex: "v", key: "frisbee_v", unit: "m/s" },
      { tex: String.raw`\beta_0`, key: "frisbee_beta0", unit: "°" },
      { tex: "g", key: "frisbee_g", unit: "m/s²" },
      { tex: "h", key: "frisbee_h", unit: "m" },
    ],
  },
});
