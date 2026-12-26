/**
 * The text below the play of "King minus man plus woman": `WordvectorsModel`, `WordvectorsComputed`, `WordvectorsTrick`.
 *
 * Apart from `wordvectors-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wordvectors-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ScoreView } from "./wordvectors-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.wordvectors.${part}.${key}`, values);
}

function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function WordvectorsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const sought = { tex: String.raw`\vec z`, meaning: s("z") };
  return (
    <>
      <p>{m("company")}</p>
      <Equation
        tex={String.raw`\vec z = \vec a - \vec b + \vec c`}
        reads={m("reckon")}
        symbols={[
          sought,
          { tex: String.raw`\vec a`, meaning: s("a") },
          { tex: String.raw`\vec b`, meaning: s("b") },
          { tex: String.raw`\vec c`, meaning: s("c") },
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{\vec u\cdot\vec z}{|\vec u|\,|\vec z|}`}
        reads={m("likeness")}
        symbols={[{ tex: "w", meaning: s("w") }, { tex: String.raw`\vec u`, meaning: s("u") }, sought]}
      />
      <p>{m("history")}</p>
      <p>{m("bias")}</p>
      <p>{m("real")}</p>
      <Linked text={m("babble_link")} to="babble" />
      <Linked text={m("recommender_link")} to="recommender" />
    </>
  );
}

export function WordvectorsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x &= (\vec u-\vec b)\cdot\vec e_1 \\ y &= (\vec u-\vec b)\cdot\vec e_2 \end{aligned}`}
        reads={c("sheet")}
        symbols={[
          { tex: "x, y", meaning: s("xy") },
          { tex: String.raw`\vec u`, meaning: s("u") },
          { tex: String.raw`\vec b`, meaning: s("b") },
          { tex: String.raw`\vec e_1`, meaning: s("e1") },
          { tex: String.raw`\vec e_2`, meaning: s("e2") },
        ]}
      />
      <p>{c("questions")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WordvectorsTrick({ chess }: { chess: number }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("count")}</p>
      <p>{w("direction")}</p>
      <p>{w("ours")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <ScoreView chess={chess} />
        <figcaption className="text-center text-caption text-muted">
          {w("caption", { lines: String(chess) })}
        </figcaption>
      </figure>
      <p>{w("score")}</p>
      <p>{w("real")}</p>
      <p>{w("two")}</p>
    </>
  );
}
