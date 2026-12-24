import { exhibitChecks } from "../check-types";
import cases from "./glass.json";

export const CHECKS = exhibitChecks(cases, {
  ring: {
    tex: String.raw`f_{(n,m)} = \frac{1}{12\pi}\left(\frac{3Y}{\rho_s}\right)^{1/2}\frac{a}{R^2}\left[\frac{(n^2 - 1)^2 + (mR/H_0)^4}{1 + 1/n^2}\right]^{1/2}, \qquad n = 2,\ m = 0`,
    symbols: [
      { tex: String.raw`f_{(n,m)}`, key: "glass_fnm", unit: "Hz" },
      { tex: "n", key: "glass_n" },
      { tex: "m", key: "glass_m" },
      { tex: "Y", key: "glass_Y", unit: "Pa" },
      { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
      { tex: "a", key: "glass_a", unit: "m" },
      { tex: "R", key: "glass_R", unit: "m" },
      { tex: "H_0", key: "glass_H0", unit: "m" },
    ],
  },
  empty: {
    tex: String.raw`f_0 = \frac{1}{2\pi}\left(\frac{3Y}{5\rho_s}\right)^{1/2}\frac{a}{R^2}\left[1 + \frac{4}{3}\left(\frac{R}{H_0}\right)^4\right]^{1/2}`,
    symbols: [
      { tex: "f_0", key: "glass_f0", unit: "Hz" },
      { tex: "Y", key: "glass_Y", unit: "Pa" },
      { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
      { tex: "a", key: "glass_a", unit: "m" },
      { tex: "R", key: "glass_R", unit: "m" },
      { tex: "H_0", key: "glass_H0", unit: "m" },
    ],
  },
  full: {
    tex: String.raw`\left(\frac{f_0}{f_H}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l R}{\rho_s a}\left(\frac{H}{H_0}\right)^4, \qquad \alpha = 1.25, \quad H = H_0`,
    symbols: [
      { tex: "f_0", key: "glass_f0", unit: "Hz" },
      { tex: "f_H", key: "glass_fH", unit: "Hz" },
      { tex: String.raw`\alpha`, key: "glass_alpha" },
      { tex: String.raw`\rho_l`, key: "glass_rho_l", unit: "kg/m³" },
      { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
      { tex: "R", key: "glass_R", unit: "m" },
      { tex: "a", key: "glass_a", unit: "m" },
      { tex: "H", key: "glass_H", unit: "m" },
      { tex: "H_0", key: "glass_H0", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`\left(\frac{f_0}{f_H}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l R}{\rho_s a}\left(\frac{H}{H_0}\right)^4, \qquad \alpha = 1.25, \quad H = \frac{H_0}{2}`,
    symbols: [
      { tex: "f_0", key: "glass_f0", unit: "Hz" },
      { tex: "f_H", key: "glass_fH", unit: "Hz" },
      { tex: String.raw`\alpha`, key: "glass_alpha" },
      { tex: String.raw`\rho_l`, key: "glass_rho_l", unit: "kg/m³" },
      { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
      { tex: "R", key: "glass_R", unit: "m" },
      { tex: "a", key: "glass_a", unit: "m" },
      { tex: "H", key: "glass_H", unit: "m" },
      { tex: "H_0", key: "glass_H0", unit: "m" },
    ],
  },
  nodes: {
    tex: String.raw`N_{\text{nodes}} = N_{\text{antinodes}} = 2n = 4, \qquad n = 2`,
    symbols: [
      { tex: String.raw`N_{\text{nodes}}`, key: "glass_nodes" },
      { tex: String.raw`N_{\text{antinodes}}`, key: "glass_antinodes" },
      { tex: "n", key: "glass_n" },
    ],
  },
  liquids: {
    tex: String.raw`\frac{\alpha_{\text{iso}}}{\alpha_{\text{water}}} = \frac{0.59}{0.80} = 0.7375, \qquad \frac{(f_0/f_H)^2_{\text{iso}} - 1}{(f_0/f_H)^2_{\text{water}} - 1} = \frac{\rho_{\text{iso}}}{\rho_{\text{water}}}`,
    symbols: [
      { tex: String.raw`\alpha_{\text{iso}}, \alpha_{\text{water}}`, key: "glass_alpha_fit" },
      { tex: "f_0, f_H", key: "glass_f0_fH", unit: "Hz" },
      { tex: String.raw`\rho_{\text{iso}}, \rho_{\text{water}}`, key: "glass_rho_liquids", unit: "kg/m³" },
    ],
  },
});
