import { exhibitChecks } from "../check-types";
import cases from "./table.json";

export const CHECKS = exhibitChecks(cases, {
  quarter_turn: {
    tex: String.raw`h(\gamma') = 0 - h(0) = -h(0), \qquad \gamma' = 89.9986^\circ`,
    symbols: [
      { tex: "h", key: "table_h", unit: "mm" },
      { tex: String.raw`\gamma'`, key: "table_gamma_q", unit: "°" },
    ],
  },
  standing: {
    tex: String.raw`h(0) > 0 > h(\gamma') \ \Rightarrow\ h(\gamma^*) = 0, \qquad \max_i\,\bigl|z_i - g(x_i, y_i)\bigr| = 0`,
    symbols: [
      { tex: "h", key: "table_h", unit: "mm" },
      { tex: String.raw`\gamma^*`, key: "table_gamma_s", unit: "°" },
      { tex: "z_i", key: "table_z", unit: "mm" },
      { tex: String.raw`g(x_i, y_i)`, key: "table_g", unit: "mm" },
    ],
  },
  tiles: {
    tex: String.raw`h(\gamma) = g_2 - g_1 = 4\ \text{mm} \quad \forall\,\gamma`,
    symbols: [
      { tex: "h", key: "table_h", unit: "mm" },
      { tex: String.raw`g_2, g_1`, key: "table_tiles", unit: "mm" },
      { tex: String.raw`\gamma`, key: "table_gamma", unit: "°" },
    ],
  },
  plane: {
    tex: String.raw`g(x, y) = \tan\alpha\,(x\cos 30^\circ + y\sin 30^\circ), \ \alpha = 20^\circ \ \Rightarrow\ h = 0`,
    symbols: [
      { tex: String.raw`\alpha`, key: "table_alpha", unit: "°" },
      { tex: "h", key: "table_h", unit: "mm" },
    ],
  },
  centred: {
    tex: String.raw`g(\mathbf{x}) = a\cos^2\!\frac{\pi|\mathbf{x}|}{2w}, \ \ |\mathbf{x}_i| = R \ \Rightarrow\ g(\mathbf{x}_1) = \dots = g(\mathbf{x}_4) \ \Rightarrow\ \tau = 0^\circ`,
    symbols: [
      { tex: "a", key: "table_a", unit: "m" },
      { tex: "w", key: "table_w", unit: "m" },
      { tex: String.raw`\mathbf{x}_i`, key: "table_x", unit: "m" },
      { tex: "R", key: "table_R", unit: "m" },
      { tex: String.raw`\tau`, key: "table_tau", unit: "°" },
    ],
  },
  steepest: {
    tex: String.raw`S = \arcsin\frac{1}{\sqrt{3}} = \arctan\frac{1}{\sqrt{2}} = 35.26^\circ`,
    symbols: [{ tex: "S", key: "table_S", unit: "°" }],
  },
});
