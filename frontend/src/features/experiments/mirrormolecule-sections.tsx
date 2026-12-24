/**
 * The text below the play of caraway and mint: `MirrormoleculeModel`, `MirrormoleculeComputed`,
 * `MirrormoleculeTrick`.
 *
 * Apart from `mirrormolecule-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `mirrormolecule-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FormulaView, TallyView } from "./mirrormolecule-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.mirrormolecule.${part}.${key}`);
}

/** A sentence that ends in a link to the exhibit beside this one. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function MirrormoleculeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <LinkLine text={m("why_corners")} to="molecules" />
      <p>{m("ranks")}</p>
      <Equation
        tex={String.raw`\begin{aligned} V &= \vec a\cdot(\vec b\times\vec c) \\ V' &= -V \end{aligned}`}
        reads={m("hand")}
        symbols={[
          { tex: String.raw`\vec a,\ \vec b,\ \vec c`, meaning: s("abc") },
          { tex: "V", meaning: s("V") },
          { tex: "V'", meaning: s("V_mirror") },
        ]}
      />
      <Equation
        tex={String.raw`4! = 24 = 12 + 12`}
        reads={m("orders")}
        symbols={[
          { tex: "4!", meaning: s("orders") },
          { tex: "12 + 12", meaning: s("halves") },
        ]}
      />
      <p>{m("left_out")}</p>
      <LinkLine text={m("light")} to="sugarlight" />
      <LinkLine text={m("other")} to="isomers" />
    </>
  );
}

export function MirrormoleculeComputed() {
  const w = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\vec p\,' = R_z(\gamma)\,R_x(\beta)\,R_y(\alpha)\,\vec p`}
        reads={w("turning")}
        symbols={[
          { tex: String.raw`\vec p,\ \vec p\,'`, meaning: s("p") },
          { tex: String.raw`R_y,\ R_x,\ R_z`, meaning: s("R") },
          { tex: String.raw`\alpha,\ \beta,\ \gamma`, meaning: s("angles"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`d = \sqrt{\tfrac14 \sum_{i=1}^{4} \left|\vec p_i\,' - \vec q_i\right|^2}`}
        reads={w("apart")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: String.raw`\vec p_i\,'`, meaning: s("pi") },
          { tex: String.raw`\vec q_i`, meaning: s("qi") },
        ]}
      />
      <p>{w("fits")}</p>
    </>
  );
}

export function MirrormoleculeTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TallyView />
        <figcaption className="text-center text-caption text-muted">{w("tally_caption")}</figcaption>
      </figure>
      <p>{w("count")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FormulaView />
        <figcaption className="text-center text-caption text-muted">{w("formula_caption")}</figcaption>
      </figure>
      <p>{w("nose")}</p>
      <p>{w("body")}</p>
    </>
  );
}
