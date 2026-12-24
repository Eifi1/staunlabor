import { exhibitChecks } from "../check-types";
import cases from "./parallax.json";

export const CHECKS = exhibitChecks(cases, {
  bessel: {
    tex: String.raw`d = \frac{1\ \text{au}}{\tan p} = \frac{1\ \text{au}}{\tan 0.3136''}`,
    symbols: [
      { tex: "d", key: "parallax_d", unit: "ly" },
      { tex: "p", key: "parallax_p", unit: "″" },
    ],
  },
  proxima: {
    tex: String.raw`d = \frac{1\ \text{au}}{\tan p} = \frac{1\ \text{au}}{\tan 0.768064''}`,
    symbols: [
      { tex: "d", key: "parallax_d", unit: "ly" },
      { tex: "p", key: "parallax_p", unit: "″" },
    ],
  },
  barnard: {
    tex: String.raw`v = \mu\,d = \frac{\mu}{\tan p}\ \text{au}`,
    symbols: [
      { tex: "v", key: "parallax_v", unit: "km/s" },
      { tex: String.raw`\mu`, key: "parallax_mu", unit: "rad/a" },
      { tex: "d", key: "parallax_d", unit: "km" },
      { tex: "p", key: "parallax_p", unit: "″" },
    ],
  },
  ellipse: {
    tex: String.raw`b = 2p\,\sin\beta, \qquad \sin\beta = \cos\varepsilon\,\sin\delta - \sin\varepsilon\,\cos\delta\,\sin\alpha`,
    symbols: [
      { tex: "b", key: "parallax_b", unit: "″" },
      { tex: "p", key: "parallax_p", unit: "″" },
      { tex: String.raw`\beta`, key: "parallax_beta", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "parallax_eps", unit: "°" },
      { tex: String.raw`\alpha, \delta`, key: "parallax_place", unit: "°" },
    ],
  },
  reach: {
    tex: String.raw`d_{10} = \frac{1\ \text{au}}{\tan(10\,e)}, \qquad e = 0.00097''`,
    symbols: [
      { tex: "d_{10}", key: "parallax_d10", unit: "ly" },
      { tex: "e", key: "parallax_e", unit: "″" },
    ],
  },
  tycho: {
    tex: String.raw`d_T = 700\,a_S = 700 \cdot 9.5826\ \text{au}, \qquad d_{\min} = \frac{1\ \text{au}}{\tan(p + e)}`,
    symbols: [
      { tex: "d_T", key: "parallax_dT", unit: "ly" },
      { tex: "a_S", key: "parallax_aS", unit: "au" },
      { tex: String.raw`d_{\min}`, key: "parallax_dmin", unit: "ly" },
      { tex: "p", key: "parallax_p", unit: "″" },
      { tex: "e", key: "parallax_e", unit: "″" },
    ],
  },
});
