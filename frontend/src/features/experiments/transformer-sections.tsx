/**
 * The text below the transformer's play: `TransformerModel`, `TransformerComputed`, `TransformerTrick`.
 *
 * Apart from `transformer-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `transformer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Setup } from "./simulate/transformer";
import { TrickView } from "./transformer-views";

/** The voltage of a turn, and what follows for the two coils. */
function TurnEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.transformer.model.${key}`);
  const s = (key: string) => t(`experiments.transformer.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`U = N\,\frac{\mathrm{d}\Phi}{\mathrm{d}t}`}
        reads={m("faraday")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "Wb" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("ratio_intro")}</p>
      <Equation
        tex={String.raw`\frac{U_2}{U_1} = \frac{N_2}{N_1}, \qquad \frac{I_2}{I_1} = \frac{N_1}{N_2}`}
        reads={m("ratio")}
        symbols={[
          { tex: "U_1, U_2", meaning: s("U12"), unit: "V" },
          { tex: "N_1, N_2", meaning: s("N12") },
          { tex: "I_1, I_2", meaning: s("I12"), unit: "A" },
        ]}
      />
      <p>{m("ratio_numbers")}</p>
      <p>{m("seen_intro")}</p>
      <Equation
        tex={String.raw`R' = \left(\frac{N_1}{N_2}\right)^2 R`}
        reads={m("seen")}
        symbols={[
          { tex: "R'", meaning: s("Rs"), unit: "Ω" },
          { tex: "N_1, N_2", meaning: s("N12") },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
    </>
  );
}

/** What the iron is for. */
function IronEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.transformer.model.${key}`);
  const s = (key: string) => t(`experiments.transformer.symbols.${key}`);
  return (
    <>
      <p>{m("iron_intro")}</p>
      <Equation
        tex={String.raw`\Lambda = \frac{\mu_0\,A}{l/\mu_r + 2\,g}`}
        reads={m("iron")}
        symbols={[
          { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "H" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "H/m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: String.raw`\mu_r`, meaning: s("mur") },
          { tex: "g", meaning: s("g"), unit: "m" },
        ]}
      />
      <p>{m("iron_numbers")}</p>
    </>
  );
}

export function TransformerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.transformer.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <TurnEquations />
      <IronEquation />
      <p>{m("real")}</p>
      <p>{m("charging")}</p>
    </>
  );
}

export function TransformerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.transformer.computed.${key}`);
  const s = (key: string) => t(`experiments.transformer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} U &= R_1\,i_1 + L_1\,\dot{i}_1 - M\,\dot{i}_2 \\ M\,\dot{i}_1 &= (R_2 + R)\,i_2 + L_2\,\dot{i}_2 \end{aligned}`}
        reads={c("circuits")}
        symbols={[
          { tex: "U", meaning: s("Us"), unit: "V" },
          { tex: "i_1, i_2", meaning: s("i12"), unit: "A" },
          { tex: "R_1, R_2", meaning: s("R12"), unit: "Ω" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "L_1, L_2", meaning: s("L12"), unit: "H" },
          { tex: "M", meaning: s("M"), unit: "H" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TransformerTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.transformer.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("strong")}</p>
      <p>{w("grid")}</p>
    </>
  );
}
