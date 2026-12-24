import { exhibitChecks } from "../check-types";
import cases from "./orbit.json";

export const CHECKS = exhibitChecks(cases, {
  circle: {
    tex: String.raw`v = \sqrt{\frac{GM}{r}}`,
    symbols: [
      { tex: "v", key: "orbit_v", unit: "km/s" },
      { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
      { tex: "r", key: "orbit_r", unit: "m" },
    ],
  },
  low_lap: {
    tex: String.raw`T = 2\pi\sqrt{\frac{r^3}{GM}}`,
    symbols: [
      { tex: "T", key: "orbit_T", unit: "min" },
      { tex: "r", key: "orbit_r", unit: "m" },
      { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
    ],
  },
  escape: {
    tex: String.raw`v_e = \sqrt{2}\,\sqrt{\frac{GM}{r}} = \sqrt{\frac{2\,GM}{r}}`,
    symbols: [
      { tex: "v_e", key: "orbit_ve", unit: "km/s" },
      { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
      { tex: "r", key: "orbit_r", unit: "m" },
    ],
  },
  energy: {
    tex: String.raw`\varepsilon = \frac{v^2}{2} - \frac{GM}{r}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "orbit_eps", unit: "MJ/kg" },
      { tex: "v", key: "orbit_vball", unit: "m/s" },
      { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
      { tex: "r", key: "orbit_r", unit: "m" },
    ],
  },
  lands: {
    tex: String.raw`r = \frac{p}{1 + e\cos\theta}, \quad p = \frac{(r_0 v_0)^2}{GM}, \quad e = \sqrt{1 + \frac{2\,\varepsilon\,(r_0 v_0)^2}{(GM)^2}}, \quad s = R\,\psi, \ \cos\psi = \frac{1 - p/R}{e}`,
    symbols: [
      { tex: "r", key: "orbit_r", unit: "m" },
      { tex: "p", key: "orbit_p", unit: "m" },
      { tex: "e", key: "orbit_e" },
      { tex: String.raw`\theta`, key: "orbit_theta", unit: "rad" },
      { tex: "r_0", key: "orbit_r0", unit: "m" },
      { tex: "v_0", key: "orbit_v0", unit: "m/s" },
      { tex: String.raw`\varepsilon`, key: "orbit_eps", unit: "J/kg" },
      { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
      { tex: "s", key: "orbit_s", unit: "km" },
      { tex: "R", key: "orbit_R", unit: "m" },
      { tex: String.raw`\psi`, key: "orbit_psi", unit: "rad" },
    ],
  },
});
