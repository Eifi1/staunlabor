import { exhibitChecks } from "../check-types";
import cases from "./pedal.json";

export const CHECKS = exhibitChecks(cases, {
  cup_heat: {
    tex: String.raw`Q = m\,c\,(T_b - T_0), \qquad m = 0.25\ \text{kg}, \quad c = 4184\ \text{J/(kg·K)}, \quad T_0 = 15\ \text{°C}, \quad T_b = 100\ \text{°C}`,
    symbols: [
      { tex: "Q", key: "pedal_Q", unit: "J" },
      { tex: "m", key: "pedal_m", unit: "kg" },
      { tex: "c", key: "pedal_c", unit: "J/(kg·K)" },
      { tex: "T_0", key: "pedal_T0", unit: "°C" },
      { tex: "T_b", key: "pedal_Tb", unit: "°C" },
    ],
  },
  boil_time: {
    tex: String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = P_h - hA\,(T - T_R), \qquad P_h = I^2 R_h = 84.22\ \text{W}, \quad hA = 0.5\ \text{W/K}, \quad T_R = 20\ \text{°C}, \quad T(t_b) = 100\ \text{°C}`,
    symbols: [
      { tex: "T", key: "pedal_T", unit: "°C" },
      { tex: "t", key: "pedal_t", unit: "s" },
      { tex: "P_h", key: "pedal_Ph", unit: "W" },
      { tex: "hA", key: "pedal_hA", unit: "W/K" },
      { tex: "T_R", key: "pedal_TR", unit: "°C" },
      { tex: "t_b", key: "pedal_tb", unit: "s" },
    ],
  },
  food: {
    tex: String.raw`E = \frac{P\,t}{\eta_m}, \qquad P = 100\ \text{W}, \quad t = 3600\ \text{s}, \quad \eta_m = 0.25, \quad 1\ \text{kcal} = 4184\ \text{J}`,
    symbols: [
      { tex: "E", key: "pedal_food", unit: "kcal" },
      { tex: "P", key: "pedal_P", unit: "W" },
      { tex: "t", key: "pedal_t", unit: "s" },
      { tex: String.raw`\eta_m`, key: "pedal_eta_m" },
    ],
  },
  socket: {
    tex: String.raw`K = \frac{Q}{3.6\ \text{MJ/kWh}} \cdot 26.5\ \text{Rp./kWh}, \qquad Q = 88\,910\ \text{J}`,
    symbols: [
      { tex: "K", key: "pedal_K", unit: "Rp." },
      { tex: "Q", key: "pedal_Q", unit: "J" },
    ],
  },
  generator: {
    tex: String.raw`E = k\,\omega, \quad I = \frac{E}{R + R_h}, \quad \tau = k\,I + \tau_f, \quad P = \frac{\tau\,\omega}{\eta_d}, \qquad \omega = 30 \cdot 2\pi\ \text{s}^{-1}, \quad k = 0.06\ \text{V·s}, \quad R = 0.15\ \Omega, \quad R_h = 1.2\ \Omega, \quad \tau_f = 0.02\ \text{N·m}, \quad \eta_d = 0.95`,
    symbols: [
      { tex: "E", key: "pedal_E", unit: "V" },
      { tex: "k", key: "pedal_k", unit: "V·s" },
      { tex: String.raw`\omega`, key: "pedal_omega", unit: "rad/s" },
      { tex: "I", key: "pedal_I", unit: "A" },
      { tex: "R", key: "pedal_R", unit: "Ω" },
      { tex: "R_h", key: "pedal_Rh", unit: "Ω" },
      { tex: String.raw`\tau`, key: "pedal_torque", unit: "N·m" },
      { tex: String.raw`\tau_f`, key: "pedal_tau_f", unit: "N·m" },
      { tex: "P", key: "pedal_P", unit: "W" },
      { tex: String.raw`\eta_d`, key: "pedal_eta_d" },
    ],
  },
  pedal_force: {
    tex: String.raw`F = \frac{P}{\omega_c\,L}, \qquad \omega_c = \frac{2\pi n}{60\ \text{s}}, \quad P = 100\ \text{W}, \quad n = 58.898\ \text{min}^{-1}, \quad L = 0.17\ \text{m}`,
    symbols: [
      { tex: "F", key: "pedal_F", unit: "N" },
      { tex: "P", key: "pedal_P", unit: "W" },
      { tex: String.raw`\omega_c`, key: "pedal_omega_c", unit: "rad/s" },
      { tex: "n", key: "pedal_n", unit: "1/min" },
      { tex: "L", key: "pedal_L", unit: "m" },
    ],
  },
});
