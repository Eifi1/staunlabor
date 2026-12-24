/**
 * The text below the crater's play: `CraterModel`, `CraterComputed`, `CraterTrick`.
 *
 * Apart from `crater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `crater-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TntChart } from "./crater-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.crater.${part}.${key}`);
}

/** From the stone to the first hole, and from there to the crater that stays. */
function WidthEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} D_1 = {} & 1.161\left(\frac{\rho}{\rho_\text{g}}\right)^{1/3} \\ & \cdot \frac{L^{0.78}\,v^{0.44}}{g^{0.22}}\,(\sin\theta)^{1/3} \end{aligned}`}
        reads={m("first")}
        symbols={[
          { tex: "D_1", meaning: s("D1"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\rho_\text{g}`, meaning: s("rhog"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("range")}</p>
      <Equation
        tex={String.raw`\begin{aligned} D_1 \le 2.56\ \text{km}: \quad & D = 1.25\,D_1 \\ D_1 > 2.56\ \text{km}: \quad & D = 1.17\,\frac{D_1^{\,1.13}}{3.2^{0.13}} \end{aligned}`}
        reads={m("stays")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "km" },
          { tex: "D_1", meaning: s("D1"), unit: "km" },
        ]}
      />
      <p>{m("jump")}</p>
    </>
  );
}

/** What the stone carries, and how often one comes. */
function EnergyEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E = \frac{m\,v^2}{2} = \frac{\pi}{12}\,\rho\,L^3\,v^2`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N = 1148\,L_\text{km}^{-2.354} \\[0.4em] T = \frac{1}{1.6 \cdot 10^{-9} \cdot N} \end{gathered}`}
        reads={m("often")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`L_\text{km}`, meaning: s("L"), unit: "km" },
          { tex: "T", meaning: s("T"), unit: "a" },
        ]}
      />
      <p>{m("often_numbers")}</p>
    </>
  );
}

export function CraterModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <WidthEquations />
      <p>{m("real")}</p>
      <EnergyEquations />
      <p>
        {m("air")} <TextLink href={exhibitEntry("meteor").path}>{t("experiments.exhibits.meteor.title")}</TextLink>
      </p>
    </>
  );
}

export function CraterComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= \frac{D_1}{2\sqrt2}, \quad r = 0.07\,\frac{D_1^{\,4}}{D^3}, \\ s &= 2.8 \cdot 0.032\,D\,\frac{h + r}{h}, \\ d &= h + r - s = 0.213\,D \end{aligned}`}
        reads={c("bowl")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "D_1", meaning: s("D1"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`d = 0.4\,D^{\,0.3}`}
        reads={c("flat")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "D", meaning: s("D"), unit: "km" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function CraterTrick() {
  const w = useWords("sweet");
  const c = useWords("tnt");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TntChart />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <p>{w("round")}</p>
      <p>{w("shrinks")}</p>
    </>
  );
}
