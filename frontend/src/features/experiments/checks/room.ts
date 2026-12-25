import { exhibitChecks } from "../check-types";
import cases from "./room.json";

export const CHECKS = exhibitChecks(cases, {
  picture: {
    tex: String.raw`\begin{gathered} p = \frac{f\,h}{z}, \\ z = \frac{\rho + 1}{2}\,D \end{gathered}`,
    symbols: [
      { tex: "p", key: "room_p", unit: "m" },
      { tex: "f", key: "room_f", unit: "m" },
      { tex: "h", key: "room_h", unit: "m" },
      { tex: "z", key: "room_z", unit: "m" },
      { tex: String.raw`\rho`, key: "room_rho" },
      { tex: "D", key: "room_D", unit: "m" },
    ],
  },
  disc: {
    tex: String.raw`d_{\mathrm{far}} = d_{\mathrm{near}}\,\frac{z_{\mathrm{far}}}{z_{\mathrm{near}}}`,
    symbols: [
      { tex: String.raw`d_{\mathrm{far}}, d_{\mathrm{near}}`, key: "room_d", unit: "mm" },
      { tex: String.raw`z_{\mathrm{far}}, z_{\mathrm{near}}`, key: "room_z_corners", unit: "m" },
    ],
  },
  child: {
    tex: String.raw`\frac{h_{\mathrm{s,c}}}{h_{\mathrm{s,a}}} = \frac{h_{\mathrm{c}}/z_{\mathrm{near}}}{h_{\mathrm{a}}/z_{\mathrm{far}}} = \frac{h_{\mathrm{c}}}{h_{\mathrm{a}}}\,\rho`,
    symbols: [
      { tex: String.raw`h_{\mathrm{s,c}}, h_{\mathrm{s,a}}`, key: "room_hs", unit: "m" },
      { tex: String.raw`h_{\mathrm{c}}, h_{\mathrm{a}}`, key: "room_hca", unit: "m" },
      { tex: String.raw`z_{\mathrm{far}}, z_{\mathrm{near}}`, key: "room_z_corners", unit: "m" },
      { tex: String.raw`\rho`, key: "room_rho" },
    ],
  },
  sight_lines: {
    tex: String.raw`P' = \mu\,P \;\Rightarrow\; \angle(P, P') = 0`,
    symbols: [
      { tex: "P, P'", key: "room_P", unit: "m" },
      { tex: String.raw`\mu`, key: "room_mu" },
    ],
  },
  wall: {
    tex: String.raw`\begin{gathered} \tan\gamma = \frac{z_{\mathrm{far}} - z_{\mathrm{near}}}{x_{\mathrm{near}} - x_{\mathrm{far}}}, \\ (x, z)_{\mathrm{far}} = \mu\left(-\tfrac{W}{2}, D\right), \\ (x, z)_{\mathrm{near}} = \tfrac{\mu}{\rho}\left(\tfrac{W}{2}, D\right), \\ \mu = \tfrac{\rho + 1}{2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "room_gamma", unit: "°" },
      { tex: String.raw`(x, z)_{\mathrm{far}}, (x, z)_{\mathrm{near}}`, key: "room_xz", unit: "m" },
      { tex: "W", key: "room_W", unit: "m" },
      { tex: "D", key: "room_D", unit: "m" },
      { tex: String.raw`\rho`, key: "room_rho" },
      { tex: String.raw`\mu`, key: "room_mu" },
    ],
  },
});
