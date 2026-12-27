import { exhibitChecks } from "../check-types";
import cases from "./guitarpickup.json";

const OPEN = { tex: "f_0", key: "guitarpickup_f0", unit: "Hz" };
const SCALE = { tex: "L_0", key: "guitarpickup_L0", unit: "m" };
const PLACE = { tex: "x", key: "guitarpickup_x", unit: "m" };
const TONE = { tex: "f", key: "guitarpickup_f", unit: "Hz" };
const FIRST = { tex: "S_1", key: "guitarpickup_S1", unit: "m/s" };
const WIDTH = { tex: "w", key: "guitarpickup_w", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  silent: {
    tex: String.raw`\begin{aligned} f_{\mathrm s} &= \frac{L_0 f_0}{x} \\ &= \frac{25.5}{6.375}\cdot 82.4\ \text{Hz} \end{aligned}`,
    symbols: [{ tex: String.raw`f_{\mathrm s}`, key: "guitarpickup_fs", unit: "Hz" }, SCALE, OPEN, PLACE],
  },
  fourth: {
    tex: String.raw`\begin{aligned} S_4 &\propto \sin\frac{4\pi x}{L_0} \\ &= \sin\pi = 0 \end{aligned}`,
    symbols: [{ tex: "S_4", key: "guitarpickup_S4", unit: "m/s" }, PLACE, SCALE],
  },
  weaker: {
    tex: String.raw`20\,\log_{10}\frac{S_1(x_{\mathrm N})}{S_1(x_{\mathrm B})} \approx 10\ \text{dB}`,
    symbols: [
      FIRST,
      { tex: String.raw`x_{\mathrm N}`, key: "guitarpickup_xN", unit: "m" },
      { tex: String.raw`x_{\mathrm B}`, key: "guitarpickup_xB", unit: "m" },
    ],
  },
  width: {
    tex: String.raw`\begin{aligned} 20\,\log_{10}\frac{\sin u}{u} &\approx -3\ \text{dB} \\ u &= \frac{\pi w f}{2 L_0 f_0} \end{aligned}`,
    symbols: [{ tex: "u", key: "guitarpickup_u" }, WIDTH, TONE, SCALE, OPEN],
  },
  first: {
    tex: String.raw`\begin{aligned} S_1 &= 2\pi f_0\,A_1 \sin\frac{\pi x}{L_0}\cdot\frac{\sin u}{u} \\ A_1 &= \frac{2h\,L_0^2}{\pi^2 d\,(L_0 - d)} \sin\frac{\pi d}{L_0} \\ u &= \frac{\pi w}{2 L_0} \end{aligned}`,
    symbols: [
      FIRST,
      { tex: "A_1", key: "guitarpickup_A1", unit: "m" },
      { tex: "h", key: "guitarpickup_h", unit: "m" },
      { tex: "d", key: "guitarpickup_d", unit: "m" },
      PLACE,
      WIDTH,
      SCALE,
      OPEN,
      { tex: "u", key: "guitarpickup_u" },
    ],
  },
  doubled: {
    tex: String.raw`\frac{S_1(\text{N, S})}{S_1(\text{N})} = 2`,
    symbols: [FIRST],
  },
});
