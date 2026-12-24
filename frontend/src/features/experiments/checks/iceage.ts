import { exhibitChecks } from "../check-types";
import cases from "./iceage.json";

export const CHECKS = exhibitChecks(cases, {
  june_1950: {
    tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
    symbols: [
      { tex: "Q", key: "iceage_Q", unit: "W/m²" },
      { tex: "S", key: "iceage_S", unit: "W/m²" },
      { tex: "R_0/R", key: "iceage_near" },
      { tex: "H", key: "iceage_H", unit: "rad" },
      { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
    ],
  },
  cool: {
    tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
    symbols: [
      { tex: "Q", key: "iceage_Q", unit: "W/m²" },
      { tex: "S", key: "iceage_S", unit: "W/m²" },
      { tex: "R_0/R", key: "iceage_near" },
      { tex: "H", key: "iceage_H", unit: "rad" },
      { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
    ],
  },
  warm: {
    tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
    symbols: [
      { tex: "Q", key: "iceage_Q", unit: "W/m²" },
      { tex: "S", key: "iceage_S", unit: "W/m²" },
      { tex: "R_0/R", key: "iceage_near" },
      { tex: "H", key: "iceage_H", unit: "rad" },
      { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
    ],
  },
  stretched: {
    tex: String.raw`q = \left(\frac{1 + e}{1 - e}\right)^{2}`,
    symbols: [
      { tex: "q", key: "iceage_q" },
      { tex: "e", key: "iceage_e" },
    ],
  },
  tilt_beat: {
    tex: String.raw`B(T_{\max}) = \max_{T} B(T)`,
    symbols: [
      { tex: String.raw`T_{\max}`, key: "iceage_Tm", unit: "ka" },
      { tex: "B", key: "iceage_B", unit: "W/m²" },
      { tex: "T", key: "iceage_T", unit: "ka" },
    ],
  },
  ice_beat: {
    tex: String.raw`B(T_{\max}) = \max_{T} B(T)`,
    symbols: [
      { tex: String.raw`T_{\max}`, key: "iceage_Tm", unit: "ka" },
      { tex: "B", key: "iceage_B", unit: "‰" },
      { tex: "T", key: "iceage_T", unit: "ka" },
    ],
  },
});
