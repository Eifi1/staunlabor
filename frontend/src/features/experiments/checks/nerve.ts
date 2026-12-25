import { exhibitChecks } from "../check-types";
import cases from "./nerve.json";

export const CHECKS = exhibitChecks(cases, {
  velocity: {
    tex: String.raw`\theta = \sqrt{\frac{K\,a}{2R_2\,C_M}}`,
    symbols: [
      { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
      { tex: "K", key: "nerve_K", unit: "1/ms" },
      { tex: "a", key: "nerve_a", unit: "cm" },
      { tex: "R_2", key: "nerve_R2", unit: "Ω·cm" },
      { tex: "C_M", key: "nerve_C", unit: "µF/cm²" },
    ],
  },
  measured: {
    tex: String.raw`\theta \approx \theta_{\mathrm{m}} = 21.2\ \mathrm{m/s}`,
    symbols: [
      { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
      { tex: String.raw`\theta_{\mathrm{m}}`, key: "nerve_theta_m", unit: "m/s" },
    ],
  },
  spike: {
    tex: String.raw`u_{\max} \approx 90.5\ \mathrm{mV}`,
    symbols: [{ tex: String.raw`u_{\max}`, key: "nerve_umax", unit: "mV" }],
  },
  rise: {
    tex: String.raw`\Bigl(\frac{\mathrm{d}u}{\mathrm{d}t}\Bigr)_{\max} \approx 431\ \mathrm{V/s}`,
    symbols: [{ tex: String.raw`(\mathrm{d}u/\mathrm{d}t)_{\max}`, key: "nerve_rise", unit: "V/s" }],
  },
  myelin: {
    tex: String.raw`\theta = 5.6\ \frac{\mathrm{m/s}}{\mathrm{\mu m}} \cdot D`,
    symbols: [
      { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
      { tex: "D", key: "nerve_D", unit: "µm" },
    ],
  },
  pain: {
    tex: String.raw`0.5\ \mathrm{m/s} \le \theta_C \le 2.0\ \mathrm{m/s}`,
    symbols: [{ tex: String.raw`\theta_C`, key: "nerve_theta_C", unit: "m/s" }],
  },
});
