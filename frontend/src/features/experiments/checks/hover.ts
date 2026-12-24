import { exhibitChecks } from "../check-types";
import cases from "./hover.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  coin: {
    tex: String.raw`\Delta p_c = \frac{W}{A_c} = \frac{m\,g}{\pi R_c^2}, \qquad m = 0.013\ \text{kg}, \quad R_c = 0.0155\ \text{m}`,
    symbols: [
      { tex: String.raw`\Delta p_c`, key: "hover_p", unit: "Pa" },
      { tex: "W", key: "hover_W", unit: "N" },
      { tex: "A_c", key: "hover_Ac", unit: "m²" },
      { tex: "m", key: "hover_m", unit: "kg" },
      G,
      { tex: "R_c", key: "hover_Rc", unit: "m" },
    ],
  },
  paper: {
    tex: String.raw`\Delta p_c = \frac{W}{A_c} = m_A\,g, \qquad m_A = 80\ \text{g/m}^2`,
    symbols: [
      { tex: String.raw`\Delta p_c`, key: "hover_p", unit: "Pa" },
      { tex: "W", key: "hover_W", unit: "N" },
      { tex: "A_c", key: "hover_Ac", unit: "m²" },
      { tex: "m_A", key: "hover_mA", unit: "kg/m²" },
      G,
    ],
  },
  feed: {
    tex: String.raw`q = \frac{1}{s^2}\,C_d\,\frac{\pi d^2}{4}\,\sqrt{\frac{2\,(p_s - p)}{\rho}}, \qquad C_d = 0.61, \quad d = 1.5\ \text{mm}, \quad s = 25\ \text{mm}, \quad p_s = 150\ \text{Pa}`,
    symbols: [
      { tex: "q", key: "hover_q", unit: "m/s" },
      { tex: "s", key: "hover_s", unit: "m" },
      { tex: "C_d", key: "hover_Cd" },
      { tex: "d", key: "hover_d", unit: "m" },
      { tex: "p_s", key: "hover_ps", unit: "Pa" },
      { tex: "p", key: "hover_p", unit: "Pa" },
      { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
    ],
  },
  film: {
    tex: String.raw`-\frac{dp}{dr} = \frac{12\,\mu}{h^3}\cdot\frac{q\,r}{2}, \qquad \frac{1}{\pi R^2}\int_0^R p\,2\pi r\,dr + \frac{\rho\,V^2}{2} = \frac{m\,g}{\pi R^2}, \qquad V = \frac{q\,R}{2\,h}`,
    symbols: [
      { tex: "p", key: "hover_p", unit: "Pa" },
      { tex: "r", key: "hover_r", unit: "m" },
      { tex: String.raw`\mu`, key: "hover_mu", unit: "Pa·s" },
      { tex: "h", key: "hover_h", unit: "m" },
      { tex: "q", key: "hover_q", unit: "m/s" },
      { tex: "R", key: "hover_R", unit: "m" },
      { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
      { tex: "V", key: "hover_V", unit: "m/s" },
      { tex: "m", key: "hover_m", unit: "kg" },
      G,
    ],
  },
  slide: {
    tex: String.raw`d = \frac{v^2}{2\,\mu\,g}, \qquad v = 1\ \text{m/s}, \quad \mu = 0.3`,
    symbols: [
      { tex: "d", key: "hover_d0", unit: "m" },
      { tex: "v", key: "hover_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "hover_muk" },
      G,
    ],
  },
  glide: {
    tex: String.raw`m\,\frac{dv}{dt} = -\frac{\mu\,A}{h}\,v - \frac{1}{2}\,\rho\,c_d\,D\,H\,v^2, \qquad v(0) = 3\ \text{m/s}, \qquad x_\infty = \int_0^\infty v\,dt`,
    symbols: [
      { tex: "m", key: "hover_m", unit: "kg" },
      { tex: "v", key: "hover_v", unit: "m/s" },
      { tex: "t", key: "hover_t", unit: "s" },
      { tex: String.raw`\mu`, key: "hover_mu", unit: "Pa·s" },
      { tex: "A", key: "hover_A", unit: "m²" },
      { tex: "h", key: "hover_h", unit: "m" },
      { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
      { tex: "c_d", key: "hover_cd" },
      { tex: "D", key: "hover_D", unit: "m" },
      { tex: "H", key: "hover_H", unit: "m" },
      { tex: String.raw`x_\infty`, key: "hover_x", unit: "m" },
    ],
  },
});
