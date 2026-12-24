/**
 * The text below the play of the padlock anyone can close: `PadlockModel`, `PadlockComputed`, `PadlockTrick`.
 *
 * Apart from `padlock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `padlock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RoundView } from "./padlock-views";

/** The page's words, and an equation's symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.padlock.symbols.${key}`) });
  return { t, p: (key: string) => t(`experiments.padlock.${key}`), symbol };
}

const LAMBDA = String.raw`\lambda`;

export function PadlockModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["caesar", "to_caesar"],
    ["keys", "to_keys"],
    ["primes", "to_primes"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n = p\,q \\ c = m^e \bmod n \end{gathered}`}
        reads={p("model.lock")}
        symbols={[
          symbol("p, q", "pq"),
          symbol("n", "n"),
          symbol("m", "m"),
          symbol("e", "e"),
          symbol("c", "c"),
          symbol(String.raw`\bmod`, "mod"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} ${LAMBDA} = \operatorname{lcm}(p-1,\;q-1) \\ e\,d = 1 + k\,${LAMBDA} \end{gathered}`}
        reads={p("model.key")}
        symbols={[
          symbol(LAMBDA, "lambda"),
          symbol(String.raw`\operatorname{lcm}`, "lcm"),
          symbol("d", "d"),
          symbol("k", "k"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m^{1 + k\,${LAMBDA}} \bmod n = m \\ c^d \bmod n = m^{e\,d} \bmod n = m \end{gathered}`}
        reads={p("model.open")}
        symbols={[symbol("m", "m"), symbol("c", "c"), symbol("d", "d"), symbol("k", "k")]}
      />
      <p>{p("model.safe")}</p>
      <p>{p("model.quantum")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function PadlockComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`m^{17} = \left(\left(\left(m^2\right)^2\right)^2\right)^2 \cdot m`}
        reads={p("computed.squares")}
        symbols={[symbol("m", "m")]}
      />
      <Equation
        tex={String.raw`T = 1 + \frac{p-1}{2} \approx \frac{\sqrt n}{2}`}
        reads={p("computed.divide")}
        symbols={[symbol("T", "T"), symbol("p", "p_small"), symbol("n", "n")]}
      />
      <Equation
        tex={String.raw`S = \mathrm e^{\sqrt{\ln n \,\cdot\, \ln \ln n}}`}
        reads={p("computed.paper")}
        symbols={[symbol("S", "S"), symbol("n", "n"), symbol(String.raw`\ln`, "ln")]}
      />
      <p>{p("computed.bad")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PadlockTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.easy")}</p>
      <p>{p("sweet.round")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RoundView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.rest")}</p>
      <p>{p("sweet.secret")}</p>
    </>
  );
}
