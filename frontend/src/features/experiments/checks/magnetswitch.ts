import { exhibitChecks } from "../check-types";
import cases from "./magnetswitch.json";

const PULL = { tex: "F", key: "magnetswitch_F", unit: "N" };
const FIELD = { tex: "B", key: "magnetswitch_B", unit: "T" };
const FACE = { tex: "A", key: "magnetswitch_A", unit: "m²" };
const MU0 = { tex: String.raw`\mu_0`, key: "magnetswitch_mu0", unit: "N/A²" };
const DROP = { tex: "U", key: "magnetswitch_U", unit: "A" };
const GAP = { tex: "g", key: "magnetswitch_g", unit: "m" };
const MOST = { tex: "F_0", key: "magnetswitch_F0", unit: "N" };
const ANGLE = { tex: String.raw`\theta`, key: "magnetswitch_theta", unit: "°" };
const FLUX = { tex: String.raw`\Phi_\text{r}`, key: "magnetswitch_Phi", unit: "Wb" };
const WAYS = { tex: "P", key: "magnetswitch_P", unit: "Wb/A" };

export const CHECKS = exhibitChecks(cases, {
  gap: { tex: String.raw`U = \frac{2g\,B}{\mu_0}`, symbols: [DROP, GAP, FIELD, MU0] },
  pressure: { tex: String.raw`\frac{F}{2A} = \frac{B^2}{2\mu_0}`, symbols: [PULL, FACE, FIELD, MU0] },
  off: { tex: String.raw`F = F_0\,\cos^4\frac{\theta}{2}`, symbols: [PULL, MOST, ANGLE] },
  half: { tex: String.raw`F = F_0\,\cos^4\frac{\theta}{2}`, symbols: [PULL, MOST, ANGLE] },
  hardest: {
    tex: String.raw`\begin{aligned} M &= \frac{\Phi_\text{r}^2}{P} \\ &\quad \cdot \sin\theta\,(1 + \cos\theta) \end{aligned}`,
    symbols: [{ tex: "M", key: "magnetswitch_M", unit: "N·m" }, FLUX, WAYS, ANGLE],
  },
  balance: {
    tex: String.raw`W = \frac{2\,\Phi_\text{r}^2}{P}`,
    symbols: [{ tex: "W", key: "magnetswitch_W", unit: "J" }, FLUX, WAYS],
  },
});
