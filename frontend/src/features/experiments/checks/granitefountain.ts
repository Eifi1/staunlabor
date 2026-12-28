import { exhibitChecks } from "../check-types";
import cases from "./granitefountain.json";
import { G } from "./symbols";

const RHO = { tex: String.raw`\rho`, key: "granitefountain_rho", unit: "kg/m³" } as const;
const R = { tex: "R", key: "granitefountain_R", unit: "m" } as const;
const FILM = { tex: "h", key: "granitefountain_h", unit: "m" } as const;
const FLOW = { tex: "Q", key: "granitefountain_Q", unit: "m³/s" } as const;
const MU = { tex: String.raw`\mu`, key: "granitefountain_mu", unit: "Pa·s" } as const;
const THETA_M = { tex: String.raw`\theta_m`, key: "granitefountain_theta_m", unit: "rad" } as const;
const PRESSURE = { tex: String.raw`p(\theta)`, key: "granitefountain_p", unit: "Pa" } as const;
const WEIGHT = { tex: "W", key: "granitefountain_W", unit: "N" } as const;

const FILM_TEX = String.raw`h^3 = \frac{9\,(1 - \cos\theta_m)}{2\pi}\cdot\frac{\mu\,Q}{R\,g\,\rho}`;

export const CHECKS = exhibitChecks(cases, {
  virginia: {
    tex: String.raw`M = \tfrac{4}{3}\,\pi R^3 \rho, \quad R = 1.325\ \text{m}`,
    symbols: [{ tex: "M", key: "granitefountain_M", unit: "kg" }, R, RHO],
  },
  weight: {
    tex: String.raw`\begin{gathered} W = 2\pi R^2\!\int_0^{\theta_m}\! p(\theta) \\ {}\cdot\cos\theta\,\sin\theta\,\mathrm{d}\theta \\ p(\theta) = \frac{6\,\mu\,Q}{\pi\,h^3} \\ {}\cdot\ln\frac{(1 - \cos\theta_m)\,\sin\theta}{(1 - \cos\theta)\,\sin\theta_m} \end{gathered}`,
    symbols: [WEIGHT, R, PRESSURE, THETA_M, MU, FLOW, FILM],
  },
  film: { tex: FILM_TEX, symbols: [FILM, THETA_M, MU, FLOW, R, G, RHO] },
  thin: { tex: FILM_TEX, symbols: [FILM, THETA_M, MU, FLOW, R, G, RHO] },
  inertia: {
    tex: String.raw`\begin{gathered} W = 2\pi R^2\!\int\! \left(p(\theta) - p_i(\theta)\right) \\ {}\cdot\cos\theta\,\sin\theta\,\mathrm{d}\theta \\ p_i(\theta) = \frac{27\,\rho_w Q^2}{140\,\pi^2 h^2 R^2} \\ {}\cdot\left(\frac{1}{\sin^2\theta} - \frac{1}{\sin^2\theta_m}\right) \end{gathered}`,
    symbols: [
      WEIGHT,
      R,
      PRESSURE,
      { tex: String.raw`p_i(\theta)`, key: "granitefountain_pi", unit: "Pa" },
      { tex: String.raw`\rho_w`, key: "granitefountain_rho_w", unit: "kg/m³" },
      FLOW,
      FILM,
      THETA_M,
    ],
  },
  turning: {
    tex: String.raw`\begin{gathered} \tfrac{2}{5} M R^2\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = F R - c\,\omega \\ c = \frac{\mu R^4}{h}\int_0^{\theta_m}\! 2\pi \sin\theta \\ {}\cdot\left(1 - \tfrac{1}{2}\sin^2\theta\right)\mathrm{d}\theta \end{gathered}`,
    symbols: [
      { tex: "M", key: "granitefountain_M", unit: "kg" },
      R,
      { tex: String.raw`\omega`, key: "granitefountain_omega", unit: "rad/s" },
      { tex: "t", key: "granitefountain_t", unit: "s" },
      { tex: "F", key: "granitefountain_F", unit: "N" },
      { tex: "c", key: "granitefountain_c", unit: "N·m·s" },
      MU,
      FILM,
      THETA_M,
    ],
  },
});
