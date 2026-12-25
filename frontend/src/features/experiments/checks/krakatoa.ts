import { exhibitChecks } from "../check-types";
import cases from "./krakatoa.json";

const RADIUS = { tex: "R", key: "krakatoa_R", unit: "km" };
const SPEED = { tex: "c", key: "krakatoa_c", unit: "m/s" };
const WIND = { tex: "w", key: "krakatoa_w", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  distance: {
    tex: String.raw`\begin{aligned}\cos\theta ={}& \sin\varphi_1\sin\varphi_2\\ &+ \cos\varphi_1\cos\varphi_2\cos\Delta\lambda\end{aligned}`,
    symbols: [
      { tex: String.raw`\theta`, key: "krakatoa_theta", unit: "°" },
      { tex: String.raw`\varphi_1, \varphi_2`, key: "krakatoa_phi", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "krakatoa_dlambda", unit: "°" },
    ],
  },
  first: {
    tex: String.raw`\begin{gathered} t_1 = \frac{\theta}{v}\\ \theta = 48.48^\circ, \quad v = 10.31^\circ/\text{h}\end{gathered}`,
    symbols: [
      { tex: "t_1", key: "krakatoa_t1", unit: "h" },
      { tex: String.raw`\theta`, key: "krakatoa_theta", unit: "°" },
      { tex: "v", key: "krakatoa_v", unit: "°/h" },
    ],
  },
  round: {
    tex: String.raw`\begin{gathered} T_1 = \frac{2\pi R}{c + w}\\ c = 312.6\ \tfrac{\text{m}}{\text{s}}, \quad w = -7.1\ \tfrac{\text{m}}{\text{s}}\end{gathered}`,
    symbols: [{ tex: "T_1", key: "krakatoa_T1", unit: "h" }, RADIUS, SPEED, WIND],
  },
  back: {
    tex: String.raw`\begin{gathered} T_2 = \frac{2\pi R}{c - w}\\ c = 312.6\ \tfrac{\text{m}}{\text{s}}, \quad w = -7.1\ \tfrac{\text{m}}{\text{s}}\end{gathered}`,
    symbols: [{ tex: "T_2", key: "krakatoa_T2", unit: "h" }, RADIUS, SPEED, WIND],
  },
  second_way: {
    tex: String.raw`s_2 = 2\pi R - s_1`,
    symbols: [{ tex: "s_2", key: "krakatoa_s2", unit: "km" }, { tex: "s_1", key: "krakatoa_s1", unit: "km" }, RADIUS],
  },
  ring: {
    tex: String.raw`\begin{gathered} U = 2\pi R\,\sin\frac{s}{R}\\ s = \tfrac{1}{12} \cdot 2\pi R\end{gathered}`,
    symbols: [{ tex: "U", key: "krakatoa_U", unit: "km" }, { tex: "s", key: "krakatoa_s", unit: "km" }, RADIUS],
  },
});
