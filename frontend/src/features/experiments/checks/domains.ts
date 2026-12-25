import { exhibitChecks } from "../check-types";
import cases from "./domains.json";

const H = { tex: "H", key: "domains_H" };
const J = { tex: "J", key: "domains_J" };
const K = { tex: "K", key: "domains_K" };
const Hc = { tex: String.raw`H_\text{c}`, key: "domains_Hc" };

export const CHECKS = exhibitChecks(cases, {
  chain: {
    tex: String.raw`\begin{aligned} p_s &= \tfrac12\,\mathrm{erfc}\,\frac{(2 - 2s)\,J - H}{\sqrt2\,R} \\ P &= \frac{p_0}{1 - p_1 + p_0} \\ q &= (1 - P)^2 p_0 \\ &\quad + 2P(1 - P)\,p_1 + P^2 p_2 \end{aligned}`,
    symbols: [
      { tex: "q", key: "domains_q" },
      { tex: "P", key: "domains_P" },
      { tex: "p_s", key: "domains_ps" },
      { tex: "s", key: "domains_s" },
      H,
      J,
      { tex: "R", key: "domains_R" },
    ],
  },
  again: {
    tex: String.raw`\begin{aligned} H &: -\infty \to 1 \to -0.5 \to 1 \\ \frac{N_=}{N} &= 1 \end{aligned}`,
    symbols: [H, { tex: "N_=", key: "domains_Nsame" }, { tex: "N", key: "domains_N" }],
  },
  corner: {
    tex: String.raw`\begin{gathered} H_\text{c} = 2J + K \\ J = 1, \quad K = 1.5 \end{gathered}`,
    symbols: [Hc, J, K],
  },
  grip: {
    tex: String.raw`\begin{gathered} H_\text{c}(K) - H_\text{c}(0) = K \\ K = 1.5 \end{gathered}`,
    symbols: [Hc, K],
  },
  full: {
    tex: String.raw`\begin{aligned} B_\text{s} &= \mu_0\,\sigma\,\rho \\ \sigma &= 217.6\ \text{J/(T·kg)} \\ \rho &= 7874\ \text{kg/m}^3 \end{aligned}`,
    symbols: [
      { tex: String.raw`B_\text{s}`, key: "domains_Bs", unit: "T" },
      { tex: String.raw`\mu_0`, key: "domains_mu0", unit: "T·m/A" },
      { tex: String.raw`\sigma`, key: "domains_sigma", unit: "J/(T·kg)" },
      { tex: String.raw`\rho`, key: "domains_rho", unit: "kg/m³" },
    ],
  },
});
