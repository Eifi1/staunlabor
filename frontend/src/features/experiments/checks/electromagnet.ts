import { exhibitChecks } from "../check-types";
import cases from "./electromagnet.json";

const FIELD = { tex: "B", key: "electromagnet_B", unit: "T" };
const MU0 = { tex: String.raw`\mu_0`, key: "electromagnet_mu0", unit: "N/A²" };
const GAP = { tex: "g", key: "electromagnet_g", unit: "m" };
const GAP_TURNS = { tex: String.raw`\Theta_\text{g}`, key: "electromagnet_Theta", unit: "A" };
const PULL = { tex: "F", key: "electromagnet_F", unit: "N" };
const FACE = { tex: "A", key: "electromagnet_A", unit: "m²" };
const STRENGTH = { tex: "H", key: "electromagnet_H", unit: "A/m" };
const ALPHA = { tex: String.raw`\alpha`, key: "electromagnet_alpha", unit: "A/(m·T)" };
const BETA = { tex: String.raw`\beta`, key: "electromagnet_beta", unit: "1/T" };
const WAY = { tex: "L", key: "electromagnet_L", unit: "m" };
const TURNS = { tex: "N", key: "electromagnet_N" };
const CURRENT = { tex: "I", key: "electromagnet_I", unit: "A" };

const STEEL = String.raw`B = \frac{H}{\alpha + \beta H}`;
const TWO_POLES = String.raw`F = \frac{B^2 A}{\mu_0}`;

export const CHECKS = exhibitChecks(cases, {
  gap: { tex: String.raw`\Theta_\text{g} = \frac{2g\,B}{\mu_0}`, symbols: [GAP_TURNS, GAP, FIELD, MU0] },
  pressure: { tex: String.raw`\frac{F}{2A} = \frac{B^2}{2\mu_0}`, symbols: [PULL, FACE, FIELD, MU0] },
  steel: { tex: STEEL, symbols: [FIELD, STRENGTH, ALPHA, BETA] },
  doubled: {
    tex: String.raw`\begin{aligned} ${STEEL.replace("=", "&=")} \\ ${TWO_POLES.replace("=", "&=")} \end{aligned}`,
    symbols: [FIELD, STRENGTH, ALPHA, BETA, PULL, FACE, MU0],
  },
  heat: {
    tex: String.raw`P = \frac{\rho\,l\,(N I)^2}{A_\text{Cu}}`,
    symbols: [
      { tex: "P", key: "electromagnet_P", unit: "W" },
      { tex: String.raw`\rho`, key: "electromagnet_rho", unit: "Ω·m" },
      { tex: "l", key: "electromagnet_l", unit: "m" },
      TURNS,
      CURRENT,
      { tex: String.raw`A_\text{Cu}`, key: "electromagnet_ACu", unit: "m²" },
    ],
  },
  least: {
    tex: String.raw`N I = H L + \frac{2g\,B}{\mu_0}`,
    symbols: [TURNS, CURRENT, STRENGTH, WAY, GAP, FIELD, MU0],
  },
});
