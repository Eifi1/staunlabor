import { exhibitChecks } from "../check-types";
import cases from "./bungee.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  mit: {
    tex: String.raw`\tfrac12\,\frac{kL}{L}\,x^2 = m\,g\,(L + x) \ \Rightarrow\ x = \frac{m\,g + \sqrt{(m\,g)^2 + 2\,kL\,m\,g}}{kL/L}`,
    symbols: [
      { tex: "x", key: "bungee_x", unit: "m" },
      { tex: "kL", key: "bungee_kL", unit: "N" },
      { tex: "L", key: "bungee_L", unit: "m" },
      { tex: "m", key: "bungee_m", unit: "kg" },
      G,
    ],
  },
  same: {
    tex: String.raw`\frac{kL}{m\,g}: \quad \frac{3 \cdot 800\ \mathrm{N}}{150\ \mathrm{lb} \cdot g} = \frac{4 \cdot 800\ \mathrm{N}}{200\ \mathrm{lb} \cdot g}`,
    symbols: [{ tex: "kL", key: "bungee_kL", unit: "N" }, { tex: "m", key: "bungee_m", unit: "kg" }, G],
  },
  pull: {
    tex: String.raw`T = \frac{kL}{L}\,x`,
    symbols: [
      { tex: "T", key: "bungee_T", unit: "N" },
      { tex: "kL", key: "bungee_kL", unit: "N" },
      { tex: "L", key: "bungee_L", unit: "m" },
      { tex: "x", key: "bungee_x", unit: "m" },
    ],
  },
  heavy: {
    tex: String.raw`a(L) = g\,\Bigl(1 + \frac{\mu\,(4 + \mu)}{8}\Bigr), \qquad \mu = \frac{n\,L\,\lambda}{M}`,
    symbols: [
      { tex: "a(L)", key: "bungee_aL", unit: "m/s²" },
      G,
      { tex: String.raw`\mu`, key: "bungee_mu" },
      { tex: "n", key: "bungee_n" },
      { tex: "L", key: "bungee_L", unit: "m" },
      { tex: String.raw`\lambda`, key: "bungee_lambda", unit: "kg/m" },
      { tex: "M", key: "bungee_M", unit: "kg" },
    ],
  },
  earlier: {
    tex: String.raw`t_L = \int_0^L \frac{\mathrm{d}y}{v(y)}, \qquad v^2 = g\,y\,\frac{4L + \mu\,(2L - y)}{2L + \mu\,(L - y)}`,
    symbols: [
      { tex: "t_L", key: "bungee_tL", unit: "s" },
      { tex: "y", key: "bungee_y", unit: "m" },
      { tex: "v", key: "bungee_v", unit: "m/s" },
      G,
      { tex: String.raw`\mu`, key: "bungee_mu" },
      { tex: "L", key: "bungee_L", unit: "m" },
    ],
  },
});
