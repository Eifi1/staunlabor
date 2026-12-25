import { exhibitChecks } from "../check-types";
import cases from "./heatpump.json";

export const CHECKS = exhibitChecks(cases, {
  textbook: {
    tex: String.raw`\varepsilon_{\max} = \frac{T_w}{T_w - T_c} = \frac{308}{308 - 273} = 8.8`,
    symbols: [
      { tex: String.raw`\varepsilon_{\max}`, key: "heatpump_max" },
      { tex: "T_w", key: "heatpump_Tw", unit: "K" },
      { tex: "T_c", key: "heatpump_Tc", unit: "K" },
    ],
  },
  frost: {
    tex: String.raw`\varepsilon = g\,\frac{T_w}{T_w - T_c} = 0.38 \cdot \frac{308.15}{42}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "heatpump_cop" },
      { tex: "g", key: "heatpump_g" },
      { tex: "T_w", key: "heatpump_Tw", unit: "K" },
      { tex: "T_c", key: "heatpump_Tc", unit: "K" },
    ],
  },
  radiators: {
    tex: String.raw`\varepsilon = g\,\frac{T_w}{T_w - T_c} = 0.38 \cdot \frac{328.15}{48}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "heatpump_cop" },
      { tex: "g", key: "heatpump_g" },
      { tex: "T_w", key: "heatpump_Tw", unit: "K" },
      { tex: "T_c", key: "heatpump_Tc", unit: "K" },
    ],
  },
  boils: {
    tex: String.raw`p_s(261.15\ \text{K}) = 3.23\ \text{bar}`,
    symbols: [{ tex: "p_s", key: "heatpump_ps", unit: "bar" }],
  },
  condenses: {
    tex: String.raw`p_s(316.15\ \text{K}) = 14.67\ \text{bar}`,
    symbols: [{ tex: "p_s", key: "heatpump_ps", unit: "bar" }],
  },
  kitchen: {
    tex: String.raw`\frac{Q_w - Q_c}{W} = \frac{T_w}{T_w - T_c} - \frac{T_c}{T_w - T_c} = 1`,
    symbols: [
      { tex: "Q_w", key: "heatpump_Qw", unit: "kWh" },
      { tex: "Q_c", key: "heatpump_Qc", unit: "kWh" },
      { tex: "W", key: "heatpump_W", unit: "kWh" },
      { tex: "T_w", key: "heatpump_Tw", unit: "K" },
      { tex: "T_c", key: "heatpump_Tc", unit: "K" },
    ],
  },
});
