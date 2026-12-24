import { exhibitChecks } from "../check-types";
import cases from "./explorer.json";

export const CHECKS = exhibitChecks(cases, {
  tumble: {
    tex: String.raw`T_\text{r} = \frac{I_t}{I_a}\cdot\frac{1}{f}`,
    symbols: [
      { tex: String.raw`T_\text{r}`, key: "explorer_Tr", unit: "s" },
      { tex: "I_t", key: "explorer_It", unit: "kg·m²" },
      { tex: "I_a", key: "explorer_Ia", unit: "kg·m²" },
      { tex: "f", key: "explorer_f", unit: "1/s" },
    ],
  },
  day: {
    tex: String.raw`\tan\theta = \tan\theta_0 \cdot 2^{(1 - 1/\lambda)\,t/T}`,
    symbols: [
      { tex: String.raw`\theta`, key: "explorer_theta", unit: "°" },
      { tex: String.raw`\theta_0`, key: "explorer_theta0", unit: "°" },
      { tex: String.raw`\lambda`, key: "explorer_lambda" },
      { tex: "t", key: "explorer_t", unit: "min" },
      { tex: "T", key: "explorer_T", unit: "min" },
    ],
  },
  square: {
    tex: String.raw`\lambda = \frac{I_t}{I_a} = \frac{\frac{1}{12}\,m\,(3r^2 + h^2)}{\frac{1}{2}\,m\,r^2}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "explorer_lambda" },
      { tex: "I_t", key: "explorer_It", unit: "kg·m²" },
      { tex: "I_a", key: "explorer_Ia", unit: "kg·m²" },
      { tex: "m", key: "explorer_m", unit: "kg" },
      { tex: "r", key: "explorer_r", unit: "m" },
      { tex: "h", key: "explorer_h", unit: "m" },
    ],
  },
  lying: {
    tex: String.raw`\frac{E}{E_0} = \frac{1/\lambda}{\cos^2\theta_0 + \sin^2\theta_0/\lambda}`,
    symbols: [
      { tex: "E", key: "explorer_E", unit: "J" },
      { tex: "E_0", key: "explorer_E0", unit: "J" },
      { tex: String.raw`\lambda`, key: "explorer_lambda" },
      { tex: String.raw`\theta_0`, key: "explorer_theta0", unit: "°" },
    ],
  },
  halfway: {
    tex: String.raw`\sin^2\theta = \frac{I_t\,(2 I_a E - L^2)}{L^2\,(I_a - I_t)}`,
    symbols: [
      { tex: String.raw`\theta`, key: "explorer_theta", unit: "°" },
      { tex: "I_t", key: "explorer_It", unit: "kg·m²" },
      { tex: "I_a", key: "explorer_Ia", unit: "kg·m²" },
      { tex: "E", key: "explorer_E", unit: "J" },
      { tex: "L", key: "explorer_L", unit: "kg·m²/s" },
    ],
  },
  drift: {
    tex: String.raw`\dot{\vec L} = \vec L \times \vec\omega + \alpha\,\vec L \times (\vec L \times \vec\omega)`,
    symbols: [
      { tex: String.raw`\vec L`, key: "explorer_Lvec", unit: "kg·m²/s" },
      { tex: String.raw`\vec\omega`, key: "explorer_omega", unit: "rad/s" },
      { tex: String.raw`\alpha`, key: "explorer_alpha", unit: "s/(kg·m²)" },
    ],
  },
});
