/**
 * The text below the play on the numbers that nuclei like: `MagicnucleiModel`, `MagicnucleiComputed`, `MagicnucleiTrick`.
 * The page holds the state and the play, `magicnuclei-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./magicnuclei-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.magicnuclei.${part}.${key}`);
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** What the last neutron costs, from the masses. */
function MeasuredEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{aligned} S = \big(&M(Z, N-1) + m_n \\ &- M(Z, N)\big)\,c^2 \end{aligned}`}
      reads={m("cost")}
      symbols={[
        { tex: "S", meaning: s("S"), unit: "MeV" },
        { tex: "M", meaning: s("M"), unit: "kg" },
        { tex: "Z", meaning: s("Z") },
        { tex: "N", meaning: s("N") },
        { tex: "m_n", meaning: s("mn"), unit: "kg" },
        { tex: "c", meaning: s("c"), unit: "m/s" },
      ]}
    />
  );
}

/** The levels, how spin and orbit go together, and the ladder's step. */
function LevelEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const step = { tex: String.raw`\hbar\omega`, meaning: s("hw"), unit: "MeV" };
  const orbit = { tex: String.raw`\ell`, meaning: s("l") };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} E ={}& \hbar\omega\left(q + \tfrac32\right) - 2\kappa\,\hbar\omega\;\ell\!\cdot\! s \\ &- \mu\kappa\,\hbar\omega\left(\ell(\ell+1) - \tfrac{q(q+3)}{2}\right) \end{aligned}`}
        reads={m("levels")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "MeV" },
          step,
          { tex: "q", meaning: s("q") },
          orbit,
          { tex: String.raw`\ell\!\cdot\! s`, meaning: s("ls") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <Equation
        tex={String.raw`\ell\!\cdot\! s = \begin{cases} \ell/2 & j = \ell + \tfrac12 \\ -(\ell+1)/2 & j = \ell - \tfrac12 \end{cases}`}
        reads={m("spin")}
        symbols={[{ tex: String.raw`\ell\!\cdot\! s`, meaning: s("ls") }, orbit, { tex: "j", meaning: s("j") }]}
      />
      <p>{m("spin_numbers")}</p>
      <Equation
        tex={String.raw`\hbar\omega = 42\ \text{MeV}\cdot A^{-1/3}`}
        reads={m("step")}
        symbols={[step, { tex: "A", meaning: s("A") }]}
      />
    </>
  );
}

export function MagicnucleiModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("measured")}</p>
      <MeasuredEquation />
      <p>{m("numbers")}</p>
      <p>{m("drop")}</p>
      <Linked text={m("to_binding")} to="binding" />
      <p>{m("intro")}</p>
      <LevelEquations />
      <p>{m("compared")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function MagicnucleiComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n_k = \sum_{i \le k} (2j_i + 1) \\ E_{k+1} - E_k \ge 0.35\,\hbar\omega \end{gathered}`}
        reads={c("count")}
        symbols={[
          { tex: "n_k", meaning: s("nk") },
          { tex: "k", meaning: s("k") },
          { tex: "j_i", meaning: s("j") },
          { tex: "E_k", meaning: s("E"), unit: "MeV" },
          { tex: String.raw`\hbar\omega`, meaning: s("hw"), unit: "MeV" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function MagicnucleiTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("coupling")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.magicnuclei.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("history")}</p>
      <Linked text={w("to_periodic")} to="periodic" />
      <Linked text={w("to_fermisea")} to="fermisea" />
    </>
  );
}
