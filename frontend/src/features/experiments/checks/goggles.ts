import { exhibitChecks } from "../check-types";
import cases from "./goggles.json";

export const CHECKS = exhibitChecks(cases, {
  dioptre: {
    tex: String.raw`x_s = P \cdot 1\ \tfrac{\text{cm}}{\text{m}} \cdot L, \qquad P = 30\ \Delta, \quad L = 2\ \text{m}`,
    symbols: [
      { tex: "x_s", key: "goggles_xs", unit: "cm" },
      { tex: "P", key: "goggles_P", unit: "Δ" },
      { tex: "L", key: "goggles_L", unit: "m" },
    ],
  },
  apex: {
    tex: String.raw`d = \arctan\frac{P}{100}, \quad a = \frac{d}{n - 1}, \qquad P = 10\ \Delta, \quad n = 1.5`,
    symbols: [
      { tex: "d", key: "goggles_d", unit: "°" },
      { tex: "a", key: "goggles_a", unit: "°" },
      { tex: "P", key: "goggles_P", unit: "Δ" },
      { tex: "n", key: "goggles_n" },
    ],
  },
  settle: {
    tex: String.raw`c_{i+1} = A\,c_i + B\,(s - c_i), \quad m^* = s - c_\infty, \qquad A = 0.99, \ B = 0.11, \ s = \arctan 0.3`,
    symbols: [
      { tex: "c_i", key: "goggles_c", unit: "°" },
      { tex: "s", key: "goggles_s", unit: "°" },
      { tex: "A, B", key: "goggles_AB" },
      { tex: "m^*", key: "goggles_mstar", unit: "°" },
    ],
  },
  first: {
    tex: String.raw`m_1 = s - c_1 = s, \qquad c_1 = 0, \quad s = 16^\circ`,
    symbols: [
      { tex: "m_1", key: "goggles_m1", unit: "°" },
      { tex: "s", key: "goggles_s", unit: "°" },
      { tex: "c_1", key: "goggles_c", unit: "°" },
    ],
  },
  after: {
    tex: String.raw`\bar m = \frac{1}{30}\sum_{k=1}^{30} m_{120+k}, \qquad m_{120+k} = -c_{120+k}, \quad s = 16^\circ`,
    symbols: [
      { tex: String.raw`\bar m`, key: "goggles_mbar", unit: "°" },
      { tex: "m", key: "goggles_m", unit: "°" },
      { tex: "c", key: "goggles_c", unit: "°" },
      { tex: "s", key: "goggles_s", unit: "°" },
    ],
  },
  share: {
    tex: String.raw`\frac{m_1 - m_2}{m_1} = \frac{s - (s - B\,s)}{s} = B`,
    symbols: [
      { tex: "m_1, m_2", key: "goggles_m12", unit: "°" },
      { tex: "s", key: "goggles_s", unit: "°" },
      { tex: "B", key: "goggles_B" },
    ],
  },
});
