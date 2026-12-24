import { exhibitChecks } from "../check-types";
import cases from "./zebra.json";

export const CHECKS = exhibitChecks(cases, {
  still: {
    tex: String.raw`D_u = D_v:\quad u_r(t) \to u^{*} = b = A + B`,
    symbols: [
      { tex: "u_r", key: "zebra_ur" },
      { tex: "u^{*}", key: "zebra_ueven" },
      { tex: "A, B", key: "zebra_AB" },
      { tex: "D_u, D_v", key: "zebra_D" },
    ],
  },
  critical: {
    tex: String.raw`a = a_{\mathrm{cr}} = b^2 r\,(b\,r + 2), \qquad r = \sqrt{\frac{D_u}{D_v}}, \qquad a = B - A, \ b = B + A`,
    symbols: [
      { tex: "a, b", key: "zebra_ab" },
      { tex: "r", key: "zebra_r" },
      { tex: "D_u, D_v", key: "zebra_D" },
      { tex: "A, B", key: "zebra_AB" },
    ],
  },
  fastest: {
    tex: String.raw`\Bigl(p - f_u + 4D_u\sin^2\frac{\pi}{\lambda}\Bigr)\Bigl(p - g_v + 4D_v\sin^2\frac{\pi}{\lambda}\Bigr) = f_v\,g_u, \qquad \lambda^{*} = \arg\max_{\lambda}\, p(\lambda)`,
    symbols: [
      { tex: "p", key: "zebra_p" },
      { tex: String.raw`\lambda, \lambda^{*}`, key: "zebra_lambda" },
      { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
      { tex: "D_u, D_v", key: "zebra_D" },
    ],
  },
  growth: {
    tex: String.raw`\Bigl(p - f_u + 4D_u\sin^2\frac{\pi s}{N}\Bigr)\Bigl(p - g_v + 4D_v\sin^2\frac{\pi s}{N}\Bigr) = f_v\,g_u`,
    symbols: [
      { tex: "p", key: "zebra_p" },
      { tex: "s", key: "zebra_s" },
      { tex: "N", key: "zebra_N" },
      { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
      { tex: "D_u, D_v", key: "zebra_D" },
    ],
  },
  ring: {
    tex: String.raw`n \approx \frac{N}{\lambda^{*}}`,
    symbols: [
      { tex: "n", key: "zebra_n" },
      { tex: "N", key: "zebra_N" },
      { tex: String.raw`\lambda^{*}`, key: "zebra_lambda" },
    ],
  },
  tail: {
    tex: String.raw`4\sin^2\frac{\pi}{2w} = k_+^2, \qquad 2D_uD_v\,k_\pm^2 = D_u g_v + D_v f_u \pm \sqrt{(D_u g_v + D_v f_u)^2 - 4D_uD_v\,(f_u g_v - f_v g_u)}`,
    symbols: [
      { tex: "w", key: "zebra_w" },
      { tex: String.raw`k_\pm^2`, key: "zebra_k" },
      { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
      { tex: "D_u, D_v", key: "zebra_D" },
    ],
  },
});
