import { exhibitChecks } from "../check-types";
import cases from "./secretary.json";

export const CHECKS = exhibitChecks(cases, {
  three: {
    tex: String.raw`P_n(r) = \frac{r-1}{n}\sum_{k=r}^{n}\frac{1}{k-1}, \qquad P_3(2) = \frac{1}{3}\left(1 + \frac{1}{2}\right) = \frac{1}{2}`,
    symbols: [
      { tex: "P_n(r)", key: "secretary_P" },
      { tex: "n", key: "secretary_n" },
      { tex: "r", key: "secretary_r" },
      { tex: "k", key: "secretary_k" },
    ],
  },
  kepler: {
    tex: String.raw`r_1 = \min\left\{ r \ge 1 : \sum_{k=r+1}^{n} \frac{1}{k-1} \le 1 \right\}, \qquad n = 11:\ r_1 = 5`,
    symbols: [
      { tex: "r_1", key: "secretary_r1" },
      { tex: "n", key: "secretary_n" },
      { tex: "k", key: "secretary_k" },
    ],
  },
  hundred: {
    tex: String.raw`\varphi_n(r) = \frac{r-1}{n}\sum_{j=r}^{n}\frac{1}{j-1}, \qquad \varphi_{100}(38) = 0.371043`,
    symbols: [
      { tex: String.raw`\varphi_n(r)`, key: "secretary_phi" },
      { tex: "n", key: "secretary_n" },
      { tex: "r", key: "secretary_r" },
      { tex: "j", key: "secretary_j" },
    ],
  },
  limit: {
    tex: String.raw`\varphi_n(r) \to x\int_x^1 \frac{\mathrm{d}t}{t} = -x\log x, \qquad x = \frac{1}{e} = 0.367879, \quad \varphi = \frac{1}{e}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "secretary_phi" },
      { tex: "x", key: "secretary_x" },
      { tex: "t", key: "secretary_t" },
    ],
  },
  two_best: {
    tex: String.raw`P_2 = \frac{r-1}{n}\left[\sum_{k=r}^{s-1}\frac{1}{k-1} + \frac{1}{n-1}\sum_{k=r}^{s-1}\frac{n-k}{k-1} + 2(s-2)\sum_{k=s}^{n}\frac{1}{(k-1)(k-2)}\right]`,
    symbols: [
      { tex: "P_2", key: "secretary_P2" },
      { tex: "r", key: "secretary_r" },
      { tex: "s", key: "secretary_s" },
      { tex: "n", key: "secretary_n" },
      { tex: "k", key: "secretary_k" },
    ],
  },
  rounds: {
    tex: String.raw`\hat P = \frac{W}{R}, \qquad \sigma = \sqrt{\frac{P\,(1-P)}{R}}, \qquad \left|\hat P - P\right| \le 3\sigma`,
    symbols: [
      { tex: String.raw`\hat P`, key: "secretary_hat" },
      { tex: "W", key: "secretary_W" },
      { tex: "R", key: "secretary_R" },
      { tex: String.raw`\sigma`, key: "secretary_sigma" },
      { tex: "P", key: "secretary_P" },
    ],
  },
});
