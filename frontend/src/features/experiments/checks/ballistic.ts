import { exhibitChecks } from "../check-types";
import cases from "./ballistic.json";
import { G, THETA0 } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  textbook: {
    tex: String.raw`m_b\,v_0 = (m_b + m_p)\,v_1, \quad \tfrac12\,v_1^2 = g\,h \ \Rightarrow\ h = \frac{1}{2g}\left(\frac{m_b\,v_0}{m_b + m_p}\right)^2, \qquad m_b = 57.7\ \text{g},\ m_p = 1\ \text{kg},\ v_0 = 15\ \text{m/s}`,
    symbols: [
      { tex: "h", key: "ballistic_h", unit: "m" },
      { tex: "m_b", key: "ballistic_mbullet", unit: "kg" },
      { tex: "m_p", key: "ballistic_mp", unit: "kg" },
      { tex: "v_0", key: "ballistic_v0", unit: "m/s" },
      G,
    ],
  },
  bounce: {
    tex: String.raw`v_b = \frac{m_a u_a + m_b u_b + m_a\,e\,(u_a - u_b)}{m_a + m_b}, \quad h = \frac{v_b^2}{2g}, \qquad m_a = 57.7\ \text{g},\ m_b = 1\ \text{kg},\ u_a = 15\ \text{m/s},\ u_b = 0,\ e = 0.75`,
    symbols: [
      { tex: "v_b", key: "ballistic_vB", unit: "m/s" },
      { tex: "m_a", key: "ballistic_mA", unit: "kg" },
      { tex: "m_b", key: "ballistic_mB", unit: "kg" },
      { tex: "u_a", key: "ballistic_uA", unit: "m/s" },
      { tex: "e", key: "ballistic_e" },
      { tex: "h", key: "ballistic_h", unit: "m" },
      G,
    ],
  },
  lost: {
    tex: String.raw`\frac{-\Delta T}{\tfrac12\,m_a u_a^2} = (1 - e^2)\,\frac{m_b}{m_a + m_b}, \qquad e = 0,\ m_a = 57.7\ \text{g},\ m_b = 1\ \text{kg}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "ballistic_dT", unit: "J" },
      { tex: "m_a", key: "ballistic_mA", unit: "kg" },
      { tex: "m_b", key: "ballistic_mB", unit: "kg" },
      { tex: "u_a", key: "ballistic_uA", unit: "m/s" },
      { tex: "e", key: "ballistic_e" },
    ],
  },
  reduced: {
    tex: String.raw`M_s = p \cdot \frac{62\tfrac23}{66} \cdot \frac{52}{66}, \qquad p = 56\ \text{lb}\ 3\ \text{oz} = 56\tfrac{3}{16}\ \text{lb}`,
    symbols: [
      { tex: "M_s", key: "ballistic_Ms", unit: "lb" },
      { tex: "p", key: "ballistic_p", unit: "lb" },
    ],
  },
  hutton: {
    tex: String.raw`v = 614.58\,g\,c\,\frac{p + b}{b\,i\,r\,n}, \qquad g = 52,\ c = 17\tfrac14,\ i = 66,\ r = 71\tfrac18\ \text{in};\ p = 56\tfrac{3}{16},\ b = \tfrac{1}{12}\ \text{lb};\ n = \frac{200 \cdot 60}{253}`,
    symbols: [
      { tex: "v", key: "ballistic_v", unit: "ft/s" },
      { tex: "g", key: "ballistic_g", unit: "in" },
      { tex: "c", key: "ballistic_c", unit: "in" },
      { tex: "i", key: "ballistic_i", unit: "in" },
      { tex: "r", key: "ballistic_r", unit: "in" },
      { tex: "p", key: "ballistic_p", unit: "lb" },
      { tex: "b", key: "ballistic_b", unit: "lb" },
      { tex: "n", key: "ballistic_n", unit: "1/min" },
    ],
  },
  period: {
    tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right), \qquad L = 1\ \text{m},\ \theta_0 = 10^\circ`,
    symbols: [
      { tex: "T", key: "ballistic_T", unit: "s" },
      { tex: "L", key: "ballistic_L", unit: "m" },
      { tex: "K", key: "ballistic_K" },
      THETA0,
      G,
    ],
  },
});
