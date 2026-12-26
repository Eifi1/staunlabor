import { exhibitChecks } from "../check-types";
import cases from "./lumens.json";

const ETA = { tex: String.raw`\eta`, key: "lumens_eta", unit: "lm/W" };
const MOST = { tex: "K_m", key: "lumens_Km", unit: "lm/W" };
const EYE = { tex: "V", key: "lumens_V" };
const SENT = { tex: String.raw`P_\lambda`, key: "lumens_Pl", unit: "W/m" };
const POWER = { tex: "P", key: "lumens_P", unit: "W" };
const WAVE = { tex: String.raw`\lambda`, key: "lumens_lambda", unit: "m" };
const FLUX = { tex: String.raw`\Phi`, key: "lumens_Phi", unit: "lm" };

const SUM = String.raw`\eta = \frac{K_m}{P}\int V\,P_\lambda\,\mathrm{d}\lambda`;
const OF_SUM = [ETA, MOST, POWER, EYE, SENT, WAVE];

export const CHECKS = exhibitChecks(cases, {
  wire: { tex: SUM, symbols: OF_SUM },
  real: { tex: String.raw`\eta = \frac{\Phi}{P}`, symbols: [ETA, FLUX, POWER] },
  hottest: { tex: SUM, symbols: OF_SUM },
  laser: { tex: String.raw`\eta = K_m\,V(\lambda)`, symbols: [ETA, MOST, EYE, WAVE] },
  diode: {
    tex: String.raw`\eta = s\cdot\eta_S`,
    symbols: [ETA, { tex: "s", key: "lumens_s" }, { tex: String.raw`\eta_S`, key: "lumens_etaS", unit: "lm/W" }],
  },
  least: { tex: String.raw`P = \frac{\Phi}{K_m}`, symbols: [POWER, FLUX, MOST] },
});
