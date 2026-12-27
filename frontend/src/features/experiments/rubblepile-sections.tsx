/**
 * The text below the play of the asteroid that flies apart: `RubblepileModel`, `RubblepileComputed`, `RubblepileTrick`.
 *
 * Apart from `rubblepile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `rubblepile-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.rubblepile.${part}.${key}`);
}

export function RubblepileModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tfrac43\,\pi\,G\,\rho\,R = \omega_\mathrm{c}^2\,R \\ \Rightarrow\ P_\mathrm{c} = \frac{2\pi}{\omega_\mathrm{c}} = \sqrt{\frac{3\pi}{G\,\rho}} \end{gathered}`}
        reads={m("barrier")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "N·m²/kg²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega_\mathrm{c}`, meaning: s("omega_c"), unit: "1/s" },
          { tex: String.raw`P_\mathrm{c}`, meaning: s("P_c"), unit: "s" },
        ]}
      />
      <p>{m("barrier_numbers")}</p>
      <p>{m("lift")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = \frac{P_\mathrm{c}}{P} \\ r_\mathrm{max} = R\,\frac{u^2}{2 - u^2} \end{gathered}`}
        reads={m("highest")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: String.raw`P_\mathrm{c}`, meaning: s("P_c"), unit: "s" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: String.raw`r_\mathrm{max}`, meaning: s("r_max"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("glue")}</p>
      <Equation
        tex={String.raw`\sigma = \frac{\rho\,R^2}{4}\,\bigl(\omega^2 - \omega_\mathrm{c}^2\bigr)`}
        reads={m("cut")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\omega_\mathrm{c}`, meaning: s("omega_c"), unit: "1/s" },
        ]}
      />
      <p>{m("glue_numbers")}</p>
      <p>{m("yorp")}</p>
      <p>
        {m("roche_link")} <TextLink href={exhibitEntry("roche").path}>{t("experiments.exhibits.roche.title")}</TextLink>
      </p>
    </>
  );
}

export function RubblepileComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("stones")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}^2\vec r}{\mathrm{d}t^2} = -\omega_\mathrm{c}^2\,R^3\,\frac{\vec r}{|\vec r|^3}`}
        reads={c("flight")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\omega_\mathrm{c}`, meaning: s("omega_c"), unit: "1/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("chart")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RubblepileTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("small")}</p>
      <p>{w("exceptions")}</p>
    </>
  );
}
