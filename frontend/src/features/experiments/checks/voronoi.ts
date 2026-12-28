import { exhibitChecks } from "../check-types";
import cases from "./voronoi.json";

const w = { tex: "w", key: "voronoi_w", unit: "m" };
const b = { tex: "b", key: "voronoi_b", unit: "m" };
const h = { tex: "h", key: "voronoi_h", unit: "m" };
const side = (tex: string, key: string) => ({ tex, key: `voronoi_${key}`, unit: "m" });

export const CHECKS = exhibitChecks(cases, {
  broad: {
    tex: String.raw`A = \tfrac{1}{2}\,\Bigl|\sum_k (x_k y_{k+1} - x_{k+1} y_k)\Bigr|`,
    symbols: [
      { tex: "A", key: "voronoi_A", unit: "ha" },
      { tex: "x_k,\\,y_k", key: "voronoi_xk", unit: "100 m" },
    ],
  },
  border: {
    tex: String.raw`d = \frac{a}{2}`,
    symbols: [side("d", "d"), side("a", "a")],
  },
  corner: {
    tex: String.raw`\begin{gathered} d = \frac{a\,b\,c}{4K} \\ K = \sqrt{s(s-a)(s-b)(s-c)} \\ s = \tfrac{1}{2}(a+b+c) \end{gathered}`,
    symbols: [side("d", "d"), side("a,\\,b,\\,c", "abc"), { tex: "K", key: "voronoi_K", unit: "m²" }, side("s", "s")],
  },
  square: { tex: String.raw`w = \sqrt{\frac{b^2}{12} + \frac{b^2}{12}}`, symbols: [w, b] },
  hexagon: {
    tex: String.raw`w = \sqrt{2\,G\,\frac{F}{n}}`,
    symbols: [
      w,
      { tex: "G", key: "voronoi_G" },
      { tex: "F", key: "voronoi_F", unit: "m²" },
      { tex: "n", key: "voronoi_n" },
    ],
  },
  halves: { tex: String.raw`w = \sqrt{\frac{b^2 + h^2}{12}}`, symbols: [w, b, h] },
});
