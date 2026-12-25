import { exhibitChecks } from "../check-types";
import cases from "./eratosthenes.json";

export const CHECKS = exhibitChecks(cases, {
  cleomedes: {
    tex: String.raw`U = 50\,D = 50 \cdot 5000 = 250\,000`,
    symbols: [
      { tex: "U", key: "eratosthenes_Us" },
      { tex: "D", key: "eratosthenes_Ds" },
    ],
  },
  syene: {
    tex: String.raw`s = \ell\,\tan(\varphi - \varepsilon), \qquad \varepsilon = 23.44^\circ + 22.39 \cdot 46.8'' = 23.73^\circ`,
    symbols: [
      { tex: "s", key: "eratosthenes_s", unit: "m" },
      { tex: String.raw`\ell`, key: "eratosthenes_l", unit: "m" },
      { tex: String.raw`\varphi`, key: "eratosthenes_phi", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "eratosthenes_eps", unit: "°" },
    ],
  },
  ground: {
    tex: String.raw`D = m(\varphi_2) - m(\varphi_1), \quad m(\varphi) = 111\,132.95255\,\varphi - 16\,038.509\,\sin 2\varphi + 16.833\,\sin 4\varphi - 0.022\,\sin 6\varphi + \ldots`,
    symbols: [
      { tex: "D", key: "eratosthenes_D", unit: "m" },
      { tex: String.raw`m(\varphi)`, key: "eratosthenes_m", unit: "m" },
      { tex: String.raw`\varphi`, key: "eratosthenes_phi", unit: "°" },
    ],
  },
  crow: {
    tex: String.raw`d = R\,\arccos\left(\sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda\right)`,
    symbols: [
      { tex: "d", key: "eratosthenes_d", unit: "m" },
      { tex: "R", key: "eratosthenes_R", unit: "m" },
      { tex: String.raw`\varphi_1, \varphi_2`, key: "eratosthenes_phi", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "eratosthenes_dl", unit: "°" },
    ],
  },
  disc: {
    tex: String.raw`H = \frac{D}{\tan z_2 - \tan z_1} = \frac{797.86\ \text{km}}{\tan 7.2^\circ - \tan 0^\circ}`,
    symbols: [
      { tex: "H", key: "eratosthenes_H", unit: "m" },
      { tex: "D", key: "eratosthenes_D", unit: "m" },
      { tex: "z_1, z_2", key: "eratosthenes_z", unit: "°" },
    ],
  },
  meridian: {
    tex: String.raw`U = 2\pi\,M_r = 2\pi \cdot 6\,367\,449.146\ \text{m}`,
    symbols: [
      { tex: "U", key: "eratosthenes_U", unit: "m" },
      { tex: "M_r", key: "eratosthenes_R", unit: "m" },
    ],
  },
});
