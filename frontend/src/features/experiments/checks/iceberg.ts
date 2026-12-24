import { exhibitChecks } from "../check-types";
import cases from "./iceberg.json";

export const CHECKS = exhibitChecks(cases, {
  nine_tenths: {
    tex: String.raw`\frac{b}{h + b} = \frac{\rho}{\rho_\mathrm{u}} = \frac{920}{1025}`,
    symbols: [
      { tex: "b/(h + b)", key: "iceberg_part" },
      { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
    ],
  },
  tibet: {
    tex: String.raw`D = h + t + b, \qquad b = h\,\frac{\rho}{\rho_\mathrm{u} - \rho} = 5\ \mathrm{km} \cdot \frac{2800}{300}`,
    symbols: [
      { tex: "D", key: "iceberg_D", unit: "km" },
      { tex: "h", key: "iceberg_h", unit: "km" },
      { tex: "t", key: "iceberg_t", unit: "km" },
      { tex: "b", key: "iceberg_b", unit: "km" },
      { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
    ],
  },
  slice: {
    tex: String.raw`\Delta h = e\left(1 - \frac{\rho}{\rho_\mathrm{u}}\right) = 1\ \mathrm{km} \cdot \frac{1}{6}`,
    symbols: [
      { tex: String.raw`\Delta h`, key: "iceberg_dh", unit: "km" },
      { tex: "e", key: "iceberg_e", unit: "km" },
      { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
    ],
  },
  alps: {
    tex: String.raw`b = h\,\frac{\rho}{\rho_\mathrm{u} - \rho} = 2 \cdot 2.5\ \mathrm{km} \cdot 5`,
    symbols: [
      { tex: "b", key: "iceberg_b", unit: "km" },
      { tex: "h", key: "iceberg_h", unit: "km" },
      { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
    ],
  },
  clock: {
    tex: String.raw`\tau = \frac{4\pi\,\eta}{\rho_\mathrm{M}\,g\,\lambda}`,
    symbols: [
      { tex: String.raw`\tau`, key: "iceberg_tau", unit: "a" },
      { tex: String.raw`\eta`, key: "iceberg_eta", unit: "Pa·s" },
      { tex: String.raw`\rho_\mathrm{M}`, key: "iceberg_rhom", unit: "kg/m³" },
      { tex: "g", key: "iceberg_g", unit: "m/s²" },
      { tex: String.raw`\lambda`, key: "iceberg_lambda", unit: "m" },
    ],
  },
  bothnia: {
    tex: String.raw`v = \frac{H\,\rho_\mathrm{E}}{\rho_\mathrm{M}\,\tau}\,e^{-T/\tau}`,
    symbols: [
      { tex: "v", key: "iceberg_v", unit: "mm/a" },
      { tex: "H", key: "iceberg_H", unit: "m" },
      { tex: String.raw`\rho_\mathrm{E}`, key: "iceberg_rhoe", unit: "kg/m³" },
      { tex: String.raw`\rho_\mathrm{M}`, key: "iceberg_rhom", unit: "kg/m³" },
      { tex: String.raw`\tau`, key: "iceberg_tau", unit: "a" },
      { tex: "T", key: "iceberg_T", unit: "a" },
    ],
  },
});
