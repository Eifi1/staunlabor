import { exhibitChecks } from "../check-types";
import cases from "./rijke.json";

export const CHECKS = exhibitChecks(cases, {
  tone: {
    tex: String.raw`f = \frac{nv}{2L'}, \qquad L' = L + 2 \cdot 0.6133\,r, \qquad n = 1, \quad v = 343.2\ \text{m/s}`,
    symbols: [
      { tex: "f", key: "rijke_f", unit: "Hz" },
      { tex: "n", key: "rijke_n" },
      { tex: "v", key: "rijke_v", unit: "m/s" },
      { tex: "L", key: "rijke_L", unit: "m" },
      { tex: "L'", key: "rijke_Lp", unit: "m" },
      { tex: "r", key: "rijke_r", unit: "m" },
    ],
  },
  warm: {
    tex: String.raw`\frac{f(40\,^\circ\text{C})}{f(0\,^\circ\text{C})} = \frac{c_{\text{air}}(40\,^\circ\text{C})}{c_{\text{air}}(0\,^\circ\text{C})} = \sqrt{\frac{273.15 + 40}{273.15}}, \qquad c_{\text{air}} \approx 331.32\ \text{m/s} \times \sqrt{1 + \frac{\theta}{273.15}}`,
    symbols: [
      { tex: "f", key: "rijke_f", unit: "Hz" },
      { tex: String.raw`c_{\text{air}}`, key: "rijke_c", unit: "m/s" },
      { tex: String.raw`\theta`, key: "rijke_theta", unit: "°C" },
    ],
  },
  middle: {
    tex: String.raw`I = \frac{1}{T}\int_0^T p'\,q'\,dt, \qquad q'(t) \propto u'(t - \tau), \qquad u'\Big(\frac{L}{2}\Big) = 0 \;\Rightarrow\; I = 0`,
    symbols: [
      { tex: "I", key: "rijke_I", unit: "Pa·W" },
      { tex: "T", key: "rijke_T", unit: "s" },
      { tex: "p'", key: "rijke_p", unit: "Pa" },
      { tex: "q'", key: "rijke_q", unit: "W" },
      { tex: "u'", key: "rijke_u", unit: "m/s" },
      { tex: String.raw`\tau`, key: "rijke_tau", unit: "s" },
      { tex: "L", key: "rijke_L", unit: "m" },
    ],
  },
  quarter: {
    tex: String.raw`p' \propto \sin\frac{\pi x}{L}, \qquad u' \propto \cos\frac{\pi x}{L}, \qquad I \propto \sin\frac{\pi x}{L}\cos\frac{\pi x}{L} = \frac{1}{2}\sin\frac{2\pi x}{L}, \quad \text{greatest at } x = \frac{L}{4}`,
    symbols: [
      { tex: "p'", key: "rijke_p", unit: "Pa" },
      { tex: "u'", key: "rijke_u", unit: "m/s" },
      { tex: "I", key: "rijke_I", unit: "Pa·W" },
      { tex: "x", key: "rijke_x", unit: "m" },
      { tex: "L", key: "rijke_L", unit: "m" },
    ],
  },
  upper: {
    tex: String.raw`\frac{L}{2} < x < L: \quad \sin\frac{2\pi x}{L} < 0 \;\Rightarrow\; I < 0, \qquad N_{\text{sounding}} = 0`,
    symbols: [
      { tex: "x", key: "rijke_x", unit: "m" },
      { tex: "L", key: "rijke_L", unit: "m" },
      { tex: "I", key: "rijke_I", unit: "Pa·W" },
      { tex: String.raw`N_{\text{sounding}}`, key: "rijke_count" },
    ],
  },
  rijke: {
    tex: String.raw`L \approx 0.8\ \text{m}, \quad 2r \approx 3.5\ \text{cm}, \quad x \approx 0.2\ \text{m}, \quad P \approx 1\ \text{kW} \;\Rightarrow\; g > 0`,
    symbols: [
      { tex: "L", key: "rijke_L", unit: "m" },
      { tex: "r", key: "rijke_r", unit: "m" },
      { tex: "x", key: "rijke_x", unit: "m" },
      { tex: "P", key: "rijke_P", unit: "W" },
      { tex: "g", key: "rijke_g", unit: "1/s" },
    ],
  },
});
