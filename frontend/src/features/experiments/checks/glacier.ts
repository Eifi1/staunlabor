import { exhibitChecks } from "../check-types";
import cases from "./glacier.json";

export const CHECKS = exhibitChecks(cases, {
  slab: {
    tex: String.raw`u_0 = \frac{2A}{4}\,(\rho\,g\,\sin\alpha)^3\,H^4`,
    symbols: [
      { tex: "u_0", key: "glacier_u0", unit: "m/a" },
      { tex: "A", key: "glacier_A", unit: "1/(s·Pa³)" },
      { tex: String.raw`\rho`, key: "glacier_rho", unit: "kg/m³" },
      { tex: "g", key: "glacier_g", unit: "m/s²" },
      { tex: String.raw`\alpha`, key: "glacier_alpha", unit: "°" },
      { tex: "H", key: "glacier_H", unit: "m" },
    ],
  },
  valley: {
    tex: String.raw`\frac{u_{f=1/2}}{u_{f=1}} = \left(\frac{1}{2}\right)^3 = \frac{1/32}{1/4} = 12.5\,\%`,
    symbols: [{ tex: String.raw`u_{f=1/2},\ u_{f=1}`, key: "glacier_uf", unit: "m/a" }],
  },
  thinner: {
    tex: String.raw`1 - \frac{u_2}{u_1} = 1 - \left(\frac{H_2}{H_1}\right)^4 = 1 - 0.9^4`,
    symbols: [
      { tex: "u_1, u_2", key: "glacier_u12", unit: "m/a" },
      { tex: "H_1, H_2", key: "glacier_H12", unit: "m" },
    ],
  },
  cold: {
    tex: String.raw`\frac{u_{-5}}{u_0} = \frac{A_{-5}}{A_0} = \frac{9.3}{24}`,
    symbols: [
      { tex: "u_{-5}, u_0", key: "glacier_u5", unit: "m/a" },
      { tex: "A_{-5}, A_0", key: "glacier_A5", unit: "1/(s·Pa³)" },
    ],
  },
  tube: {
    tex: String.raw`1 - \frac{u(d)}{u_0} = \left(\frac{d}{H}\right)^4 = \left(\frac{50}{137}\right)^4`,
    symbols: [
      { tex: "u(d)", key: "glacier_ud", unit: "m/a" },
      { tex: "u_0", key: "glacier_u0", unit: "m/a" },
      { tex: "d", key: "glacier_d", unit: "m" },
      { tex: "H", key: "glacier_H", unit: "m" },
    ],
  },
  aletsch: {
    tex: String.raw`u_0 = \frac{1}{1 - s} \cdot \frac{2A}{4}\,(f\,\rho\,g\,\sin\alpha)^3\,H^4`,
    symbols: [
      { tex: "u_0", key: "glacier_u0", unit: "m/a" },
      { tex: "s", key: "glacier_s" },
      { tex: "A", key: "glacier_A", unit: "1/(s·Pa³)" },
      { tex: "f", key: "glacier_f" },
      { tex: String.raw`\rho`, key: "glacier_rho", unit: "kg/m³" },
      { tex: "g", key: "glacier_g", unit: "m/s²" },
      { tex: String.raw`\alpha`, key: "glacier_alpha", unit: "°" },
      { tex: "H", key: "glacier_H", unit: "m" },
    ],
  },
});
