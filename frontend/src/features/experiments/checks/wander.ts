import { exhibitChecks } from "../check-types";
import cases from "./wander.json";

export const CHECKS = exhibitChecks(cases, {
  line: {
    tex: String.raw`P(S_n = k) = 2^{-n}\binom{n}{(n+k)/2}, \qquad q_1(10) = 2^{-10}\binom{10}{5} = \frac{252}{1024}`,
    symbols: [
      { tex: "S_n", key: "wander_S" },
      { tex: "n", key: "wander_n" },
      { tex: "k", key: "wander_k" },
      { tex: "q_1", key: "wander_q1" },
    ],
  },
  grid: {
    tex: String.raw`\rho_2(2n) = 4^{-2n} \sum_{m=0}^{n} \frac{(2n)!}{m!\,m!\,(n-m)!\,(n-m)!} = \rho_1(2n)^2`,
    symbols: [
      { tex: String.raw`\rho_2, \rho_1`, key: "wander_rho" },
      { tex: "m", key: "wander_m" },
      { tex: "2n", key: "wander_n" },
    ],
  },
  space: {
    tex: String.raw`p(3) = 1 - \frac{1}{u(3)}, \qquad u(3) = \frac{\sqrt{6}}{32\pi^3}\,\Gamma\!\left(\tfrac{1}{24}\right)\Gamma\!\left(\tfrac{5}{24}\right)\Gamma\!\left(\tfrac{7}{24}\right)\Gamma\!\left(\tfrac{11}{24}\right) = 1.5164`,
    symbols: [
      { tex: "p(3)", key: "wander_p3" },
      { tex: "u(3)", key: "wander_u3" },
      { tex: String.raw`\Gamma`, key: "wander_gamma" },
    ],
  },
  town: {
    tex: String.raw`\ell_n = \sum_{k=1}^{n} r_k\,\ell_{n-k}, \qquad F(N) = \sum_{n=1}^{N} \frac{r_n}{(2d)^n}`,
    symbols: [
      { tex: String.raw`\ell_n`, key: "wander_loops" },
      { tex: "r_k", key: "wander_first_loops" },
      { tex: "F(N)", key: "wander_F" },
      { tex: "N", key: "wander_N" },
      { tex: "d", key: "wander_d" },
    ],
  },
  walkers: {
    tex: String.raw`\ell^{(3)}_{2n} = \sum_{k=0}^{n} \binom{2n}{2k}\,\ell^{(1)}_{2k}\,\ell^{(2)}_{2n-2k}, \qquad \hat F = \frac{h}{W} \approx F(N), \qquad \sigma_{\hat F} = \sqrt{\frac{F(1-F)}{W}}`,
    symbols: [
      { tex: String.raw`\ell^{(d)}_{2n}`, key: "wander_loops" },
      { tex: String.raw`\hat F`, key: "wander_share" },
      { tex: "h", key: "wander_home" },
      { tex: "W", key: "wander_walkers" },
      { tex: "F(N)", key: "wander_F" },
      { tex: String.raw`\sigma_{\hat F}`, key: "wander_error" },
    ],
  },
  distance: {
    tex: String.raw`\sqrt{\overline{|\vec X_N|^2}} \approx \sqrt{N}, \qquad \sigma_{|\vec X_N|^2} = \sqrt{\tfrac{2}{d}\,N(N-1)}`,
    symbols: [
      { tex: String.raw`\vec X_N`, key: "wander_X" },
      { tex: "N", key: "wander_N" },
      { tex: "d", key: "wander_d" },
      { tex: String.raw`\sigma_{|\vec X_N|^2}`, key: "wander_scatter" },
    ],
  },
});
