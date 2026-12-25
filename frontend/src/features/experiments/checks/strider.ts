import { exhibitChecks } from "../check-types";
import cases from "./strider.json";

export const CHECKS = exhibitChecks(cases, {
  first_rod: {
    tex: String.raw`15\,\mathbf{u}(272.16^\circ) + 50\,\mathbf{u}(\theta_j) = \mathbf{G} + 41.5\,\mathbf{u}(\theta_b)`,
    symbols: [
      { tex: String.raw`\mathbf{u}(\theta)`, key: "strider_u" },
      { tex: String.raw`\theta_j`, key: "strider_tj", unit: "°" },
      { tex: String.raw`\theta_b`, key: "strider_tb", unit: "°" },
      { tex: String.raw`\mathbf{G}`, key: "strider_G", unit: "cm" },
    ],
  },
  last_rod: {
    tex: String.raw`\mathbf{E} - 65.7\,\mathbf{u}(\theta_h) = \mathbf{K} - 49\,\mathbf{u}(\theta_i)`,
    symbols: [
      { tex: String.raw`\mathbf{E}`, key: "strider_E", unit: "cm" },
      { tex: String.raw`\mathbf{K}`, key: "strider_K", unit: "cm" },
      { tex: String.raw`\mathbf{u}(\theta)`, key: "strider_u" },
      { tex: String.raw`\theta_h`, key: "strider_th", unit: "°" },
      { tex: String.raw`\theta_i`, key: "strider_ti", unit: "°" },
    ],
  },
  step_height: {
    tex: String.raw`S = \max_{\varphi} y(\varphi) - \min_{\varphi} y(\varphi)`,
    symbols: [
      { tex: "S", key: "strider_S", unit: "cm" },
      { tex: "y", key: "strider_y", unit: "cm" },
      { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
    ],
  },
  path_width: {
    tex: String.raw`B = \max_{\varphi} x(\varphi) - \min_{\varphi} x(\varphi)`,
    symbols: [
      { tex: "B", key: "strider_B", unit: "cm" },
      { tex: "x", key: "strider_x", unit: "cm" },
      { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
    ],
  },
  quiet_hip: {
    tex: String.raw`\Delta H = \max_{\varphi} H(\varphi) - \min_{\varphi} H(\varphi), \qquad H(\varphi) = -\min_{n} y_n(\varphi)`,
    symbols: [
      { tex: String.raw`\Delta H`, key: "strider_dH", unit: "cm" },
      { tex: "H", key: "strider_H", unit: "cm" },
      { tex: "y_n", key: "strider_yn", unit: "cm" },
      { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
    ],
  },
});
