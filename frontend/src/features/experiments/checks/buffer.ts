import { exhibitChecks } from "../check-types";
import cases from "./buffer.json";

export const CHECKS = exhibitChecks(cases, {
  blood: {
    tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24}{0.03 \cdot 40} = 7.401`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
  },
  lid: {
    tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24 - 5}{1.2 + 5} = 6.586`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
  },
  lungs: {
    tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24 - 10}{1.2} = 7.167`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
  },
  capacity_lid: {
    tex: String.raw`\beta = \ln 10 \cdot 25.2 \cdot \frac{20}{21^2} = 2.63`,
    symbols: [{ tex: String.raw`\beta`, key: "buffer_beta", unit: "mmol/L" }],
  },
  capacity_lungs: {
    tex: String.raw`\beta = \ln 10 \cdot 24 = 55.3`,
    symbols: [{ tex: String.raw`\beta`, key: "buffer_beta", unit: "mmol/L" }],
  },
  sprint: {
    tex: String.raw`[\mathrm{H^+}] = 10^{9 - 7.14} = 72.4`,
    symbols: [{ tex: String.raw`[\mathrm{H^+}]`, key: "buffer_H", unit: "nmol/L" }],
  },
});
