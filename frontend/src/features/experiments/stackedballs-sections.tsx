/**
 * The text below the play of the small ball on the big one: `StackedballsModel`, `StackedballsComputed`, `StackedballsTrick`.
 *
 * Apart from `stackedballs-page.tsx` (the size limits): the page holds the state and the play, `stackedballs-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stackedballs.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stackedballs.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function StackedballsModel() {
  const { p, symbol } = useWords();
  const v = symbol("v", "v", "m/s");
  const u = symbol("u_1", "u1", "m/s");
  const e1 = symbol("e_1", "e1");
  const e2 = symbol("e_2", "e2");
  const big = symbol("w_1", "w1", "m/s");
  const small = symbol("w_2", "w2", "m/s");
  const masses = [symbol("m_1", "m1", "kg"), symbol("m_2", "m2", "kg")];
  return (
    <>
      <p>{p("model.fall_intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,h}, \quad u_1 = e_1\,v`}
        reads={p("model.fall")}
        symbols={[v, symbol("g", "g", "m/s²"), symbol("h", "h", "m"), u, e1]}
      />
      <p>{p("model.hit_intro")}</p>
      <Equation tex={String.raw`w_2 = w_1 + e_2\,(u_1 + v)`} reads={p("model.hit")} symbols={[small, big, e2, u, v]} />
      <Equation
        tex={String.raw`m_1 u_1 - m_2 v = m_1 w_1 + m_2 w_2`}
        reads={p("model.momentum")}
        symbols={[...masses, u, v, big, small]}
      />
      <p>{p("model.payer")}</p>
      <p>{p("model.limit")}</p>
      <p>{p("model.left_out")}</p>
      <p>{p("model.pingpong")}</p>
      <Linked text={p("model.to_cannon")} exhibit="cannon" />
      <Linked text={p("model.to_cradle")} exhibit="cradle" />
      <Linked text={p("model.to_bounce")} exhibit="bounce" />
      <Linked text={p("model.to_slingshot")} exhibit="slingshot" />
    </>
  );
}

export function StackedballsComputed() {
  const { p, symbol } = useWords();
  const masses = [symbol("m_1", "m1", "kg"), symbol("m_2", "m2", "kg")];
  const shares = [symbol("e_1", "e1"), symbol("e_2", "e2")];
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\frac{H}{h} = \left(\frac{m_1\,k - m_2}{m_1 + m_2}\right)^2 \\ k = e_1 + e_2 + e_1 e_2\end{gathered}`}
        reads={p("computed.climb")}
        symbols={[symbol("H", "H", "m"), symbol("h", "h", "m"), ...masses, symbol("k", "k"), ...shares]}
      />
      <p>{p("computed.stop_intro")}</p>
      <Equation
        tex={String.raw`m_2 = \frac{e_1\,m_1}{1 + e_2 + e_1 e_2}`}
        reads={p("computed.stop")}
        symbols={[...masses, ...shares]}
      />
      <p>{p("computed.again")}</p>
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.air")}</p>
    </>
  );
}

export function StackedballsTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.ride")}</p>
      <p>{p("sweet.best")}</p>
    </>
  );
}
