/**
 * The text below the play of the Enigma: `EnigmaModel`, `EnigmaComputed`, `EnigmaTrick`.
 *
 * Apart from `enigma-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `enigma-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { EnigmaRequest } from "@/shared/types/experiments";
import { TallyView } from "./enigma-views";
import { exhibitEntry } from "./exhibits";
import { tally } from "./simulate/enigma";

/** The page's words, and an equation's symbol with its meaning. No symbol here has a unit: letters and counts. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.enigma.symbols.${key}`) });
  const p = (key: string, words?: Record<string, string>) => t(`experiments.enigma.${key}`, words);
  return { p, symbol };
}

export function EnigmaModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <p>{p("model.steps")}</p>
      <Equation
        tex={String.raw`E(x) = W^{-1}\big(U(W(x))\big)`}
        reads={p("model.way")}
        symbols={[symbol("x", "x"), symbol("E(x)", "e"), symbol("W", "w"), symbol("W^{-1}", "wback"), symbol("U", "u")]}
      />
      <p>{p("model.twice")}</p>
      <Equation
        tex={String.raw`E(x) = x \iff U(y) = y`}
        reads={p("model.never")}
        symbols={[symbol("x", "x"), symbol("E(x)", "e"), symbol("y", "y"), symbol("U", "u")]}
      />
      <p>{p("model.keys")}</p>
      <Equation
        tex={String.raw`\begin{aligned} K_n &= \frac{26!}{(26-2n)!\;n!\;2^n} \\ Z &= 5 \cdot 4 \cdot 3 \cdot 26^3 \cdot K_n \end{aligned}`}
        reads={p("model.count")}
        symbols={[symbol("n", "n"), symbol("K_n", "kn"), symbol("Z", "z")]}
      />
      <p>{p("model.chance")}</p>
      <Equation
        tex={String.raw`f \approx s \left(\frac{25}{26}\right)^{m}`}
        reads={p("model.left")}
        symbols={[symbol("f", "f"), symbol("s", "s"), symbol("m", "m")]}
      />
      <p>{p("model.poles")}</p>
      <p>{p("model.bombe")}</p>
      <p>{p("model.habits")}</p>
    </>
  );
}

export function EnigmaComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.tables")}</p>
      <Equation
        tex={String.raw`a' = \big(w(a + d) - d\big) \bmod 26`}
        reads={p("computed.shift")}
        symbols={[symbol("a", "a"), symbol("a'", "aback"), symbol("w", "wiring"), symbol("d", "d")]}
      />
      <p>{p("computed.stepping")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The trick, for the machine the play has and the letter typed last. */
export function EnigmaTrick({ setup }: { setup: EnigmaRequest | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const letter = setup?.text.slice(-1) || "A";
  const { rotors, start, cables } = setup ?? { rotors: "123", start: "AAA", cables: 0 };
  // Without the typed text: only its last letter counts here.
  const counts = useMemo(
    () => tally({ rotors, start, cables, text: "", message: "own", crib: "", place: 0 }, letter),
    [rotors, start, cables, letter],
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TallyView counts={counts} letter={letter} />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption", { letter })}</figcaption>
      </figure>
      <p>{p("sweet.keys")}</p>
      <p>
        {p("sweet.link_caesar")}{" "}
        <TextLink href={exhibitEntry("caesar").path}>{t("experiments.exhibits.caesar.title")}</TextLink>
      </p>
    </>
  );
}
