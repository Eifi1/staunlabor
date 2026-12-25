import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./harmonograph.json";
import { G, K_INTEGRAL, THETA0, TIME, T_PERIOD } from "./symbols";

const H_L: CheckSymbol = { tex: "L", key: "harm_L", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  wide_slower: {
    tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right), \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
    symbols: [T_PERIOD, H_L, G, K_INTEGRAL, THETA0],
  },
  closes: {
    tex: String.raw`\frac{T_1}{T_2} = \sqrt{\frac{L_1}{L_2}} = \frac{3}{2} \;\Rightarrow\; (x, y)(2T_1) = (x, y)(0)`,
    symbols: [
      { tex: "T_1, T_2", key: "harm_T12", unit: "s" },
      { tex: "L_1, L_2", key: "harm_L12", unit: "m" },
      { tex: "x, y", key: "harm_xy", unit: "m" },
    ],
  },
  turns: {
    tex: String.raw`t_\text{turn} = \frac{1}{\lvert 3 f_1 - 2 f_2 \rvert}, \qquad f = \frac{1}{T(L, \theta_0)}`,
    symbols: [
      { tex: String.raw`t_\text{turn}`, key: "harm_turn", unit: "s" },
      { tex: "f_1, f_2", key: "harm_f12", unit: "Hz" },
      T_PERIOD,
      H_L,
      THETA0,
    ],
  },
  fades: {
    tex: String.raw`\theta_\text{max}(t) = \theta_0\,e^{-ct/2} \;\Rightarrow\; t_{1/10} = \frac{2 \ln 10}{c}`,
    symbols: [
      { tex: String.raw`\theta_\text{max}`, key: "harm_thetamax", unit: "°" },
      THETA0,
      { tex: "c", key: "harm_c", unit: "1/s" },
      TIME,
    ],
  },
});
