/**
 * The text below the penguins' play: `PenguinsModel`, `PenguinsComputed`, `PenguinsTrick`. The page
 * (`penguins-page.tsx`) holds the state and the play, `penguins-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./penguins-views";

/** The wind and the warm air it carries off. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.penguins.model.${key}`);
  const s = (key: string) => t(`experiments.penguins.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\nabla^2 \varphi = 0`}
        reads={m("flow")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\nabla^2`, meaning: s("laplace") },
        ]}
      />
      <Equation
        tex={String.raw`w\,\nabla\varphi \cdot \nabla T = \nabla^2 T, \qquad w = \frac{U a}{D}`}
        reads={m("warmth")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\nabla`, meaning: s("nabla") },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m²/s" },
        ]}
      />
    </>
  );
}

/** What a bird loses and what it feels. */
function BirdEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.penguins.model.${key}`);
  const s = (key: string) => t(`experiments.penguins.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`q_i = \sum_{j \in O_i} (1 - T_j)`}
        reads={m("loss")}
        symbols={[
          { tex: "q_i", meaning: s("q") },
          { tex: "O_i", meaning: s("O") },
          { tex: "T_j", meaning: s("Tj") },
        ]}
      />
      <p>{m("rule")}</p>
      <Equation
        tex={String.raw`q_i' = q_i + \beta\,r\,\bar q, \qquad -\tfrac12 \le r \le \tfrac12`}
        reads={m("whim")}
        symbols={[
          { tex: "q_i'", meaning: s("felt") },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\bar q`, meaning: s("qbar") },
        ]}
      />
    </>
  );
}

export function PenguinsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.penguins.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <AirEquations />
      <BirdEquations />
      <p>{m("size")}</p>
      <p>{m("real")}</p>
      <p>
        {m("to_flock")} <TextLink href={exhibitEntry("flock").path}>{t("experiments.exhibits.flock.title")}</TextLink>
      </p>
    </>
  );
}

export function PenguinsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.penguins.computed.${key}`);
  const s = (key: string) => t(`experiments.penguins.symbols.${key}`);
  return (
    <>
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T_i &= \frac{\sum_j g_{ij}\,T_j}{\sum_j g_{ij}} \\ g_{ij} &= 1 + \max\big(0,\ w\,(\varphi_i - \varphi_j)\big) \end{aligned}`}
        reads={c("mean")}
        symbols={[
          { tex: "T_i", meaning: s("Ti") },
          { tex: "T_j", meaning: s("Tj") },
          { tex: "g_{ij}", meaning: s("g") },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\varphi_i,\ \varphi_j`, meaning: s("phii") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("compared")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PenguinsTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.penguins.sweet.${key}`);
  return (
    <>
      <p>{w("peel")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.penguins.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("calm")}</p>
      <p>{w("price")}</p>
    </>
  );
}
