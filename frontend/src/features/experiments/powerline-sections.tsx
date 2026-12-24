/**
 * The text below the power line's play: `PowerlineModel`, `PowerlineComputed`, `PowerlineTrick`.
 *
 * Apart from `powerline-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `powerline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./powerline-views";
import type { Line } from "./simulate/powerline";

/** The heat in the wire, and the most that gets through. */
function LossEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.powerline.model.${key}`);
  const s = (key: string) => t(`experiments.powerline.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I = \frac{P}{\sqrt{3}\,U} \quad\Rightarrow\quad P_h = 3\,I^2 R = R\left(\frac{P}{U}\right)^2`}
        reads={m("heat")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "P_h", meaning: s("Ph"), unit: "W" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
      <p>{m("limit_intro")}</p>
      <Equation
        tex={String.raw`P_{\max} = \frac{U^2}{4\,R}`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`P_{\max}`, meaning: s("Pmax"), unit: "W" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

/** The voltage between a bird's feet. */
function BirdEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.powerline.model.${key}`);
  const s = (key: string) => t(`experiments.powerline.symbols.${key}`);
  return (
    <>
      <p>{m("bird_intro")}</p>
      <Equation
        tex={String.raw`\Delta U = I\,r\,a`}
        reads={m("bird")}
        symbols={[
          { tex: String.raw`\Delta U`, meaning: s("dU"), unit: "V" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "r", meaning: s("r"), unit: "Ω/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("bird_numbers")}</p>
    </>
  );
}

export function PowerlineModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.powerline.model.intro")}</p>
      <LossEquations />
      <BirdEquation />
      <p>{t("experiments.powerline.model.higher")}</p>
    </>
  );
}

export function PowerlineComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.powerline.computed.${key}`);
  const s = (key: string) => t(`experiments.powerline.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U_r^2 - U\,U_r + P\,R = 0 \quad\Rightarrow\quad U_r = \frac{U + \sqrt{U^2 - 4\,P\,R}}{2}`}
        reads={c("arriving")}
        symbols={[
          { tex: "U_r", meaning: s("Ur"), unit: "V" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{c("needed_intro")}</p>
      <Equation
        tex={String.raw`A = \frac{\varrho\,L\,P}{v\,(1 - v)\,U^2}`}
        reads={c("needed")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "mm²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "Ω·mm²/km" },
          { tex: "L", meaning: s("L"), unit: "km" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "v", meaning: s("v") },
          { tex: "U", meaning: s("U"), unit: "V" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PowerlineTrick({ line }: { line: Line | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.powerline.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {line && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView line={line} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("instead")}</p>
      <p>{w("down")}</p>
    </>
  );
}
