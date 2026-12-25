import { exhibitChecks } from "../check-types";
import cases from "./ketchup.json";

const WALL = [
  { tex: String.raw`\rho`, key: "ketchup_rho", unit: "kg/m³" },
  { tex: "g", key: "ketchup_g", unit: "m/s²" },
];

export const CHECKS = exhibitChecks(cases, {
  curve: {
    tex: String.raw`\begin{aligned} \tau_w &= \tau_0 + K\,\dot\gamma^{\,n} \\ &= 8.544\ \text{Pa} \\ &\quad + 22.5047 \cdot 210^{0.2131}\ \text{Pa} \end{aligned}`,
    symbols: [
      { tex: String.raw`\tau_w`, key: "ketchup_tauw", unit: "Pa" },
      { tex: String.raw`\tau_0`, key: "ketchup_tau0", unit: "Pa" },
      { tex: "K", key: "ketchup_K", unit: "Pa·sⁿ" },
      { tex: String.raw`\dot\gamma`, key: "ketchup_shear", unit: "1/s" },
      { tex: "n", key: "ketchup_n" },
    ],
  },
  core: {
    tex: String.raw`\frac{R_p}{R} = \frac{\tau_0}{\tau_w} = \frac{8.544}{56.41}`,
    symbols: [
      { tex: "R_p", key: "ketchup_Rp", unit: "m" },
      { tex: "R", key: "ketchup_R", unit: "m" },
      { tex: String.raw`\tau_0`, key: "ketchup_tau0", unit: "Pa" },
      { tex: String.raw`\tau_w`, key: "ketchup_tauw", unit: "Pa" },
    ],
  },
  speed: {
    tex: String.raw`\begin{aligned} \bar U &= \frac{n D}{2}\left(\frac{\tau_w}{K}\right)^{1/n} J \\ \varphi &= \frac{\tau_0}{\tau_w} \\ J &= (1-\varphi)^{\frac{n+1}{n}} \left[\frac{(1-\varphi)^2}{3n+1}\right. \\ &\quad \left. + \frac{2\varphi(1-\varphi)}{2n+1} + \frac{\varphi^2}{n+1}\right] \end{aligned}`,
    symbols: [
      { tex: String.raw`\bar U`, key: "ketchup_U", unit: "m/s" },
      { tex: "D", key: "ketchup_D", unit: "m" },
      { tex: "n", key: "ketchup_n" },
      { tex: "K", key: "ketchup_K", unit: "Pa·sⁿ" },
      { tex: String.raw`\tau_w`, key: "ketchup_tauw", unit: "Pa" },
      { tex: String.raw`\tau_0`, key: "ketchup_tau0", unit: "Pa" },
      { tex: String.raw`\varphi`, key: "ketchup_phi" },
      { tex: "J", key: "ketchup_J" },
    ],
  },
  widest: {
    tex: String.raw`D = \frac{4\,\tau_s}{\rho g}, \qquad \tau_s = 45\ \text{Pa}`,
    symbols: [
      { tex: "D", key: "ketchup_D", unit: "m" },
      { tex: String.raw`\tau_s`, key: "ketchup_taus", unit: "Pa" },
      ...WALL,
    ],
  },
  jolt: {
    tex: String.raw`\begin{aligned} a &= \frac{4\,\tau_s}{\rho g D} - 1 \\ \tau_s &= 65\ \text{Pa}, \quad D = 10\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: "a", key: "ketchup_a" },
      { tex: String.raw`\tau_s`, key: "ketchup_taus", unit: "Pa" },
      { tex: "D", key: "ketchup_D", unit: "m" },
      ...WALL,
    ],
  },
  tilt: {
    tex: String.raw`\begin{aligned} \sin\alpha &= \frac{4\,\tau_s}{\rho g D} \\ \tau_s &= 45\ \text{Pa}, \quad D = 20\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "ketchup_alpha", unit: "°" },
      { tex: String.raw`\tau_s`, key: "ketchup_taus", unit: "Pa" },
      { tex: "D", key: "ketchup_D", unit: "m" },
      ...WALL,
    ],
  },
});
