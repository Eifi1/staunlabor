import { exhibitChecks } from "../check-types";
import cases from "./tunnel.json";

export const CHECKS = exhibitChecks(cases, {
  wires: {
    tex: String.raw`T \approx 16\,\frac{E}{V}\left(1 - \frac{E}{V}\right)e^{-2\beta a} = 3.36\,e^{-17.75}, \qquad E = 7\ \text{eV}, \quad V = 10\ \text{eV}, \quad a = 1\ \text{nm}`,
    symbols: [
      { tex: "T", key: "tunnel_T" },
      { tex: "E", key: "tunnel_E", unit: "eV" },
      { tex: "V", key: "tunnel_V", unit: "eV" },
      { tex: String.raw`\beta`, key: "tunnel_beta", unit: "1/nm" },
      { tex: "a", key: "tunnel_a", unit: "nm" },
    ],
  },
  page: {
    tex: String.raw`T = \frac{1}{1 + \dfrac{V^2 \sinh^2(k_1 a)}{4E\,(V - E)}}, \qquad k_1 = \frac{\sqrt{2m\,(V - E)}}{\hbar}`,
    symbols: [
      { tex: "T", key: "tunnel_T" },
      { tex: "E", key: "tunnel_E", unit: "eV" },
      { tex: "V", key: "tunnel_V", unit: "eV" },
      { tex: "a", key: "tunnel_a", unit: "nm" },
      { tex: "k_1", key: "tunnel_beta", unit: "1/nm" },
      { tex: "m", key: "tunnel_m", unit: "keV/c²" },
      { tex: String.raw`\hbar`, key: "tunnel_hbar", unit: "keV·nm/c" },
    ],
  },
  level: {
    tex: String.raw`T = \frac{1}{1 + \dfrac{m a^2 V}{2\hbar^2}}, \qquad E = V = 5\ \text{eV}, \quad a = 0.5\ \text{nm}`,
    symbols: [
      { tex: "T", key: "tunnel_T" },
      { tex: "E", key: "tunnel_E", unit: "eV" },
      { tex: "V", key: "tunnel_V", unit: "eV" },
      { tex: "a", key: "tunnel_a", unit: "nm" },
      { tex: "m", key: "tunnel_m", unit: "keV/c²" },
      { tex: String.raw`\hbar`, key: "tunnel_hbar", unit: "keV·nm/c" },
    ],
  },
  nothing_back: {
    tex: String.raw`k_1 a = n\,\pi \ \Rightarrow\ T = 1, \qquad n = 1`,
    symbols: [
      { tex: "k_1", key: "tunnel_k1", unit: "1/nm" },
      { tex: "a", key: "tunnel_a", unit: "nm" },
      { tex: "n", key: "tunnel_n" },
      { tex: "T", key: "tunnel_T" },
    ],
  },
  angstrom: {
    tex: String.raw`\frac{T(a)}{T(a + 0.1\ \text{nm})} \approx 10`,
    symbols: [
      { tex: "T(a)/T(a + 0.1)", key: "tunnel_ratio" },
      { tex: "a", key: "tunnel_a", unit: "nm" },
    ],
  },
  packet: {
    tex: String.raw`\overline{T} = \int T(k)\,\frac{1}{\sigma_k\sqrt{2\pi}}\,e^{-(k - k_0)^2/(2\sigma_k^2)}\,\mathrm{d}k`,
    symbols: [
      { tex: String.raw`\overline{T}`, key: "tunnel_Tbar" },
      { tex: "k", key: "tunnel_k", unit: "1/nm" },
      { tex: "k_0", key: "tunnel_k0", unit: "1/nm" },
      { tex: String.raw`\sigma_k`, key: "tunnel_sigmak", unit: "1/nm" },
    ],
  },
});
