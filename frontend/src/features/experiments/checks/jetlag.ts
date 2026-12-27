import { exhibitChecks } from "../check-types";
import cases from "./jetlag.json";

const DRIFT = { tex: String.raw`\delta`, key: "jetlag_delta", unit: "h/d" };
const PULL = { tex: "P", key: "jetlag_P", unit: "h/d" };
const OFF = { tex: "x", key: "jetlag_x", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  drift: {
    tex: String.raw`\begin{gathered} \delta = 24\,\Bigl(1 - \frac{24}{\tau}\Bigr) \\ \tau = 24.5\ \mathrm{h} \end{gathered}`,
    symbols: [DRIFT, { tex: String.raw`\tau`, key: "jetlag_tau", unit: "h" }],
  },
  turn: {
    tex: String.raw`\begin{gathered} U = 12 - 2x^* \\ x^* = \frac{24}{2\pi}\arcsin\frac{\delta}{P} \end{gathered}`,
    symbols: [{ tex: "U", key: "jetlag_U", unit: "h" }, { tex: "x^*", key: "jetlag_xstar", unit: "h" }, DRIFT, PULL],
  },
  ratio: {
    tex: String.raw`\frac{T_\mathrm{E}}{T_\mathrm{W}} = \frac{8.70}{5.88}`,
    symbols: [
      { tex: String.raw`T_\mathrm{E}`, key: "jetlag_TE", unit: "d" },
      { tex: String.raw`T_\mathrm{W}`, key: "jetlag_TW", unit: "d" },
    ],
  },
  crowd: {
    tex: String.raw`\begin{aligned} \dot z &= \tfrac12\,[\,h - z^2\,\bar h\,] \\ &\quad - (\Delta + i\,\Omega)\,z \\ h &= K z + F \end{aligned}`,
    symbols: [
      { tex: "z", key: "jetlag_z" },
      { tex: "h", key: "jetlag_h", unit: "rad/h" },
      { tex: String.raw`\Delta`, key: "jetlag_Delta", unit: "rad/h" },
      { tex: String.raw`\Omega`, key: "jetlag_Omega", unit: "rad/h" },
      { tex: "K", key: "jetlag_K", unit: "rad/h" },
      { tex: "F", key: "jetlag_F", unit: "rad/h" },
    ],
  },
  even: {
    tex: String.raw`T = \frac{24}{2\pi P}\,\ln\frac{\tan 45^\circ}{\tan 7.5^\circ}`,
    symbols: [{ tex: "T", key: "jetlag_T", unit: "d" }, PULL],
  },
  west: {
    tex: String.raw`\begin{gathered} T_\mathrm{W} = \int_1^6 \frac{\mathrm{d}a}{\delta - P\sin(2\pi x/24)} \\ x = x^* - a \end{gathered}`,
    symbols: [
      { tex: String.raw`T_\mathrm{W}`, key: "jetlag_TW", unit: "d" },
      { tex: "a", key: "jetlag_a", unit: "h" },
      OFF,
      { tex: "x^*", key: "jetlag_xstar", unit: "h" },
      DRIFT,
      PULL,
    ],
  },
});
