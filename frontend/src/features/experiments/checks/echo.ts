import { exhibitChecks } from "../check-types";
import cases from "./echo.json";

export const CHECKS = exhibitChecks(cases, {
  delay: {
    tex: String.raw`t_E = \frac{2L}{c}, \qquad c = 331.32\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\theta}{273.15\ ^\circ\text{C}}}`,
    symbols: [
      { tex: "t_E", key: "echo_tE", unit: "s" },
      { tex: "L", key: "echo_L", unit: "m" },
      { tex: "c", key: "echo_c", unit: "m/s" },
      { tex: String.raw`\theta`, key: "echo_theta", unit: "°C" },
    ],
  },
  wall: {
    tex: String.raw`\alpha = \frac{L_p}{2Ac}\,\sqrt{\pi f \nu}\,\left(1 + \frac{\gamma - 1}{\sqrt{\nu/a_T}}\right), \qquad \frac{L_p}{A} = \frac{2}{a}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "echo_alpha", unit: "1/m" },
      { tex: "L_p", key: "echo_Lp", unit: "m" },
      { tex: "A", key: "echo_A", unit: "m²" },
      { tex: "c", key: "echo_c", unit: "m/s" },
      { tex: "f", key: "echo_f", unit: "Hz" },
      { tex: String.raw`\nu`, key: "echo_nu", unit: "m²/s" },
      { tex: String.raw`\gamma`, key: "echo_gamma" },
      { tex: "a_T", key: "echo_aT", unit: "m²/s" },
      { tex: "a", key: "echo_a", unit: "m" },
    ],
  },
  reflection: {
    tex: String.raw`1 - |R| = \beta\,(ka)^2 + o\big((ka)^2\big), \qquad \beta = \tfrac{1}{2}, \qquad k = \frac{2\pi f}{c}`,
    symbols: [
      { tex: "R", key: "echo_R" },
      { tex: String.raw`\beta`, key: "echo_beta" },
      { tex: "k", key: "echo_k", unit: "1/m" },
      { tex: "a", key: "echo_a", unit: "m" },
      { tex: "f", key: "echo_f", unit: "Hz" },
    ],
  },
  end: {
    tex: String.raw`\frac{\delta}{a} \to \eta = 0.6133 \qquad (ka \to 0)`,
    symbols: [
      { tex: String.raw`\delta`, key: "echo_delta", unit: "m" },
      { tex: String.raw`\eta`, key: "echo_eta" },
      { tex: "a", key: "echo_a", unit: "m" },
      { tex: "k", key: "echo_k", unit: "1/m" },
    ],
  },
  cutoff: {
    tex: String.raw`f_c = \frac{j'_{11}\,c}{2\pi a}, \qquad j'_{11} = 1.84118`,
    symbols: [
      { tex: "f_c", key: "echo_fc", unit: "Hz" },
      { tex: "j'_{11}", key: "echo_j11" },
      { tex: "c", key: "echo_c", unit: "m/s" },
      { tex: "a", key: "echo_a", unit: "m" },
    ],
  },
  damping: {
    tex: String.raw`\Delta = 20\log_{10}(e)\cdot 2L\alpha - 20\log_{10}|R|, \qquad |R| = \left|1 - i\,\frac{ka}{1.2266}\right|^{-1.504}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "echo_loss", unit: "dB" },
      { tex: "L", key: "echo_L", unit: "m" },
      { tex: String.raw`\alpha`, key: "echo_alpha", unit: "1/m" },
      { tex: "R", key: "echo_R" },
      { tex: "k", key: "echo_k", unit: "1/m" },
      { tex: "a", key: "echo_a", unit: "m" },
    ],
  },
});
