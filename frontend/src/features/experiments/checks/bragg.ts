import { exhibitChecks } from "../check-types";
import cases from "./bragg.json";

export const CHECKS = exhibitChecks(cases, {
  first: {
    tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 2.821\ \text{Å}}`,
    symbols: [
      { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
      { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
      { tex: "d", key: "bragg_d", unit: "Å" },
    ],
  },
  second: {
    tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 1.994\ \text{Å}}`,
    symbols: [
      { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
      { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
      { tex: "d", key: "bragg_d", unit: "Å" },
    ],
  },
  fourth: {
    tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 1.261\ \text{Å}}`,
    symbols: [
      { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
      { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
      { tex: "d", key: "bragg_d", unit: "Å" },
    ],
  },
  width: {
    tex: String.raw`\beta = \frac{0.88\,\lambda}{N\,d\,\cos\theta} = \frac{0.88 \cdot 1.5405\ \text{Å}}{20 \cdot 2.821\ \text{Å} \cdot \cos 15.85^\circ}`,
    symbols: [
      { tex: String.raw`\beta`, key: "bragg_beta", unit: "rad" },
      { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
      { tex: "N", key: "bragg_N" },
      { tex: "d", key: "bragg_d", unit: "Å" },
      { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
    ],
  },
  honey: {
    tex: String.raw`\frac{I_1}{I_2} = \frac{\left|1 + e^{2\pi i/3}\right|^2}{\left|1 + 1\right|^2} = \frac{1}{4}`,
    symbols: [{ tex: "I_1, I_2", key: "bragg_I" }],
  },
  golden: {
    tex: String.raw`\frac{d_1}{d_3} = \varphi^2 = \left(\frac{1 + \sqrt5}{2}\right)^{\!2}`,
    symbols: [
      { tex: "d_1, d_3", key: "bragg_dn", unit: "pm" },
      { tex: String.raw`\varphi`, key: "bragg_phi" },
    ],
  },
});
