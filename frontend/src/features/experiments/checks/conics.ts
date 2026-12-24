import { exhibitChecks } from "../check-types";
import cases from "./conics.json";

export const CHECKS = exhibitChecks(cases, {
  circle: {
    tex: String.raw`r = p = s_z\tan\alpha, \qquad s_z = D\sin\beta = 1\ \text{m}\cdot\sin 90^\circ, \quad \alpha = 30^\circ`,
    symbols: [
      { tex: "r", key: "conics_r", unit: "m" },
      { tex: "p", key: "conics_p", unit: "m" },
      { tex: "s_z", key: "conics_sz", unit: "m" },
      { tex: "D", key: "conics_D", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
    ],
  },
  eccentricity: {
    tex: String.raw`\varepsilon = \frac{|PF|}{|Pl|} = \frac{\cos\beta}{\cos\alpha} = \frac{\cos 60^\circ}{\cos 30^\circ}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "conics_eps" },
      { tex: "|PF|", key: "conics_PF", unit: "m" },
      { tex: "|Pl|", key: "conics_Pl", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
    ],
  },
  focal_sum: {
    tex: String.raw`|PF_1| + |PF_2| = 2a = x_1 - x_2 = \frac{2\,s_z\cos\alpha\sin\alpha}{\cos^2\alpha - \cos^2\beta}, \qquad s_z = D\sin\beta`,
    symbols: [
      { tex: "|PF_1|, |PF_2|", key: "conics_PF", unit: "m" },
      { tex: "a", key: "conics_a", unit: "m" },
      { tex: "x_1, x_2", key: "conics_x12", unit: "m" },
      { tex: "s_z", key: "conics_sz", unit: "m" },
      { tex: "D", key: "conics_D", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
    ],
  },
  parabola_vertex: {
    tex: String.raw`x_S = \frac{s_z}{\tan 2\alpha}, \qquad u_S = x_S - D\cos\beta, \qquad s_z = D\sin\beta, \quad \beta = \alpha = 30^\circ`,
    symbols: [
      { tex: "x_S", key: "conics_xS", unit: "m" },
      { tex: "u_S", key: "conics_uS", unit: "m" },
      { tex: "s_z", key: "conics_sz", unit: "m" },
      { tex: "D", key: "conics_D", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
    ],
  },
  parabola_focus: {
    tex: String.raw`u_F - u_S = \frac{p}{2} = \frac{s_z\tan\alpha}{2}, \qquad s_z = D\sin 30^\circ`,
    symbols: [
      { tex: "u_F", key: "conics_uF", unit: "m" },
      { tex: "u_S", key: "conics_uS", unit: "m" },
      { tex: "p", key: "conics_p", unit: "m" },
      { tex: "s_z", key: "conics_sz", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
    ],
  },
  hyperbola: {
    tex: String.raw`\bigl|\,|PF_1| - |PF_2|\,\bigr| = 2a = |x_1 - x_2| = \frac{2\,s_z\cos\alpha\sin\alpha}{|\cos^2\alpha - \cos^2\beta|}, \qquad s_z = D\sin 20^\circ`,
    symbols: [
      { tex: "|PF_1|, |PF_2|", key: "conics_PF", unit: "m" },
      { tex: "a", key: "conics_a", unit: "m" },
      { tex: "x_1, x_2", key: "conics_x12", unit: "m" },
      { tex: "s_z", key: "conics_sz", unit: "m" },
      { tex: "D", key: "conics_D", unit: "m" },
      { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
    ],
  },
});
