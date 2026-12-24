/**
 * The text below the hydraulic press's play: `PressModel`, `PressComputed`, `PressTrick`.
 *
 * Apart from `press-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `press-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./press-views";
import { figures, type Press } from "./simulate/press";

/** The equal pressure, and the ways. */
function PascalEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.press.model.${key}`);
  const s = (key: string) => t(`experiments.press.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`p = \frac{m\,g}{A_2} = \frac{F_1}{A_1} \quad\Rightarrow\quad F_1 = m\,g\,\frac{A_1}{A_2}`}
        reads={m("force")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "F_1", meaning: s("F1"), unit: "N" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
          { tex: "A_2", meaning: s("A2"), unit: "m²" },
        ]}
      />
      <p>{m("force_numbers")}</p>
      <p>{m("way_intro")}</p>
      <Equation
        tex={String.raw`h = s\,\frac{A_1}{A_2} \quad\Rightarrow\quad F_1\,s = m\,g\,h`}
        reads={m("way")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("way_numbers")}</p>
    </>
  );
}

/** What the oil and what the air give. */
function GiveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.press.model.${key}`);
  const s = (key: string) => t(`experiments.press.symbols.${key}`);
  return (
    <>
      <p>{m("oil_intro")}</p>
      <Equation
        tex={String.raw`\frac{\Delta V}{V} = \frac{p}{K}`}
        reads={m("oil")}
        symbols={[
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "mL" },
          { tex: "V", meaning: s("V"), unit: "mL" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "K", meaning: s("K"), unit: "Pa" },
        ]}
      />
      <p>{m("oil_numbers")}</p>
      <p>{m("air_intro")}</p>
      <Equation
        tex={String.raw`v = V_a - V_a\,\frac{p_0}{p_0 + p} = V_a\,\frac{p}{p_0 + p}`}
        reads={m("air")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "mL" },
          { tex: "V_a", meaning: s("Va"), unit: "mL" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{m("air_numbers")}</p>
    </>
  );
}

export function PressModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.press.model.intro")}</p>
      <PascalEquations />
      <GiveEquations />
    </>
  );
}

export function PressComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.press.computed.${key}`);
  const s = (key: string) => t(`experiments.press.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} h = \frac{A_1\,s - v}{A_2}\left(1 - \frac{p}{K}\right), \\[0.4em] n = \left\lceil \frac{0.2\ \text{m}}{h} \right\rceil \end{gathered}`}
        reads={c("stroke")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
          { tex: "A_2", meaning: s("A2"), unit: "m²" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m³" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "K", meaning: s("K"), unit: "Pa" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("push_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F(x) = p_0\,A_1\left(\frac{V_a}{V_a - A_1\,x} - 1\right) \\[0.4em] \text{(} F \le F_1 \text{)} \end{gathered}`}
        reads={c("push")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "V_a", meaning: s("Va"), unit: "m³" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
          { tex: "F_1", meaning: s("F1"), unit: "N" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PressTrick({ press }: { press: Press | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.press.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {press && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures(press, 0)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("price")}</p>
      <p>{w("jack")}</p>
    </>
  );
}
