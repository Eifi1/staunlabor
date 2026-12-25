import { exhibitChecks } from "../check-types";
import cases from "./baseisolation.json";

export const CHECKS = exhibitChecks(cases, {
  slow: {
    tex: String.raw`\begin{aligned} (1-\gamma)\,\Omega^4 &- (\omega^2 + \omega_\mathrm{L}^2)\,\Omega^2 \\ &+ \omega^2\,\omega_\mathrm{L}^2 = 0 \\ T_1 &= \frac{2\pi}{\Omega_1} \end{aligned}`,
    symbols: [
      { tex: "T_1", key: "baseisolation_T1", unit: "s" },
      { tex: String.raw`\Omega`, key: "baseisolation_Omega", unit: "1/s" },
      { tex: String.raw`\omega`, key: "baseisolation_omega", unit: "1/s" },
      { tex: String.raw`\omega_\mathrm{L}`, key: "baseisolation_omegaL", unit: "1/s" },
      { tex: String.raw`\gamma`, key: "baseisolation_gamma" },
    ],
  },
  fast: {
    tex: String.raw`q = \frac{T}{T_2} - 1`,
    symbols: [
      { tex: "q", key: "baseisolation_q" },
      { tex: "T", key: "baseisolation_T", unit: "s" },
      { tex: "T_2", key: "baseisolation_T2", unit: "s" },
    ],
  },
  hard: {
    tex: String.raw`D = \frac{1 + 1/(2\beta)^2}{(1 - 0.1^2)^2 + (0.1\cdot 2\beta)^2}`,
    symbols: [
      { tex: "D", key: "baseisolation_D" },
      { tex: String.raw`\beta`, key: "baseisolation_beta" },
    ],
  },
  lean: {
    tex: String.raw`\begin{aligned} x(t) &= -\frac{1}{\omega_\mathrm{d}}\int_0^t a(s)\,e^{-\zeta\omega(t-s)} \\ &\qquad \cdot \sin\bigl(\omega_\mathrm{d}(t-s)\bigr)\,ds \\ \omega_\mathrm{d} &= \omega\sqrt{1-\zeta^2} \end{aligned}`,
    symbols: [
      { tex: "x", key: "baseisolation_x", unit: "m" },
      { tex: "a", key: "baseisolation_a", unit: "m/s²" },
      { tex: "t", key: "baseisolation_t", unit: "s" },
      { tex: "s", key: "baseisolation_s", unit: "s" },
      { tex: String.raw`\omega`, key: "baseisolation_omega", unit: "1/s" },
      { tex: String.raw`\omega_\mathrm{d}`, key: "baseisolation_omegad", unit: "1/s" },
      { tex: String.raw`\zeta`, key: "baseisolation_zeta" },
    ],
  },
  price: {
    tex: String.raw`A = \left(\frac{2\pi}{T_\mathrm{L}}\right)^2 y`,
    symbols: [
      { tex: "A", key: "baseisolation_A", unit: "m/s²" },
      { tex: String.raw`T_\mathrm{L}`, key: "baseisolation_TL", unit: "s" },
      { tex: "y", key: "baseisolation_y", unit: "m" },
    ],
  },
});
