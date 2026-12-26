/**
 * The text below the play of the vocal folds: `VocalfoldsModel`, `VocalfoldsComputed`, `VocalfoldsTrick`.
 *
 * Apart from `vocalfolds-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `vocalfolds-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Beat, Throat } from "./simulate/vocalfolds";
import { LoopChart } from "./vocalfolds-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.vocalfolds.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.vocalfolds.${key}`), symbol };
}

export function VocalfoldsModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`p_1 = p \left( 1 - \frac{w_\text{min}^2}{w_1^2} \right)`}
        reads={p("model.push")}
        symbols={[
          symbol("p_1", "p1", "Pa"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`w_\text{min}`, "wmin", "m"),
          symbol("w_1", "w1", "m"),
        ]}
      />
      <Equation
        tex={String.raw`p_\text{min} = c\,Q\,w_0`}
        reads={p("model.onset")}
        symbols={[
          symbol(String.raw`p_\text{min}`, "pmin", "cm"),
          symbol("c", "c", "cm/mm"),
          symbol("Q", "Q"),
          symbol("w_0", "w0", "mm"),
        ]}
      />
      <p>{p("model.pitch")}</p>
      <p>{p("model.sources")}</p>
    </>
  );
}

export function VocalfoldsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m_1 \ddot{x}_1 &= p_1 L d - r \dot{x}_1 \\ &\quad - k_1 x_1 - k_\text{c}(x_1 - x_2) \\ m_2 \ddot{x}_2 &= -r \dot{x}_2 \\ &\quad - k_2 x_2 - k_\text{c}(x_2 - x_1) \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol("x_1, x_2", "x", "m"),
          symbol("m_1, m_2", "m", "kg"),
          symbol("k_1, k_2", "k", "N/m"),
          symbol(String.raw`k_\text{c}`, "kc", "N/m"),
          symbol("r", "r", "kg/s"),
          symbol("p_1", "p1", "Pa"),
          symbol("L", "L", "m"),
          symbol("d", "d", "m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.scale")}</p>
      <p>{p("computed.sound")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function VocalfoldsTrick({ throat, swing }: { throat: Throat | null; swing: Beat | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "vowels" | "heliumvoice") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.suction")}</p>
      <p>{p("sweet.lag")}</p>
      {throat && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LoopChart throat={throat} swing={swing} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.balance")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.links")} {link("vowels")}, {link("heliumvoice")}
      </p>
    </>
  );
}
