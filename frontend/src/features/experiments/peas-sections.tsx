/**
 * The text below the play of Mendel's peas: `PeasModel`, `PeasComputed`, `PeasTrick`.
 *
 * Apart from `peas-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `peas-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SquareView } from "./peas-views";

/** One pea from two parents, all cases at once, and what the round ones hide. */
function OneTraitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.peas.model.${key}`);
  const s = (key: string) => t(`experiments.peas.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P(rr) = m \cdot f, \qquad \tfrac12 \cdot \tfrac12 = \tfrac14`}
        reads={m("both")}
        symbols={[
          { tex: "P(rr)", meaning: s("Prr") },
          { tex: "m", meaning: s("m") },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <Equation
        tex={String.raw`\left(\tfrac12 R + \tfrac12 r\right)^2 = \tfrac14\,RR + \tfrac12\,Rr + \tfrac14\,rr`}
        reads={m("cases")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "r", meaning: s("r") },
          { tex: "RR", meaning: s("RR") },
          { tex: "Rr", meaning: s("Rr") },
          { tex: "rr", meaning: s("rr") },
        ]}
      />
      <Equation
        tex={String.raw`h = \frac{P(Rr)}{P(RR) + P(Rr)} = \frac{1/2}{1/4 + 1/2} = \frac23`}
        reads={m("hiding")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "P(RR)", meaning: s("PRR") },
          { tex: "P(Rr)", meaning: s("PRr") },
        ]}
      />
      <p>{m("hiding_numbers")}</p>
      <p>{m("back")}</p>
    </>
  );
}

export function PeasModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.peas.model.${key}`);
  const s = (key: string) => t(`experiments.peas.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <OneTraitEquations />
      <Equation
        tex={String.raw`\left(\tfrac34 + \tfrac14\right)\left(\tfrac34 + \tfrac14\right) = \tfrac{9}{16} + \tfrac{3}{16} + \tfrac{3}{16} + \tfrac{1}{16}`}
        reads={m("two")}
        symbols={[
          { tex: String.raw`\tfrac34`, meaning: s("three") },
          { tex: String.raw`\tfrac14`, meaning: s("one") },
        ]}
      />
      <p>{m("two_numbers")}</p>
      <p>{m("gene")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function PeasComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.peas.computed.${key}`);
  const s = (key: string) => t(`experiments.peas.symbols.${key}`);
  return (
    <>
      <p>{c("dice")}</p>
      <Equation
        tex={String.raw`s = \sqrt{n\,p\,(1 - p)}`}
        reads={c("sway")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("sway_numbers")}</p>
      <Equation
        tex={String.raw`P_0 = (1 - p)^n`}
        reads={c("unseen")}
        symbols={[
          { tex: "P_0", meaning: s("P0") },
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("fisher")}</p>
      <p>{c("reply")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PeasTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.peas.sweet.trick")}</p>
      <p>{t("experiments.peas.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <SquareView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.peas.square.caption")}</figcaption>
      </figure>
    </>
  );
}
