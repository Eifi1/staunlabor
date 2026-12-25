import { exhibitChecks } from "../check-types";
import cases from "./lasso.json";

export const CHECKS = exhibitChecks(cases, {
  pull: {
    tex: String.raw`T = \lambda\,v^2`,
    symbols: [
      { tex: "T", key: "lasso_T", unit: "N" },
      { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
      { tex: "v", key: "lasso_v", unit: "m/s" },
    ],
  },
  running: {
    tex: String.raw`w = v + \sqrt{T/\lambda}, \qquad T = \lambda\,v^2 \;\Rightarrow\; w = 2v`,
    symbols: [
      { tex: "w", key: "lasso_w", unit: "m/s" },
      { tex: "v", key: "lasso_v", unit: "m/s" },
      { tex: "T", key: "lasso_T", unit: "N" },
      { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
    ],
  },
  standing: {
    tex: String.raw`w = v - \sqrt{T/\lambda}, \qquad T = \lambda\,v^2 \;\Rightarrow\; w = 0`,
    symbols: [
      { tex: "w", key: "lasso_w", unit: "m/s" },
      { tex: "v", key: "lasso_v", unit: "m/s" },
      { tex: "T", key: "lasso_T", unit: "N" },
      { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
    ],
  },
  shape: {
    tex: String.raw`T = \lambda\,v^2 \;\Rightarrow\; \Delta = 0`,
    symbols: [
      { tex: "T", key: "lasso_T", unit: "N" },
      { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
      { tex: "v", key: "lasso_v", unit: "m/s" },
      { tex: String.raw`\Delta`, key: "lasso_delta", unit: "mm" },
    ],
  },
  travel: {
    tex: String.raw`x(t) = \frac{v_{x0}}{\mu}\,\bigl(1 - e^{-\mu t}\bigr)`,
    symbols: [
      { tex: "x", key: "lasso_x", unit: "m" },
      { tex: String.raw`v_{x0}`, key: "lasso_vx0", unit: "m/s" },
      { tex: String.raw`\mu`, key: "lasso_mu", unit: "1/s" },
      { tex: "t", key: "lasso_t", unit: "s" },
    ],
  },
});
