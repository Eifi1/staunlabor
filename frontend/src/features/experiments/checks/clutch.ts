import { exhibitChecks } from "../check-types";
import cases from "./clutch.json";
import { G, K_INTEGRAL } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  point: {
    tex: String.raw`T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{d}{g}}, \qquad d = 0.5\ \text{m},\ A = 20^\circ`,
    symbols: [
      { tex: "T", key: "clutch_T", unit: "s" },
      K_INTEGRAL,
      { tex: "A", key: "clutch_A", unit: "°" },
      { tex: "d", key: "clutch_d", unit: "m" },
      G,
    ],
  },
  heavy: {
    tex: String.raw`\ell_{eq} = \ell\,\frac{1 + m_{rod}/(3\,m_{bob})}{1 + m_{rod}/(2\,m_{bob})}, \qquad T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{\ell_{eq}}{g}}`,
    symbols: [
      { tex: String.raw`\ell_{eq}`, key: "clutch_leq", unit: "m" },
      { tex: String.raw`\ell`, key: "clutch_l", unit: "m" },
      { tex: String.raw`m_{rod}, m_{bob}`, key: "clutch_masses", unit: "kg" },
      { tex: "T", key: "clutch_T", unit: "s" },
      K_INTEGRAL,
      { tex: "A", key: "clutch_A", unit: "°" },
      G,
    ],
  },
  clamped: {
    tex: String.raw`I_P = \tfrac{1}{12}\,m\ell^2 + m\left(\tfrac{\ell}{2}\right)^2 + \tfrac{1}{2}\,M R^2 + M d^2, \qquad T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{I_P}{(m\ell/2 + M d)\,g}}`,
    symbols: [
      { tex: "I_P", key: "clutch_IP", unit: "kg·m²" },
      { tex: String.raw`m, \ell`, key: "clutch_rod", unit: "kg, m" },
      { tex: "M, R", key: "clutch_disc", unit: "kg, m" },
      { tex: "d", key: "clutch_d", unit: "m" },
      { tex: "T", key: "clutch_T", unit: "s" },
      K_INTEGRAL,
      { tex: "A", key: "clutch_A", unit: "°" },
      G,
    ],
  },
  wheel: {
    tex: String.raw`\frac{T_k}{T_f} = \sqrt{\frac{m L^2 + m r^2}{m L^2}}, \qquad L = 0.5\ \text{m},\ r = 0.35\ \text{m}`,
    symbols: [
      { tex: "T_k, T_f", key: "clutch_Tkf", unit: "s" },
      { tex: "m", key: "clutch_mwheel", unit: "kg" },
      { tex: "L", key: "clutch_L", unit: "m" },
      { tex: "r", key: "clutch_r", unit: "m" },
    ],
  },
  bottom: {
    tex: String.raw`I_f\,\dot\theta = I_k\,\dot\theta', \qquad 1 - \cos A' = \frac{I_f}{I_k}\,(1 - \cos A), \qquad A = 20^\circ`,
    symbols: [
      { tex: "I_f, I_k", key: "clutch_Ifk", unit: "kg·m²" },
      { tex: String.raw`\dot\theta, \dot\theta'`, key: "clutch_w12", unit: "rad/s" },
      { tex: "A, A'", key: "clutch_A12", unit: "°" },
    ],
  },
  bar: {
    tex: String.raw`T = \frac{t_1 + t_2 + t_3}{30}, \qquad I = \tfrac{1}{3}\,m_b L^2 + m_d L_y^2 + \tfrac{1}{2}\,m_d R^2`,
    symbols: [
      { tex: "T", key: "clutch_T", unit: "s" },
      { tex: "t_1, t_2, t_3", key: "clutch_t", unit: "s" },
      { tex: "I", key: "clutch_I", unit: "kg·m²" },
      { tex: "m_b, m_d", key: "clutch_mbd", unit: "kg" },
      { tex: "L, L_y, R", key: "clutch_lengths", unit: "m" },
    ],
  },
});
