import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./geyser.json";
import { G } from "./symbols";

/** Water's boiling point by the pressure on it. */
const GEYSER_BOILS: CheckSymbol[] = [
  { tex: "T_s", key: "geyser_Ts", unit: "K" },
  { tex: "T_{100}, p_{100}", key: "geyser_hundred", unit: "K, Pa" },
  { tex: "R", key: "geyser_R", unit: "J/(mol K)" },
  { tex: "M", key: "geyser_M", unit: "kg/mol" },
  { tex: "L", key: "geyser_L", unit: "J/kg" },
];
/** The wait from one eruption to the next: filling, heating up, emptying. */
const GEYSER_WAIT: CheckSymbol[] = [
  { tex: String.raw`\Delta t`, key: "geyser_dt", unit: "s" },
  { tex: "V", key: "geyser_V", unit: "m³" },
  { tex: "q", key: "geyser_q", unit: "m³/s" },
  { tex: "t_h", key: "geyser_th", unit: "s" },
  { tex: "Q", key: "geyser_Q", unit: "m³/s" },
];

export const CHECKS = exhibitChecks(cases, {
  thin_air: {
    tex: String.raw`\frac{1}{T_s} = \frac{1}{T_{100}} - \frac{R}{M L}\,\ln\frac{p_0}{p_{100}}, \qquad p_0 = 77\,155\ \text{Pa}`,
    symbols: [...GEYSER_BOILS, { tex: "p_0", key: "geyser_p0", unit: "Pa" }],
  },
  weight: {
    tex: String.raw`\frac{1}{T_s} = \frac{1}{T_{100}} - \frac{R}{M L}\,\ln\frac{p}{p_{100}}, \quad p = p_0 + \rho\,g\,z, \qquad z = 4\ \text{m}`,
    symbols: [
      ...GEYSER_BOILS,
      { tex: "p", key: "geyser_p", unit: "Pa" },
      { tex: "p_0", key: "geyser_p0", unit: "Pa" },
      { tex: String.raw`\rho`, key: "geyser_rho", unit: "kg/m³" },
      { tex: "z", key: "geyser_z", unit: "m" },
      G,
    ],
  },
  long_wait: {
    tex: String.raw`\Delta t = \frac{V}{q} + t_h + \frac{V}{Q}, \qquad V = 22.5\ \text{m}^3`,
    symbols: GEYSER_WAIT,
  },
  short_wait: {
    tex: String.raw`\Delta t = \frac{V}{q} + t_h + \frac{V}{Q}, \qquad V = 15\ \text{m}^3`,
    symbols: GEYSER_WAIT,
  },
  steam: {
    tex: String.raw`x = 100\,\% \cdot \frac{c\,(T - T_0)}{L}, \qquad T = 118\,^\circ\text{C}`,
    symbols: [
      { tex: "x", key: "geyser_x" },
      { tex: "c", key: "geyser_c", unit: "J/(kg K)" },
      { tex: "T", key: "geyser_T", unit: "°C" },
      { tex: "T_0", key: "geyser_T0", unit: "°C" },
      { tex: "L", key: "geyser_L", unit: "J/kg" },
    ],
  },
  jet: {
    tex: String.raw`v = \sqrt{2\,g\,h}, \qquad h = 40\ \text{m}`,
    symbols: [{ tex: "v", key: "geyser_v", unit: "m/s" }, { tex: "h", key: "geyser_h", unit: "m" }, G],
  },
});
