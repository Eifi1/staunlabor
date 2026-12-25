import { exhibitChecks } from "../check-types";
import cases from "./flywheel.json";

export const CHECKS = exhibitChecks(cases, {
  train: {
    tex: String.raw`E = \tfrac12\,M\,u_0^2 = \tfrac12 \cdot 200\,000\ \text{kg} \cdot \left(\tfrac{38}{3.6}\ \text{m/s}\right)^2`,
    symbols: [
      { tex: "E", key: "flywheel_E", unit: "J" },
      { tex: "M", key: "flywheel_M", unit: "kg" },
      { tex: "u_0", key: "flywheel_u0", unit: "m/s" },
    ],
  },
  steel: {
    tex: String.raw`\frac{E}{m} = K\,\frac{\sigma}{\rho} = 0.5 \cdot \frac{505\ \text{MPa}}{8000\ \text{kg/m}^3}`,
    symbols: [
      { tex: "E/m", key: "flywheel_Em", unit: "kJ/kg" },
      { tex: "K", key: "flywheel_K" },
      { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
      { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
    ],
  },
  carbon: {
    tex: String.raw`\frac{E}{m} = K\,\frac{\sigma}{\rho} = 0.5 \cdot \frac{1240\ \text{MPa}}{1580\ \text{kg/m}^3}`,
    symbols: [
      { tex: "E/m", key: "flywheel_Em", unit: "kJ/kg" },
      { tex: "K", key: "flywheel_K" },
      { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
      { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
    ],
  },
  bus: {
    tex: String.raw`v = 2\pi\,r\,n = 2\pi \cdot 0.8\ \text{m} \cdot 50\ \tfrac{1}{\text{s}}`,
    symbols: [
      { tex: "v", key: "flywheel_v", unit: "m/s" },
      { tex: "r", key: "flywheel_r", unit: "m" },
      { tex: "n", key: "flywheel_n", unit: "1/s" },
    ],
  },
  whole: {
    tex: String.raw`m = \frac{\eta\,E}{a \cdot K\,\sigma/\rho} = \frac{\sqrt{0.85} \cdot 11.142\ \text{MJ}}{0.5 \cdot 31.56\ \text{kJ/kg}}`,
    symbols: [
      { tex: "m", key: "flywheel_m", unit: "kg" },
      { tex: String.raw`\eta`, key: "flywheel_eta" },
      { tex: "E", key: "flywheel_E", unit: "J" },
      { tex: "a", key: "flywheel_a" },
      { tex: "K", key: "flywheel_K" },
      { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
      { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
    ],
  },
  back: {
    tex: String.raw`u_1 = u_0\,\sqrt{\eta^2} = 38\ \text{km/h} \cdot \sqrt{0.85}`,
    symbols: [
      { tex: "u_1", key: "flywheel_u1", unit: "km/h" },
      { tex: "u_0", key: "flywheel_u0", unit: "km/h" },
      { tex: String.raw`\eta`, key: "flywheel_eta" },
    ],
  },
});
