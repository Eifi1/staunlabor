import { exhibitChecks } from "../check-types";
import cases from "./album.json";

export const CHECKS = exhibitChecks(cases, {
  fifty: {
    tex: String.raw`\begin{aligned} \mathrm{E}(T) &= n\,H_n \\ &= 50 \left(1 + \tfrac{1}{2} + \dots + \tfrac{1}{50}\right) = 224.9603 \end{aligned}`,
    symbols: [
      { tex: String.raw`\mathrm{E}(T)`, key: "album_ET" },
      { tex: "n", key: "album_n" },
      { tex: "H_n", key: "album_H" },
    ],
  },
  fifty_spread: {
    tex: String.raw`\sigma = \sqrt{n^2 H_n^{(2)} - n\,H_n}, \quad n = 50`,
    symbols: [
      { tex: String.raw`\sigma`, key: "album_sigma" },
      { tex: "n", key: "album_n" },
      { tex: "H_n", key: "album_H" },
      { tex: String.raw`H_n^{(2)}`, key: "album_H2" },
    ],
  },
  packets: {
    tex: String.raw`\begin{aligned} \mathrm{E}(P) = \binom{660}{5} &\sum_{j=1}^{660} (-1)^{j+1} \\ \cdot\, &\frac{\binom{660}{j}}{\binom{660}{5} - \binom{660-j}{5}} \\ \simeq\, &930.84 \end{aligned}`,
    symbols: [
      { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
      { tex: "j", key: "album_j" },
    ],
  },
  table: {
    tex: String.raw`\begin{aligned} F_{233} &= 550, & F_{466} &= 640 \\ F_{699} &= 657, & F_{932} &= 660 \end{aligned}`,
    symbols: [
      { tex: "F_p", key: "album_F" },
      { tex: "p", key: "album_p" },
    ],
  },
  exhibit: {
    tex: String.raw`\begin{aligned} \mathrm{E}(P) = \binom{680}{5} &\sum_{j=1}^{680} (-1)^{j+1} \\ \cdot\, &\frac{\binom{680}{j}}{\binom{680}{5} - \binom{680-j}{5}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
      { tex: "j", key: "album_j" },
    ],
  },
  twice: {
    tex: String.raw`\begin{aligned} P(T_P > t) &\le n \left(1 - \tfrac{k}{n}\right)^{t} \\ t &= \lfloor 2\,\mathrm{E}(P) \rfloor = 1926 \end{aligned}`,
    symbols: [
      { tex: String.raw`P(T_P > t)`, key: "album_short" },
      { tex: "n", key: "album_n" },
      { tex: "k", key: "album_k" },
      { tex: "t", key: "album_t" },
      { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
    ],
  },
});
