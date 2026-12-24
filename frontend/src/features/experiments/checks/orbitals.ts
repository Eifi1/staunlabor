import { exhibitChecks } from "../check-types";
import cases from "./orbitals.json";

export const CHECKS = exhibitChecks(cases, {
  peak: {
    tex: String.raw`\frac{\mathrm d}{\mathrm dr}\left(r^2\,e^{-2r/a_0}\right) = 0 \ \Rightarrow\ r = a_0`,
    symbols: [
      { tex: "r", key: "orbitals_r", unit: "pm" },
      { tex: "a_0", key: "orbitals_a0", unit: "pm" },
    ],
  },
  mean: {
    tex: String.raw`\langle r\rangle = \tfrac{3}{2}\,a_0 = 1.5 \cdot 52.9\ \text{pm}`,
    symbols: [
      { tex: String.raw`\langle r\rangle`, key: "orbitals_mean", unit: "pm" },
      { tex: "a_0", key: "orbitals_a0", unit: "pm" },
    ],
  },
  inside: {
    tex: String.raw`W = \int_0^{a_0} \frac{4r^2}{a_0^3}\,e^{-2r/a_0}\,\mathrm dr = 1 - 5\,e^{-2}`,
    symbols: [
      { tex: "W", key: "orbitals_W" },
      { tex: "r", key: "orbitals_r", unit: "pm" },
      { tex: "a_0", key: "orbitals_a0", unit: "pm" },
    ],
  },
  shell: {
    tex: String.raw`\psi \propto \left(2 - \frac{r}{a_0}\right) e^{-r/2a_0} = 0 \ \Rightarrow\ r = 2a_0`,
    symbols: [
      { tex: String.raw`\psi`, key: "orbitals_psi" },
      { tex: "r", key: "orbitals_r", unit: "pm" },
      { tex: "a_0", key: "orbitals_a0", unit: "pm" },
    ],
  },
  dumbbell: {
    tex: String.raw`W = 2\int_{\cos 45^\circ}^{1} \tfrac{3}{2}\,c^2\,\mathrm dc = 1 - \cos^3 45^\circ, \qquad c = \cos\theta`,
    symbols: [
      { tex: "W", key: "orbitals_W" },
      { tex: String.raw`\theta`, key: "orbitals_theta", unit: "°" },
      { tex: "c", key: "orbitals_c" },
    ],
  },
  energy: {
    tex: String.raw`|E_3| = \frac{13.6\ \text{eV}}{3^2}`,
    symbols: [{ tex: "E_3", key: "orbitals_E", unit: "eV" }],
  },
});
