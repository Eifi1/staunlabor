import { exhibitChecks } from "../check-types";
import cases from "./seasons.json";

export const CHECKS = exhibitChecks(cases, {
  noon_fifty: {
    tex: String.raw`a = 90^\circ - \varphi - \varepsilon = 90^\circ - 50^\circ - 23.44^\circ`,
    symbols: [
      { tex: "a", key: "seasons_a", unit: "°" },
      { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "seasons_eps", unit: "°" },
    ],
  },
  shortest_day: {
    tex: String.raw`T = t_{\mathrm{set}} - t_{\mathrm{rise}}, \qquad \cos H_0 = \frac{\sin h_0 - \sin\varphi\sin\delta}{\cos\varphi\cos\delta}, \quad h_0 = -0.833^\circ`,
    symbols: [
      { tex: "T", key: "seasons_T", unit: "min" },
      { tex: String.raw`t_{\mathrm{rise}}, t_{\mathrm{set}}`, key: "seasons_times", unit: "h" },
      { tex: "H_0", key: "seasons_H0", unit: "°" },
      { tex: "h_0", key: "seasons_h0", unit: "°" },
      { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
    ],
  },
  day_mean: {
    tex: String.raw`\bar{Q} = \frac{1}{2\pi}\int_{-\pi}^{\pi} S_0\,\frac{R_0^2}{R_E^2}\,\max(0, \cos\Theta)\,\mathrm{d}h, \qquad \cos\Theta = \sin\varphi\sin\delta + \cos\varphi\cos\delta\cos h`,
    symbols: [
      { tex: String.raw`\bar{Q}`, key: "seasons_Q", unit: "W/m²" },
      { tex: "S_0", key: "seasons_S0", unit: "W/m²" },
      { tex: "R_0, R_E", key: "seasons_RR", unit: "au" },
      { tex: String.raw`\Theta`, key: "seasons_Theta", unit: "°" },
      { tex: "h", key: "seasons_hour", unit: "rad" },
      { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
    ],
  },
  polar_night: {
    tex: String.raw`N = \#\left\{\text{d}:\ 90^\circ - |\varphi - \delta| < -0.833^\circ\right\}`,
    symbols: [
      { tex: "N", key: "seasons_N", unit: "d" },
      { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
    ],
  },
  aphelion: {
    tex: String.raw`\frac{E_{\mathrm{aph}}}{E_{\mathrm{per}}} = \left(\frac{q}{Q}\right)^2 = \left(\frac{0.9833}{1.01664}\right)^2`,
    symbols: [
      { tex: String.raw`E_{\mathrm{aph}}, E_{\mathrm{per}}`, key: "seasons_E", unit: "W/m²" },
      { tex: "q, Q", key: "seasons_qQ", unit: "au" },
    ],
  },
  half_years: {
    tex: String.raw`\Delta = (t_{\mathrm{Sep}} - t_{\mathrm{Mar}}) - (t'_{\mathrm{Mar}} - t_{\mathrm{Sep}})`,
    symbols: [
      { tex: String.raw`\Delta`, key: "seasons_Delta", unit: "d" },
      { tex: String.raw`t_{\mathrm{Mar}}, t_{\mathrm{Sep}}, t'_{\mathrm{Mar}}`, key: "seasons_tMS", unit: "d" },
    ],
  },
});
