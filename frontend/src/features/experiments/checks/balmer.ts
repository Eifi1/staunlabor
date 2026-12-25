import { exhibitChecks } from "../check-types";
import cases from "./balmer.json";

export const CHECKS = exhibitChecks(cases, {
  red: {
    tex: String.raw`\lambda = \frac{1}{n_\text{L}} \cdot \frac{1}{R_\text{H}\left(\frac{1}{4} - \frac{1}{9}\right)} = 656.29\,\mathrm{nm}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "balmer_lambda", unit: "nm" },
      { tex: String.raw`n_\text{L}`, key: "balmer_nL" },
      { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
    ],
  },
  limit: {
    tex: String.raw`B = \frac{1}{n_\text{L}} \cdot \frac{4}{R_\text{H}} = 364.60\,\mathrm{nm}`,
    symbols: [
      { tex: "B", key: "balmer_B", unit: "nm" },
      { tex: String.raw`n_\text{L}`, key: "balmer_nL" },
      { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
    ],
  },
  lyman: {
    tex: String.raw`\lambda_0 = \frac{1}{R_\text{H}\left(1 - \frac{1}{4}\right)} = 121.568\,\mathrm{nm}`,
    symbols: [
      { tex: String.raw`\lambda_0`, key: "balmer_lambda0", unit: "nm" },
      { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
    ],
  },
  let_go: {
    tex: String.raw`-E_1 = h\,c\,R_\text{H} = 13.598\,\mathrm{eV}`,
    symbols: [
      { tex: "E_1", key: "balmer_E1", unit: "eV" },
      { tex: "h", key: "balmer_h", unit: "eV·s" },
      { tex: "c", key: "balmer_c", unit: "m/s" },
      { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
    ],
  },
  sun_sodium: {
    tex: String.raw`\left|\lambda_1 - \lambda_2\right| < \Delta = 0.1\,\mathrm{nm}`,
    symbols: [
      { tex: String.raw`\lambda_1`, key: "balmer_l1", unit: "nm" },
      { tex: String.raw`\lambda_2`, key: "balmer_l2", unit: "nm" },
      { tex: String.raw`\Delta`, key: "balmer_Delta", unit: "nm" },
    ],
  },
  coarse: {
    tex: String.raw`N = 4 + 1 = 5, \qquad \Delta = 2.5\,\mathrm{nm}`,
    symbols: [
      { tex: "N", key: "balmer_N" },
      { tex: String.raw`\Delta`, key: "balmer_Delta", unit: "nm" },
    ],
  },
});
