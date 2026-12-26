/**
 * The text below the play of the missing piece: `MissingPieceModel`, `MissingPieceComputed`, `MissingPieceTrick`.
 *
 * Apart from `missingpiece-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `missingpiece-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./missingpiece-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.missingpiece.${part}.${key}`),
    s: (key: string) => t(`experiments.missingpiece.symbols.${key}`),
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

/** One note's chance, a whole tune's, and what that says of the hole. */
function TuneEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} R(x) = \frac{1}{Z}\, & e^{-(x-c)^2/2v_r} \\ {} \cdot {} & e^{-(x-y)^2/2v_p}\; K(x) \end{aligned}`}
        reads={m("note")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "x", meaning: s("x") },
          { tex: "Z", meaning: s("Z") },
          { tex: "c", meaning: s("c") },
          { tex: "v_r", meaning: s("vr") },
          { tex: "y", meaning: s("y") },
          { tex: "v_p", meaning: s("vp") },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{m("note_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(x_1 \dots x_n) \\ = \sum_{k,\,c} P(k)\,P(c) \prod_{i} R(x_i) \end{gathered}`}
        reads={m("tune")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`x_1 \dots x_n`, meaning: s("notes") },
          { tex: "k", meaning: s("k") },
          { tex: "c", meaning: s("c") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <Equation
        tex={String.raw`p(x) = \frac{P(\dots x \dots)}{\sum_{z} P(\dots z \dots)}`}
        reads={m("hole")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "x", meaning: s("x") },
          { tex: "z", meaning: s("z") },
          { tex: "P", meaning: s("P") },
        ]}
      />
    </>
  );
}

export function MissingPieceModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TuneEquations />
      <p>{m("hole_numbers")}</p>
      <Equation
        tex={String.raw`D = N + 10 \log_{10}\frac{0.4\,b}{f_2 - f_1} - L`}
        reads={m("hidden")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "dB" },
          { tex: "N", meaning: s("N"), unit: "dB" },
          { tex: "b", meaning: s("b"), unit: "Hz" },
          { tex: String.raw`f_1,\ f_2`, meaning: s("edges"), unit: "Hz" },
          { tex: "L", meaning: s("L"), unit: "dB" },
        ]}
      />
      <p>{m("hidden_numbers")}</p>
      <p>{m("speech")}</p>
      <p>{m("music")}</p>
      <Leads to="tonethroughnoise" says={m("to_tone")} />
      <Leads to="twostreams" says={m("to_streams")} />
    </>
  );
}

export function MissingPieceComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("sums")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = \log_2 \frac{1}{p} \\[4pt] W = 2^{\overline{S}} \end{gathered}`}
        reads={m("choices")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "bit" },
          { tex: "p", meaning: s("p") },
          { tex: "W", meaning: s("W") },
          { tex: String.raw`\overline{S}`, meaning: s("mean"), unit: "bit" },
        ]}
      />
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
      <Leads to="entropy" says={m("to_entropy")} />
    </>
  );
}

export function MissingPieceTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.missingpiece.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.missingpiece.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("wrong")}</p>
    </>
  );
}
