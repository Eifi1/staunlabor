import { exhibitChecks, type CheckFormula, type CheckSymbol } from "../check-types";
import cases from "./raindrop.json";
import { G } from "./symbols";

/** Van Boxel's drag on a raindrop: its two factors' symbols and Stokes's. */
const RAINDROP_DRAG: CheckSymbol[] = [
  { tex: "V", key: "raindrop_V", unit: "m/s" },
  { tex: "d", key: "raindrop_d", unit: "m" },
  { tex: String.raw`\mu`, key: "raindrop_mu", unit: "Pa·s" },
  { tex: String.raw`\rho_w`, key: "raindrop_rhow", unit: "kg/m³" },
  { tex: "C_t", key: "raindrop_Ct" },
  { tex: "C_d", key: "raindrop_Cd" },
];
/** A drop's weight and its drag, equal at the end speed, for one diameter in mm. */
const raindropBalance = (mm: string): CheckFormula => ({
  tex: String.raw`\rho_w\,\frac{\pi d^3}{6}\,g = 3\pi\,d\,\mu\,V\,C_t\,C_d, \qquad d = ${mm}\ \text{mm}`,
  symbols: [...RAINDROP_DRAG, G],
});

export const CHECKS = exhibitChecks(cases, {
  droplet: {
    tex: String.raw`V = \frac{\rho_w\,g\,d^2}{18\,\mu}, \qquad d = 0.02\ \text{mm}, \quad \mu = 18 \cdot 10^{-6}\ \text{Pa·s}`,
    symbols: [
      { tex: "V", key: "raindrop_V", unit: "m/s" },
      { tex: String.raw`\rho_w`, key: "raindrop_rhow", unit: "kg/m³" },
      { tex: "d", key: "raindrop_d", unit: "m" },
      { tex: String.raw`\mu`, key: "raindrop_mu", unit: "Pa·s" },
      G,
    ],
  },
  drizzle: raindropBalance("0.5"),
  two_mm: raindropBalance("2"),
  largest: raindropBalance("5.8"),
  run_up: {
    tex: String.raw`\frac{\mathrm{d}V}{\mathrm{d}t} = g - \frac{18\,\mu V}{\rho_w d^2}\,C_t C_d, \quad \frac{\mathrm{d}z}{\mathrm{d}t} = V: \qquad V(z^*) = 0.95\,V_{\text{end}}, \quad d = 2\ \text{mm}`,
    symbols: [
      { tex: "z^*", key: "raindrop_zstar", unit: "m" },
      { tex: "z", key: "raindrop_z", unit: "m" },
      { tex: String.raw`V_{\text{end}}`, key: "raindrop_Vend", unit: "m/s" },
      ...RAINDROP_DRAG,
      G,
    ],
  },
  no_air: {
    tex: String.raw`v = \sqrt{2\,g\,h}, \qquad h = 2000\ \text{m}`,
    symbols: [{ tex: "v", key: "raindrop_v", unit: "m/s" }, { tex: "h", key: "raindrop_h", unit: "m" }, G],
  },
});
