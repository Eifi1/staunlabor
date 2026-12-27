import { exhibitChecks } from "../check-types";
import cases from "./moonresonance.json";

/** A moon's mean lap; the first two cases share it. */
const LAP = {
  tex: String.raw`T = \frac{360^\circ}{\bar n}`,
  symbols: [
    { tex: "T", key: "moonresonance_T", unit: "d" },
    { tex: String.raw`\bar n`, key: "moonresonance_n", unit: "°/d" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  io: LAP,
  europa: LAP,
  places: {
    tex: String.raw`n_\mathrm{E} - 2n_\mathrm{G}`,
    symbols: [
      { tex: String.raw`n_\mathrm{E}`, key: "moonresonance_n_e", unit: "°/d" },
      { tex: String.raw`n_\mathrm{G}`, key: "moonresonance_n_g", unit: "°/d" },
    ],
  },
  swing: {
    tex: String.raw`\begin{gathered} \varphi = \lambda_\mathrm{I} - 3\lambda_\mathrm{E} + 2\lambda_\mathrm{G} \\ \ddot\varphi \approx \left(\frac{2\pi}{T_\varphi}\right)^{2} \sin\varphi \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "moonresonance_phi", unit: "rad" },
      { tex: String.raw`\lambda_\mathrm{I}`, key: "moonresonance_lam_i", unit: "rad" },
      { tex: String.raw`\lambda_\mathrm{E}`, key: "moonresonance_lam_e", unit: "rad" },
      { tex: String.raw`\lambda_\mathrm{G}`, key: "moonresonance_lam_g", unit: "rad" },
      { tex: String.raw`T_\varphi`, key: "moonresonance_Ts", unit: "d" },
    ],
  },
  quarter: {
    tex: String.raw`\Delta = \lambda_\mathrm{G} - \lambda_\mathrm{E} = \frac{\varphi}{2}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "moonresonance_dist", unit: "°" },
      { tex: String.raw`\lambda_\mathrm{G}`, key: "moonresonance_lam_g", unit: "°" },
      { tex: String.raw`\lambda_\mathrm{E}`, key: "moonresonance_lam_e", unit: "°" },
      { tex: String.raw`\varphi`, key: "moonresonance_phi", unit: "°" },
    ],
  },
  alone: {
    tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{GM}}`,
    symbols: [
      { tex: "T", key: "moonresonance_T", unit: "s" },
      { tex: "a", key: "moonresonance_a", unit: "m" },
      { tex: "GM", key: "moonresonance_GM", unit: "m³/s²" },
    ],
  },
});
