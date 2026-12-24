import { exhibitChecks } from "../check-types";
import cases from "./beam.json";

export const CHECKS = exhibitChecks(cases, {
  charge_to_mass: {
    tex: String.raw`e\,U = \tfrac12\,m\,v^2, \quad e\,v\,B = \frac{m\,v^2}{r} \quad\Rightarrow\quad \frac{e}{m} = \frac{2\,U}{r^2 B^2}`,
    symbols: [
      { tex: "e/m", key: "beam_em", unit: "C/kg" },
      { tex: "U", key: "beam_U", unit: "V" },
      { tex: "r", key: "beam_r", unit: "m" },
      { tex: "B", key: "beam_B", unit: "T" },
      { tex: "v", key: "beam_v", unit: "m/s" },
    ],
  },
  helmholtz: {
    tex: String.raw`B = \left(\frac45\right)^{3/2} \frac{\mu_0\, n\, I}{R}, \qquad B_1(x) = \frac{\mu_0\, n\, I\, R^2}{2\,(R^2 + x^2)^{3/2}}`,
    symbols: [
      { tex: "B", key: "beam_B", unit: "T" },
      { tex: String.raw`\mu_0`, key: "beam_mu0", unit: "T·m/A" },
      { tex: "n", key: "beam_n" },
      { tex: "I", key: "beam_I", unit: "A" },
      { tex: "R", key: "beam_R", unit: "m" },
    ],
  },
  radius: {
    tex: String.raw`r = \frac{m\,v}{e\,B}, \qquad v = \sqrt{2\,\frac{e}{m}\,U}`,
    symbols: [
      { tex: "r", key: "beam_r", unit: "m" },
      { tex: "m", key: "beam_m", unit: "kg" },
      { tex: "v", key: "beam_v", unit: "m/s" },
      { tex: "e", key: "beam_e", unit: "C" },
      { tex: "B", key: "beam_B", unit: "T" },
      { tex: "U", key: "beam_U", unit: "V" },
    ],
  },
  pitch: {
    tex: String.raw`p = v \sin\beta \cdot T, \qquad T = \frac{2\pi\, m}{e\,B}`,
    symbols: [
      { tex: "p", key: "beam_p", unit: "m" },
      { tex: "v", key: "beam_v", unit: "m/s" },
      { tex: String.raw`\beta`, key: "beam_beta", unit: "°" },
      { tex: "T", key: "beam_T", unit: "s" },
      { tex: "e/m", key: "beam_em", unit: "C/kg" },
      { tex: "B", key: "beam_B", unit: "T" },
    ],
  },
  dipole: {
    tex: String.raw`\vec B = \frac{\mu_0}{4\pi}\left(\frac{3\,\vec r\,(\vec m\cdot\vec r)}{r^5} - \frac{\vec m}{r^3}\right)`,
    symbols: [
      { tex: String.raw`\vec B`, key: "beam_B", unit: "T" },
      { tex: String.raw`\mu_0`, key: "beam_mu0", unit: "T·m/A" },
      { tex: String.raw`\vec m`, key: "beam_moment", unit: "A·m²" },
      { tex: String.raw`\vec r`, key: "beam_rvec", unit: "m" },
    ],
  },
  no_work: {
    tex: String.raw`\vec v \cdot \vec F = -e\,\vec v \cdot (\vec v \times \vec B) = 0`,
    symbols: [
      { tex: String.raw`\vec v`, key: "beam_vvec", unit: "m/s" },
      { tex: String.raw`\vec F`, key: "beam_F", unit: "N" },
      { tex: "e", key: "beam_e", unit: "C" },
      { tex: String.raw`\vec B`, key: "beam_B", unit: "T" },
    ],
  },
});
