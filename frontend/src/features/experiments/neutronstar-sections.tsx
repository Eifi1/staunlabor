/**
 * The text below the play of the squeezed star: `NeutronstarModel`, `NeutronstarComputed`, `NeutronstarTrick`.
 *
 * Apart from `neutronstar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `neutronstar-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.neutronstar.${part}.${key}`);
}

/** A sentence that leads to a neighbour, and the way there. */
function Neighbour({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function NeutronstarModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m = \rho\,V \\ \rho = \frac{3M}{4\pi R^3} \end{gathered}`}
        reads={m("spoon")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} g = \frac{GM}{R^2\,\sqrt{1 - r_s/R}} \\ r_s = \frac{2GM}{c^2} \end{gathered}`}
        reads={m("gravity")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r_s", meaning: s("rs"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,h}`}
        reads={m("drop")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("apart")}</p>
      <Neighbour says={m("dwarf_link")} to="whitedwarf" />
      <Neighbour says={m("pulsar_link")} to="pulsar" />
    </>
  );
}

export function NeutronstarComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("ball")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p = \rho c^2\,\frac{1 - w}{3w - 1} \\ w = \sqrt{1 - r_s/R} \end{gathered}`}
        reads={c("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "w", meaning: s("w") },
          { tex: "r_s", meaning: s("rs"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("limit")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NeutronstarTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("empty")}</p>
      <Equation
        tex={String.raw`R_\mathrm{K} = \left(\frac{3M}{4\pi\rho_0}\right)^{1/3}`}
        reads={w("nucleus")}
        symbols={[
          { tex: String.raw`R_\mathrm{K}`, meaning: s("RK"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho_0`, meaning: s("rho0"), unit: "kg/m³" },
        ]}
      />
      <p>{w("compare")}</p>
    </>
  );
}
