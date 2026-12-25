import { exhibitChecks } from "../check-types";
import cases from "./seismometer.json";

const Z = { tex: "Z", key: "seismometer_Z", unit: "mm" };
const X = { tex: "X", key: "seismometer_X", unit: "mm" };
const H = { tex: "h", key: "seismometer_h" };
const OMEGA = { tex: String.raw`\omega`, key: "seismometer_omega", unit: "1/s" };
const OMEGA0 = { tex: String.raw`\omega_0`, key: "seismometer_omega0", unit: "1/s" };
const T0 = { tex: "T_0", key: "seismometer_T0", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  fast: {
    tex: String.raw`\begin{aligned} Z &= X\,\left|\frac{\omega^2}{\omega_0^2 - \omega^2 + 2\mathrm{j}\,h\,\omega\omega_0}\right| \\ X &= 5\ \text{mm}, \quad \omega = 10\,\omega_0 \\ h &= 0.7 \end{aligned}`,
    symbols: [Z, X, OMEGA, OMEGA0, H, { tex: String.raw`\mathrm{j}`, key: "seismometer_j" }],
  },
  mass: {
    tex: String.raw`\begin{aligned} Y &= X\,\biggl|1 \\ &\quad + \frac{\omega^2}{\omega_0^2 - \omega^2 + 2\mathrm{j}\,h\,\omega\omega_0}\biggr| \\ X &= 5\ \text{mm}, \quad \omega = 10\,\omega_0 \\ h &= 0.7 \end{aligned}`,
    symbols: [
      { tex: "Y", key: "seismometer_Y", unit: "mm" },
      X,
      OMEGA,
      OMEGA0,
      H,
      { tex: String.raw`\mathrm{j}`, key: "seismometer_j" },
    ],
  },
  corner: {
    tex: String.raw`\begin{gathered} \frac{Z}{X} = \frac{\omega_0 M}{D} = \frac{1}{2h} \\[4pt] h = 0.05 \end{gathered}`,
    symbols: [
      Z,
      X,
      OMEGA0,
      { tex: "M", key: "seismometer_M", unit: "kg" },
      { tex: "D", key: "seismometer_D", unit: "N·s/m" },
      H,
    ],
  },
  slow: {
    tex: String.raw`\begin{aligned} \ddot x &= \left(\frac{2\pi}{T_0}\right)^2 \Delta z = \left(\frac{2\pi}{T}\right)^2 X \\ T_0 &= 0.5\ \text{s}, \quad T = 10\ \text{s} \\ X &= 10\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: String.raw`\ddot x`, key: "seismometer_xdd", unit: "m/s²" },
      { tex: String.raw`\Delta z`, key: "seismometer_dz", unit: "m" },
      T0,
      { tex: "T", key: "seismometer_T", unit: "s" },
      X,
    ],
  },
  halfwave: {
    tex: String.raw`\begin{gathered} q = e^{-\pi h/\sqrt{1 - h^2}} = e^{-\pi} \\[4pt] h = \frac{1}{\sqrt 2} \end{gathered}`,
    symbols: [{ tex: "q", key: "seismometer_q" }, H],
  },
  string: {
    tex: String.raw`T_0 = 2\pi\sqrt{\ell/g}, \qquad T_0 = 2\ \text{s}`,
    symbols: [
      T0,
      { tex: String.raw`\ell`, key: "seismometer_l", unit: "m" },
      { tex: "g", key: "seismometer_g", unit: "m/s²" },
    ],
  },
});
