/**
 * The text below the washboard's play: `WashboardModel`, `WashboardComputed`, `WashboardTrick`.
 *
 * Apart from `washboard-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `washboard-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./washboard-views";

/** What carries the blade, and what it does to the road. */
function BladeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.washboard.model.${key}`);
  const s = (key: string) => t(`experiments.washboard.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\ddot y = -m g + \mu g M + b\,(h_- - y) + c\,(\dot h_- - \dot y)`}
        reads={m("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "M", meaning: s("heap"), unit: "kg" },
          { tex: "h_-", meaning: s("h_before"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "N/m" },
          { tex: "c", meaning: s("c"), unit: "kg/s" },
        ]}
      />
      <Equation
        tex={String.raw`\dot M = \rho v\,(h_- - h), \qquad h = \chi\,y`}
        reads={m("road")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\chi`, meaning: s("chi") },
        ]}
      />
    </>
  );
}

/** What a pass makes of one ripple, and the critical speed. */
function GainEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.washboard.model.${key}`);
  const s = (key: string) => t(`experiments.washboard.symbols.${key}`);
  return (
    <>
      <p>{m("ripple_intro")}</p>
      <Equation
        tex={String.raw`G = \chi\,\frac{\alpha - \gamma k^2 + i\,\beta k}{\alpha\chi - \gamma k^2 + i\,(\beta k - k^3)}, \qquad k = \frac{2\pi}{\lambda}`}
        reads={m("gain")}
        symbols={[
          { tex: "G", meaning: s("G") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: String.raw`\alpha,\ \beta,\ \gamma`, meaning: s("abc") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <Equation
        tex={String.raw`\alpha = \frac{\mu g \rho}{m v^2}, \qquad \beta = \frac{B_0}{m v}, \qquad \gamma = \frac{C_0\,g \rho \chi}{(v + v_0)^2}`}
        reads={m("parts")}
        symbols={[
          { tex: "B_0", meaning: s("B0"), unit: "kg/(m·s)" },
          { tex: "C_0", meaning: s("C0"), unit: "m/kg" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("mass_numbers")}</p>
    </>
  );
}

/** Where the blade takes off, and the number the experiments order the speeds by. */
function EndEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.washboard.model.${key}`);
  const s = (key: string) => t(`experiments.washboard.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot y > -g \quad\Rightarrow\quad H < \frac{2\,\chi g}{(k v)^2}`}
        reads={m("takeoff")}
        symbols={[{ tex: "H", meaning: s("H"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`\mathrm{Fr} = \frac{v^2}{g}\sqrt{\frac{\rho}{m}}`}
        reads={m("froude")}
        symbols={[{ tex: String.raw`\mathrm{Fr}`, meaning: s("Fr") }]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

export function WashboardModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.washboard.model.intro")}</p>
      <BladeEquations />
      <GainEquations />
      <EndEquations />
    </>
  );
}

export function WashboardComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.washboard.computed.${key}`);
  const s = (key: string) => t(`experiments.washboard.symbols.${key}`);
  return (
    <>
      <p>{c("lap")}</p>
      <Equation
        tex={String.raw`A_j \to G(k_j)\,A_j, \qquad k_j = \frac{2\pi j}{L}, \quad j = 4 \dots 50, \qquad \Delta x_j = -\frac{\arg G(k_j)}{k_j}`}
        reads={c("pass")}
        symbols={[
          { tex: "A_j", meaning: s("A"), unit: "m" },
          { tex: "j", meaning: s("j") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\Delta x_j`, meaning: s("creep"), unit: "m" },
        ]}
      />
      <p>{c("sand")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WashboardTrick({ mass }: { mass: number | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.washboard.sweet.trick")}</p>
      {mass !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView mass={mass} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.washboard.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.washboard.sweet.limit")}</p>
      <p>{t("experiments.washboard.sweet.roads")}</p>
    </>
  );
}
