import { exhibitChecks } from "../check-types";
import cases from "./halo.json";

const N = { tex: "n", key: "halo_n" };
const LEAST = { tex: String.raw`\Delta_{\min}`, key: "halo_least", unit: "°" };
const H = { tex: "h", key: "halo_h", unit: "°" };
const PRISM = { tex: String.raw`\Delta_{\min} = 2\arcsin\frac{n}{2} - 60^\circ`, symbols: [LEAST, N] };

export const CHECKS = exhibitChecks(cases, {
  ring: PRISM,
  red: PRISM,
  reach: {
    tex: String.raw`\sin\frac{s_{\max}}{2} = \frac{\sqrt{n^2 - 1}}{2}`,
    symbols: [{ tex: String.raw`s_{\max}`, key: "halo_far", unit: "°" }, N],
  },
  dogs: {
    tex: String.raw`\begin{gathered} n' = \frac{\sqrt{n^2 - \sin^2 h}}{\cos h} \\ \Delta = 2\arcsin\frac{n'}{2} - 60^\circ \\ \sin\frac{s}{2} = \cos h\,\sin\frac{\Delta}{2} \end{gathered}`,
    symbols: [
      { tex: "s", key: "halo_s", unit: "°" },
      H,
      N,
      { tex: "n'", key: "halo_bravais" },
      { tex: String.raw`\Delta`, key: "halo_delta", unit: "°" },
    ],
  },
  none: {
    tex: String.raw`\cos h_{\max} = \sqrt{\frac{n^2 - 1}{3}}`,
    symbols: [{ tex: String.raw`h_{\max}`, key: "halo_highest", unit: "°" }, N],
  },
  through: {
    tex: String.raw`\begin{aligned} \vec b &= q\,\vec a + (c' - q\,c)\,\vec u \\ c &= \vec a\cdot\vec u \\ c' &= \sqrt{1 - q^2(1 - c^2)} \end{aligned}`,
    symbols: [
      { tex: String.raw`\vec a,\ \vec b`, key: "halo_arrows" },
      { tex: String.raw`\vec u`, key: "halo_upright" },
      { tex: "q", key: "halo_ratio" },
      { tex: "c,\\ c'", key: "halo_cosines" },
    ],
  },
});
