import { exhibitChecks } from "../check-types";
import cases from "./bicycle.json";

export const CHECKS = exhibitChecks(cases, {
  weave: {
    tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad \operatorname{Re}\lambda_w(v_w) = 0`,
    symbols: [
      { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
      { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
      { tex: "v", key: "bike_v", unit: "m/s" },
      { tex: "g", key: "bike_g", unit: "m/s²" },
      { tex: String.raw`\lambda_w`, key: "bike_lw", unit: "1/s" },
      { tex: "v_w", key: "bike_vw", unit: "m/s" },
    ],
  },
  capsize: {
    tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad \lambda_c(v_c) = 0`,
    symbols: [
      { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
      { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
      { tex: "v", key: "bike_v", unit: "m/s" },
      { tex: "g", key: "bike_g", unit: "m/s²" },
      { tex: String.raw`\lambda_c`, key: "bike_lc", unit: "1/s" },
      { tex: "v_c", key: "bike_vc", unit: "m/s" },
    ],
  },
  slowest: {
    tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad v = 5\ \text{m/s}: \quad \lambda_c, \qquad \tau = \frac{1}{\lvert\lambda_c\rvert}`,
    symbols: [
      { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
      { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
      { tex: "v", key: "bike_v", unit: "m/s" },
      { tex: "g", key: "bike_g", unit: "m/s²" },
      { tex: String.raw`\lambda_c`, key: "bike_lc", unit: "1/s" },
      { tex: String.raw`\tau`, key: "bike_tau", unit: "s" },
    ],
  },
  matrix: {
    tex: String.raw`K_{2\varphi\delta} = \frac{S_T - m_T z_T}{w}\,\cos\lambda, \quad S_T = \frac{I_{Ryy}}{r_R} + \frac{I_{Fyy}}{r_F}, \quad m_T z_T = -r_R m_R + z_B m_B + z_H m_H - r_F m_F`,
    symbols: [
      { tex: String.raw`K_{2\varphi\delta}`, key: "bike_k2", unit: "kg" },
      { tex: "S_T", key: "bike_st", unit: "kg·m" },
      { tex: "m_T z_T", key: "bike_mz", unit: "kg·m" },
      { tex: "w", key: "bike_w", unit: "m" },
      { tex: String.raw`\lambda`, key: "bike_tilt", unit: "rad" },
      { tex: "I_{Ryy}, I_{Fyy}", key: "bike_iyy", unit: "kg·m²" },
      { tex: "r_R, r_F", key: "bike_r", unit: "m" },
      { tex: "m_R, m_B, m_H, m_F", key: "bike_m", unit: "kg" },
      { tex: "z_B, z_H", key: "bike_z", unit: "m" },
    ],
  },
  no_spin: {
    tex: String.raw`I_{Ryy} = I_{Fyy} = 0 \;\Rightarrow\; S_R = S_F = 0: \qquad \max_i \operatorname{Re}\lambda_i(v) > 0 \quad (0 \le v \le 10\ \text{m/s})`,
    symbols: [
      { tex: "I_{Ryy}, I_{Fyy}", key: "bike_iyy", unit: "kg·m²" },
      { tex: "S_R, S_F", key: "bike_s", unit: "kg·m" },
      { tex: String.raw`\lambda_i`, key: "bike_lambda", unit: "1/s" },
      { tex: "v", key: "bike_v", unit: "m/s" },
    ],
  },
  skate: {
    tex: String.raw`\max_i \operatorname{Re}\lambda_i(v) < 0 \iff v > v_\text{min}`,
    symbols: [
      { tex: String.raw`\lambda_i`, key: "bike_lambda", unit: "1/s" },
      { tex: "v", key: "bike_v", unit: "m/s" },
      { tex: String.raw`v_\text{min}`, key: "bike_vmin", unit: "m/s" },
    ],
  },
});
