import { exhibitChecks } from "../check-types";
import cases from "./batterycar.json";

const BATTERY = { tex: String.raw`m_\mathrm{A}`, key: "batterycar_mA", unit: "kg" };
const FUEL = { tex: String.raw`m_\mathrm{B}`, key: "batterycar_mB", unit: "kg" };
const REST = { tex: "M", key: "batterycar_M", unit: "kg" };
const WAY = { tex: "s", key: "batterycar_s", unit: "m" };
const ENERGY = { tex: "w", key: "batterycar_w", unit: "J/kg" };
const SHARE = { tex: String.raw`\eta`, key: "batterycar_eta" };
const DRAG = { tex: "c", key: "batterycar_c" };
const GRAVITY = { tex: "g", key: "batterycar_g", unit: "m/s²" };
const AIR = { tex: "F", key: "batterycar_F", unit: "N" };
const WHOLE = String.raw`m_\mathrm{A} = \frac{s\,(F + c\,g\,M)}{w\,\eta - s\,c\,g}`;

export const CHECKS = exhibitChecks(cases, {
  pros: { tex: WHOLE, symbols: [BATTERY, WAY, AIR, DRAG, GRAVITY, REST, ENERGY, SHARE] },
  current: {
    tex: String.raw`E = w\,m_\mathrm{A}\cdot\frac{100\,000\ \mathrm{m}}{s}`,
    symbols: [{ tex: "E", key: "batterycar_E", unit: "J" }, ENERGY, BATTERY, WAY],
  },
  golf: {
    tex: String.raw`V = \frac{m_\mathrm{B}}{\varrho}`,
    symbols: [
      { tex: "V", key: "batterycar_V", unit: "L" },
      FUEL,
      { tex: String.raw`\varrho`, key: "batterycar_rho", unit: "kg/L" },
    ],
  },
  flight: {
    tex: String.raw`s = \frac{w\,\eta}{c\,g}\cdot\frac{m_\mathrm{A}}{M + m_\mathrm{A}}`,
    symbols: [WAY, ENERGY, SHARE, DRAG, GRAVITY, BATTERY, REST],
  },
  series: {
    tex: String.raw`\begin{aligned} m_\mathrm{A} &= m_1\,(1 + q + q^2 + \dots) \\ m_1 &= \frac{s\,(F + c\,g\,M)}{w\,\eta} \\ q &= \frac{s\,c\,g}{w\,\eta} \end{aligned}`,
    symbols: [
      BATTERY,
      { tex: "m_1", key: "batterycar_m1", unit: "kg" },
      { tex: "q", key: "batterycar_q" },
      WAY,
      AIR,
      DRAG,
      GRAVITY,
      REST,
      ENERGY,
      SHARE,
    ],
  },
  burnt: {
    tex: String.raw`\Delta m_\mathrm{B} = \frac{c\,g\,(M + m_\mathrm{B})}{w\,\eta}\,\Delta s`,
    symbols: [FUEL, { tex: String.raw`\Delta s`, key: "batterycar_ds", unit: "m" }, DRAG, GRAVITY, REST, ENERGY, SHARE],
  },
});
