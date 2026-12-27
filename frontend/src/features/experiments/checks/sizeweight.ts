import { exhibitChecks } from "../check-types";
import cases from "./sizeweight.json";

const FELT = { tex: String.raw`\Delta\hat w`, key: "sizeweight_felt", unit: "g" };
const PULL = { tex: "k", key: "sizeweight_k", unit: "g/(g/cm³)" };
const SMALL_D = { tex: "d_1", key: "sizeweight_d1", unit: "g/cm³" };
const LARGE_D = { tex: "d_2", key: "sizeweight_d2", unit: "g/cm³" };
const SMALL_W = { tex: "w_1", key: "sizeweight_w1", unit: "g" };
const LARGE_W = { tex: "w_2", key: "sizeweight_w2", unit: "g" };

export const CHECKS = exhibitChecks(cases, {
  densities: {
    tex: String.raw`\frac{d_2}{d_1} = \frac{375/950}{375/550} \approx 0.58`,
    symbols: [SMALL_D, LARGE_D],
  },
  thrice: {
    tex: String.raw`\frac{k(0)}{k(\infty)} \approx 3`,
    symbols: [PULL],
  },
  measured: {
    tex: String.raw`-\Delta\hat w = 111 \pm 16\ \text{g}`,
    symbols: [FELT],
  },
  illusion: {
    tex: String.raw`\begin{gathered} -\Delta\hat w = k\,(d_1 - d_2) \\[4pt] k = 126.43 + \frac{45\,733}{76.44\,\sqrt{2\pi}} \\[4pt] d_1 = \tfrac{375}{550}, \quad d_2 = \tfrac{375}{950} \end{gathered}`,
    symbols: [FELT, PULL, SMALL_D, LARGE_D],
  },
  material: {
    tex: String.raw`\begin{gathered} \Delta\hat w = 1.10\,(w_2 - w_1) \\ d_1 = d_2 = 0.5\ \text{g/cm³} \end{gathered}`,
    symbols: [FELT, SMALL_W, LARGE_W, SMALL_D, LARGE_D],
  },
  alike: {
    tex: String.raw`\begin{gathered} 1.10\,(w_2 - 375) \\ = k \left(\tfrac{375}{550} - \tfrac{w_2}{950}\right) \end{gathered}`,
    symbols: [LARGE_W, PULL],
  },
});
