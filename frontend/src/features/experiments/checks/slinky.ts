import { exhibitChecks } from "../check-types";
import cases from "./slinky.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  collapse: {
    tex: String.raw`t_c = \sqrt{\frac{m\,\xi_1^3}{3k}}, \qquad m\,g\,(1 - \xi_1) = f_1`,
    symbols: [
      { tex: "t_c", key: "slinky_tc", unit: "s" },
      { tex: "m", key: "slinky_m", unit: "kg" },
      { tex: String.raw`\xi_1`, key: "slinky_xi1" },
      { tex: "k", key: "slinky_k", unit: "N/m" },
      G,
      { tex: "f_1", key: "slinky_f1", unit: "N" },
    ],
  },
  measured: {
    tex: String.raw`t_c = 0.27\ \mathrm{s}`,
    symbols: [{ tex: "t_c", key: "slinky_tc", unit: "s" }],
  },
  still: {
    tex: String.raw`x_B(0.9\,t_c) = x_B(0), \qquad t_c = \sqrt{\frac{m\,\xi_1^3}{3k}}`,
    symbols: [
      { tex: "x_B", key: "slinky_xB", unit: "m" },
      { tex: "t_c", key: "slinky_tc", unit: "s" },
      { tex: "m", key: "slinky_m", unit: "kg" },
      { tex: String.raw`\xi_1`, key: "slinky_xi1" },
      { tex: "k", key: "slinky_k", unit: "N/m" },
    ],
  },
  centre: {
    tex: String.raw`x_\mathrm{com}(t) = X_\mathrm{com} + \tfrac12\,g\,t^2`,
    symbols: [
      { tex: String.raw`x_\mathrm{com}`, key: "slinky_xcom", unit: "m" },
      { tex: String.raw`X_\mathrm{com}`, key: "slinky_Xcom", unit: "m" },
      G,
      { tex: "t", key: "slinky_t", unit: "s" },
    ],
  },
  hanging: {
    tex: String.raw`X_B = \ell_1 + \frac{m\,g}{2k}\,\xi_1^2, \qquad m\,g\,(1 - \xi_1) = f_1`,
    symbols: [
      { tex: "X_B", key: "slinky_XB", unit: "m" },
      { tex: String.raw`\ell_1`, key: "slinky_l1", unit: "m" },
      { tex: "m", key: "slinky_m", unit: "kg" },
      G,
      { tex: "k", key: "slinky_k", unit: "N/m" },
      { tex: String.raw`\xi_1`, key: "slinky_xi1" },
      { tex: "f_1", key: "slinky_f1", unit: "N" },
    ],
  },
});
