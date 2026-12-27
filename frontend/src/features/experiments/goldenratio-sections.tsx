/**
 * The text below the play of the golden ratio: `GoldenRatioModel`, `GoldenRatioComputed`, `GoldenRatioTrick`.
 *
 * Apart from `goldenratio-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `goldenratio-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FineRulerView } from "./goldenratio-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.goldenratio.${part}.${key}`),
    s: (key: string) => t(`experiments.goldenratio.symbols.${key}`),
  };
}

/** A sentence that leads to another exhibit. */
function Leads({ to, says }: { to: Exhibit; says: string }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function GoldenRatioModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{a}{b} = \frac{a + b}{a} = \varphi \\[4pt] \varphi = 1 + \frac{1}{\varphi} = \frac{1 + \sqrt{5}}{2} \end{gathered}`}
        reads={m("definition")}
        symbols={[
          { tex: "a", meaning: s("larger") },
          { tex: "b", meaning: s("smaller") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{m("star")}</p>
      <Equation
        tex={String.raw`\begin{gathered} b = s, \quad \frac{g}{s} = \frac{s}{g - s} \\[4pt] \frac{g}{b} = \frac{b}{c} = \frac{c}{m} = \varphi \end{gathered}`}
        reads={m("cuts")}
        symbols={[
          { tex: "g", meaning: s("whole") },
          { tex: "s", meaning: s("side") },
          { tex: "b", meaning: s("long") },
          { tex: "c", meaning: s("short") },
          { tex: "m", meaning: s("middle") },
        ]}
      />
      <Equation
        tex={String.raw`\left| \frac{r}{z} - 1 \right| \le t`}
        reads={m("hit")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "z", meaning: s("z") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{m("tape")}</p>
      <p>{m("disputed")}</p>
      <p>{m("beauty")}</p>
      <p>{m("nature")}</p>
      <Leads to="sunflower" says={m("to_sunflower")} />
      <Leads to="penrose" says={m("to_penrose")} />
    </>
  );
}

export function GoldenRatioComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("lengths")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p &= \frac{1}{z\,(1 - t)} - \frac{1}{z\,(1 + t)} \\ &= \frac{2t}{z\,(1 - t^2)} \end{aligned}`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "z", meaning: s("z") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <Equation
        tex={String.raw`E = \frac{n\,(n - 1)}{2}\, p`}
        reads={m("expected")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function GoldenRatioTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.goldenratio.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FineRulerView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.goldenratio.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("others")}</p>
    </>
  );
}
