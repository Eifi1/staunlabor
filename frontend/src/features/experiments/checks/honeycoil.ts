import { exhibitChecks } from "../check-types";
import cases from "./honeycoil.json";

const A = { tex: "a", key: "honeycoil_a", unit: "cm" };
const Q = { tex: "Q", key: "honeycoil_Q", unit: "cm³/s" };
const V1 = { tex: "v_1", key: "honeycoil_v1", unit: "cm/s" };
const N = { tex: "n", key: "honeycoil_n", unit: "1/s" };
const H = { tex: "H", key: "honeycoil_H", unit: "cm" };
const G = { tex: "g", key: "honeycoil_g", unit: "cm/s²" };
const NU = { tex: String.raw`\nu`, key: "honeycoil_nu", unit: "cm²/s" };
const V0 = { tex: "v_0", key: "honeycoil_v0", unit: "cm/s" };
const K = { tex: "k", key: "honeycoil_k" };

const INERTIA = {
  tex: String.raw`n \approx \frac{0.18}{2\pi}\left(\frac{Q^4}{\nu\,a^{10}}\right)^{1/3}`,
  symbols: [N, Q, NU, A],
};

export const CHECKS = exhibitChecks(cases, {
  photo: { tex: String.raw`2a = 2.4\,\sqrt{\frac{Q}{\pi\,v_1}}`, symbols: [A, Q, V1] },
  slow: { tex: String.raw`n \approx \frac{1.36}{2\pi}\,\frac{Q}{H a^2}`, symbols: [N, Q, H, A] },
  middle: INERTIA,
  fast: INERTIA,
  stretch: {
    tex: String.raw`\begin{gathered}v_1 = \frac{v_0}{\cos^2(k/2)}\\ 3k^2 = \frac{2 g H^2}{\nu\,v_0}\cos^2\frac k2\end{gathered}`,
    symbols: [V1, V0, K, G, H, NU],
  },
  fall: { tex: String.raw`v_1 = \sqrt{2 g H}`, symbols: [V1, G, H] },
});
