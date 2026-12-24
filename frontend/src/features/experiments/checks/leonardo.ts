import { exhibitChecks } from "../check-types";
import cases from "./leonardo.json";

export const CHECKS = exhibitChecks(cases, {
  odd: {
    tex: String.raw`C_N = F\,\frac{N+1}{4}`,
    symbols: [
      { tex: "C_N", key: "leonardo_C", unit: "N" },
      { tex: "F", key: "leonardo_F", unit: "N" },
      { tex: "N", key: "leonardo_N" },
    ],
  },
  even: {
    tex: String.raw`B_N = F\,\frac{N}{4}`,
    symbols: [
      { tex: "B_N", key: "leonardo_B", unit: "N" },
      { tex: "F", key: "leonardo_F", unit: "N" },
      { tex: "N", key: "leonardo_N" },
    ],
  },
  lever: {
    tex: String.raw`\frac{F_B}{F_A} = \frac{a}{b}`,
    symbols: [
      { tex: "F_B", key: "leonardo_FB", unit: "N" },
      { tex: "F_A", key: "leonardo_FA", unit: "N" },
      { tex: "a", key: "leonardo_a", unit: "m" },
      { tex: "b", key: "leonardo_b", unit: "m" },
    ],
  },
  kit_span: {
    tex: String.raw`S = 2\,R\,\sin\frac{(N+1)\,\theta}{2}, \qquad R = \frac{\ell}{2\sin\theta}, \qquad \tan\frac{\theta}{2} = \frac{4\,d}{\ell}`,
    symbols: [
      { tex: "S", key: "leonardo_S", unit: "m" },
      { tex: "R", key: "leonardo_R", unit: "m" },
      { tex: "N", key: "leonardo_N" },
      { tex: String.raw`\theta`, key: "leonardo_theta", unit: "°" },
      { tex: String.raw`\ell`, key: "leonardo_ell", unit: "m" },
      { tex: "d", key: "leonardo_d", unit: "m" },
    ],
  },
  kit_height: {
    tex: String.raw`h \approx R\left(1 - \cos\frac{(N+1)\,\theta}{2}\right) + 2\,d`,
    symbols: [
      { tex: "h", key: "leonardo_h", unit: "m" },
      { tex: "R", key: "leonardo_R", unit: "m" },
      { tex: "N", key: "leonardo_N" },
      { tex: String.raw`\theta`, key: "leonardo_theta", unit: "°" },
      { tex: "d", key: "leonardo_d", unit: "m" },
    ],
  },
});
